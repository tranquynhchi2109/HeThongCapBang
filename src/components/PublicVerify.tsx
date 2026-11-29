import React,{useState,useEffect,useRef} from 'react';
import {verifyCertificateOnChain} from '../service/ethereum';
import {CONTRACT_ADDRESS,CHAIN_ID} from '../constrait';
import type {CertificateData} from '../types';
import {isLegacyRecord,verificationLink} from '../service/verification';
import {qrDataUrl} from '../service/documents';
import CertificateCard from './CertificateCard';
export default function PublicVerify(){
 const [id,setId]=useState(new URLSearchParams(location.search).get('verify')||''),[status,setStatus]=useState('idle'),[data,setData]=useState<CertificateData>(),[message,setMessage]=useState('');
 const request=useRef(0);
 const verify=async(value:string,link?:URLSearchParams)=>{
  const current=++request.current;setData(undefined);setMessage('');setStatus('loading');
  try{
   if(link&&((link.has('contract')&&link.get('contract')?.toLowerCase()!==CONTRACT_ADDRESS.toLowerCase())||(link.has('chain')&&link.get('chain')!==String(CHAIN_ID))))throw Error('Liên kết thuộc contract hoặc mạng khác');
   if(!/^\d+$/.test(value))throw Error('Token ID không hợp lệ');
   const result=await verifyCertificateOnChain(Number(value));
   if(current!==request.current)return;
   setStatus(result.status);if(result.status==='valid')setData(result.data);
  }catch(e){if(current===request.current){setStatus('error');setMessage(e instanceof Error?e.message:String(e));}}
 };
 useEffect(()=>{
  const openLink=()=>{const link=new URLSearchParams(location.search);if(location.hash)history.replaceState(null,'',location.pathname+location.search);const v=link.get('verify');if(v){setId(v);void verify(v,link);}};
  openLink();window.addEventListener('popstate',openLink);window.addEventListener('hashchange',openLink);
  return()=>{request.current++;window.removeEventListener('popstate',openLink);window.removeEventListener('hashchange',openLink);};
 },[]);
 useEffect(()=>{
  if(status!=='valid'||!data)return;
  let stopped=false,checking=false;
  const refresh=async()=>{
   if(stopped||checking)return;checking=true;
   try{const next=await verifyCertificateOnChain(data.tokenId);if(!stopped&&next.status!=='valid'){setData(undefined);setMessage('');setStatus(next.status)}}
   catch{if(!stopped){setData(undefined);setMessage('');setStatus('error')}}
   finally{checking=false}
  };
  const timer=window.setInterval(refresh,15000);window.addEventListener('focus',refresh);
  return()=>{stopped=true;clearInterval(timer);window.removeEventListener('focus',refresh)};
 },[status,data]);
 const labels:Record<string,string>={valid:'Bản ghi chứng chỉ hợp lệ',missing:'Không tìm thấy chứng chỉ',invalid:'Chữ ký không hợp lệ',error:'Không thể xác thực lúc này'};
 return <section className="max-w-3xl mx-auto space-y-5"><header className="verify-intro"><div className="eyebrow">Tra cứu công khai</div><h1 >Xác thực chứng chỉ</h1><p className="muted mt-3">Kiểm tra chữ ký, trạng thái và hồ sơ đã cấp. Không cần MetaMask.</p></header>
 <form className="panel verify-form" onSubmit={e=>{e.preventDefault();void verify(id,new URLSearchParams(location.search))}}><label className="field">Token ID<input aria-label="Token ID" value={id} required pattern="[0-9]+" inputMode="numeric" onChange={e=>{if(location.search||location.hash)history.replaceState(null,'',location.pathname);request.current++;setId(e.target.value);setStatus('idle');setData(undefined);setMessage('')}} className="flex-1" disabled={status==='loading'} placeholder="Nhập Token ID"/></label><button className="primary" disabled={status==='loading'}>{status==='loading'?'Đang kiểm tra…':'Xác thực'}</button></form>
 {labels[status]&&<div className="panel space-y-4" role="status"><h2 className={status==='valid'?'positive':'notice'}>{labels[status]}</h2>{message&&<p className="notice break-words">{message}</p>}{status==='valid'&&data&&<CertificateCard cert={data} size="large"/>}
 {status==='valid'&&data&&isLegacyRecord(data)&&<p className="notice">Chỉ xác thực được trạng thái và chữ ký của bản ghi cũ; nội dung gốc không được truy xuất trong phiên bản này.</p>}
 {status==='valid'&&data&&<div className="flex items-center gap-3"><img src={qrDataUrl(verificationLink(data.tokenId))} alt="Mã QR xác thực" className="w-28 h-28"/><p className="muted">Đối chiếu tên, khóa học và xếp loại với bản ghi. Token ID không tự xác thực nội dung một file PDF/PNG.</p></div>}</div>}
 <aside className="verify-help"><b>Hướng dẫn tra cứu</b><p>Token ID được ghi trên chứng chỉ. Mã QR cũng dẫn tới bản ghi tương ứng. Không cần kết nối ví; chỉ dùng dữ liệu giả lập trên Sepolia.</p></aside></section>;
}
