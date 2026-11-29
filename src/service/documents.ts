import qrcode from 'qrcode-generator';
import { jpegPdf } from './pdf.mjs';
import type { CertificateData } from '../types';
import { verificationLink, isLegacyRecord } from './verification';
export function downloadBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
export function makeQR(text:string){const qr=qrcode(0,'M');qr.addData(text,'Byte');qr.make();return qr;}
export function qrDataUrl(text:string){return makeQR(text).createDataURL(5,20);}
function drawQR(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,max:number){
 const qr=makeQR(text),n=qr.getModuleCount(),cell=Math.floor(max/(n+8));ctx.fillStyle='#fff';ctx.fillRect(x,y,cell*(n+8),cell*(n+8));ctx.fillStyle='#13243c';
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))ctx.fillRect(x+(c+4)*cell,y+(r+4)*cell,cell,cell);
}
export function certificateCanvas(cert:CertificateData){
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1100;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
 ctx.fillStyle='#fffdf6';ctx.fillRect(0,0,1600,1100);ctx.strokeStyle='#17443a';ctx.lineWidth=16;ctx.strokeRect(34,34,1532,1032);ctx.strokeStyle='#bc9954';ctx.lineWidth=3;ctx.strokeRect(55,55,1490,990);
 const center=(s:string,y:number,size:number,weight='normal',color='#17443a')=>{ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Noto Sans Variable", Arial';ctx.textAlign='center';ctx.fillText(s.normalize('NFC'),800,y,1360);};
 center('TRƯỜNG ĐẠI HỌC QUY NHƠN',155,40,'bold');center('CHỨNG CHỈ',265,86,'bold');center('CHỨNG NHẬN NGƯỜI HỌC',365,32);center(cert.studentName,460,70,'bold');center('Đã hoàn thành khóa học',545,32);center(cert.courseName,630,54,'bold');center('Xếp loại: '+cert.grade,715,38);center('Ngày cấp: '+new Date(Number(cert.issueDate)*1000).toLocaleDateString('vi-VN'),780,30);
 ctx.textAlign='left';ctx.fillStyle='#17443a';ctx.font='bold 28px "Noto Sans Variable", Arial';ctx.fillText('Token #'+cert.tokenId,130,900);ctx.font='24px "Noto Sans Variable", Arial';ctx.fillText('Quét QR để kiểm tra trạng thái và đối chiếu hồ sơ gốc.',130,950,1050);ctx.fillText('Bản trình diễn học phần • Không thay thế văn bằng pháp lý',130,995,1050);
 drawQR(ctx,verificationLink(cert.tokenId),1250,825,220);return canvas;
}
export async function exportCertificate(cert:CertificateData,format:'png'|'pdf'){
 if(isLegacyRecord(cert)||cert.status!=='active')throw Error('Không thể xuất tài liệu của bản ghi này');
 await Promise.all([document.fonts.load('400 24px "Noto Sans Variable"','Chứng chỉ Nguyễn Đình Viễn'),document.fonts.load('700 40px "Noto Sans Variable"','Chứng chỉ Nguyễn Đình Viễn')]);
 const canvas=certificateCanvas(cert);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Không xuất được chứng chỉ')),format==='png'?'image/png':'image/jpeg',0.94));
 if(format==='png')downloadBlob(blob,'certificate-'+cert.tokenId+'.png');
 else downloadBlob(new Blob([jpegPdf(new Uint8Array(await blob.arrayBuffer()),canvas.width,canvas.height)],{type:'application/pdf'}),'certificate-'+cert.tokenId+'.pdf');
}
