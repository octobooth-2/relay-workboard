'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const R = require('./src/model.js');

const port = Number(process.env.RELAY_PORT ?? 4317);
const dir = path.resolve(process.env.RELAY_DATA_DIR || path.join(__dirname, 'relay-data'));
const lock = path.join(dir, 'writer.lock');
const limit = 2 * 1024 * 1024;
const kinds = ['sample', 'team'];
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const marker = '<meta name="relay-mode" content="standalone">';
if (!html.includes(marker)) throw Error('Missing built page. Run node build.cjs before starting Relay.');
const sharedPage = html.replace(marker, '<meta name="relay-mode" content="shared">');
if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('RELAY_PORT must be an integer port.');
let publicOrigin = '';
if (process.env.RELAY_ORIGIN) {
  const u = new URL(process.env.RELAY_ORIGIN);
  if (u.protocol !== 'https:' || u.origin !== process.env.RELAY_ORIGIN) throw Error('RELAY_ORIGIN must be the exact HTTPS origin of your access-controlled proxy, without a trailing slash.');
  publicOrigin = u.origin;
}
const file = k => path.join(dir, `${k}.json`);
const problem = (status, message) => Object.assign(Error(message), {status});
function read(k) {
  const env = JSON.parse(fs.readFileSync(file(k), 'utf8'));
  if (!Number.isSafeInteger(env?.revision) || env.revision < 1) throw Error('Invalid stored revision.');
  R.check(env.board, k);
  return env;
}
function write(k, env) {
  const tmp = path.join(dir, `${k}-${randomUUID()}.tmp`);
  const fd = fs.openSync(tmp, 'wx', 0o600);
  try {
    try { fs.writeFileSync(fd, JSON.stringify(env)); fs.fsyncSync(fd); }
    finally { fs.closeSync(fd); }
    fs.renameSync(tmp, file(k));
  } finally { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); }
}
function body(req) {
  return new Promise((resolve,reject) => {
    let bytes = 0, rejected = false; const parts = [];
    req.on('data', chunk => {
      if (rejected) return;
      bytes += chunk.length;
      if (bytes > limit) { rejected=true; parts.length=0; reject(problem(413,'This workspace exceeds the 2 MiB shared save limit.')); }
      else parts.push(chunk);
    });
    req.on('end', () => {
      if (rejected) return;
      try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8'))); }
      catch { reject(problem(400,'Expected a JSON request body.')); }
    });
    req.on('aborted', () => reject(problem(400, 'Request interrupted.')));
    req.on('error', reject);
  });
}
let origins = new Set(), locked = false;
function unlock() {
  if (locked) { fs.unlinkSync(lock); locked = false; }
}
const server = http.createServer(async (req,res) => {
  const send = (status, value, page=false) => {
    res.writeHead(status,{
      'Content-Type':page?'text/html; charset=utf-8':'application/json; charset=utf-8',
      'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    });
    res.end(page?value:JSON.stringify(value));
  };
  try {
    const host = (req.headers.host || '').toLowerCase();
    const matching = [...origins].filter(o => new URL(o).host === host);
    if (!matching.length || (req.headers.origin && !matching.includes(req.headers.origin))) throw problem(403,'This origin is not configured for the workboard.');
    if (req.method==='GET' && ['/', '/index.html'].includes(req.url)) return send(200,sharedPage,true);
    const match = /^\/api\/boards\/(sample|team)$/.exec(req.url);
    if (!match) throw problem(404,'Not found.');
    const k=match[1];
    if (req.method==='GET') return send(200,read(k));
    if (req.method!=='PUT') throw problem(405,'Use GET to read or PUT to save a revision.');
    if (!matching.includes(req.headers.origin)) throw problem(403,'An exact allowed browser origin is required for saves.');
    if ((req.headers['content-type']||'').split(';')[0].trim()!=='application/json') throw problem(415,'Use application/json.');
    const data=await body(req);
    if (!Number.isSafeInteger(data?.baseRevision) || data.baseRevision<1) throw problem(400,'A positive base revision is required.');
    // Keep comparison and replacement synchronous: two requests cannot claim the same revision.
    const current=read(k);
    if (data.baseRevision!==current.revision) throw problem(409,'This revision is stale. Reload the latest board before saving.');
    try { R.check(data.board,k); } catch(err) { throw problem(422,err.message); }
    const next={revision:current.revision+1,board:data.board};
    write(k,next); send(200,next);
  } catch(err) {
    if (!err.status) console.error('Relay storage/request error:',err.message);
    if (!res.headersSent && !res.destroyed) send(err.status||500,{error:err.status?err.message:'The server could not read or save this board. Inspect the server log and data directory.'});
  }
});
server.requestTimeout=20000; server.headersTimeout=12000;
try {
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  try { fs.writeFileSync(lock,String(process.pid)+'\n',{flag:'wx',mode:0o600}); locked=true; }
  catch(err) { if(err.code==='EEXIST') throw Error('Data directory already has a writer lock. Stop the other Relay process. See README for crash recovery.'); throw err; }
  for (const k of kinds) {
    if (!fs.existsSync(file(k))) write(k,{revision:1,board:R.check(R.seed(k),k)});
    else read(k);
  }
  server.once('error',err=>{ console.error('Relay could not listen:',err.message); unlock(); process.exitCode=1; });
  server.listen(port,'127.0.0.1',()=>{
    const p=server.address().port;
    origins=new Set([`http://127.0.0.1:${p}`,`http://localhost:${p}`,publicOrigin].filter(Boolean).map(o=>new URL(o).origin));
    console.log(`Relay listening at http://127.0.0.1:${p}`);
    console.log('Loopback only. Share through an SSH tunnel or an authenticated HTTPS proxy.');
  });
} catch(err) {
  console.error('Relay did not start:',err.message); unlock(); process.exitCode=1;
}
process.on('exit',unlock);
for(const sig of ['SIGINT','SIGTERM']) process.once(sig,()=>{
  server.close(()=>{ unlock(); process.exit(0); });
  server.closeIdleConnections?.();
});
