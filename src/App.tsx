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
 useEffect(()=>{if(!account||admin)return;let cancelled=false;const update=()=>import('./service/ethereum').then(api=>api.fetchUserNotifications(account)).then(n=>{if(!cancelled)setUnread(n.filter(x=>!x.read).length)}).catch(()=>{});void update();const t=setInterval(update,60000);return()=>{cancelled=true;clearInterval(t)}},[account,admin,showNotifications]);
 const goHome=()=>{if(location.search||location.hash)history.replaceState(null,'',location.pathname);setView(account?'workspace':'home');};
 const goVerify=()=>{if(location.search||location.hash)history.replaceState(null,'',location.pathname);setView('verify');};
 useEffect(()=>{
   const title=view==='verify'?'Xác thực chứng chỉ | QNU Certificate':view==='workspace'?'Hồ sơ chứng chỉ | QNU Certificate':'QNU Certificate – Cấp phát và xác thực chứng chỉ số';
   document.title=title;
 },[view]);
 if(view==='home'&&!account)return <Landing onConnect={login} busy={busy} error={error}/>;
 const tabs:[Tab,string][]=[['dashboard','Tổng quan'],['mint','Cấp chứng chỉ'],['batch','Cấp hàng loạt'],['manage','Quản lý'],['history','Lịch sử']];
 return <div className="min-h-screen flex flex-col"><header className="topbar"><div className="shell min-h-16 flex flex-wrap items-center justify-between gap-2"><button className="brand" onClick={goHome}><span className="brand-mark">QNU</span><span>QNU Certificate</span></button><nav aria-label="Điều hướng" className="flex flex-wrap items-center gap-1"><button className={'navlink '+(view==='verify'?'active':'')} onClick={goVerify}>Xác thực</button>{account?<><button className={'navlink '+(view==='workspace'?'active':'')} onClick={goHome}>{admin?'Quản trị':'Hồ sơ của tôi'}</button>{!admin&&<button className="navlink" onClick={()=>setShowNotifications(true)}>Thông báo{unread?' ('+unread+')':''}</button>}<span className="text-xs text-slate-300 font-mono">{account.slice(0,6)}…{account.slice(-4)}</span><button className="navlink" onClick={reset}>Đăng xuất</button></>:<button className="navlink active" disabled={busy} onClick={login}>{busy?'Đang kết nối…':'Kết nối ví'}</button>}</nav></div></header>
 {account&&admin&&view==='workspace'&&<div className="tabbar"><div className="shell flex gap-2">{tabs.map(([id,label])=><button key={id} className={'tab '+(tab===id?'active':'')} onClick={()=>setTab(id)}>{label}</button>)}</div></div>}
 <main className="shell w-full flex-1 py-8">{error&&<p className="notice mb-4" role="alert">{error}</p>}
 <Suspense fallback={<p className="panel" role="status">Đang tải…</p>}>{view==='verify'?<PublicVerify/>:admin?<AdminDashboard activeTab={tab} onChangeTab={setTab}/>:<UserPortfolio key={account} account={account}/>}</Suspense>
 </main><footer><div className="shell flex flex-wrap justify-between gap-2"><span>QNU Certificate • Đồ án Blockchain và Ứng dụng</span><span>Ethereum Sepolia • Không sử dụng dữ liệu thật trong demo</span></div></footer>
 {showNotifications&&account&&!admin&&<Suspense fallback={null}><Notifications account={account} onRead={()=>setUnread(0)} onClose={()=>setShowNotifications(false)}/></Suspense>}</div>;
}
