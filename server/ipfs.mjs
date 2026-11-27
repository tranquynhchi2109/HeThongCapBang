// Local-only Kubo bridge. Do not expose Kubo RPC (port 5001) to the internet.
const allowedHosts = new Set(['localhost','127.0.0.1','[::1]']);
export function ipfsMiddleware(req,res,next) {
  if(req.url?.split('?')[0]!=='/api/ipfs') return next();
  const send=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data));};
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
      const r=await fetch(rpc+'/api/v0/add?pin=true&cid-version=1',{method:'POST',body:form,signal:AbortSignal.timeout(20000)});
      if(!r.ok)throw Error('Kubo error');
      const data=JSON.parse((await r.text()).trim().split('\n').at(-1));
      if(!/^b[a-z2-7]{20,100}$/.test(data.Hash))throw Error('Invalid CID');
      send(200,{cid:data.Hash});
    }catch{send(502,{error:'IPFS unavailable'});}
  });
}
