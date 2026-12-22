import test from 'node:test';
import assert from 'node:assert/strict';
import {app} from './api.mjs';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
const origin='https://vladgavrikov72.github.io';
const input={region:'eu',name:'Тестовый',realm:'howling-fjord'};
function fixture(t,scenario='',noKey=false){
 const key=randomUUID(),bearer=randomUUID();
 const env=noKey?{}:{BLIZZARD_CLIENT_ID:randomUUID(),BLIZZARD_CLIENT_SECRET:key};
 let grants=0,loads=0;
 const request=async(url,o)=>{
  if(url==='https://oauth.battle.net/token'){
   grants++;assert.equal(o.body,'grant_type=client_credentials');assert.equal(o.headers.Authorization,'Basic '+Buffer.from(env.BLIZZARD_CLIENT_ID+':'+key).toString('base64'));
   if(scenario==='bad')return new Response(key,{status:401});
   return Response.json({access_token:bearer+grants,expires_in:3600});
  }
  loads++;
  const u=new URL(url);
  assert.equal(u.hostname,'eu.api.blizzard.com');assert.equal(u.searchParams.get('namespace'),'profile-eu');assert.equal(u.searchParams.get('locale'),'ru_RU');
  assert(decodeURIComponent(u.pathname).startsWith('/profile/wow/character/howling-fjord/тестовый'));
  if(scenario==='refresh'&&o.headers.Authorization==='Bearer '+bearer+'1')return new Response(null,{status:401});
  assert.equal(o.headers.Authorization,'Bearer '+bearer+grants);
  if(typeof scenario==='number')return new Response(key,{status:scenario,headers:{'retry-after':'32'}});
  if(u.pathname.endsWith('/specializations'))return scenario==='partial'?new Response(null,{status:404}):Response.json({active_specialization:{id:270},specializations:[{specialization:{id:270},loadouts:[{is_active:true,talent_loadout_code:'C4Q'+'A'.repeat(60)}]}]});
  if(u.pathname.endsWith('/equipment'))return Response.json({equipped_items:[{slot:{type:'HEAD'},item:{id:123},level:{value:333}}]},{headers:{'Last-Modified':'Tue, 22 Dec 2026 01:00:00 GMT'}});
  return Response.json({id:42,name:'Тестовый',realm:{slug:'howling-fjord',name:'Ревущий фьорд'},level:90,character_class:{id:scenario==='mage'?8:10},active_spec:{id:270},private:key});
 };
 const server=app({env,request}).listen(0,'127.0.0.1');
 t.after(()=>server.close());
 const call=async(body=input,extra={},method='POST',endpoint='/v1/character')=>{
  if(!server.listening)await once(server,'listening');
  const response=await fetch('http://127.0.0.1:'+server.address().port+endpoint,{method,headers:{origin,'content-type':'application/json',...extra},body:method==='POST'?JSON.stringify(body):undefined});
  const raw=await response.text();
  assert(!raw.includes(bearer)&&!raw.includes(key));assert.match(response.headers.get('cache-control'),/no-store/);
  return {status:response.status,body:raw?JSON.parse(raw):null,h:response.headers};
 };
 return {call,stats:()=>[grants,loads]};
}
test('OAuth, Cyrillic name, live gear, talents, cache only the token',async t=>{
 const {call,stats}=fixture(t);
 const [a,b]=await Promise.all([call(),call()]);
 for(const {body,status,h} of [a,b]){
  assert.equal(status,200);assert.equal(h.get('access-control-allow-origin'),origin);assert.equal(body.profile.items[0].ilvl,333);
  assert.equal(body.profile.spec,'mistweaver');assert.equal(body.profile.realm,'Ревущий фьорд');assert.ok(body.profile.talents.startsWith('C4Q'));
  assert.equal(body.profile.updatedAt,'2026-12-22T01:00:00.000Z')
 }
 assert.deepEqual(stats(),[1,6])
});
test('origin, preflight, validation, method, content type, size',async t=>{
 const {call,stats}=fixture(t);
 assert.equal((await call(input,{origin:'https://example.org'})).status,403);
 assert.equal((await call(input,{},'OPTIONS')).status,204);
 assert.equal((await call(input,{},'GET')).status,405);
 assert.equal((await call(input,{'content-type':'text/plain'})).status,415);
 for(const patch of [{name:'у@м'}, {region:'zz'},{realm:'../path'},{token:'ignored'},{name:''},{name:[]}]){
  assert.equal((await call({...input,...patch})).status,400)
 }
 assert.equal((await call({...input,name:'w'.repeat(1800)})).status,413);
 assert.deepEqual(stats(),[0,0])
});
test('no credentials until added in Render',async t=>{
 const {call,stats}=fixture(t,'',true);
 assert.equal((await call(input,{},'GET','/healthz')).body.blizzardConfigured,false);
 assert.equal((await call()).body.error,'NOT_CONFIGURED');assert.deepEqual(stats(),[0,0])
});
for(const [scenario,code] of [[403,'PRIVATE'],[404,'NOT_FOUND'],[429,'TOO_MANY'],[503,'UNAVAILABLE'],['mage','NOT_MONK'],['bad','AUTH_FAILED']])test('error '+scenario,async t=>{
 const {call}=fixture(t,scenario);const {body,h}=await call();assert.equal(body.error,code);if(scenario===429)assert.equal(h.get('retry-after'),'32')
});
test('expired access token retries once',async t=>{
 const {call,stats}=fixture(t,'refresh');assert.equal((await call()).status,200);assert.deepEqual(stats(),[2,4])
});
test('no active talent loadout still permits gear advice',async t=>{
 const {call}=fixture(t,'partial');assert.equal((await call()).body.profile.talents,'')
});
test('rate limit',async t=>{
 const {call}=fixture(t,'',true);for(let n=0;n<16;n++)await call();assert.equal((await call()).status,429)
});
