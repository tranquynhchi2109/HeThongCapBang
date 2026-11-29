import React,{useEffect,useState} from 'react';
import type {TransactionHistory as TxHistory} from '../types';
import {fetchTransactionHistory} from '../service/ethereum';
export default function TransactionHistory(){
 const [history,setHistory]=useState<TxHistory[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[filter,setFilter]=useState<'all'|'mint'|'burn'|'transfer'>('all');
 const loadHistory=async()=>{setLoading(true);setError('');try{setHistory(await fetchTransactionHistory())}catch{setError('Không tải được lịch sử từ Blockchain.')}finally{setLoading(false)}};
 useEffect(()=>{void loadHistory()},[]);
 const labels={all:'Tất cả',mint:'Cấp mới',burn:'Thu hồi',transfer:'Chuyển nhượng'};
 const records=filter==='all'?history:history.filter(tx=>tx.type===filter);
 const short=(a:string)=>a==='0x0000000000000000000000000000000000000000'?'Hệ thống':a.slice(0,6)+'…'+a.slice(-4);
 return <section className="space-y-5"><header className="page-heading"><div><p className="eyebrow">Nhật ký Blockchain</p><h2>Lịch sử giao dịch</h2><p className="muted">Theo dõi các sự kiện cấp phát và thu hồi đã ghi nhận.</p></div><button className="secondary" disabled={loading} onClick={loadHistory}>Làm mới</button></header>
 <div className="panel space-y-3"><div className="history-filters" aria-label="Loại giao dịch">{(['all','mint','burn','transfer'] as const).map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{labels[f]}</button>)}</div>
 {loading?<p className="empty-state" role="status">Đang tải lịch sử từ Blockchain...</p>:error?<div className="space-y-3"><p className="notice" role="alert">{error}</p><button className="secondary" onClick={loadHistory}>Thử lại</button></div>:records.length===0?<p className="empty-state">Không có giao dịch nào.</p>:<div>{records.map((tx,i)=><article className="history-entry" key={tx.txHash+'-'+i}><div className="space-y-2"><div className="flex flex-wrap items-center gap-2"><span className={'status-chip '+(tx.type==='burn'?'status-revoked':'status-active')}>{labels[tx.type]||tx.type}</span><b>Token #{tx.tokenId}</b></div>{tx.studentName&&<p>{tx.studentName} - {tx.courseName}</p>}<p className="muted" title={tx.type==='burn'?tx.from:tx.to}>{tx.type==='mint'?'Cấp cho: '+short(tx.to):tx.type==='burn'?'Thu hồi từ: '+short(tx.from):short(tx.from)+' → '+short(tx.to)}</p></div><div><p className="muted">{new Date(tx.timestamp*1000).toLocaleString('vi-VN')}</p><a className="text-sm font-semibold underline underline-offset-4" href={'https://sepolia.etherscan.io/tx/'+tx.txHash} target="_blank" rel="noopener noreferrer">Xem trên Etherscan</a></div></article>)}</div>}</div></section>;
}
