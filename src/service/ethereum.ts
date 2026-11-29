import { ethers } from 'ethers';
import { CONTRACT_ABI, CONTRACT_ADDRESS, RPC_URL, CHAIN_ID } from '../constrait';
import type { CertificateStruct, CertificateData, TransactionHistory, Notification } from '../types';

const readProvider = new ethers.JsonRpcProvider(RPC_URL, Number(CHAIN_ID));
const checkId = (id: number) => {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Token ID phải là số nguyên dương an toàn');
};
const configuredAddress = () => {
  if (!ethers.isAddress(CONTRACT_ADDRESS) || CONTRACT_ADDRESS === ethers.ZeroAddress) throw new Error('Chưa cấu hình địa chỉ Smart Contract V2 trong .env');
  return CONTRACT_ADDRESS;
};
export const getContract = async () => {
  const addr = configuredAddress();
  const c = new ethers.Contract(addr, CONTRACT_ABI, readProvider);
  if (await c.VERSION() !== 2n) throw new Error('Smart Contract không đúng phiên bản V2');
  return c;
};
const wallet = async () => {
  if (!window.ethereum) throw new Error('Chưa cài MetaMask');
  const provider = new ethers.BrowserProvider(window.ethereum);
  if ((await provider.getNetwork()).chainId !== CHAIN_ID) throw new Error('Vui lòng chuyển MetaMask sang Sepolia');
  return provider;
};
export const connectWallet = async (): Promise<string> => {
  if (!window.ethereum) throw new Error('Chưa cài MetaMask');
  await window.ethereum.request({ method: 'eth_requestAccounts' });
  return (await (await wallet()).getSigner()).getAddress();
};
export const getContractOwner = async (): Promise<string> => (await getContract()).owner();
const issuer = async () => {
  const c = await getContract();
  const provider = await wallet();
  const signer = await provider.getSigner();
  if ((await signer.getAddress()).toLowerCase() !== (await c.owner()).toLowerCase()) throw new Error('Chỉ ví cấp phát được phép thao tác');
  return { c, signer, write: c.connect(signer) as ethers.Contract };
};
export const validateIssuance = async(to:string,tokenId:number)=>{
  checkId(tokenId);if(!ethers.isAddress(to)||to.toLowerCase()===ethers.ZeroAddress)throw Error('Địa chỉ ví không hợp lệ');
  const {c}=await issuer();if(await c.certificateStatus(tokenId)!==0n)throw Error('Token ID đã từng được cấp');
};
export const mintSignedCertificate = async (to: string, tokenId: number, metadata: Omit<CertificateStruct, 'signature' | 'issueDate'>) => {
  checkId(tokenId);
  if (!ethers.isAddress(to) || to === ethers.ZeroAddress) throw new Error('Địa chỉ ví không hợp lệ');
  const studentName = metadata.studentName.trim(), courseName = metadata.courseName.trim(), grade = metadata.grade.trim(), imageURL = metadata.imageURL;
  if (!studentName || !courseName || !grade) throw new Error('Thiếu thông tin chứng chỉ');
  const { c, signer, write } = await issuer();
  if (await c.certificateStatus(tokenId) !== 0n) throw new Error('Token ID đã từng được cấp');
  const latest = await readProvider.getBlock('latest');
  if (!latest) throw new Error('Không đọc được block mới nhất');
  const issueDate = BigInt(latest.timestamp);
  const digest: string = await c.certificateHash(to, tokenId, {studentName,courseName,grade,imageURL,issueDate,signature:'0x'});
  const signature = await signer.signMessage(ethers.getBytes(digest));
  const tx = await write.safeMint(to, tokenId, {studentName, courseName, grade, imageURL, issueDate, signature});
  await tx.wait();
};
export const burnCertificate = async (tokenId: number, reason: string) => {
  checkId(tokenId);
  if (!reason.trim()) throw new Error('Cần nhập lý do thu hồi');
  const { write } = await issuer();
  await (await write.revokeCertificate(tokenId, reason.trim())).wait();
};
// UI visibility policy: public/learner reads return only active, valid credentials.
const readDetails = async (c: ethers.Contract, id: number, includeRevoked=false): Promise<CertificateData | undefined> => {
  const status = await c.certificateStatus(id);
  if (status!==1n && !(includeRevoked && status===2n)) return undefined;
  const d = await c.certificateDetails(id);
  const current=await c.certificateStatus(id);
  if(current!==1n && !(includeRevoked && current===2n))return undefined;
  return { tokenId:id, studentName:d.studentName, courseName:d.courseName, grade:d.grade, imageURL:d.imageURL, issueDate:d.issueDate, signature:d.signature, status:current===2n?'revoked':'active', ...(includeRevoked&&current===2n?{revocationReason:await c.revocationReason(id) as string}:{}) };
};
const listCertificates = async (c:ethers.Contract,address?:string,includeRevoked=false): Promise<CertificateData[]> => {
  const results: CertificateData[] = [];
  for (let offset=0;;offset+=50) {
    const ids: bigint[] = address ? await c.getCertificateIdsByOwner(address,offset,50) : await c.getCertificateIds(offset,50);
    for(let i=0;i<ids.length;i+=5){
      const batch=await Promise.all(ids.slice(i,i+5).map(async id=>{
        const record=await readDetails(c,Number(id),includeRevoked);
        if(!record)return undefined;
        if(!includeRevoked && !(await c.verifyCertificate(id)))return undefined;
        return record;
      }));
      results.push(...batch.filter((x):x is CertificateData=>x!==undefined));
    }
    if (ids.length < 50) break;
  }
  return results;
};
export const fetchMyCertificates = async (address: string) => listCertificates(await getContract(),address);
export const fetchAllCertificates = async () => listCertificates((await issuer()).c,undefined,true);
export const verifyCertificateOnChain = async (tokenId: number) => {
  checkId(tokenId);
  const c = await getContract();
  // Never fetch revoked metadata or reason through public verification.
  if(await c.certificateStatus(tokenId)!==1n)return {status:'missing' as const};
  if(!(await c.verifyCertificate(tokenId))){
    if(await c.certificateStatus(tokenId)!==1n)return {status:'missing' as const};
    return {status:'invalid' as const};
  }
  const data=await readDetails(c,tokenId);
  if(!data)return {status:'missing' as const};
  return {status:'valid' as const,data};
};

// Chunk event queries to avoid public RPC block-range limits.
async function scan(c:ethers.Contract,filter:any){
 const first=Number(import.meta.env.VITE_DEPLOYMENT_BLOCK);
 if(!Number.isSafeInteger(first)||first<0)throw Error('Cần cấu hình VITE_DEPLOYMENT_BLOCK để truy vấn lịch sử');
 const last=Number(BigInt(await readProvider.send('eth_blockNumber',[])));
 if(first>last)throw Error('Block triển khai lớn hơn block hiện tại');
 const result:any[]=[];
 for(let from=first;from<=last;from+=2000){result.push(...await c.queryFilter(filter,from,Math.min(last,from+1999)));}
 return result;
}
const readKey=(account:string)=>'qnu:read:'+CHAIN_ID+':'+CONTRACT_ADDRESS.toLowerCase()+':'+account.toLowerCase();
function readIds(account:string):Set<string>{try{return new Set(JSON.parse(localStorage.getItem(readKey(account))||'[]'))}catch{return new Set()}}
export function markNotificationsRead(account:string,ids:string[]){try{const all=readIds(account);ids.forEach(id=>all.add(id));localStorage.setItem(readKey(account),JSON.stringify([...all].slice(-2000)))}catch{/* browser storage unavailable */}}
export const fetchTransactionHistory = async ():Promise<TransactionHistory[]>=>{
 const {c}=await issuer();const [issued,revoked]=await Promise.all([scan(c,c.filters.CertificateIssued()),scan(c,c.filters.CertificateRevoked())]);
 const records:TransactionHistory[]=[];const blocks=new Map<number,number>();
 for(const [events,type] of [[issued,'mint'],[revoked,'burn']] as const){
  for(const e of events){if(!e.args)continue;let timestamp=blocks.get(e.blockNumber);if(timestamp===undefined){timestamp=(await e.getBlock()).timestamp;blocks.set(e.blockNumber,timestamp);}
  records.push({type,tokenId:Number(e.args[0]),from:type==='mint'?ethers.ZeroAddress:e.args[1],to:type==='mint'?e.args[1]:ethers.ZeroAddress,timestamp:timestamp!,txHash:e.transactionHash,courseName:type==='mint'?e.args[2]:undefined});}
 }
 return records.sort((a,b)=>b.timestamp-a.timestamp);
};
export const fetchUserNotifications = async (account:string):Promise<Notification[]>=>{
 const c=await getContract();const issued=await scan(c,c.filters.CertificateIssued(null,account));
 const read=readIds(account),records:Notification[]=[];
 for(const e of issued){
  if(!e.args)continue;
  const tokenId=Number(e.args[0]);
  if(await c.certificateStatus(tokenId)!==1n||!(await c.verifyCertificate(tokenId)))continue;
  const id=e.transactionHash+':'+e.index;
  records.push({id,type:'new_certificate',tokenId,message:'Đã nhận chứng chỉ #'+tokenId,timestamp:(await e.getBlock()).timestamp,read:read.has(id)});
 }
 return records.sort((a,b)=>b.timestamp-a.timestamp);
};
// Excel import remains sequential; successful rows are not rolled back.
export const batchMintCertificates = async (
 items: Array<{receiver:string;tokenId:number;studentName:string;courseName:string;grade:string;imageURL:string}>,
 onProgress:(index:number,status:'processing'|'success'|'error',error?:string)=>void
) => {
  const ids = new Set<number>();
  for (let i=0;i<items.length;i++) {
    const item=items[i]; onProgress(i,'processing');
    try {
      if (ids.has(item.tokenId)) throw new Error('Token ID trùng trong file');
      ids.add(item.tokenId);
      await mintSignedCertificate(item.receiver,item.tokenId,item);
      onProgress(i,'success');
    } catch (e) { onProgress(i,'error',e instanceof Error?e.message:String(e)); }
  }
};
