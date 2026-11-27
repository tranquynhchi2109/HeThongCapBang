import React,{useId,useState} from 'react';
import { mintSignedCertificate } from '../service/ethereum';
import { issuePrivate } from '../service/privateCertificate';
const initial={receiver:'',tokenId:'',studentName:'',courseName:'',grade:''};
export default function AdminMint(){
 const [form,setForm]=useState(initial),[privateMode,setPrivate]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(''),[access,setAccess]=useState('');
 const gradeId=useId();
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError('');setSuccess('');setAccess('');
 try{const id=Number(form.tokenId);if(privateMode){setAccess(await issuePrivate(form.receiver,id,form));}else{await mintSignedCertificate(form.receiver,id,{...form,imageURL:''});}setSuccess('Đã cấp chứng chỉ #'+id);setForm({...initial,tokenId:String(id+1)});}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <section className="grid gap-6 lg:grid-cols-[1fr_0.8fr]"><form className="panel space-y-4" onSubmit={submit}><h2 className="text-2xl font-bold">Cấp chứng chỉ mới</h2><p className="muted">Chứng chỉ được ký bởi ví nhà trường, ghi nhận trên Sepolia.</p>
 <fieldset disabled={busy} className="space-y-4"><label className="flex gap-3 items-start"><input type="checkbox" checked={privateMode} onChange={e=>setPrivate(e.target.checked)} className="mt-1"/><span><b>Hồ sơ riêng tư (IPFS mã hóa)</b><small className="block muted">Cần Kubo cục bộ. Khóa truy cập được giao riêng cho người học.</small></span></label>
 {!privateMode&&<p className="notice">Chế độ công khai chỉ dùng dữ liệu giả; họ tên và xếp loại sẽ được ghi lên Blockchain.</p>}
 {([['receiver','Địa chỉ ví sinh viên'],['tokenId','Token ID'],['studentName','Họ tên sinh viên'],['courseName','Khóa học']] as const).map(([key,label])=><label key={key} className="field">{label}<input required value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} pattern={key==='tokenId'?'[0-9]+':undefined} maxLength={key==='receiver'?42:150}/></label>)}
 <div className="field"><label htmlFor={gradeId}>Xếp loại</label><select id={gradeId} required value={form.grade} onChange={e=>setForm({...form,grade:e.target.value})}><option value="">Chọn xếp loại</option>{['Xuất sắc','Giỏi','Khá','Trung bình','Đạt'].map(x=><option key={x} value={x}>{x}</option>)}</select></div>
 <button className="primary w-full" disabled={busy}>{busy?'Đang ký / gửi giao dịch…':'Ký và cấp chứng chỉ'}</button></fieldset>
 {error&&<p className="notice" role="alert">{error}</p>}{success&&<p className="positive" role="status">{success}</p>}
 {access&&<div className="notice space-y-2"><b>Liên kết riêng tư — chỉ gửi cho người nhận</b><textarea readOnly value={access} rows={3} className="w-full"/><button type="button" className="secondary" onClick={()=>navigator.clipboard.writeText(access).catch(()=>setError('Không sao chép được; chọn và sao chép thủ công.'))}>Sao chép liên kết</button><p className="text-sm">Giữ file private-access đã tải; ai có khóa đều có thể đọc hồ sơ. Không đăng link này công khai.</p></div>}</form>
 <aside className="panel self-start"><div className="eyebrow">Bản xem trước • chưa được cấp</div><div className="certificate-preview mt-4"><p>TRƯỜNG ĐẠI HỌC QUY NHƠN</p><h3>CHỨNG CHỈ</h3><span>Chứng nhận</span><strong>{form.studentName||'Họ tên sinh viên'}</strong><span>{form.courseName||'Tên khóa học'}</span><span>Xếp loại: {form.grade||'—'}</span><small>Token #{form.tokenId||'—'} • BẢN NHÁP</small></div><p className="muted mt-4">Chỉ bản đã cấp và xác thực trên Blockchain mới có thể tải dưới dạng PDF hoặc PNG chính thức của hệ thống demo.</p></aside></section>;
}
