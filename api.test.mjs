import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {app} from './api.mjs';

const origin='https://vladgavrikov72.github.io';
const input={region:'eu',name:'Тестовый',realm:'howling-fjord'};
async function fixture(t){
 const calls=[];
 const server=app({request:async(url,options)=>{
  calls.push({url,options});
  return new Response(null,{status:503});
 }}).listen(0,'127.0.0.1');
 t.after(()=>server.close());
 await once(server,'listening');
 const call=(path,method='POST',data=input)=>fetch('http://127.0.0.1:'+server.address().port+path,{
  method,headers:{origin,'content-type':'application/json'},body:method==='POST'?JSON.stringify(data):undefined
 });
 return {call,calls}
}
test('Health reports only Raider.IO and keeps old clients on the same source',async t=>{
 const {call,calls}=await fixture(t);
 const res=await call('/healthz','GET');
 assert.equal(res.status,200);
 assert.equal(res.headers.get('access-control-allow-origin'),origin);
 assert.match(res.headers.get('cache-control'),/no-store/);
 assert.deepEqual(await res.json(),{ok:true,source:'rio',blizzardConfigured:false});
 assert.deepEqual(calls,[])
});
test('Retired routes reject profile requests and preflights without contacting a provider',async t=>{
 const {call,calls}=await fixture(t);
 for(const method of ['POST','OPTIONS','GET']){
  const res=await call('/v1/character',method);
  assert.equal(res.status,404);
  assert.deepEqual(await res.json(),{error:'NOT_FOUND'})
 }
 assert.equal((await call('/v1/raider','POST',{...input,name:[]})).status,400);
 assert.deepEqual(calls,[])
});
test('Failed public lookup cannot trigger a fallback to any other service',async t=>{
 const {call,calls}=await fixture(t);
 const res=await call('/v1/raider');
 assert.equal(res.status,502);
 assert.deepEqual(await res.json(),{error:'UNAVAILABLE'});
 assert.equal(calls.length,1);
 const [{url,options}]=calls;
 assert.equal(url,'https://raider.io/api/v1/characters/profile?region=eu&realm=howling-fjord&name='+encodeURIComponent(input.name)+'&fields=gear%2Ctalents');
 assert.deepEqual(options.headers,{Accept:'application/json'});
 assert.equal(options.credentials,'omit');
 assert.equal(options.redirect,'error')
});
