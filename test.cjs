'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const R=require('./src/model.js');
const now=Date.UTC(2026,0,12,10), hour=R.HOUR;
const fixture=()=>R.seed('sample',now);
test('one clock drives watch boundaries, near-term estimates and stopped targets',()=>{
  const b=fixture(), r=b.items[0];
  assert.equal(R.clock(r,now),'late');
  r.due=now+4*hour; assert.equal(R.watch(r,now),true);
  r.due+=1; assert.equal(R.watch(r,now),false);
  r.due=now+24*hour; assert.equal(R.near(r,now),true);
  r.due+=1; assert.equal(R.near(r,now),false);
  r.due=null; assert.equal(R.clock(r,now),'none');
  r.due=now; r.state='done'; r.resolved=now-1;
  assert.equal(R.clock(r,now+hour),'met'); assert.equal(R.watch(r,now+hour),false);
  r.resolved=now+1; assert.equal(R.clock(r,now+hour),'closed-late');
});
test('forecast separates next action and counts missing effort rather than inferring zero',()=>{
  const b=fixture(), f=R.forecast(b.items,now);
  assert.deepEqual(f.near,{count:7,hours:15.5,unknown:0});
  assert.deepEqual(f.blocked,{count:4,hours:6.5,unknown:1});
  assert.deepEqual(f.incoming,{count:3,hours:18,unknown:0});
  assert.deepEqual(f.unscheduled,{count:1,hours:0,unknown:1});
  assert.deepEqual(f.later,{count:1,hours:1,unknown:0});
  const waiting=b.items.find(r=>r.id==='r111'), ready=b.items.find(r=>r.id==='r105');
  assert.equal(waiting.pr.threads,null); assert.equal(ready.pr.threads,0);
  assert.equal(R.nextActor(waiting,b.members),'Observability reviewer');
  assert.equal(R.nextActor(ready,b.members),'Theo Brooks');
});
test('confirmed handoff books overhead, changes both loads and eliminates the old recommendation',()=>{
  const b=fixture(), [s]=R.suggestions(b,now);
  assert.deepEqual([s.r.id,s.from.id,s.to.id,s.relief,s.fromAfter,s.toAfter],['r103','p1','p2',3,6.5,4.5]);
  assert.equal(s.r.owner,'p1');
  R.transfer(b,s.r.id,s.to.id,now+1000);
  R.check(b,'sample');
  assert.equal(s.r.owner,'p2'); assert.equal(R.work(s.r),3.5);
  assert.equal(R.forecast(b.items.filter(r=>r.owner==='p1'),now).near.hours,6.5);
  assert.equal(R.forecast(b.items.filter(r=>r.owner==='p2'),now).near.hours,4.5);
  assert.equal(R.suggestions(b,now).length,0);
  assert.throws(()=>R.transfer(b,s.r.id,s.to.id,now),/no longer qualifies/);
});
test('no dispatch for insufficient room, time, excess, sizing, context or skill',()=>{
  for(const block of [
    b=>b.members[1].capacity=4,
    b=>b.members[1].skills=[],
    b=>b.members[0].capacity=9,
    b=>b.items.find(r=>r.id==='r103').due=now+3*hour,
    b=>b.items.find(r=>r.id==='r105').effort=null,
    b=>b.items.find(r=>r.id==='r105').due=null,
    b=>b.items.find(r=>r.id==='r103').transferable=false,
    b=>b.items.find(r=>r.id==='r103').state='theirs'
  ]) {
    const b=fixture(); block(b); assert.equal(R.suggestions(b,now).length,0);
  }
});
function start(dir) {
  const p=spawn(process.execPath,[path.join(__dirname,'server.cjs')],{env:{...process.env,RELAY_PORT:'0',RELAY_DATA_DIR:dir,RELAY_ORIGIN:''},stdio:['ignore','pipe','pipe']});
  let log='';
  const ready=new Promise((res,rej)=>{
    const timer=setTimeout(()=>{p.kill('SIGTERM');rej(Error('Server startup timed out.'));},7000);
    p.stdout.on('data',s=>{log+=s;const m=/Relay listening at (http:\/\/127\.0\.0\.1:\d+)/.exec(log);if(m){clearTimeout(timer);res(m[1]);}});
    p.stderr.on('data',s=>{log+=s;}); p.once('error',err=>{clearTimeout(timer);rej(err);});
    p.once('exit',code=>{clearTimeout(timer);rej(Error(`Server exited (${code}): ${log}`));});
  });
  const stop=async()=>{
    if(p.exitCode!==null||p.signalCode!==null)return;
    await new Promise(resolve=>{p.once('exit',resolve);p.kill('SIGTERM');});
  };
  return {ready,stop};
}
test('shared datasets survive restart; simultaneous writes admit one revision and preserve evidence',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'relay-test-'));
  let server=start(dir);
  try {
    let origin=await server.ready;
    const get=async k=>{const res=await fetch(`${origin}/api/boards/${k}`);assert.equal(res.status,200);return res.json();};
    const save=(k,board,baseRevision)=>fetch(`${origin}/api/boards/${k}`,{method:'PUT',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({baseRevision,board})});
    const a=await get('sample'), b=await get('sample'), empty=await get('team');
    assert.equal(empty.board.items.length,0); assert.equal(empty.board.members.length,5);
    R.transfer(a.board,'r103','p2',Date.now());
    b.board.items[0].note='An independent pending edit.';
    const both=await Promise.all([save('sample',a.board,a.revision),save('sample',b.board,b.revision)]);
    assert.deepEqual(both.map(r=>r.status).sort(),[200,409]);
    const expected=both[0].status===200?a.board:b.board;
    assert.deepEqual((await get('sample')).board,expected);
    const r={...R.record('real-item',now),title:'Review a service contract',owner:'p2',source:'Jira',url:'https://tickets.example/SEC-1',state:'theirs',waitingOn:'Service team',pr:{ref:'team/service#17',url:'https://code.example/team/service/17',stage:'unknown',threads:null,observed:now}};
    empty.board.items.push(r); const saved=await save('team',empty.board,empty.revision); assert.equal(saved.status,200);
    empty.board.items[0].pr.threads=-1;
    assert.equal((await save('team',empty.board,empty.revision+1)).status,422);
    await server.stop(); server=start(dir); origin=await server.ready;
    const final=await get('team');
    assert.equal(final.revision,2); assert.equal(final.board.items[0].pr.threads,null);
    assert.equal(final.board.items[0].pr.stage,'unknown'); assert.equal(final.board.items[0].waitingOn,'Service team');
    assert.deepEqual((await get('sample')).board,expected);
  } finally {
    await server.stop();
    for (const f of ['sample.json','team.json','writer.lock']) await fs.rm(path.join(dir,f),{force:true});
    await fs.rmdir(dir);
  }
});
