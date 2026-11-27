import React,{useState,useEffect,useRef} from 'react';
import { verifyCertificateOnChain } from '../service/ethereum';
import { CONTRACT_ADDRESS,CHAIN_ID } from '../constrait';
import type {CertificateData} from '../types';
import {isPrivate,revealCertificate,verificationLink} from '../service/privateCertificate';
import {qrDataUrl} from '../service/documents';
import CertificateCard from './CertificateCard';
export default function PublicVerify(){
 const params=new URLSearchParams(window.location.search);
 const [id,setId]=useState(params.get('verify')||''),[status,setStatus]=useState('idle'),[data,setData]=useState<CertificateData>(),[revealed,setRevealed]=useState<CertificateData>(),[key,setKey]=useState(new URLSearchParams(window.location.hash.slice(1)).get('key')||''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const request=useRef(0);
 const verify=async(value:string,link?:URLSearchParams)=>{
  const current=++request.current;
  setData(undefined);setRevealed(undefined);setMessage('');setStatus('loading');
  try{
   if(link&&((link.has('contract')&&link.get('contract')?.toLowerCase()!==CONTRACT_ADDRESS.toLowerCase())||
    (link.has('chain')&&link.get('chain')!==String(CHAIN_ID))))throw Error('Liên kết thuộc contract hoặc mạng khác');
   if(!/^\d+$/.test(value))throw Error('Token ID không hợp lệ');
   const result=await verifyCertificateOnChain(Number(value));
   if(current!==request.current)return;
   setStatus(result.status);
   if('data' in result)setData(result.data);
   if('reason' in result)setMessage(result.reason||'');
  }catch(e){
   if(current!==request.current)return;
   setStatus('error');setMessage(e instanceof Error?e.message:String(e));
  }
 };
 useEffect(()=>{
  const openLink=()=>{
   const link=new URLSearchParams(window.location.search);
   const linkId=link.get('verify');
   const fragment=new URLSearchParams(window.location.hash.slice(1));
   if(fragment.has('key')){
    setKey(fragment.get('key')||'');
    window.history.replaceState(null,'',window.location.pathname+window.location.search);
   }
   if(linkId){setId(linkId);void verify(linkId,link);}
  };
  openLink();
  window.addEventListener('hashchange',openLink);
  return()=>window.removeEventListener('hashchange',openLink);
 },[]);
 const unlock=async()=>{
  if(!data)return;
  const current=request.current;
  setBusy(true);setMessage('');
  try{
   const credential=await revealCertificate(data,key.trim());
   if(current===request.current)setRevealed(credential);
  }catch(e){
   if(current===request.current)setMessage(e instanceof Error?e.message:String(e));
  }finally{setBusy(false);}
 };
 const labels:Record<string,string>={valid:'Bản ghi chứng chỉ hợp lệ',revoked:'Chứng chỉ đã thu hồi',missing:'Không tìm thấy chứng chỉ',invalid:'Chữ ký không hợp lệ',error:'Không thể xác thực lúc này'};
 return <section className="max-w-3xl mx-auto space-y-6"><header className="text-center py-6"><div className="eyebrow">Verification portal</div><h1 className="text-4xl font-bold">Xác thực chứng chỉ</h1><p className="muted mt-3">Kiểm tra chữ ký, trạng thái và hồ sơ đã cấp. Không cần MetaMask.</p></header>
 <form className="panel flex flex-wrap gap-3" onSubmit={e=>{e.preventDefault();void verify(id,new URLSearchParams(window.location.search))}}><input aria-label="Token ID" value={id} required pattern="[0-9]+" inputMode="numeric" onChange={e=>{if(window.location.search)window.history.replaceState(null,'',window.location.pathname);setId(e.target.value);setStatus('idle');setData(undefined);setRevealed(undefined);setKey('');setMessage('')}} className="flex-1" disabled={status==='loading'||busy} placeholder="Nhập Token ID"/><button className="primary" disabled={status==='loading'||busy}>{status==='loading'?'Đang kiểm tra…':'Xác thực'}</button></form>
 {labels[status]&&<div className="panel space-y-4" role="status"><h2 className={status==='valid'?'positive':'notice'}>{labels[status]}</h2>{message&&<p className="notice break-words">{message}</p>}{data&&<CertificateCard cert={revealed||data} size="large"/>}
 {status==='valid'&&data&&isPrivate(data)&&!revealed&&<div className="space-y-2"><p>Hồ sơ đã mã hóa. Kết quả hiện chỉ xác thực bản ghi; chưa đối chiếu nội dung riêng tư.</p><input type="password" autoComplete="off" aria-label="Khóa truy cập" value={key} onChange={e=>setKey(e.target.value)} placeholder="Khóa riêng tư 64 ký tự" className="w-full"/><button className="primary" onClick={unlock} disabled={busy}>Giải mã và đối chiếu</button></div>}
 {revealed&&<p className="positive">Đã kiểm tra mã băm và giải mã hồ sơ gốc.</p>}
 {data&&<div className="flex items-center gap-3"><img src={qrDataUrl(verificationLink(data.tokenId))} alt="Mã QR xác thực" className="w-28 h-28"/><p className="muted">QR không chứa khóa riêng tư. Đối chiếu tên, khóa học và xếp loại; Token ID không tự xác thực nội dung một file PDF/PNG.</p></div>}</div>}
 </section>;
}
