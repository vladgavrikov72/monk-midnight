import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {app} from './api.mjs';
import {watches,nextDaily,validJob} from './watches.mjs';

// Synthetic profiles only. No live database, CDN, account, job or game requests.
const day=86_400_000,minute=60_000,at=Date.parse('2026-12-22T03:37:00.000Z');
const token='9af0'.repeat(16),secret='synthetic-in-process-test-job-only';
const who={region:'eu',realm:'howling-fjord',name:'Тестовый'};
const fault=(code,retryAfter)=>Object.assign(new Error(code),{code,retryAfter});
const iso=t=>new Date(t).toISOString();
const signal=new AbortController().signal;
const result=(time,ilvl,person=who)=>({
 source:'rio',fetchedAt:iso(time),profile:{...person,spec:'mistweaver',ilvl,items:[{slot:'head',id:10,ilvl}]}
});
function clock(){
 let time=at-1;
 return {now:()=>time,advance:ms=>time+=ms}
}
// Emulate the store contract: atomic comparisons, fixed expiry for background
// writes, a renewable TTL for reads and a two-minute reservation of due tasks.
function memory(now){
 const rows=new Map(),due=new Map();
 function read(key){
  const row=rows.get(key);
  if(!row)return null;
  if(row.expires<=now()){rows.delete(key);return null}
  return row
 }
 return {rows,due,
  async get(key,renew=false){
   const row=read(key);
   if(row&&renew)row.expires=now()+30*day;
   return row?.value??null
  },
  async put(key,value,time,prev=''){
   const old=read(key);
   if(prev&&old?.value!==prev)return 0;
   rows.set(key,{value,expires:prev?old.expires:now()+30*day});
   due.set(key,time);return 1
  },
  async del(key,prev=''){
   if(prev&&read(key)?.value!==prev)return 0;
   due.delete(key);return Number(rows.delete(key))
  },
  async take(time){
   for(const [key,scheduled] of [...due].sort((a,b)=>a[1]-b[1])){
    if(scheduled>time)break;
    if(!read(key)){due.delete(key);continue}
    due.set(key,time+2*minute);return key
   }
   return null
  }
 }
}
function fixture(){
 const {now,advance}=clock(),db=memory(now),calls=[];
 let response=async person=>result(now(),330,person);
 const rio={async lookup(args,abort){
  assert.deepEqual(args,who);assert(abort instanceof AbortSignal);
  calls.push(args);
  return response(args)
 }};
 const worker=watches({db,rio,now});
 return {now,advance,db,rio,calls,worker,
  serve:fn=>{response=fn},
  watch:(id=token)=>worker.query('/v1/watch',{...who,token:id},signal),
  saved:(id=token)=>worker.query('/v1/saved',{token:id},signal),
  forget:(id=token)=>worker.query('/v1/forget',{token:id},signal)}
}
test('Refresh schedule is strictly the next 03:37 UTC, including year rollover',()=>{
 assert.equal(nextDaily(at-1),at);
 assert.equal(nextDaily(at),at+day);
 assert.equal(nextDaily(at+1),at+day);
 assert.equal(nextDaily(at+day-1),at+day);
 assert.equal(iso(nextDaily(Date.parse('2026-12-31T23:59:59Z'))),'2027-01-01T03:37:00.000Z')
});
test('One snapshot is served without a second lookup, then the job refreshes gear every day',async()=>{
 const f=fixture();
 const first=await f.watch();
 assert.deepEqual(first,{...result(at-1,330),remembered:true,nextAt:iso(at)});
 assert.deepEqual(await f.saved(),first);assert.equal(f.calls.length,1);
 assert.equal(f.db.rows.size,1);
 const [key]=f.db.rows.keys();
 assert.match(key,/^monk:p:[a-f0-9]{64}$/);assert(!key.includes(token));
 assert(!JSON.stringify([...f.db.rows]).includes(token));assert(!JSON.stringify([...f.db.due]).includes(token));
 assert.equal((await f.worker.tick()).updated,0);assert.equal(f.calls.length,1);
 f.advance(1);
 for(let i=1;i<=2;i++){
  f.serve(async()=>result(f.now(),330+i));
  assert.deepEqual(await f.worker.tick(),{updated:1,skipped:0,removed:0,more:false});
  const fresh=await f.saved();
  assert.equal(fresh.profile.ilvl,330+i);assert.equal(fresh.profile.items[0].ilvl,330+i);
  assert.equal(fresh.nextAt,iso(at+i*day));assert.equal(fresh.fetchedAt,iso(f.now()));
  assert(!JSON.stringify(fresh).includes(token));
  f.advance(day-1);
  assert.equal((await f.worker.tick()).updated,0);assert.equal(f.calls.length,1+i);
  f.advance(1)
 }
});
test('Forget removes both data and schedule, is idempotent and only affects that token',async()=>{
 const f=fixture(),other='2'.repeat(64);
 await f.watch();await f.watch(other);
 assert.deepEqual(await f.forget(),{ok:true});assert.deepEqual(await f.forget(),{ok:true});
 await assert.rejects(f.saved(),{code:'EXPIRED'});
 assert.equal((await f.saved(other)).profile.ilvl,330);
 assert.equal(f.db.rows.size,1);assert.equal(f.db.due.size,1);
 await f.forget(other);f.advance(day);
 assert.equal((await f.worker.tick()).updated,0);assert.equal(f.calls.length,2)
});
test('Background updates do not extend 30 days of inactivity, reads renew the subscription',async()=>{
 const f=fixture(),other='b'.repeat(64);
 await f.watch();await f.watch(other);
 f.advance(29*day);assert.equal((await f.worker.tick()).updated,2);
 assert.equal((await f.saved(other)).remembered,true);
 f.advance(day);
 await assert.rejects(f.saved(),{code:'EXPIRED'});
 assert.equal((await f.worker.tick()).updated,1);
 assert.equal(f.db.rows.size,1);assert.equal(f.db.due.size,1);
 assert.equal((await f.saved(other)).remembered,true)
});
test('A private response on a manual refresh removes the previous snapshot immediately',async()=>{
 const f=fixture();await f.watch();
 f.serve(async()=>{throw fault('PRIVATE')});
 await assert.rejects(f.watch(),{code:'PRIVATE'});
 await assert.rejects(f.saved(),{code:'EXPIRED'});
 assert.equal(f.db.due.size,0)
});
for(const code of ['PRIVATE','NOT_FOUND','NOT_MONK','INVALID_INPUT']){
 test('Job forgets unavailable or invalid profile on '+code,async()=>{
  const f=fixture();await f.watch();f.advance(1);
  f.serve(async()=>{throw fault(code)});
  assert.equal((await f.worker.tick()).removed,1);
  assert.equal(f.db.due.size,0);assert.equal(f.db.rows.size,0);
  await assert.rejects(f.saved(),{code:'EXPIRED'})
 })
}
for(const [code,wait] of [['TIMEOUT',1800],['UNAVAILABLE',1800],['TOO_MANY',73]]){
 test('Retain the prior data on '+code+' and retry only when due',async()=>{
  const f=fixture();const first=await f.watch();f.advance(1);
  f.serve(async()=>{throw fault(code,wait)});
  const stats=await f.worker.tick();
  assert.equal(stats.skipped,1);assert.equal(stats.updated,0);
  if(code==='TOO_MANY')assert.equal(stats.retryAfter,wait);
  const stale=await f.saved();
  assert.deepEqual(stale.profile,first.profile);assert.equal(stale.fetchedAt,first.fetchedAt);
  assert.equal(stale.issue,code==='TOO_MANY'?code:'UNAVAILABLE');assert.equal(stale.retryAt,iso(at+wait*1000));
  f.advance(wait*1000-1);await f.worker.tick();assert.equal(f.calls.length,2);
  f.advance(1);f.serve(async()=>result(f.now(),345));
  assert.equal((await f.worker.tick()).updated,1);
  const fresh=await f.saved();
  assert.equal(fresh.profile.ilvl,345);assert(!fresh.issue);assert(!fresh.retryAt)
 })
}
test('Batches contain at most 20 jobs and an upstream limit stops the batch',async()=>{
 const f=fixture();
 for(let i=1;i<=21;i++)await f.watch(i.toString(16).padStart(64,'0'));
 f.advance(1);f.serve(async()=>{throw fault('TOO_MANY',42)});
 const stopped=await f.worker.tick();
 assert.equal(stopped.skipped,1);assert.equal(stopped.more,true);assert.equal(f.calls.length,22);
 f.advance(42*1000);f.serve(async()=>result(f.now(),340));
 assert.deepEqual(await f.worker.tick(),{updated:20,skipped:0,removed:0,more:true});
 assert.deepEqual(await f.worker.tick(),{updated:1,skipped:0,removed:0,more:false})
});
test('A forgotten character stays forgotten while a delayed background request finishes',async()=>{
 const f=fixture();await f.watch();f.advance(1);
 const started=Promise.withResolvers(),pending=Promise.withResolvers();
 f.serve(async()=>{started.resolve();return pending.promise});
 const job=f.worker.tick();await started.promise;
 assert.equal((await f.worker.tick()).updated,0);
 await f.forget();pending.resolve(result(f.now(),341));assert.equal((await job).updated,0);
 await assert.rejects(f.saved(),{code:'EXPIRED'});
 assert.equal(f.db.due.size,0);assert.equal(f.calls.length,2)
});
for(const outcome of ['new snapshot','PRIVATE','TIMEOUT']){
 test('A delayed job cannot overwrite newer manual data on '+outcome,async()=>{
  const f=fixture();await f.watch();f.advance(1);
  const started=Promise.withResolvers(),pending=Promise.withResolvers();
  f.serve(async()=>{started.resolve();return pending.promise});
  const job=f.worker.tick();await started.promise;
  f.advance(1000);f.serve(async()=>result(f.now(),349));const latest=await f.watch();
  if(outcome==='new snapshot')pending.resolve(result(at,345));
  else pending.reject(fault(outcome));
  await job;
  assert.deepEqual(await f.saved(),latest);assert.equal(f.db.due.size,1)
 })
}
test('No database, storage failure or exhausted capacity preserves the immediate Raider.IO result',async()=>{
 const f=fixture(),body={...who,token};
 for(const db of [null,{async put(){return 0}},{async put(){throw Error('offline')}}]){
  const w=watches({db,rio:f.rio,now:f.now});
  const out=await w.query('/v1/watch',body,signal);
  assert.deepEqual(out,{...result(f.now(),330),remembered:false})
 }
 const w=watches({db:null,rio:f.rio,now:f.now});
 await assert.rejects(w.tick(),{code:'UNAVAILABLE'});
 await assert.rejects(w.query('/v1/saved',{token},signal),{code:'UNAVAILABLE'})
});
test('Job credentials must be configured and must match exactly',()=>{
 assert(!validJob('Bearer '+secret,undefined));assert(!validJob('Bearer test','test'));
 assert(!validJob(undefined,secret));assert(!validJob('Basic '+secret,secret));
 assert(!validJob('Bearer '+secret.toUpperCase(),secret));assert(validJob('Bearer '+secret,secret))
});
test('Loopback API authenticates scheduler, hides tokens, refreshes gear and has no listing route',async t=>{
 const {now,advance}=clock(),db=memory(now);
 let hits=0;
 const server=app({db,now,secret,request:async(url,options)=>{
  const u=new URL(url);
  assert.equal(u.host,'raider.io');assert.equal(u.searchParams.get('name'),who.name);
  assert(!url.includes(token));assert(!url.includes(secret));assert.deepEqual(options.headers,{Accept:'application/json'});
  const ilvl=330+(++hits);
  return Response.json({...who,class:'Monk',active_spec_name:'Mistweaver',
   gear:{items:{head:{item_id:123,item_level:ilvl}},item_level_equipped:ilvl}})
 }}).listen(0,'127.0.0.1');
 t.after(()=>server.close());await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port+'/v1/';
 const origin='https://vladgavrikov72.github.io',auth={authorization:'Bearer '+secret};
 async function call(path,status,body,headers={},method='POST'){
  const res=await fetch(base+path,{method,headers:{'content-type':'application/json',...headers},body:body&&JSON.stringify(body)});
  const text=await res.text();
  assert.equal(res.status,status,path+' '+text);
  assert.match(res.headers.get('cache-control'),/no-store/);
  const exchange=text+JSON.stringify([...res.headers]);assert(!exchange.includes(token));assert(!exchange.includes(secret));
  return JSON.parse(text)
 }
 const profile=await call('watch',200,{...who,token},{origin});
 assert.equal(profile.remembered,true);assert.equal(profile.profile.ilvl,331);
 assert.deepEqual(await call('saved',200,{token},{origin}),profile);
 await call('saved',400,{});await call('saved',400,{token:'ab'});
 await call('saved',400,{token,region:'eu'});await call('forget',400,{token,name:'abc'});
 await call('watch',400,{...who,token,extra:true});await call('saved',410,{token:'0'.repeat(64)});
 await call('saved',405,null,{},'GET');await call('list',404);
 await call('saved',403,{token},{origin:'https://example.net'});
 advance(1);
 await call('tick',404);
 await call('tick',404,null,{authorization:'Bearer '+secret.toUpperCase()});
 await call('tick',404,null,{...auth,origin});await call('tick',404,null,auth,'GET');
 assert.equal(hits,1);
 const stats=await call('tick',200,null,auth);
 assert.deepEqual(stats,{updated:1,skipped:0,removed:0,more:false});
 const fresh=await call('saved',200,{token},{origin});
 assert.equal(fresh.profile.ilvl,332);assert.equal(fresh.nextAt,iso(at+day));assert.equal(hits,2);
 await call('forget',200,{token},{origin});await call('saved',410,{token},{origin});
 assert.equal(db.rows.size,0);assert.equal(db.due.size,0)
});
