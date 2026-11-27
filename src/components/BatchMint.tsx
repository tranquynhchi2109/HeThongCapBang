import React,{useState,useRef,useEffect} from 'react';
import { ethers } from 'ethers';
import { mintSignedCertificate } from '../service/ethereum';
import { issuePrivate } from '../service/privateCertificate';
import { downloadBlob } from '../service/documents';
type Row={receiver:string;tokenId:number;studentName:string;courseName:string;grade:string;status:'pending'|'processing'|'success'|'error';error?:string;link?:string};
export default function BatchMint(){
 const [rows,setRows]=useState<Row[]>([]),[busy,setBusy]=useState(false),[reading,setReading]=useState(false),[privateMode,setPrivate]=useState(true),[error,setError]=useState('');const input=useRef<HTMLInputElement>(null);
 const batch=useRef<AbortController|null>(null);
 useEffect(()=>()=>batch.current?.abort(),[]);
 const upload=async(file?:File)=>{
  if(!file||busy||reading)return;
  setReading(true);setError('');setRows([]);
  try{
   if(file.size>5*1024*1024)throw Error('File vượt 5 MB');
   if(!/\.xlsx?$/i.test(file.name))throw Error('Chỉ chấp nhận file .xlsx hoặc .xls');
   const buffer=await file.arrayBuffer();
   const header=new Uint8Array(buffer,0,Math.min(buffer.byteLength,8));
   const expected=/\.xlsx$/i.test(file.name)?[0x50,0x4b,0x03,0x04]:[0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1];
   if(!expected.every((value,index)=>header[index]===value))throw Error('Nội dung file không đúng định dạng Excel');
   const XLSX=await import('xlsx');
   const wb=XLSX.read(buffer,{type:'array',sheetRows:502});
   const sheet=wb.Sheets[wb.SheetNames[0]];
   if(!sheet)throw Error('File cần có ít nhất một bảng tính');
   const items=XLSX.utils.sheet_to_json<Record<string,unknown>>(sheet);
   if(!items.length||items.length>500)throw Error('File cần 1–500 dòng');
   const ids=new Set<number>(), encoder=new TextEncoder();
   const parsed=items.map((row,index)=>{
    const receiver=String(row['Địa chỉ ví']??row.receiver??'').trim();
    const raw=String(row['Token ID']??row.tokenId??'').trim(),tokenId=Number(raw);
    const studentName=String(row['Tên sinh viên']??row.studentName??'').trim();
    const courseName=String(row['Khóa học']??row.courseName??'').trim();
    const grade=String(row['Xếp loại']??row.grade??'').trim();
    const validText=(text:string,max:number)=>text.length>0&&encoder.encode(text).length<=max;
    const validId=/^\d+$/.test(raw)&&Number.isSafeInteger(tokenId)&&tokenId>0&&!ids.has(tokenId);
    const validWallet=ethers.isAddress(receiver)&&receiver!==ethers.ZeroAddress;
    if(!validId||!validWallet||!validText(studentName,300)||!validText(courseName,300)||!validText(grade,100)){
     throw Error('Dòng '+(index+2)+' không hợp lệ hoặc trùng ID');
    }
    ids.add(tokenId);
    return {receiver,tokenId,studentName,courseName,grade,status:'pending' as const};
   });
   setRows(parsed);
  }catch(e){setError(e instanceof Error?e.message:String(e));}
  finally{setReading(false);}
 };
 const start=async()=>{if(batch.current||reading)return;const run=new AbortController();batch.current=run;setBusy(true);setError('');try{for(const [i,row] of rows.entries()){if(run.signal.aborted)break;if(row.status==='success')continue;const update=(patch:Partial<Row>)=>setRows(p=>p.map((x,j)=>j===i?{...x,...patch}:x));update({status:'processing',error:''});try{let link;if(privateMode)link=await issuePrivate(row.receiver,row.tokenId,row);else await mintSignedCertificate(row.receiver,row.tokenId,{...row,imageURL:''});update({status:'success',link});}catch(e){update({status:'error',error:e instanceof Error?e.message:String(e)});}}}finally{batch.current=null;setBusy(false);}};
 const template=async()=>{try{const XLSX=await import('xlsx');const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet([{'Địa chỉ ví':'0x0000000000000000000000000000000000000001','Token ID':1,'Tên sinh viên':'Sinh viên mẫu','Khóa học':'Blockchain','Xếp loại':'Giỏi'}]),'Certificates');XLSX.writeFile(w,'template.xlsx');}catch{setError('Không tải được mẫu Excel. Vui lòng thử lại.');}};
 return <section className="panel space-y-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-2xl font-bold">Cấp hàng loạt</h2><p className="muted">Nhập Excel, kiểm tra từng dòng, ký từng giao dịch. Không phải giao dịch nguyên tử.</p></div><button className="secondary" onClick={template}>Tải Excel mẫu</button></div>
 <label className="flex gap-2 items-center"><input type="checkbox" checked={privateMode} disabled={busy||reading||rows.some(r=>r.status==='success')} onChange={e=>setPrivate(e.target.checked)}/>Lưu hồ sơ riêng tư trên IPFS</label>
 {!privateMode&&<p className="notice">Chỉ dùng dữ liệu giả trong chế độ công khai.</p>}
 <label className="field">Chọn file Excel<input ref={input} type="file" accept=".xlsx,.xls" disabled={busy||reading} onChange={e=>upload(e.target.files?.[0])}/></label>{reading&&<p role="status">Đang đọc Excel…</p>}{error&&<p role="alert" className="notice">{error}</p>}
 {rows.length>0&&<><div className="flex flex-wrap gap-2 items-center"><span>{rows.filter(r=>r.status==='success').length}/{rows.length} đã cấp</span><button className="primary" disabled={busy||rows.every(r=>r.status==='success')} onClick={start}>{busy?'Đang xử lý…':'Cấp / thử lại dòng lỗi'}</button><button className="secondary" disabled={busy} onClick={()=>{setRows([]);if(input.current)input.current.value=''}}>Xóa danh sách</button>{rows.some(r=>r.link)&&<button className="secondary" onClick={()=>downloadBlob(new Blob([JSON.stringify(rows.filter(r=>r.link).map(r=>({tokenId:r.tokenId,link:r.link})),null,2)],{type:'application/json'}),'private-access-batch.json')}>Tải khóa riêng tư</button>}</div>
 <div className="overflow-auto"><table><thead><tr>{['ID','Sinh viên','Khóa học','Xếp loại','Trạng thái'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.tokenId}><td>#{r.tokenId}</td><td>{r.studentName}</td><td>{r.courseName}</td><td>{r.grade}</td><td>{r.status==='success'?'Thành công':r.status==='error'?'Lỗi: '+r.error:r.status==='processing'?'Đang xử lý':'Chờ'}</td></tr>)}</tbody></table></div></>}
 </section>;
}
