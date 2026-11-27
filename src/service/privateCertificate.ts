import { CONTRACT_ADDRESS, CHAIN_ID } from '../constrait';
import { mintSignedCertificate, verifyCertificateOnChain, validateIssuance } from './ethereum';
import { PRIVATE_MARKER, isPrivate, sealMetadata, openMetadata, parsePointer } from './privacy.mjs';
import type { CertificateData } from '../types';
export {isPrivate};
export type Metadata = {studentName:string;courseName:string;grade:string};
export function verificationLink(id:number,key?:string) {
  const url = new URL(import.meta.env.VITE_PUBLIC_URL || (window.location.origin + window.location.pathname));
  url.searchParams.set('verify',String(id));
  url.searchParams.set('contract',CONTRACT_ADDRESS.toLowerCase());
  url.searchParams.set('chain',String(CHAIN_ID));
  if(key) url.hash = 'key='+key;
  return url.toString();
}
export async function issuePrivate(to:string,id:number,meta:Metadata) {
  if(!Number.isSafeInteger(id)||id<=0) throw Error('Token ID không hợp lệ');
  await validateIssuance(to,id);
  const sealed = await sealMetadata(meta,CHAIN_ID,CONTRACT_ADDRESS,id);
  const resp = await fetch('/api/ipfs',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:sealed.bytes,signal:AbortSignal.timeout(30000)});
  if(!resp.ok) throw Error('Không thể lưu IPFS. Hãy chạy Kubo và server phát hành cục bộ.');
  const {cid} = await resp.json();
  const pointer = 'ipfs://'+cid+'#sha256='+sealed.hash;
  parsePointer(pointer);
  // Retain the key before submitting a transaction. If the transaction is ambiguous,
  // the issuer still has a copy and can inspect the chain before retrying.
  const link = verificationLink(id,sealed.key);
  const recovery = new Blob([JSON.stringify({tokenId:id,chainId:String(CHAIN_ID),contract:CONTRACT_ADDRESS,recipient:to,cid,sha256:sealed.hash,link},null,2)],{type:'application/json'});
  const href = URL.createObjectURL(recovery);
  const a=document.createElement('a');a.href=href;a.download='private-access-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),3000);
  await mintSignedCertificate(to,id,{studentName:PRIVATE_MARKER,courseName:'Encrypted credential',grade:'Private',imageURL:pointer});
  return link;
}
export async function revealCertificate(cert:CertificateData,key:string):Promise<CertificateData> {
  if(!isPrivate(cert)) return cert;
  // Verify signature and current status; never trust arbitrary off-chain metadata.
  const result=await verifyCertificateOnChain(cert.tokenId);
  if(result.status!=='valid'||!result.data||result.data.imageURL!==cert.imageURL) throw Error('Chứng chỉ không còn hợp lệ');
  const {cid,hash}=parsePointer(cert.imageURL);
  const gateway=(import.meta.env.VITE_IPFS_GATEWAY || 'https://ipfs.io/ipfs/').replace(/\/?$/,'/');
  let response;
  try {
    response=await fetch(gateway+cid,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
  } catch {
    throw Error('Không kết nối được IPFS. Vui lòng thử lại.');
  }
  if(!response.ok) throw Error('Không tải được hồ sơ IPFS');
  const reader=response.body?.getReader();if(!reader) throw Error('Phản hồi IPFS rỗng');
  const chunks:Uint8Array[]=[];let length=0;
  for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>8192){await reader.cancel();throw Error('Hồ sơ IPFS quá lớn');}chunks.push(value);}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  const metadata=await openMetadata(bytes,key,hash,CHAIN_ID,CONTRACT_ADDRESS,cert.tokenId);
  return {...cert,...metadata};
}
