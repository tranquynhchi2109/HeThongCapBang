import Modal from './Modal';
import React,{useState,useEffect,useRef,useCallback} from 'react';
import {fetchUserNotifications,markNotificationsRead} from '../service/ethereum';
import type {Notification} from '../types';
export default function Notifications({account,onClose,onRead}:{account:string;onClose:()=>void;onRead:()=>void}){
 const [rows,setRows]=useState<Notification[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const generation=useRef(0);
 const load=useCallback(async(quiet=false)=>{const request=++generation.current;if(!quiet)setLoading(true);setError('');try{const next=await fetchUserNotifications(account);if(request===generation.current)setRows(next)}catch{if(request===generation.current){setRows([]);setError('Không tải được thông báo.')}}finally{if(request===generation.current)setLoading(false)}},[account]);
 useEffect(()=>{void load();const refresh=()=>void load(true);const timer=window.setInterval(refresh,15000);window.addEventListener('focus',refresh);return()=>{generation.current++;clearInterval(timer);window.removeEventListener('focus',refresh)}},[load]);
 return <Modal title="Thông báo" onClose={onClose}><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Thông báo</h2><button className="secondary" onClick={onClose}>Đóng</button></div><div className="flex gap-2"><button className="secondary" onClick={()=>void load()} disabled={loading}>Làm mới</button><button className="secondary" disabled={!rows.length||loading} onClick={()=>{markNotificationsRead(account,rows.map(r=>r.id));setRows(r=>r.map(x=>({...x,read:true})));onRead()}}>Đánh dấu đã đọc</button></div>{error&&<p className="notice">{error}</p>}{loading?<p>Đang tải…</p>:rows.length?rows.map(n=><article className={'notification-entry '+(n.read?'':'unread')} key={n.id}><p className="font-medium">{n.message}</p><small className="muted">{new Date(n.timestamp*1000).toLocaleString('vi-VN')}{!n.read?' • Chưa đọc':''}</small></article>):<p className="empty-state">Chưa có thông báo.</p>}</Modal>;
}
