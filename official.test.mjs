import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasOfficialRoute} from './official.mjs';

const origin='https://azeroth-atlas-ru.vladgavrikov72.chatgpt.site';
const input={name:'Тестовый',realm:'howling-fjord',region:'eu'};
const path='/api/atlas/blizzard',t0=Date.UTC(2026,11,22);
const fail=(code,retryAfter=0)=>Object.assign(new Error(code),{code,retryAfter});
const delayOf=response=>Math.min(86400,Number(response.headers.get('retry-after'))||60);
function validate(data){
 if(Object.keys(data).sort().join()!=='name,realm,region'||!['eu','us','kr','tw'].includes(data.region)||
  !/^[\p{L}]{2,24}$/u.test(data.name)||!/^[\p{L}\d]+(-[\p{L}\d]+)*$/u.test(data.realm))
  throw fail('INVALID_INPUT');
 return {...data,name:data.name.toLowerCase()}
}
function row(type='HEAD'){
 return {id:12345,item:{id:12345},name:'Шлем испытаний',level:{value:340},slot:{type},
  media:{content:{assets:[{key:'icon',value:'https://render.worldofwarcraft.com/eu/icons/56/9876.jpg'}]}},
  quality:{type:'EPIC'},bonus_list:[101,202],stats:[{irrelevant:true}]}
}
function character(gear={head:row()}){
 return {name:input.name,realm:{slug:input.realm},region:'eu',lastUpdatedTimestamp:{epoch:t0-1000},
   gear,unrelated:'ignore',guild:{name:'unrelated'},account:'ignore'}
}
const wrap=c=>'<html><script>void 0</script><script id="model"> model = '+
 JSON.stringify({reactMounts:[{id:'character-profile-mount',initialState:{character:c}}]})+';</script></html>';
const html=(text=wrap(character()),status=200,headers={})=>new Response(text,{status,headers:{'content-type':'text/html; charset=utf-8',...headers}});
function fixture(provider=()=>html()){
 let time=t0;
 const calls=[];
 const handler=atlasOfficialRoute({validate,fail,delayOf,now:()=>time,request:async(url,params)=>{
  calls.push({url,...params});
  return provider(url,params)
 }});
 function call(fields={},options={}){
  const url=options.url||path+'?'+new URLSearchParams({...input,...fields});
  const headers=new Headers();
  const req={method:'GET',url,headers:{origin},...options};
  return handler(req,{setHeader:(k,v)=>headers.set(k,v)},(status,data)=>({status,data,headers}))
 }
 return {call,calls,advance:ms=>{time+=ms}}
}

test('Accept one normalized identity, send a credential-free GET, return only verified equipment',async()=>{
 const head={...row(),enchantments:[
  {enchantment_id:11,enchantment_slot:{type:'TEMPORARY'}},
  {enchantment_id:17,enchantment_slot:{type:'PERMANENT'},display_string:'Чары:',source_item:{id:82,name:'Нить света'}}],
  sockets:[{item:{id:111,name:'Сапфир'}},{item:{id:111,name:'Сапфир'}},{socket_type:{type:'PRISMATIC'}}]};
 const gear={head,offhand:null,rightFinger:{...row('FINGER_2'),enchantments:[{
  enchantment_id:41,enchantment_slot:{type:'PERMANENT'},display_string:'Чары: Быстрота'}]}};
 const f=fixture(()=>html(wrap(character(gear))));
 const answer=await f.call({}, {headers:{origin,authorization:'never-forward',cookie:'private'}});
 assert.equal(answer.status,200);
 assert.equal(answer.headers.get('access-control-allow-origin'),origin);
 assert.equal(answer.headers.get('vary'),'Origin');
 assert.deepEqual(Object.keys(answer.data).sort(),['checkedAt','items','name','realm','region','source','updatedAt']);
 assert.equal(answer.data.source,'blizzard');
 assert.equal(answer.data.checkedAt,new Date(t0).toISOString());
 assert.equal(answer.data.updatedAt,new Date(t0-1000).toISOString());
 assert.deepEqual(answer.data.items.head,{
  item_id:12345,item_level:340,name:'Шлем испытаний',icon:'9876',item_quality:4,
  bonuses:[101,202],enchant:17,enchants:[17],enchants_detail:[{enchantment_id:17,id:82,name:'Нить света'}],
  gems:[111,111],gems_detail:[{id:111,name:'Сапфир'},{id:111,name:'Сапфир'}],socket_count:3
 });
 assert.deepEqual(answer.data.items.finger2.enchants_detail,[{enchantment_id:41,name:'Быстрота'}]);
 assert.equal(answer.data.items.offhand,undefined);
 const [call]=f.calls;
 assert.equal(call.url,'https://worldofwarcraft.blizzard.com/ru-ru/worldsoul/eu/armory/character/howling-fjord/'+encodeURIComponent('тестовый'));
 assert.equal(call.method,'GET');assert.equal(call.redirect,'error');assert.equal(call.credentials,'omit');
 assert.deepEqual(call.headers,{Accept:'text/html'});assert.ok(call.signal instanceof AbortSignal)
});

test('All 18 game slots map to Raider.IO-style keys and external asset URLs are never returned',async()=>{
 const slots=['HEAD','NECK','SHOULDER','BACK','CHEST','SHIRT','TABARD','WRIST','HANDS','WAIST','LEGS','FEET',
  'FINGER_1','FINGER_2','TRINKET_1','TRINKET_2','MAIN_HAND','OFF_HAND'];
 const gear=Object.fromEntries(slots.map((slot,i)=>['slot'+i,row(slot)]));
 gear.slot0.media.content.assets[0].value='https://example.org/eu/icons/56/1234.jpg';
 gear.slot1.sockets=[{item:{id:111,name:'<img>'}}];
 const x=await fixture(()=>html(wrap(character(gear)))).call();
 assert.deepEqual(Object.keys(x.data.items),slots.map(k=>k.toLowerCase().replace('_','')));
 assert.equal(x.data.items.head.icon,undefined);
 assert.deepEqual(x.data.items.neck.gems_detail,[{id:111}])
});

test('Preflight, allowed browser origin and strict query validation',async()=>{
 const f=fixture();
 const pre=await f.call({},{method:'OPTIONS',url:path});
 assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-methods'),'GET, OPTIONS');
 assert.equal((await f.call({},{method:'POST'})).status,405);
 for(const other of ['null',origin+'.example.org','https://vladgavrikov72.github.io.evil.example','https://other.github.io','http://vladgavrikov72.github.io'])
  await assert.rejects(f.call({},{headers:{origin:other}}),{code:'WRONG_ORIGIN'});
 for(const fields of [{realm:'../account'},{region:'zz'},{name:'two/words'},{token:'private'},{name:'a'.repeat(1200)}])
  await assert.rejects(f.call(fields),{code:'INVALID_INPUT'});
 await assert.rejects(f.call({},{url:path+'?name=test&region=eu&name=other'}),{code:'INVALID_INPUT'});
 assert.equal(f.calls.length,0);
 assert.equal((await f.call({},{headers:{}})).headers.has('access-control-allow-origin'),false)
});

test('Reject redirects, non-HTML, oversized streams and invalid script data without evaluating JavaScript',async()=>{
 const ok=wrap(character());
 for(const provider of [
  ()=>html('wrong type',200,{'content-type':'application/json'}),
  ()=>html(ok,200,{'content-length':'5000000'}),
  ()=>html(' '.repeat(4194304)+ok),
  ()=>html('<html>Challenge</html>'),()=>html(ok+ok),
  ()=>html(ok.replace('model = ','model = globalThis.__atlasScriptRan=true; ')),
  ()=>html(ok.replace(';</script></html>',';globalThis.__atlasScriptRan=true;</script></html>')),
  ()=>html(ok.replace('character-profile-mount','other-page'))
 ])await assert.rejects(fixture(provider).call(),{code:'INVALID_RESPONSE'});
 assert.equal(globalThis.__atlasScriptRan,undefined);
 for(const status of [301,302,500,502])await assert.rejects(fixture(()=>html(ok,status)).call(),{code:'UNAVAILABLE'});
 await assert.rejects(fixture(()=>html('',404)).call(),{code:'NOT_FOUND'});
 await assert.rejects(fixture(()=>{throw new DOMException('timeout','TimeoutError')}).call(),{name:'TimeoutError'})
});

test('Reject mismatched identities and malformed gear without merging partial records',async()=>{
 for(const bad of [{region:'us'},{name:'Другой'},{realm:{slug:'other'}},{gear:[]},{gear:{head:row(),duplicate:row()}},
  ...[row('INVALID'),{...row(),name:'<script>'},{...row(),id:888},{...row(),level:{value:'340'}},
   {...row(),sockets:[{item:{id:0}}]},{...row(),sockets:Array(10).fill({})},
   {...row(),enchantments:[{enchantment_slot:{type:'PERMANENT'},enchantment_id:'12'}]}]
    .map(head=>({gear:{head}}))])
  await assert.rejects(fixture(()=>html(wrap({...character(),...bad}))).call(),{code:'INVALID_RESPONSE'});
 await assert.rejects(fixture(()=>html(wrap(character({})))).call(),{code:'INCOMPLETE'});
 await assert.rejects(fixture(()=>html(wrap({...character(),isPrivate:true}))).call(),{code:'PRIVATE'})
});

test('Coalesce requests, expire cached equipment, isolate clients and bound work',async()=>{
 const f=fixture();
 await Promise.all([f.call(),f.call({name:'тестовый'})]);
 await f.call();assert.equal(f.calls.length,1);
 f.advance(300001);await f.call();assert.equal(f.calls.length,2);
 for(let i=0;i<9;i++)await f.call();
 await assert.rejects(f.call(),{code:'TOO_MANY',retryAfter:60});
 await f.call({},{headers:{origin,'x-forwarded-for':'192.0.2.2'}});
 f.advance(60000);await f.call();
 const slow=fixture(()=>new Promise(()=>{}));
 for(const name of ['Аб','Ав','Аг'])void slow.call({name});
 await assert.rejects(slow.call({name:'Ад'}),{code:'TOO_MANY',retryAfter:10});
 assert.equal(slow.calls.length,3)
});

test('Respect provider cooldown and do not retry an access restriction',async()=>{
 const f=fixture(()=>html('',429,{'retry-after':'90'}));
 await assert.rejects(f.call(),{code:'TOO_MANY',retryAfter:90});
 f.advance(30000);
 await assert.rejects(f.call({name:'Аб'}),{code:'TOO_MANY',retryAfter:60});
 assert.equal(f.calls.length,1);
 f.advance(60001);
 await assert.rejects(f.call(),{code:'TOO_MANY'});
 assert.equal(f.calls.length,2);
 for(const status of [401,403,451]){
  const restricted=fixture(()=>html('',status));
  await assert.rejects(restricted.call(),{code:'UNAVAILABLE'});
  await assert.rejects(restricted.call({name:'Аб'}),{code:'UNAVAILABLE'});
  assert.equal(restricted.calls.length,1)
 }
});

test('The Atlas mirror can request public equipment and preflight with an exact origin',async()=>{
 const x=fixture(),mirror='https://vladgavrikov72.github.io';
 for(const method of ['OPTIONS','GET']){
  const result=await x.call({},{method,headers:{origin:mirror}});
  assert.equal(result.status,method==='OPTIONS'?204:200);
  assert.equal(result.headers.get('access-control-allow-origin'),mirror);
  assert.equal(result.headers.get('vary'),'Origin')
 }
});
