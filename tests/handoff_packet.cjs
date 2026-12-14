'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { reconcile } = require('./handoff_ledger.cjs');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const MAX_PACKET = 8 * 1024 * 1024, MAX_OBJECT = 1024 * 1024, MAX_RECEIPTS = 128;
const hex = x => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
const fail = (ok, code) => { if (!ok) throw Error(code); };
const exact = (o, keys) => o !== null && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === keys.length && keys.every(k => Object.hasOwn(o,k));
const encode = o => Buffer.from(JSON.stringify(o),'utf8');

// Pins must come from a separately trusted current checkpoint, not the packet itself.
function inspect(bytes, pins, asOf) {
  fail(Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= MAX_PACKET,'PACKET_SIZE');
  fail(exact(pins,['packetSha256','scopeSha256','latestReceiptId']) && hex(pins.packetSha256) && hex(pins.scopeSha256) && typeof pins.latestReceiptId === 'string','PINS_REQUIRED');
  fail(sha(bytes) === pins.packetSha256,'PACKET_PIN_MISMATCH');
  let p;
  try { p = JSON.parse(bytes.toString('utf8')); } catch { throw Error('INVALID_JSON'); }
  fail(encode(p).equals(bytes),'NONCANONICAL_JSON');
  fail(exact(p,['schema','scope','receipts','objects']) && p.schema === 'RARM-HANDOFF-PACKET-1' && Array.isArray(p.receipts) && p.receipts.length <= MAX_RECEIPTS && Array.isArray(p.objects) && p.objects.length <= MAX_RECEIPTS*5,'INVALID_PACKET');
  fail(sha(encode(p.scope)) === pins.scopeSha256,'SCOPE_PIN_MISMATCH');
  const ledger = reconcile(p.scope,p.receipts,asOf);
  fail(ledger.latestReceiptId === pins.latestReceiptId,'STALE_PACKET');
  const expected = new Set(p.receipts.flatMap(r=>r.evidence.map(e=>e.sha256)));
  const observed = new Set();
  for (const obj of p.objects) {
    fail(exact(obj,['sha256','base64']) && hex(obj.sha256) && typeof obj.base64 === 'string' && obj.base64.length <= Math.ceil(MAX_OBJECT/3)*4,'INVALID_OBJECT');
    fail(expected.has(obj.sha256) && !observed.has(obj.sha256),'UNEXPECTED_OBJECT');
    const raw = Buffer.from(obj.base64,'base64');
    fail(raw.length <= MAX_OBJECT && raw.toString('base64') === obj.base64 && sha(raw) === obj.sha256,'OBJECT_DIGEST_MISMATCH');
    observed.add(obj.sha256);
  }
  const missingRaw = [...expected].filter(h=>!observed.has(h)).sort();
  return {status:ledger.status==='BLOCKED'?'BLOCKED':ledger.status==='EVIDENCE_INCOMPLETE'||missingRaw.length?'EVIDENCE_INCOMPLETE':'BYTES_MATCH',ledger,missingRaw,objects:observed.size,packetSha256:pins.packetSha256,authorityGranted:false,actualEvidenceVerified:false,independenceVerified:false,releaseAuthorized:false};
}

// Package only existing captured bytes. No synthetic reconstruction of missing evidence.
function build(scope, receipts, rawObjects) {
  fail(Array.isArray(rawObjects) && rawObjects.length <= MAX_RECEIPTS*5,'INVALID_OBJECTS');
  const objects = new Map(); let rawBytes = 0;
  for (const raw of rawObjects) {
    fail(Buffer.isBuffer(raw) && raw.length <= MAX_OBJECT,'OBJECT_SIZE');
    const h = sha(raw);
    if (!objects.has(h)) { rawBytes += raw.length; fail(rawBytes <= MAX_PACKET*3/4,'PACKET_SIZE'); objects.set(h,{sha256:h,base64:raw.toString('base64')}); }
  }
  const bytes = encode({schema:'RARM-HANDOFF-PACKET-1',scope,receipts,objects:[...objects.values()].sort((a,b)=>a.sha256.localeCompare(b.sha256))});
  fail(bytes.length <= MAX_PACKET,'PACKET_SIZE');
  return {bytes,packetSha256:sha(bytes),scopeSha256:sha(encode(scope))};
}

// Local POSIX reference adapter only. Caller must own a stable, private, trusted
// directory outside watched folders/repo. Not a shared Drive adapter or security sandbox.
function privateRoot(root) {
  fail(process.platform!=='win32' && typeof process.getuid==='function' && typeof root==='string' && path.isAbsolute(root) && path.resolve(root)===root,'PRIVATE_ROOT_REQUIRED');
  const st=fs.lstatSync(root);
  fail(st.isDirectory() && !st.isSymbolicLink() && st.uid===process.getuid() && (st.mode&0o077)===0 && fs.realpathSync(root)===root,'PRIVATE_ROOT_REQUIRED');
  return root;
}
function readLocal(root,pins,asOf) {
  privateRoot(root); fail(pins && hex(pins.packetSha256),'PINS_REQUIRED');
  const file=path.join(root,pins.packetSha256+'.json');
  const st=fs.lstatSync(file);
  fail(st.isFile() && !st.isSymbolicLink() && st.uid===process.getuid() && (st.mode&0o077)===0 && st.nlink===1 && st.size<=MAX_PACKET,'PRIVATE_FILE_REQUIRED');
  const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  try {
    const opened=fs.fstatSync(fd);
    fail(opened.isFile() && opened.dev===st.dev && opened.ino===st.ino && opened.size===st.size && opened.uid===st.uid && opened.nlink===1 && (opened.mode&0o077)===0,'FILE_CHANGED');
    const data=Buffer.alloc(opened.size); let offset=0;
    while(offset<data.length){ const n=fs.readSync(fd,data,offset,data.length-offset,null); fail(n>0,'FILE_CHANGED'); offset+=n; }
    const tail=Buffer.alloc(1); fail(fs.readSync(fd,tail,0,1,null)===0,'FILE_CHANGED');
    const verified=inspect(data,pins,asOf);
    return {bytes:data,verified};
  } finally { fs.closeSync(fd); }
}
function syncDirectory(root) {
  const fd=fs.openSync(root,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);
  try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
}
function saveLocal(root,bytes,pins,asOf) {
  privateRoot(root); inspect(bytes,pins,asOf);
  const file=path.join(root,pins.packetSha256+'.json');
  let fd;
  try { fd=fs.openSync(file,fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_WRONLY|fs.constants.O_NOFOLLOW,0o600); }
  catch(e) {
    if(e.code!=='EEXIST') throw e;
    // Never overwrite an existing, partial, changed or unreadable packet.
    const existing=readLocal(root,pins,asOf); fail(existing.bytes.equals(bytes),'FILE_CHANGED');
    return {status:'ALREADY_PRESENT',verified:existing.verified};
  }
  try { fs.writeFileSync(fd,bytes); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  syncDirectory(root);
  const saved=readLocal(root,pins,asOf); fail(saved.bytes.equals(bytes),'FILE_CHANGED');
  return {status:'SAVED_READBACK',verified:saved.verified};
}
module.exports={sha,build,inspect,saveLocal,readLocal};
