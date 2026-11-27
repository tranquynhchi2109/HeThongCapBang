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
  const digest = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
    ['uint256','address','address','address','uint256','string','string','string','string','uint256'],
    [CHAIN_ID, configuredAddress(), await signer.getAddress(), to, tokenId, studentName, courseName, grade, imageURL, issueDate]));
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
const readDetails = async (c: ethers.Contract, id: number): Promise<CertificateData> => {
  const [d, status] = await Promise.all([c.certificateDetails(id), c.certificateStatus(id)]);
  return { tokenId:id, studentName:d.studentName, courseName:d.courseName, grade:d.grade, imageURL:d.imageURL, issueDate:d.issueDate, signature:d.signature, status:status===2n?'revoked':'active' };
};
const listCertificates = async (address?: string): Promise<CertificateData[]> => {
  const c = await getContract();
  const results: CertificateData[] = [];
  for (let offset=0;;offset+=50) {
    const ids: bigint[] = address ? await c.getCertificateIdsByOwner(address,offset,50) : await c.getCertificateIds(offset,50);
    for (let i=0;i<ids.length;i+=5) results.push(...await Promise.all(ids.slice(i,i+5).map(id=>readDetails(c,Number(id)))));
    if (ids.length < 50) break;
  }
  return results;
};
export const fetchMyCertificates = (address: string) => listCertificates(address);
export const fetchAllCertificates = () => listCertificates();
export const verifyCertificateOnChain = async (tokenId: number) => {
  checkId(tokenId);
  const c = await getContract();
  const status = await c.certificateStatus(tokenId);
  if (status === 0n) return { status: 'missing' as const };
  const data = await readDetails(c,tokenId);
  if (status === 2n) return { status: 'revoked' as const, data, reason: await c.revocationReason(tokenId) as string };
  return { status: await c.verifyCertificate(tokenId) ? 'valid' as const : 'invalid' as const, data };
};

export const fetchTransactionHistory = async (): Promise<TransactionHistory[]> => {
  const c = await getContract();
  const history: TransactionHistory[] = [];
  
  try {
    // Lấy events CertificateIssued (mint) - query từ block 0
    const mintFilter = c.filters.CertificateIssued();
    const mintEvents = await c.queryFilter(mintFilter, Number(import.meta.env.VITE_DEPLOYMENT_BLOCK || 0), 'latest');
    
    for (const event of mintEvents) {
      if ('args' in event) {
        const block = await event.getBlock();
        history.push({
          type: 'mint',
          tokenId: Number(event.args[0]),
          from: ethers.ZeroAddress,
          to: event.args[1],
          timestamp: block?.timestamp || Math.floor(Date.now() / 1000),
          txHash: event.transactionHash,
          studentName: '',
          courseName: event.args[2]
        });
      }
    }
    
    // Lấy events CertificateRevoked (burn)
    const revokeFilter = c.filters.CertificateRevoked();
    const revokeEvents = await c.queryFilter(revokeFilter, Number(import.meta.env.VITE_DEPLOYMENT_BLOCK || 0), 'latest');
    
    for (const event of revokeEvents) {
      if ('args' in event) {
        const block = await event.getBlock();
        history.push({
          type: 'burn',
          tokenId: Number(event.args[0]),
          from: '',
          to: ethers.ZeroAddress,
          timestamp: block?.timestamp || Math.floor(Date.now() / 1000),
          txHash: event.transactionHash
        });
      }
    }
    
    // Lấy events Transfer (bao gồm cả chuyển nhượng)
    const transferFilter = c.filters.Transfer();
    const transferEvents = await c.queryFilter(transferFilter, Number(import.meta.env.VITE_DEPLOYMENT_BLOCK || 0), 'latest');
    
    for (const event of transferEvents) {
      if ('args' in event) {
        const from = event.args[0];
        const to = event.args[1];
        const tokenId = Number(event.args[2]);
        
        // Bỏ qua mint (from = 0x0) và burn (to = 0x0) vì đã xử lý ở trên
        if (from === ethers.ZeroAddress || to === ethers.ZeroAddress) continue;
        
        const block = await event.getBlock();
        history.push({
          type: 'transfer',
          tokenId,
          from,
          to,
          timestamp: block?.timestamp || Math.floor(Date.now() / 1000),
          txHash: event.transactionHash
        });
      }
    }
  } catch (error) {
    console.error('Error fetching transaction history:', error);
  }
  
  // Sắp xếp theo thời gian mới nhất
  return history.sort((a, b) => b.timestamp - a.timestamp);
};

// Lấy thông báo cho user dựa trên events
export const fetchUserNotifications = async (userAddress: string): Promise<Notification[]> => {
  const c = await getContract();
  const notifications: Notification[] = [];
  
  try {
    // Lấy events CertificateIssued cho user này - query từ block 0
    const mintFilter = c.filters.CertificateIssued(null, userAddress);
    const mintEvents = await c.queryFilter(mintFilter, Number(import.meta.env.VITE_DEPLOYMENT_BLOCK || 0), 'latest');
    
    for (const event of mintEvents) {
      if ('args' in event) {
        const block = await event.getBlock();
        notifications.push({
          id: event.transactionHash,
          type: 'new_certificate',
          message: `Bạn đã nhận được chứng chỉ mới: ${event.args[2]} (ID: #${event.args[0]})`,
          tokenId: Number(event.args[0]),
          timestamp: block?.timestamp || Math.floor(Date.now() / 1000),
          read: false
        });
      }
    }
    
    // Lấy Transfer events đến user
    const transferFilter = c.filters.Transfer(null, userAddress);
    const transferEvents = await c.queryFilter(transferFilter, Number(import.meta.env.VITE_DEPLOYMENT_BLOCK || 0), 'latest');
    
    for (const event of transferEvents) {
      if ('args' in event) {
        const from = event.args[0];
        if (from === ethers.ZeroAddress) continue; // Bỏ qua mint
        
        const block = await event.getBlock();
        notifications.push({
          id: event.transactionHash,
          type: 'transfer',
          message: `Bạn đã nhận chuyển nhượng chứng chỉ #${event.args[2]}`,
          tokenId: Number(event.args[2]),
          timestamp: block?.timestamp || Math.floor(Date.now() / 1000),
          read: false
        });
      }
    }
  } catch (error) {
    console.error('Error fetching notifications:', error);
  }
  
  return notifications.sort((a, b) => b.timestamp - a.timestamp);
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
