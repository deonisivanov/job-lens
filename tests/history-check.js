// cat history.js tests/history-check.js | node
{
  const assert = require('node:assert/strict');
  const db = new Map(), handlers = [];
  globalThis.addEventListener = (name,fn)=>{ if (name==='storage') handlers.push(fn); };
  const make = () => JobLensHistory((k,d)=>db.get(k) ?? d,(k,v)=>db.set(k,v));
  const a = make(), b = make();
  const card = {id:'101',company:' Acme ',title:'Frontend',place:'Warsaw',desc:'secret'};
  const empty = {first:0,reposts:0,seen:0,applied:0,interview:false};
  assert.deepEqual(a.read(card),empty);
  assert.equal(a.record({...card,id:''}),false);
  assert.equal(a.record(card),true);
  const first = a.read(card).first;
  assert.ok(first>0);
  assert.equal(a.record(card),false);
  assert.equal(a.record({...card,applied:true,reposted:true}),true);
  assert.equal(a.record(card),false);
  b.record({...card,id:123,company:'ACME',reposted:true});
  b.record({...card,id:'124',place:'Berlin',reposted:true});
  b.toggleInterview(card);
  for (const key of db.keys()) handlers[0]({key});
  const result = {first,reposts:2,seen:3,applied:1,interview:true};
  assert.deepEqual(a.read(card),result);
  assert.deepEqual(make().read(card),result);
  assert.deepEqual(a.read({...card,id:'222',company:'other'}),empty);
  assert.ok(!JSON.stringify([...db]).includes('secret'));
  a.clear();
  assert.deepEqual(make().read(card),{...empty,interview:true});
  assert.equal(a.toggleInterview(card),false);
  assert.deepEqual(a.read(card),empty);
  for (let i=0;i<5000;i++) a.record({...card,id:i});
  assert.ok(a.read(card).seen<=4096);
  assert.equal(make().read(card).seen,a.read(card).seen);
  console.log('History checks passed');
}
