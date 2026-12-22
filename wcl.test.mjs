import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {app} from './api.mjs';

const origin='https://azeroth-atlas-ru.vladgavrikov72.chatgpt.site';
const realm='howling-fjord',name='Тестовый',region='eu',input={name,realm,region};
const api='/api/atlas/logs',auth='https://www.warcraftlogs.com/oauth/token',client='https://www.warcraftlogs.com/api/v2/client';
const encoded=x=>api+'?'+new URLSearchParams(x);
const t0=Date.UTC(2026,11,22);
const good={code:'vGr215Z2CpT3b6n8',title:'Raid evening',visibility:'public',startTime:t0-360000,endTime:t0-120000,zone:{name:'The Venomous Abyss'}};
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers});
const success=(rows=[good],extra={})=>json({data:{characterData:{character:{name,hidden:false,recentReports:{data:rows},...extra}}}});
const token=()=>json({access_token:'fixture-token',expires_in:3600,token_type:'Bearer'});
async function local(t,provider=()=>success(),opts={}){
 let time=t0;
 const calls=[];
 const server=app({wcl:{id:'fixture-id',secret:'fixture-secret',...opts},now:()=>time,request:async(url,params)=>{
  calls.push({url,...params});
  assert.ok(url===auth||url===client);
  if(url===auth&&!opts.auth)return token();
  return provider(url,params)
 }}).listen(0,'127.0.0.1');
 t.after(()=>server.close());await once(server,'listening');
 const path=(p,method='GET',site=origin)=>fetch('http://127.0.0.1:'+server.address().port+p,{method,headers:site?{origin:site}:{}});
 return {calls,path,call:(fields={})=>path(encoded({...input,...fields})),advance:ms=>{time+=ms}}
}

test('Unconfigured endpoint and preflight are explicit and side-effect free',async t=>{
 const x=await local(t,()=>assert.fail(),{id:'',secret:''});
 const pre=await x.path(api,'OPTIONS');assert.equal(pre.status,204);
 assert.equal(pre.headers.get('access-control-allow-methods'),'GET, OPTIONS');
 const res=await x.call();assert.equal(res.status,503);assert.equal(res.headers.get('access-control-allow-origin'),origin);
 assert.deepEqual(await res.json(),{error:'WCL_NOT_CONFIGURED'});assert.equal(x.calls.length,0)
});
test('Atlas origin is scoped to logs, public API only accepts GET and preflight',async t=>{
 const x=await local(t);
 assert.equal((await x.path('/v1/raider','OPTIONS')).status,403);
 assert.equal((await x.path(api,'POST')).status,405);
 for(const other of ['https://vladgavrikov72.github.io.evil.example','https://other.github.io','http://vladgavrikov72.github.io','null',origin+'.example.com']){
  const res=await x.path(encoded(input),'GET',other);
  assert.equal(res.status,403);assert.equal(res.headers.get('access-control-allow-origin'),null)
 }
 assert.equal(x.calls.length,0)
});
test('No dynamic GraphQL or provider or duplicate keys accepted',async t=>{
 const x=await local(t);
 for(const p of [api,encoded(input)+'&name=test',encoded({...input,query:'{}'}),encoded({...input,realm:'https://example.com/'}),encoded({...input,name:'raw"{}'}),encoded({...input,region:'zz'})])assert.equal((await x.path(p)).status,400);
 assert.equal(x.calls.length,0)
});
test('OAuth credentials stay on the server and only public normalized metadata leaves',async t=>{
 const x=await local(t,()=>success([good,{...good,visibility:'unlisted',code:'UnlistedPrivate1'},{...good,visibility:'private',code:'SecretReport001'},{...good,visibility:undefined,code:'UnknownReport01'},{...good,code:'//example.org'},good,{...good,code:'NewRecord123',startTime:t0,endTime:null,zone:null}],{owner:'private'}));
 const res=await x.call();assert.equal(res.status,200);assert.match(res.headers.get('Cache-Control'),/no-store/);
 const [a,b]=x.calls;
 assert.equal(a.url,auth);assert.equal(a.body,'grant_type=client_credentials');
 assert.equal(a.headers.Authorization,'Basic '+Buffer.from('fixture-id:fixture-secret').toString('base64'));
 assert.equal(a.headers['Content-Type'],'application/x-www-form-urlencoded');
 assert.equal(b.url,client);assert.equal(b.headers.Authorization,'Bearer fixture-token');
 for(const r of x.calls){assert.equal(r.method,'POST');assert.equal(r.redirect,'error');assert.equal(r.credentials,'omit')}
 const {query,variables}=JSON.parse(b.body);assert.deepEqual(variables,{name:name.toLowerCase(),region:'EU',realm});assert(!query.includes(name));assert.match(query,/recentReports/);
 assert.deepEqual(await res.json(),{source:'warcraftlogs',checkedAt:new Date(t0).toISOString(),reports:[
  {code:'NewRecord123',title:good.title,zone:'',startTime:t0,endTime:null},
  {code:good.code,title:good.title,zone:good.zone.name,startTime:good.startTime,endTime:good.endTime}
 ]})
});
test('Hidden and missing characters do not reveal reports',async t=>{
 for(const payload of [()=>success([good],{hidden:true}),()=>json({data:{characterData:{character:null}}}),()=>success([good],{recentReports:null})]){
  const x=await local(t,payload);assert.deepEqual((await (await x.call()).json()).reports,[])
 }
});
test('Concurrent reads coalesce and reports expire after five minutes',async t=>{
 const x=await local(t);
 const res=await Promise.all([x.call(),x.call({name:name.toUpperCase()}),x.call({region:'EU'})]);
 assert(res.every(r=>r.status===200));assert.equal(x.calls.length,2);
 x.advance(299999);await x.call();assert.equal(x.calls.length,2);
 x.advance(2);await x.call();assert.equal(x.calls.length,3);
 x.advance(3600000);await x.call();assert.equal(x.calls.length,5)
});
test('Expired access token is renewed once',async t=>{
 let n=0;const x=await local(t,()=>++n===1?json({},401):success());
 assert.equal((await x.call()).status,200);assert.deepEqual(x.calls.map(c=>c.url),[auth,client,auth,client])
});
test('Invalid credentials are not exposed and have a cooldown',async t=>{
 const x=await local(t,()=>json({error:'fixture-secret'},401),{auth:true});
 for(let i=0;i<2;i++){const res=await x.call();assert.equal(res.status,503);assert.deepEqual(await res.json(),{error:'WCL_AUTH_FAILED'})}
 assert.equal(x.calls.length,1)
});
test('Partial GraphQL results, mismatched response and invalid body fail closed',async t=>{
 for(const payload of [()=>json({errors:[{message:'fixture-secret'}],data:{characterData:{character:{name,hidden:false,recentReports:{data:[good]}}}}}),()=>success([good],{name:'Другой'}),()=>success([good],{hidden:undefined}),()=>new Response('not json'),()=>new Response('{}',{headers:{'content-length':'3000000'}})]){
  const x=await local(t,payload);const res=await x.call();assert.equal(res.status,502);assert.deepEqual(await res.json(),{error:'INVALID_RESPONSE'})
 }
});
test('Upstream rate limit applies to all reports while existing Monk limits remain independent',async t=>{
 const x=await local(t,()=>json({},429,{'retry-after':'90'}));
 for(const fields of [{},{name:'Ясный'}]){
  const res=await x.call(fields);assert.equal(res.status,429);assert.equal(res.headers.get('retry-after'),'90')
 }
 assert.equal(x.calls.length,2);x.advance(91000);await x.call();assert.equal(x.calls.length,3);
 assert.equal((await x.path('/healthz','GET',null)).status,200)
});
test('Per-address limit counts cache hits, expires after one minute',async t=>{
 const x=await local(t);
 for(let i=0;i<12;i++)assert.equal((await x.call()).status,200);
 assert.equal((await x.call()).status,429);x.advance(61000);assert.equal((await x.call()).status,200);
 assert.equal(x.calls.length,2)
});
test('Timeout and upstream errors remain generic',async t=>{
 for(const [provider,status]of [[()=>{throw new DOMException('fixture-secret','TimeoutError')},504],[()=>json({message:'fixture-secret'},503),502]]){
  const x=await local(t,provider),res=await x.call();
  assert.equal(res.status,status);assert.doesNotMatch(await res.text(),/fixture/)
 }
});

test('History uses only the newest public code for this player, with a separate bounded cache',async t=>{
 const x=await local(t,(_url,params)=>{
  const {query,variables}=JSON.parse(params.body);
  if(!query.includes('AtlasReportGear'))return success([good,{...good,code:'UnlistedPrivate1',startTime:t0,visibility:'private'}]);
  assert.deepEqual(variables,{code:good.code});
  const player={name,server:realm,combatantInfo:{gear:[{id:271519,itemLevel:344,permanentEnchant:7961,gems:[{id:240890}]}]}};
  return json({data:{reportData:{report:{...good,rankedCharacters:[{name,hidden:false,server:{slug:realm,region:{slug:region}}}],playerDetails:{playerDetails:{healers:[player]}}}}}})
 });
 for(const suffix of ['&gear=all','&gear=latest&gear=latest','&gear=latest&code=aaaaaaaa']){
  assert.equal((await x.path(encoded(input)+suffix)).status,400)
 }
 assert.equal(x.calls.length,0);
 assert.equal((await x.call()).status,200);
 const snapshots=await Promise.all([x.call({gear:'latest'}),x.call({gear:'latest'})]);
 for(const snapshot of snapshots)assert.deepEqual((await snapshot.json()).gear,{code:good.code,startTime:good.startTime,items:[{item_id:271519,item_level:344,gems:[240890],enchants:[7961]}]});
 assert.equal(x.calls.length,3);assert.equal((await (await x.call()).json()).reports.length,1);
});
test('History never requests hidden report details, metadata survives an upstream failure',async t=>{
 const hidden=await local(t,()=>success([good],{hidden:true}));
 assert.equal((await (await hidden.call({gear:'latest'})).json()).gear,null);assert.equal(hidden.calls.length,2);
 const bad=await local(t,(_url,params)=>params.body.includes('AtlasReportGear')?json({errors:[{}]}):success());
 assert.equal((await bad.call({gear:'latest'})).status,502);
 assert.equal((await (await bad.call()).json()).reports.length,1)
});

test('The Atlas mirror can read public logs without broadening the allowed origin',async t=>{
 const x=await local(t),mirror='https://vladgavrikov72.github.io';
 for(const method of ['OPTIONS','GET']){
  const res=await x.path(encoded(input),method,mirror);
  assert.equal(res.status,method==='OPTIONS'?204:200);
  assert.equal(res.headers.get('access-control-allow-origin'),mirror);
  assert.equal(res.headers.get('vary'),'Origin')
 }
});
