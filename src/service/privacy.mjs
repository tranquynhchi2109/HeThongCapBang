// Keys never leave the browser. Only ciphertext is sent to IPFS.
const enc = new TextEncoder(), dec = new TextDecoder('utf-8', {fatal:true});
export const PRIVATE_MARKER = 'PRIVATE_IPFS_V1';
export const isPrivate = c => c.studentName === PRIVATE_MARKER;
const hex = a => Array.from(a, x=>x.toString(16).padStart(2,'0')).join('');
const unhex = s => {
  if (!/^[0-9a-f]+$/i.test(s) || s.length%2) throw Error('Mã khóa không hợp lệ');
  return Uint8Array.from(s.match(/../g), x=>parseInt(x,16));
};
const sha = async bytes => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
const context = (chain,contract,id) => enc.encode(JSON.stringify(['QNU_PRIVATE_V1',String(chain),contract.toLowerCase(),String(id)]));
const check = meta => {
  for (const [field,max] of [['studentName',300],['courseName',300],['grade',100]]) {
    if (typeof meta[field] !== 'string' || !meta[field].trim() || enc.encode(meta[field]).length>max) throw Error('Thông tin không hợp lệ: '+field);
  }
  return {studentName:meta.studentName.trim(),courseName:meta.courseName.trim(),grade:meta.grade.trim()};
};
export async function sealMetadata(meta, chain, contract, id) {
  const clean = check(meta);
  const key = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aes = await crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt']);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context(chain,contract,id)},aes,enc.encode(JSON.stringify(clean))));
  const bytes = new Uint8Array(iv.length+ciphertext.length); bytes.set(iv); bytes.set(ciphertext,iv.length);
  return {bytes,key:hex(key),hash:await sha(bytes)};
}
export async function openMetadata(bytes, key, expectedHash, chain, contract, id) {
  if (bytes.length<29 || bytes.length>8192 || !/^[0-9a-f]{64}$/i.test(key)) throw Error('Hồ sơ hoặc khóa không hợp lệ');
  if (await sha(bytes)!==expectedHash) throw Error('Mã băm IPFS không khớp Blockchain');
  const aes = await crypto.subtle.importKey('raw',unhex(key),'AES-GCM',false,['decrypt']);
  let plain;
  try {
    plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:context(chain,contract,id)},aes,bytes.slice(12));
  } catch (error) {
    if (error.name !== 'OperationError') throw error;
    throw Error('Khóa không khớp hoặc hồ sơ mã hóa không hợp lệ');
  }
  return check(JSON.parse(dec.decode(plain)));
}
export const parsePointer = value => {
  const m = /^ipfs:\/\/(b[a-z2-7]{20,100}|Qm[1-9A-HJ-NP-Za-km-z]{44})#sha256=([0-9a-f]{64})$/.exec(value);
  if(!m) throw Error('Tham chiếu IPFS không hợp lệ');
  return {cid:m[1],hash:m[2]};
};
