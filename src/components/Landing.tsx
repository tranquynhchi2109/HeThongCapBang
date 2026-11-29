import React from 'react';
import './landing.css';

type Props={onConnect?:()=>void;busy?:boolean;error?:string};
type IconName='arrow'|'search'|'shield'|'document'|'wallet'|'check'|'external'|'ledger';
function Icon({name,size=20}:{name:IconName;size?:number}){
 const paths:Record<IconName,React.ReactNode>={
 arrow:<><path d="M4 12h15M13 6l6 6-6 6"/></>,
 search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
 shield:<><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></>,
 document:<><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6"/></>,
 wallet:<><rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 7V5l14-2v3M21 11h-6v4h6"/></>,
 check:<path d="m5 12 4 4L19 6"/>,
 external:<><path d="M13 4h7v7M20 4l-9 9M20 14v6H4V4h6"/></>,
 ledger:<><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>
 };
 return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
const roles=[
 {n:'01',title:'Đơn vị cấp phát',desc:'Cấp chứng chỉ cho từng sinh viên hoặc theo danh sách Excel. Theo dõi hồ sơ và thu hồi khi cần.',action:'Vào cổng quản trị',icon:'ledger' as const},
 {n:'02',title:'Người học',desc:'Tập hợp chứng chỉ trong một hồ sơ số. Tải PDF, PNG và chia sẻ mã xác thực với bên thứ ba.',action:'Mở hồ sơ của tôi',icon:'document' as const},
 {n:'03',title:'Đơn vị xác minh',desc:'Đối chiếu nội dung, chữ ký và tình trạng hiệu lực trực tiếp với bản ghi trên Ethereum.',action:'Tra cứu chứng chỉ',icon:'shield' as const}
];
const steps=[
 ['01','Cấp phát','Đơn vị cấp phát ký thông tin chứng chỉ và ghi giao dịch lên Sepolia.'],
 ['02','Sở hữu','Chứng chỉ được liên kết với địa chỉ ví người học; không thể chuyển nhượng.'],
 ['03','Xác minh','Bên tiếp nhận dùng Token ID hoặc QR để kiểm tra chữ ký và trạng thái.']
];
const faqs=[
 ['Có cần MetaMask để tra cứu không?','Không. Trang xác thực đọc dữ liệu công khai trên Ethereum Sepolia. Ví MetaMask chỉ cần khi đơn vị cấp phát ký giao dịch hoặc người học mở hồ sơ của mình.'],
 ['Tìm Token ID ở đâu?','Token ID là số định danh ghi trên chứng chỉ và trong hồ sơ của người học. Mã QR trên bản tải về cũng dẫn tới bản ghi tương ứng.'],
 ['Chứng chỉ đã thu hồi có còn tra cứu được không?','Trang tra cứu chỉ hiển thị chứng chỉ hợp lệ. Hồ sơ đã thu hồi không xuất hiện trong cổng công khai hoặc hồ sơ người học; quản trị vẫn theo dõi lịch sử. Dữ liệu đã ghi trên Blockchain vẫn công khai.'],
 ['Đây có phải cổng cấp văn bằng chính thức không?','Không. QNU Certificate là đồ án học phần Blockchain và Ứng dụng, chạy trên mạng thử nghiệm Sepolia. Chỉ nhập dữ liệu giả lập; không dùng để thay thế văn bằng pháp lý.']
];
export default function Landing({onConnect,busy=false,error}:Props){
 return <div className="landing" id="top">
 <a className="skip-link" href="#main-content">Bỏ qua điều hướng</a>
 <div className="ld-utility"><div className="ld-container"><span>Đồ án Blockchain và Ứng dụng</span><span className="ld-network"><i/> Mạng thử nghiệm Ethereum Sepolia</span></div></div>
 <header className="ld-header"><div className="ld-container ld-header-inner">
 <a className="ld-brand" href="/" aria-label="QNU Certificate - Trang chủ"><img src="/qnu.svg" alt="" width="42" height="42"/><span><b>QNU Certificate</b><small>Cổng chứng chỉ số</small></span></a>
 <nav aria-label="Điều hướng chính" className="ld-nav"><a href="#gioi-thieu">Tổng quan</a><a href="#quy-trinh">Quy trình</a><a href="#ho-tro">Hỗ trợ</a><a href="/?verify=">Xác thực</a></nav>
 <button className="ld-button ld-button-dark" onClick={onConnect} disabled={busy}><Icon name="wallet" size={17}/>{busy?'Đang kết nối…':'Kết nối ví'}</button>
 </div></header>
 <main id="main-content">
 {error&&<div className="ld-container"><p role="alert" className="ld-alert">{error}</p></div>}
 <section className="ld-intro" id="gioi-thieu"><div className="ld-container ld-intro-grid">
 <div className="ld-intro-copy">
 <p className="ld-kicker"><span/> HỆ THỐNG CHỨNG CHỈ BLOCKCHAIN</p>
 <h1>Chứng chỉ số.<br/> <em>Kiểm chứng minh bạch.</em></h1>
 <p className="ld-lead">Tra cứu và quản lý chứng chỉ học tập trên Ethereum. Kiểm tra thông tin cấp phát, chữ ký và trạng thái hiệu lực ngay trên một nền tảng.</p>
 <div className="ld-hero-actions"><a className="ld-button ld-button-dark" href="/?verify=">Tra cứu chứng chỉ <Icon name="arrow"/></a><a className="ld-text-link" href="#quy-trinh">Tìm hiểu quy trình <Icon name="arrow" size={18}/></a></div>
 <div className="ld-hero-note"><Icon name="check" size={18}/> Tra cứu công khai, không cần kết nối ví.</div>
 </div>
 <div className="ld-visual" aria-label="Minh họa cơ chế xác thực chứng chỉ số">
 <div className="ld-visual-top"><span>QNU / DIGITAL CREDENTIALS</span><span>01 — 03</span></div>
 <svg className="ld-network-art" aria-hidden="true" viewBox="0 0 480 400" fill="none"><defs><pattern id="ld-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" stroke="#a4bab5" strokeOpacity=".14"/></pattern></defs><rect width="480" height="400" fill="url(#ld-grid)"/><circle cx="244" cy="205" r="165" stroke="#c6d5cc" strokeOpacity=".18"/><circle cx="244" cy="205" r="126" stroke="#c6d5cc" strokeOpacity=".18" strokeDasharray="4 8"/><path d="M35 280H111L145 246M320 135l38-38h86M286 305l40 40h90M116 80h72l30 32" stroke="#9fbbb0" strokeOpacity=".65"/><g fill="#dcc397"><circle cx="35" cy="280" r="4"/><circle cx="444" cy="97" r="4"/><circle cx="416" cy="345" r="4"/><circle cx="116" cy="80" r="4"/></g></svg>
 <div className="ld-paper"><div className="ld-paper-top"><span className="ld-paper-mark"><Icon name="document" size={24}/></span><span>HỒ SƠ CHỨNG CHỈ<br/><small>MINH HỌA</small></span></div><div className="ld-paper-rule"/><p>Chứng nhận kết quả<br/>học tập</p><div className="ld-paper-lines"><i/><i/><i/></div><div className="ld-paper-bottom"><span><small>ĐỊNH DANH</small><b>Token ID</b></span><div className="ld-seal"><Icon name="shield" size={29}/></div></div></div>
 <div className="ld-verify-stamp"><div className="ld-stamp-icon"><Icon name="check" size={22}/></div><span><b>Kiểm chứng bản ghi</b><small>Chữ ký · Trạng thái · Chủ sở hữu</small></span></div>
 <div className="ld-visual-bottom"><span>ETHEREUM / SEPOLIA</span><span>MINH HỌA QUY TRÌNH</span></div>
 </div></div></section>
 <section className="ld-container ld-lookup-wrap" aria-labelledby="lookup-title"><div className="ld-lookup"><div className="ld-lookup-copy"><span className="ld-lookup-icon"><Icon name="search" size={27}/></span><div><h2 id="lookup-title">Xác thực nhanh</h2><p>Nhập Token ID được ghi trên chứng chỉ.</p></div></div><form action="/" method="get" className="ld-lookup-form"><label className="ld-sr-only" htmlFor="home-token">Token ID</label><input id="home-token" name="verify" type="text" inputMode="numeric" pattern="[0-9]+" required placeholder="Ví dụ: 1"/><button className="ld-button ld-button-dark" type="submit">Kiểm tra <Icon name="arrow" size={18}/></button></form></div></section>
 <section className="ld-container ld-section ld-services" aria-labelledby="services-title"><div className="ld-section-head"><div><p className="ld-kicker"><span/> DỊCH VỤ</p><h2 id="services-title">Dịch vụ chứng chỉ</h2></div><p>Quyền cấp phát được kiểm soát bởi Smart Contract. Việc tra cứu mở cho mọi người.</p></div><div className="ld-role-grid">{roles.map((r,i)=><article className="ld-role" key={r.n}><div className="ld-role-top"><Icon name={r.icon} size={28}/><span>{r.n}</span></div><h3>{r.title}</h3><p>{r.desc}</p>{i===2?<a href="/?verify=" className="ld-text-link">{r.action}<Icon name="arrow" size={18}/></a>:<button className="ld-text-link" onClick={onConnect} disabled={busy}>{r.action}<Icon name="arrow" size={18}/></button>}</article>)}</div></section>
 <section className="ld-process" id="quy-trinh"><div className="ld-container ld-section"><div className="ld-section-head"><div><p className="ld-kicker"><span/> CÁCH HOẠT ĐỘNG</p><h2>Quy trình xác thực</h2></div><p>Dữ liệu và trạng thái được đọc trực tiếp từ Smart Contract trên mạng thử nghiệm.</p></div><ol className="ld-step-grid">{steps.map(([n,title,desc])=><li key={n}><span className="ld-step-num">{n}</span><h3>{title}</h3><p>{desc}</p></li>)}</ol><div className="ld-process-note"><Icon name="shield" size={22}/><p><b>Minh bạch, không chuyển nhượng.</b> Khi thu hồi, lịch sử vẫn được giữ nguyên để đối chiếu.</p></div></div></section>
 <section id="ho-tro" className="ld-container ld-section ld-faq"><div><p className="ld-kicker"><span/> HỖ TRỢ</p><h2>Câu hỏi thường gặp.</h2><p>Những điều cần biết trước khi sử dụng hệ thống.</p><a className="ld-text-link" href="/?verify=">Đến trang xác thực <Icon name="arrow" size={18}/></a></div><div className="ld-faq-list">{faqs.map(([q,a])=><details key={q}><summary>{q}<span aria-hidden="true"/></summary><p>{a}</p></details>)}</div></section>
 </main>
 <footer className="ld-footer"><div className="ld-container"><div className="ld-footer-grid"><div><a className="ld-brand" href="/"><img src="/qnu.svg" alt="" width="42" height="42"/><span><b>QNU Certificate</b><small>Cổng chứng chỉ số</small></span></a><p>Đồ án học phần Blockchain và Ứng dụng.<br/>Không phải dịch vụ cấp văn bằng chính thức.</p></div><div><h2>Khám phá</h2><a href="#gioi-thieu">Tổng quan</a><a href="#quy-trinh">Quy trình</a><a href="/?verify=">Xác thực chứng chỉ</a></div><div><h2>Tài nguyên</h2><a href="#ho-tro">Câu hỏi thường gặp</a><a href="https://github.com/tranquynhchi2109/HeThongCapBang" rel="noopener noreferrer" target="_blank">Mã nguồn <Icon name="external" size={14}/></a><a href="https://sepolia.etherscan.io/" rel="noopener noreferrer" target="_blank">Sepolia Explorer <Icon name="external" size={14}/></a></div></div><div className="ld-footer-bottom"><span>QNU Certificate · Dự án học tập</span><span>Chỉ sử dụng dữ liệu giả lập.</span><a href="#top">Về đầu trang ↑</a></div></div></footer>
 </div>;
}
