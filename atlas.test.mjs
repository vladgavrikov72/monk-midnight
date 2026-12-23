import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {app} from './api.mjs';
import {fightReport} from './atlas.mjs';
const origin='https://vladgavrikov72.github.io',path='/api/atlas/favorites';
test('Two clients only exchange a validated list of numeric specs with a rev check',async t=>{
 const records=new Map();
 const db={sync:async(k,op,rev,data)=>{
  assert.match(k,/^atlas:fav:[0-9a-f]{64}$/);const old=records.get(k);
  if(op==='get')return old||null;if(op==='delete')return +records.delete(k);
  if(op==='update'&&rev!==JSON.parse(old).rev)return 0;
  records.set(k,data);return data
 }};
 const s=app({db}).listen(0,'127.0.0.1');await once(s,'listening');t.after(()=>s.close());
 const send=async(data,site=origin)=>{const r=await fetch('http://127.0.0.1:'+s.address().port+path,{method:'POST',headers:{origin:site,'Content-Type':'application/json'},body:JSON.stringify(data)});return [r.status,await r.json()]};
 assert.equal((await send({op:'create',values:['personal']}))[0],400);
 assert.equal((await send({op:'create',values:[252]},'https://example.org'))[0],403);
 const [n,res]=await send({op:'create',values:[270,270,268]});assert.equal(n,200);
 const {token}=res;assert.equal(token.length,43);assert.deepEqual(res.values,[270,268]);
 assert.deepEqual((await send({op:'get',token}))[1],{rev:1,values:[270,268]});
 assert.equal((await send({op:'update',token,rev:1,values:[71]}))[1].rev,2);
 assert.equal((await send({op:'update',token,rev:1,values:[]}))[0],409);
 assert.equal((await send({op:'delete',token}))[0],200);
 assert.equal((await send({op:'get',token}))[0],410)
});
test('Only public fights and selected actor events, partial pages marked',async()=>{
 const code='AbCd123489',params=new URLSearchParams({report:code}),fail=x=>new Error(x);
 let r={code,visibility:'public',fights:[{id:2,startTime:120,endTime:130}],masterData:{actors:[{id:1,name:'Test'}]}};
 const load=()=>fightReport(params,async()=>({data:{reportData:{report:r}}}),fail);
 assert.equal((await load()).actors.length,1);params.set('actor',1);params.set('fight',2);
 for(const key of ['casts','buffs','hits','deaths'])r[key]={data:[]};
 r.casts.data=[{timestamp:130,type:'cast',sourceID:1},{timestamp:120,type:'cast',sourceID:3}];r.casts.nextPageTimestamp=138;
 r.hits.data=[{timestamp:125,type:'damage',targetID:1}];
 const out=await load();assert.equal(out.events.length,2);assert.equal(out.events[0].timestamp,125);assert(out.partial);
 r.visibility='unlisted';await assert.rejects(load,/NOT_FOUND/);params.set('actor','test');await assert.rejects(load,/INVALID_INPUT/);
});
test('Public fight pages use independent time offsets, including equal timestamps, with no repeats of finished streams',async()=>{
 const code='AbCd123489',params=new URLSearchParams({report:code,actor:30,fight:11});
 const page=(time=0,nextPageTimestamp=null)=>({data:time?[{timestamp:time,type:'applybuff',targetID:30}]:[],nextPageTimestamp});
 let n=0;
 const run=async(q,v)=>{
  assert.match(q,/allowUnlisted:false/);
  const r={code,visibility:'public'};
  if(n===0)Object.assign(r,{casts:page(),deaths:page(),buffs:page(50,90),hits:page(12,80)});
  if(n===1){
   assert.equal(v.buffsFrom,90);assert.equal(v.hitsFrom,80);
   assert.doesNotMatch(q,/casts:|deaths:/);assert.match(q,/startTime:\$buffsFrom/);
   Object.assign(r,{buffs:page(90,150),hits:page(90)})
  }
  if(n===2){assert.equal(v.buffsFrom,150);assert.doesNotMatch(q,/hits:/);r.buffs=page(155)}
  n++;return {data:{reportData:{report:r}}}
 };
 const out=await fightReport(params,run,x=>new Error(x));
 assert.equal(n,3);assert.equal(out.partial,false);
 assert.deepEqual(out.events.map(e=>e.timestamp),[12,50,90,90,155])
});
test('Drop the entire response if visibility changes during pagination, cap excessive page counts',async()=>{
 const code='AbCd123489',params=new URLSearchParams({report:code,actor:30,fight:11});
 let n=0,mode='unlisted';
 const run=async()=>{
  const report={code,visibility:n?mode:'public',casts:{data:[]},deaths:{data:[]},hits:{data:[]},buffs:{data:[],nextPageTimestamp:++n}};
  return {data:{reportData:{report}}}
 };
 await assert.rejects(fightReport(params,run,x=>new Error(x)),/NOT_FOUND/);
 n=0;mode='public';assert.equal((await fightReport(params,run,x=>new Error(x))).partial,true);assert.equal(n,8)
});
test('ATLASWOW receives scoped CORS on every Atlas endpoint',async t=>{
 const s=app({}).listen(0,'127.0.0.1');await once(s,'listening');t.after(()=>s.close());
 const check=(route,site)=>fetch('http://127.0.0.1:'+s.address().port+route,{method:'OPTIONS',headers:{origin:site}});
 for(const route of ['/api/atlas/favorites','/api/atlas/logs','/api/atlas/blizzard']){
  for(const site of ['https://atlaswow.ru','https://atlaswow.vladgavrikov72.chatgpt.site','https://azeroth-atlas-ru.vladgavrikov72.chatgpt.site',origin]){
   const resp=await check(route,site);
   assert.equal(resp.status,204,route+' '+site);
   assert.equal(resp.headers.get('access-control-allow-origin'),site,route)
  }
  for(const other of ['http://atlaswow.ru','https://www.atlaswow.ru','https://atlaswow.ru.example.org','https://atlaswow.ru:8443']){
   const resp=await check(route,other);
   assert.equal(resp.status,403,route+' '+other);
   assert.equal(resp.headers.get('access-control-allow-origin'),null,route)
  }
 }
 assert.equal((await check('/v1/raider','https://atlaswow.ru')).status,403)
});
