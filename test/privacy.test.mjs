import test from 'node:test';
import assert from 'node:assert/strict';
import {sealMetadata,openMetadata,parsePointer} from '../src/service/privacy.mjs';
const meta={studentName:'Demo Student',courseName:'Blockchain',grade:'Good'};
const chain=11155111n,contract='0x0000000000000000000000000000000000000001';
test('encrypt, decrypt, unique keys and no plaintext',async()=>{
 const a=await sealMetadata(meta,chain,contract,7),b=await sealMetadata(meta,chain,contract,7);
 assert.notEqual(a.key,b.key);assert.notEqual(a.hash,b.hash);
 assert.ok(!Buffer.from(a.bytes).includes('Demo Student'));
 assert.deepEqual(await openMetadata(a.bytes,a.key,a.hash,chain,contract,7),meta);
});
test('reject wrong key, wrong token and tampered bytes',async()=>{
 const a=await sealMetadata(meta,chain,contract,7);
 await assert.rejects(openMetadata(a.bytes,'00'.repeat(32),a.hash,chain,contract,7));
 await assert.rejects(openMetadata(a.bytes,a.key,a.hash,chain,contract,8));
 a.bytes[15]^=1;await assert.rejects(openMetadata(a.bytes,a.key,a.hash,chain,contract,7));
});
test('reject unsafe pointer and empty metadata',async()=>{
 assert.throws(()=>parsePointer('https://evil.example/'));
 await assert.rejects(sealMetadata({...meta,studentName:''},chain,contract,7));
});
