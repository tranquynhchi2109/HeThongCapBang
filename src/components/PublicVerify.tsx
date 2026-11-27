import React, { useState } from 'react';
import { verifyCertificateOnChain } from '../service/ethereum';
import type { CertificateData } from '../types';
import CertificateCard from './CertificateCard';

export default function PublicVerify() {
 const [id,setId]=useState(new URLSearchParams(window.location.search).get('verify') || '');
 const [status,setStatus]=useState('idle');
 const [data,setData]=useState<CertificateData>();
 const [message,setMessage]=useState('');
 const verify=async(e:React.FormEvent)=>{
   e.preventDefault();setData(undefined);setMessage('');setStatus('loading');
   try {
     const result=await verifyCertificateOnChain(Number(id));
     setStatus(result.status);
     if ('data' in result) setData(result.data);
     if ('reason' in result) setMessage(result.reason || '');
   } catch(e) {setStatus('error');setMessage(e instanceof Error?e.message:String(e));}
 };
 const labels:Record<string,string>={valid:'Chứng chỉ hợp lệ',revoked:'Chứng chỉ đã bị thu hồi',missing:'Không tìm thấy chứng chỉ',invalid:'Chữ ký không hợp lệ',error:'Không thể xác thực lúc này'};
 return <section className="max-w-3xl mx-auto space-y-6">
   <header className="text-center"><h1 className="text-3xl font-bold text-blue-900">Xác thực chứng chỉ QNU</h1><p className="text-gray-600 mt-2">Tra cứu trực tiếp trên Sepolia, không cần ví MetaMask.</p></header>
   <form onSubmit={verify} className="flex flex-wrap gap-3 bg-white p-6 rounded-xl shadow">
   <input aria-label="Token ID" type="text" inputMode="numeric" pattern="[0-9]+" required value={id} onChange={e=>{setId(e.target.value);setStatus('idle');setData(undefined);setMessage('')}} disabled={status==='loading'} placeholder="Nhập Token ID" className="flex-1 border rounded p-3"/>
   <button disabled={status==='loading'} className="bg-blue-700 text-white px-5 py-3 rounded font-semibold">{status==='loading'?'Đang kiểm tra...':'Xác thực'}</button></form>
   {labels[status] && <div role="status" className="bg-white border rounded-xl p-6 space-y-4">
      <h2 className={status==='valid'?'text-green-700 font-bold text-xl':'text-red-700 font-bold text-xl'}>{labels[status]}</h2>
      {message && <p className="break-words">{message}</p>}
      {data && <CertificateCard cert={data} size="large"/>}
      {status==='valid' && <p className="text-gray-600 text-sm">Đối chiếu tên, khóa học và xếp loại với tài liệu được cung cấp. Token ID không xác minh một file PNG/PDF tự nó.</p>}
   </div>}
 </section>;
}
