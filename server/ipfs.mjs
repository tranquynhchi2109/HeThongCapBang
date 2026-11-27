// Local-only Kubo bridge. Do not expose Kubo RPC (port 5001) to the internet.
const allowedHosts = new Set(['localhost','127.0.0.1','[::1]']);
export function ipfsMiddleware(req,res,next) {
  const path=req.url?.split('?')[0]||'';
  const match=/^\/api\/ipfs\/(b[a-z2-7]{20,100}|Qm[1-9A-HJ-NP-Za-km-z]{44})$/.exec(path);
  if(path!=='/api/ipfs'&&!match) return next();
  const send=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data));};
  if(match&&req.method==='GET'){
    let host;try{host=new URL('http://'+req.headers.host);}catch{return send(403,{error:'Local gateway only'});}
    if(!allowedHosts.has(host.hostname))return send(403,{error:'Local gateway only'});
    (async()=>{try{const gateway=process.env.IPFS_GATEWAY_URL||'http://127.0.0.1:8080';const r=await fetch(gateway+'/ipfs/'+match[1],{signal:AbortSignal.timeout(20000),redirect:'error'});if(!r.ok||!r.body)throw Error('IPFS read failed');const reader=r.body.getReader();let size=0;const chunks=[];for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>8192){await reader.cancel();throw Error('Too large');}chunks.push(Buffer.from(value));}res.setHeader('Content-Type','application/octet-stream');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.end(Buffer.concat(chunks));}catch{send(502,{error:'IPFS unavailable'});}})();return;
  }
  let host, origin;
  try{host=new URL('http://'+req.headers.host);origin=new URL(req.headers.origin||'');}catch{return send(403,{error:'Local same-origin only'});}
  if(!allowedHosts.has(host.hostname)||origin.host!==host.host||!['http:','https:'].includes(origin.protocol))return send(403,{error:'Local same-origin only'});
  if(req.method!=='POST'||req.headers['content-type']!=='application/octet-stream') return send(405,{error:'POST ciphertext only'});
  let length=0,parts=[],tooLarge=false;
  req.on('data',chunk=>{length+=chunk.length;if(length>8192){tooLarge=true;parts=[];}else if(!tooLarge)parts.push(chunk);});
  req.on('end',async()=>{
    if(tooLarge||length<29)return send(413,{error:'Invalid ciphertext size'});
    try{
      const form=new FormData();form.append('file',new Blob(parts),'credential.enc');
      const rpc=process.env.IPFS_RPC_URL||'http://127.0.0.1:5001';
      const r=await fetch(rpc+'/api/v0/add?pin=true&cid-version=1',{method:'POST',body:form,signal:AbortSignal.timeout(20000),redirect:'error'});
      if(!r.ok)throw Error('Kubo error');
      const data=JSON.parse((await r.text()).trim().split('\n').at(-1));
      if(!/^b[a-z2-7]{20,100}$/.test(data.Hash))throw Error('Invalid CID');
      send(200,{cid:data.Hash});
    }catch{send(502,{error:'IPFS unavailable'});}
  });
}
