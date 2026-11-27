import Modal from './Modal';
import React,{useEffect,useState} from 'react';
import { fetchMyCertificates,verifyCertificateOnChain } from '../service/ethereum';
import type {CertificateData} from '../types';
import {isPrivate,revealCertificate,verificationLink} from '../service/privateCertificate';
import {exportCertificate,qrDataUrl} from '../service/documents';
import CertificateCard from './CertificateCard';
export default function UserPortfolio({account}:{account:string}){
 const [rows,setRows]=useState<CertificateData[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[selected,setSelected]=useState<CertificateData>(),[revealed,setRevealed]=useState<CertificateData>(),[key,setKey]=useState(''),[busy,setBusy]=useState(false),[query,setQuery]=useState(''),[filter,setFilter]=useState('all');
 const load=async()=>{setLoading(true);setError('');try{setRows(await fetchMyCertificates(account));}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setLoading(false);}};
 useEffect(()=>{setRows([]);setSelected(undefined);setRevealed(undefined);setKey('');let cancelled=false;setLoading(true);fetchMyCertificates(account).then(r=>{if(!cancelled)setRows(r)}).catch(e=>{if(!cancelled)setError(String(e))}).finally(()=>{if(!cancelled)setLoading(false)});return()=>{cancelled=true}},[account]);
 const open=(c:CertificateData)=>{setSelected(c);setRevealed(undefined);setKey('');setError('');};
 const close=()=>{if(!busy){setSelected(undefined);setRevealed(undefined);setKey('');setError('');}};
 const unlock=async()=>{if(!selected)return;setBusy(true);setError('');try{setRevealed(await revealCertificate(selected,key.trim()));}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const download=async(format:'png'|'pdf')=>{if(!selected)return;setBusy(true);setError('');try{const checked=await verifyCertificateOnChain(selected.tokenId);if(checked.status!=='valid'||!checked.data)throw Error('Chứng chỉ không còn hợp lệ');const cert=isPrivate(checked.data)?await revealCertificate(checked.data,key.trim()):checked.data;await exportCertificate(cert,format);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const share=async(secret=false)=>{if(!selected)return;try{await navigator.clipboard.writeText(verificationLink(selected.tokenId,secret?key.trim():undefined));setError('Đã sao chép liên kết');}catch{setError('Không sao chép được, thử dùng liên kết QR.');}};
 const filtered=rows.filter(r=>(filter==='all'||r.status===filter)&&('#'+r.tokenId+' '+r.studentName+' '+r.courseName).toLowerCase().includes(query.toLowerCase()));
 return <section className="space-y-5"><div className="flex flex-wrap justify-between gap-3"><div><div className="eyebrow">Hồ sơ học tập</div><h2 className="text-3xl font-bold">Chứng chỉ của tôi</h2><p className="muted break-all">{account}</p></div><button className="secondary self-start" onClick={load} disabled={loading}>Làm mới</button></div>
 <div className="panel flex flex-wrap gap-3"><input aria-label="Tìm ID hoặc khóa học" placeholder="Tìm ID hoặc khóa học" value={query} onChange={e=>setQuery(e.target.value)} className="flex-1"/><select aria-label="Trạng thái chứng chỉ" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tất cả</option><option value="active">Đang hiệu lực</option><option value="revoked">Đã thu hồi</option></select></div>
 {!selected&&error&&<p className="notice" role="alert">{error}</p>}{loading?<p className="panel">Đang tải hồ sơ…</p>:!filtered.length?<p className="panel muted">Không có chứng chỉ phù hợp.</p>:<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{filtered.map(c=><button key={c.tokenId} className="text-left" onClick={()=>open(c)}><CertificateCard cert={c}/></button>)}</div>}
 {selected&&<Modal title="Chi tiết chứng chỉ" onClose={close}><div className="flex justify-between gap-2"><h3 className="text-xl font-bold">Chứng chỉ #{selected.tokenId}</h3><button className="secondary" disabled={busy} onClick={close}>Đóng</button></div>
 <CertificateCard cert={revealed||selected} size="large"/>{isPrivate(selected)&&!revealed&&<div className="space-y-2"><p className="muted">Nhập khóa từ liên kết riêng tư do nhà trường cung cấp (64 ký tự hex).</p><input type="password" autoComplete="off" aria-label="Khóa truy cập" value={key} onChange={e=>setKey(e.target.value)} className="w-full"/><button className="primary" onClick={unlock} disabled={busy||selected.status==='revoked'}>Mở hồ sơ</button></div>}
 <div className="flex flex-wrap gap-3 items-center"><img src={qrDataUrl(verificationLink(selected.tokenId))} alt="QR xác thực công khai" className="w-28 h-28"/><div className="space-y-2"><button className="secondary" onClick={()=>share()}>Sao chép link xác thực</button>{revealed&&<button className="secondary block" onClick={()=>{if(confirm('Ai có liên kết này đều đọc được hồ sơ. Chỉ gửi riêng cho người nhận.'))share(true)}}>Sao chép link kèm khóa</button>}</div></div>
 {selected.status==='active'&&(!isPrivate(selected)||revealed)&&<div className="flex gap-2"><button className="primary" disabled={busy} onClick={()=>download('pdf')}>Tải PDF</button><button className="secondary" disabled={busy} onClick={()=>download('png')}>Tải PNG</button></div>}
 {error&&<p role="status" className="notice">{error}</p>}</Modal>}
 </section>;
}
