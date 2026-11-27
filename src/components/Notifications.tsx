import React,{useState,useEffect} from 'react';
import {fetchUserNotifications,markNotificationsRead} from '../service/ethereum';
import type {Notification} from '../types';
export default function Notifications({account,onClose}:{account:string;onClose:()=>void}){
 const [rows,setRows]=useState<Notification[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=async()=>{setLoading(true);setError('');try{setRows(await fetchUserNotifications(account));}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setLoading(false)}};
 useEffect(()=>{void load()},[account]);
 return <div className="modal-backdrop"><section className="panel modal space-y-4" role="dialog" aria-modal="true" aria-label="Thông báo"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Thông báo</h2><button className="secondary" onClick={onClose}>Đóng</button></div><div className="flex gap-2"><button className="secondary" onClick={load} disabled={loading}>Làm mới</button><button className="secondary" disabled={!rows.length||loading} onClick={()=>{markNotificationsRead(account,rows.map(r=>r.id));setRows(r=>r.map(x=>({...x,read:true})))}}>Đánh dấu đã đọc</button></div>{error&&<p className="notice">{error}</p>}{loading?<p>Đang tải…</p>:rows.length?rows.map(n=><article className={'p-3 border border-slate-200 rounded-xl '+(n.read?'':'bg-blue-50')} key={n.id}><p className="font-medium">{n.message}</p><small className="muted">{new Date(n.timestamp*1000).toLocaleString('vi-VN')}{!n.read?' • Chưa đọc':''}</small></article>):<p className="muted">Chưa có thông báo.</p>}</section></div>;
}
