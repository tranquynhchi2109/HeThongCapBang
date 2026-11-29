import React,{useState,useEffect,useRef} from 'react';

import {lazy,Suspense} from 'react';
import Landing from './components/Landing';
const AdminDashboard=lazy(()=>import('./components/AdminDashboard'));
const UserPortfolio=lazy(()=>import('./components/UserPortfolio'));
const PublicVerify=lazy(()=>import('./components/PublicVerify'));
const Notifications=lazy(()=>import('./components/Notifications'));
type Tab='dashboard'|'mint'|'manage'|'batch'|'history';
export default function App(){
 const [account,setAccount]=useState(''),[admin,setAdmin]=useState(false),[view,setView]=useState<'home'|'verify'|'workspace'>(()=>new URLSearchParams(location.search).has('verify')?'verify':'home'),[tab,setTab]=useState<Tab>('dashboard'),[showNotifications,setShowNotifications]=useState(false),[unread,setUnread]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const epoch=useRef(0), connecting=useRef(false);
 const reset=()=>{epoch.current++;connecting.current=false;setAccount('');setAdmin(false);setTab('dashboard');setShowNotifications(false);setUnread(0);setView('home');setBusy(false);setError('');};
 useEffect(()=>{const eth=window.ethereum;if(!eth?.on)return;const changed=()=>{reset();setError('Ví hoặc mạng đã thay đổi. Vui lòng kết nối lại.')};const accountChanged=()=>{if(!connecting.current)changed()};eth.on('accountsChanged',accountChanged);eth.on('chainChanged',changed);return()=>{eth.removeListener('accountsChanged',accountChanged);eth.removeListener('chainChanged',changed)};},[]);
 const login=async()=>{if(connecting.current)return;connecting.current=true;setBusy(true);setError('');const request=++epoch.current;try{const {connectWallet,getContractOwner}=await import('./service/ethereum');const a=await connectWallet();const owner=await getContractOwner();if(epoch.current!==request)return;const current=await window.ethereum.request({method:'eth_accounts'});if(epoch.current!==request)return;if(!current[0]||current[0].toLowerCase()!==a.toLowerCase())throw Error('Tài khoản ví đã thay đổi');setAccount(a);setAdmin(a.toLowerCase()===owner.toLowerCase());setView('workspace');}catch(e){if(epoch.current===request)setError(e instanceof Error?e.message:String(e));}finally{if(epoch.current===request){connecting.current=false;setBusy(false);}}};
 useEffect(()=>{if(!account||admin)return;let cancelled=false;const update=()=>import('./service/ethereum').then(api=>api.fetchUserNotifications(account)).then(n=>{if(!cancelled)setUnread(n.filter(x=>!x.read).length)}).catch(()=>{if(!cancelled)setUnread(0)});void update();const t=setInterval(update,15000);window.addEventListener('focus',update);return()=>{cancelled=true;clearInterval(t);window.removeEventListener('focus',update)}},[account,admin,showNotifications]);
 const goHome=()=>{if(location.search||location.hash)history.replaceState(null,'',location.pathname);setView(account?'workspace':'home');};
 const goVerify=()=>{if(location.search||location.hash)history.replaceState(null,'',location.pathname);setView('verify');};
 useEffect(()=>{
   const title=view==='verify'?'Xác thực chứng chỉ | QNU Certificate':view==='workspace'?'Hồ sơ chứng chỉ | QNU Certificate':'QNU Certificate – Cấp phát và xác thực chứng chỉ số';
   document.title=title;
 },[view]);
 if(view==='home'&&!account)return <Landing onConnect={login} busy={busy} error={error}/>;
 const tabs:[Tab,string][]=[['dashboard','Tổng quan'],['mint','Cấp chứng chỉ'],['batch','Cấp hàng loạt'],['manage','Quản lý'],['history','Lịch sử']];
 const activeLabel=tabs.find(([id])=>id===tab)?.[1]||'Tổng quan';
 return <div className="workspace"><header className="topbar"><div className="shell flex flex-wrap items-center justify-between gap-3"><button className="brand" onClick={goHome}><img src="/qnu.svg" alt="" width="40" height="40"/><span>QNU Certificate<small>Cổng chứng chỉ số</small></span></button><nav aria-label="Điều hướng" className="flex flex-wrap items-center gap-1"><button className={'navlink '+(view==='verify'?'active':'')} onClick={goVerify}>Xác thực</button>{account?<><button className={'navlink '+(view==='workspace'?'active':'')} onClick={goHome}>{admin?'Quản trị':'Hồ sơ của tôi'}</button>{!admin&&<button className="navlink" onClick={()=>setShowNotifications(true)}>Thông báo{unread?' ('+unread+')':''}</button>}<span className="wallet-label" title={account}>{account.slice(0,6)}…{account.slice(-4)}</span><button className="navlink" onClick={reset}>Đăng xuất</button></>:<button className="primary" disabled={busy} onClick={login}>{busy?'Đang kết nối…':'Kết nối ví'}</button>}</nav></div></header>
 <div className="workspace-body">
 {account&&admin&&view==='workspace'&&<aside className="workspace-sidebar"><p className="sidebar-label">KHÔNG GIAN QUẢN TRỊ</p><nav aria-label="Quản trị chứng chỉ">{tabs.map(([id,label],index)=><button key={id} aria-current={tab===id?'page':undefined} className={'tab '+(tab===id?'active':'')} onClick={()=>setTab(id)}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{index===0?<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>:index===1?<path d="M5 3h14v18H5zM8 12h8M12 8v8"/>:index===2?<path d="M5 4h14v16H5zM5 9h14M5 14h14M10 4v16"/>:index===3?<path d="M4 5h16v14H4zM8 9h8M8 13h6"/>:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></>}</svg>{label}</button>)}</nav><div className="sidebar-foot">Ethereum Sepolia<br/>Môi trường thử nghiệm</div></aside>}
 <main className={'workspace-main '+(view==='verify'?'public':'')}><div className="workspace-crumb"><button onClick={goHome}>QNU Certificate</button><span aria-hidden="true">/</span><strong>{view==='verify'?'Xác thực':admin?activeLabel:'Hồ sơ của tôi'}</strong></div>{error&&<p className="notice mb-4" role="alert">{error}</p>}
 <Suspense fallback={<p className="panel" role="status">Đang tải…</p>}>{view==='verify'?<PublicVerify/>:admin?<AdminDashboard activeTab={tab} onChangeTab={setTab}/>:<UserPortfolio key={account} account={account}/>}</Suspense>
 </main></div><footer><div className="shell flex flex-wrap justify-between gap-2"><span>QNU Certificate · Đồ án Blockchain và Ứng dụng</span><span>Sepolia · Chỉ sử dụng dữ liệu giả lập</span></div></footer>
 {showNotifications&&account&&!admin&&<Suspense fallback={null}><Notifications account={account} onRead={()=>setUnread(0)} onClose={()=>setShowNotifications(false)}/></Suspense>}</div>;
}
