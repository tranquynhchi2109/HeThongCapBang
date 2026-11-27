// Minimal PDF 1.4 writer: embeds one JPEG page, with byte-accurate xref offsets.
export function jpegPdf(jpeg,width,height) {
  if(!(jpeg instanceof Uint8Array)||!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0||jpeg[0]!==255||jpeg[1]!==216) throw Error('Invalid JPEG');
  const enc=new TextEncoder(), chunks=[], offsets=[0];let length=0;
  const push=x=>{const bytes=typeof x==='string'?enc.encode(x):x;chunks.push(bytes);length+=bytes.length;};
  const object=(id,body)=>{offsets[id]=length;push(id+' 0 obj\n');body();push('\nendobj\n');};
  push('%PDF-1.4\n');
  const w=842,h=Math.round(w*height/width*100)/100;
  object(1,()=>push('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2,()=>push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  object(3,()=>push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'));
  object(4,()=>{push('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');push(jpeg);push('\nendstream');});
  const content='q\n'+w+' 0 0 '+h+' 0 0 cm\n/Im0 Do\nQ\n';
  object(5,()=>push('<< /Length '+enc.encode(content).length+' >>\nstream\n'+content+'endstream'));
  const xref=length;push('xref\n0 6\n0000000000 65535 f \n');
  for(let i=1;i<=5;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  const result=new Uint8Array(length);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}return result;
}
