import React,{useId,useState} from 'react';
import { mintSignedCertificate } from '../service/ethereum';
const initial={receiver:'',tokenId:'',studentName:'',courseName:'',grade:''};
export default function AdminMint(){
 const [form,setForm]=useState(initial),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
 const gradeId=useId();
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError('');setSuccess('');
 try{const id=Number(form.tokenId);await mintSignedCertificate(form.receiver,id,{...form,imageURL:''});setSuccess('Đã cấp chứng chỉ #'+id);setForm({...initial,tokenId:String(id+1)});}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <section className="space-y-5"><header className="page-heading"><div><p className="eyebrow">Cấp phát / Đơn lẻ</p><h2>Cấp chứng chỉ mới</h2><p className="muted">Chứng chỉ được ký bởi ví nhà trường, ghi nhận trên Sepolia.</p></div></header><div className="grid gap-5 xl:grid-cols-[1fr_0.8fr]"><form className="panel space-y-4" onSubmit={submit}><div className="panel-heading"><h3 className="text-lg">Thông tin cấp phát</h3><p className="muted">Điền đầy đủ dữ liệu trước khi ký giao dịch.</p></div>
 <fieldset disabled={busy} className="space-y-4"><p className="notice">Chỉ sử dụng dữ liệu giả lập. Họ tên, khóa học và xếp loại được ghi công khai trên Sepolia.</p>
 {([['receiver','Địa chỉ ví sinh viên'],['tokenId','Token ID'],['studentName','Họ tên sinh viên'],['courseName','Khóa học']] as const).map(([key,label])=><label key={key} className="field">{label}<input required value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} placeholder={key==='receiver'?'0x…':key==='tokenId'?'Ví dụ: 1':key==='studentName'?'Họ và tên':'Tên khóa học'} pattern={key==='tokenId'?'[0-9]+':undefined} maxLength={key==='receiver'?42:150}/></label>)}
 <div className="field"><label htmlFor={gradeId}>Xếp loại</label><select id={gradeId} required value={form.grade} onChange={e=>setForm({...form,grade:e.target.value})}><option value="">Chọn xếp loại</option>{['Xuất sắc','Giỏi','Khá','Trung bình','Đạt'].map(x=><option key={x} value={x}>{x}</option>)}</select></div>
 <button className="primary w-full" disabled={busy}>{busy?'Đang ký / gửi giao dịch…':'Ký và cấp chứng chỉ'}</button></fieldset>
 {error&&<p className="notice" role="alert">{error}</p>}{success&&<p className="positive" role="status">{success}</p>}
</form>
 <aside className="panel self-start"><div className="eyebrow">Bản xem trước • chưa được cấp</div><div className="certificate-preview mt-4"><p>TRƯỜNG ĐẠI HỌC QUY NHƠN</p><h3>CHỨNG CHỈ</h3><span>Chứng nhận</span><strong>{form.studentName||'Họ tên sinh viên'}</strong><span>{form.courseName||'Tên khóa học'}</span><span>Xếp loại: {form.grade||'—'}</span><small>Token #{form.tokenId||'—'} • BẢN NHÁP</small></div><p className="muted mt-4">Chỉ bản đã cấp và xác thực trên Blockchain mới có thể tải dưới dạng PDF hoặc PNG chính thức của hệ thống demo.</p></aside></div></section>;
}
