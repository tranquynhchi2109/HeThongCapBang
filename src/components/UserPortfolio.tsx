import Modal from './Modal';
import CertificateCard from './CertificateCard';
import React,{useEffect,useState,useRef,useCallback} from 'react';
import {fetchMyCertificates,verifyCertificateOnChain} from '../service/ethereum';
import type {CertificateData} from '../types';
import {isLegacyRecord,verificationLink} from '../service/verification';
import {exportCertificate,qrDataUrl} from '../service/documents';
export default function UserPortfolio({account}:{account:string}){
 const [rows,setRows]=useState<CertificateData[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[selected,setSelected]=useState<CertificateData>(),[busy,setBusy]=useState(false),[query,setQuery]=useState('');
 const generation=useRef(0);
 const load=useCallback(async(quiet=false)=>{
  const request=++generation.current;
  if(!quiet){setLoading(true);setError('');setSelected(undefined)}
  try{const records=(await fetchMyCertificates(account)).filter(r=>r.status==='active');if(request!==generation.current)return;setRows(records);setSelected(old=>old?records.find(r=>r.tokenId===old.tokenId):undefined)}
  catch{if(request===generation.current){setRows([]);setSelected(undefined);setError('Không tải được hồ sơ. Vui lòng thử lại.')}}
  finally{if(request===generation.current)setLoading(false)}
 },[account]);
 useEffect(()=>{setRows([]);setSelected(undefined);void load();const refresh=()=>void load(true);const timer=window.setInterval(refresh,15000);window.addEventListener('focus',refresh);return()=>{generation.current++;clearInterval(timer);window.removeEventListener('focus',refresh)}},[load]);
 const unavailable=(id:number)=>{setRows(old=>old.filter(r=>r.tokenId!==id));setSelected(undefined);setError('Không tìm thấy chứng chỉ')};
 const open=async(c:CertificateData)=>{setBusy(true);setError('');try{const checked=await verifyCertificateOnChain(c.tokenId);if(checked.status!=='valid'){unavailable(c.tokenId);return}setSelected(checked.data)}catch{setSelected(undefined);setError('Không thể xác thực lúc này')}finally{setBusy(false)}};
 const close=()=>{if(!busy){setSelected(undefined);setError('')}};
 const download=async(format:'png'|'pdf')=>{if(!selected)return;const id=selected.tokenId;setBusy(true);setError('');try{const checked=await verifyCertificateOnChain(id);if(checked.status!=='valid'){unavailable(id);return}if(isLegacyRecord(checked.data))throw Error('Hồ sơ phiên bản cũ không hỗ trợ xuất tài liệu');await exportCertificate(checked.data,format)}catch(e){setSelected(undefined);setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}};
 const share=async()=>{if(!selected)return;const id=selected.tokenId;setBusy(true);setError('');try{const checked=await verifyCertificateOnChain(id);if(checked.status!=='valid'){unavailable(id);return}await navigator.clipboard.writeText(verificationLink(id));setError('Đã sao chép liên kết')}catch{setSelected(undefined);setError('Không thể sao chép hoặc xác thực lúc này')}finally{setBusy(false)}};
 const filtered=rows.filter(r=>r.status==='active'&&('#'+r.tokenId+' '+r.studentName+' '+r.courseName).toLowerCase().includes(query.toLowerCase()));
 return <section className="space-y-5"><div className="page-heading"><div><div className="eyebrow">Hồ sơ học tập</div><h2 className="text-3xl font-bold">Chứng chỉ của tôi</h2><p className="muted break-all">Ví sở hữu: {account}</p></div><button className="secondary self-start" onClick={()=>void load()} disabled={loading||busy}>Làm mới</button></div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><div className="metric"><span className="muted">Tổng chứng chỉ</span><b>{loading?'—':rows.length}</b></div><div className="metric"><span className="muted">Đang hiệu lực</span><b>{loading?'—':rows.length}</b></div></div><div className="panel filter-bar"><input aria-label="Tìm ID hoặc khóa học" placeholder="Tìm ID hoặc khóa học" value={query} onChange={e=>setQuery(e.target.value)} className="flex-1"/></div>
 {!selected&&error&&<p className="notice" role="alert">{error}</p>}{loading?<p className="panel">Đang tải hồ sơ…</p>:!filtered.length?<p className="panel empty-state">Không có chứng chỉ phù hợp.</p>:<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{filtered.map(c=><button key={c.tokenId} disabled={busy} className="credential-button text-left" onClick={()=>void open(c)}><CertificateCard cert={c}/></button>)}</div>}
 {selected&&selected.status==='active'&&<Modal title="Chi tiết chứng chỉ" onClose={close}><div className="flex justify-between gap-2"><h3 className="text-xl font-bold">Chứng chỉ #{selected.tokenId}</h3><button className="secondary" disabled={busy} onClick={close}>Đóng</button></div>
 <CertificateCard cert={selected} size="large"/>
 <div className="flex flex-wrap gap-3 items-center"><img src={qrDataUrl(verificationLink(selected.tokenId))} alt="QR xác thực công khai" className="w-28 h-28"/><div className="space-y-2"><button className="secondary" disabled={busy} onClick={()=>void share()}>Sao chép link xác thực</button></div></div>
 {!isLegacyRecord(selected)&&<div className="flex gap-2"><button className="primary" disabled={busy} onClick={()=>void download('pdf')}>Tải PDF</button><button className="secondary" disabled={busy} onClick={()=>void download('png')}>Tải PNG</button></div>}
 {error&&<p role="status" className="notice">{error}</p>}</Modal>}
 </section>;
}
