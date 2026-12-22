import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {app} from './api.mjs';
import {normalizeRio} from './rio.mjs';

// Synthetic records only. No requests are sent to a game service.
const input={region:'EU',realm:'howling-fjord',name:'Тестовый'};
const query={...input,region:'eu',name:input.name.toLowerCase()};
const origin='https://vladgavrikov72.github.io';
const at='2026-01-03T08:00:00.000Z';
const media='https://render.worldofwarcraft.com/eu/character/howling-fjord/1/257';
const code=prefix=>prefix+'A'.repeat(60);
function example(){
 return {name:input.name,region:'eu',realm:'Howling Fjord',class:'Monk',active_spec_name:'Mistweaver',active_spec_role:'HEALING',
  last_crawled_at:'2026-01-02T00:00:00.000Z',race:'Night Elf',faction:'Alliance',
  thumbnail_url:media+'-avatar.jpg?alt=/wow/static/images/2d/avatar/4-1.jpg',
  gear:{updated_at:'2026-01-01T10:00:00Z',item_level_equipped:320,items:{
   head:{item_id:101,name:'Hat',item_level:323,icon:'INV_Helm-01',item_quality:4,enchant:1001,enchants:[1001],enchants_detail:[{id:555}],gems:[501,501]},
   mainhand:{item_id:102,enchants:[],gems:[]},offhand:{item_id:103},shirt:{item_id:104},tabard:{item_id:105}
  }},talentLoadout:{loadout_spec_id:270,loadout_text:code('C4Q')},unrelated:'not-for-client'}
}
function fixture(t,respond=()=>Response.json(example())){
 const requests=[];let time=Date.parse(at);
 const request=async(url,opts)=>{requests.push({url,opts});return respond(url,opts,requests.length)};
 const server=app({request,now:()=>time}).listen(0,'127.0.0.1');
 t.after(()=>server.close());
 const call=async(body=input,{endpoint='/v1/raider',headers={},method='POST',signal}={})=>{
  if(!server.listening)await once(server,'listening');
  const response=await fetch('http://127.0.0.1:'+server.address().port+endpoint,{signal,method,
   headers:{origin,'content-type':'application/json',...headers},body:method==='POST'?JSON.stringify(body):undefined});
  const raw=await response.text();
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert(!raw.includes('not-for-client'));
  return {status:response.status,headers:response.headers,data:raw?JSON.parse(raw):null}
 };
 return {requests,call,advance:n=>{time+=n*1000}}
}
test('Raider.IO uses public profiles only and never caches them',async t=>{
 const {call,requests}=fixture(t);
 for(let i=0;i<2;i++){
  const {status,data,headers}=await call();
  assert.equal(status,200);assert.equal(headers.get('access-control-allow-origin'),origin);
  assert.equal(data.source,'rio');assert.equal(data.fetchedAt,at);assert.equal(data.profile.level,null);
  assert.equal(data.profile.updatedAt,'2026-01-01T10:00:00.000Z');
  assert.equal(data.profile.talents,code('C4Q'));assert.equal(data.profile.spec,'mistweaver');
  assert.deepEqual(data.profile.items.map(x=>x.slot),['head','main_hand','off_hand']);
  assert.equal(data.profile.avatar,media+'-avatar.jpg');assert.equal(data.profile.render,media+'-main-raw.png');
  assert.equal(data.profile.race,'Night Elf');assert.equal(data.profile.faction,'alliance');assert.equal(data.profile.ilvl,320);
  assert.deepEqual(data.profile.items[0],{slot:'head',id:101,name:'Hat',ilvl:323,icon:'inv_helm-01',quality:4,enchant:1001,enchantItem:555,enchantName:'',gems:[501,501],upgrade:null,maxUpgrade:null});
  assert.equal(data.profile.items[1].enchant,null);assert.deepEqual(data.profile.items[1].gems,[]);
  assert.equal(data.profile.items[2].gems,null);
 }
 assert.equal(requests.length,2);
 const {url,opts}=requests[0],u=new URL(url);
 assert.equal(u.origin+u.pathname,'https://raider.io/api/v1/characters/profile');
 assert.deepEqual(Object.fromEntries(u.searchParams),{region:'eu',realm:input.realm,name:input.name,fields:'gear,talents'});
 assert.deepEqual(opts.headers,{Accept:'application/json'});assert.equal(opts.credentials,'omit');
 assert.equal(opts.redirect,'error');assert.equal(opts.cache,'no-store');assert(opts.signal instanceof AbortSignal);
});
test('Only public Retail CDN thumbnails matching this realm produce portrait URLs',()=>{
 const thumb=media+'-avatar.jpg';
 for(const thumbnail_url of [null,42,'',thumb.replace('https:','http:'),thumb.replace('.com/','.com.example.net/'),
  thumb.replace('.com/','.com:4000/'),thumb.replace('https://','https://user@'),thumb.replace('/eu/','/us/'),
  thumb.replace('howling-fjord','another-realm'),thumb.replace('howling-fjord','%2F'),thumb.replace('howling-fjord','%GG'),
  thumb.replace('/1/','/999/'),thumb.replace('/1/','/../'),thumb.replace('avatar.jpg','main.jpg'),thumb+'#fragment']){
  const p=normalizeRio({...example(),thumbnail_url},query);
  assert.equal(p.avatar,'');assert.equal(p.render,'');assert.equal(p.items.length,3)
 }
 const path=media.replace('howling-fjord','chants-%C3%A9ternels');
 const p=normalizeRio({...example(),realm:'Chants éternels',thumbnail_url:path+'-avatar.jpg'}, {...query,realm:'chants-éternels'});
 assert.equal(p.avatar,path+'-avatar.jpg');assert.equal(p.render,path+'-main-raw.png')
});
test('Optional Armory metadata stays bounded, ilvl uses equipped gear only',()=>{
 const d=example();d.race='<tag>';d.faction='unknown';d.gear.item_level_equipped=undefined;d.gear.item_level_total=387;
 for(const icon of [42,null,'','../bad','name.jpg','a'.repeat(129),'img?query','<img>','a/../b','https://example.net']){
  d.gear.items.head.icon=icon;
  const p=normalizeRio(d,query);
  assert.equal(p.items[0].icon,'');assert.equal(p.race,'');assert.equal(p.faction,'');assert.equal(p.ilvl,null)
 }
 for(const quality of [0,4,8,-1,9,3.8,'4',null]){
  d.gear.items.head.item_quality=quality;
  assert.equal(normalizeRio(d,query).items[0].quality,[0,4,8].includes(quality)?quality:null)
 }
 d.gear.item_level_equipped=336.25;
 assert.equal(normalizeRio(d,query).ilvl,336.25)
});
test('Both origins, method, preflight, input size and validation use common guards',async t=>{
 const {call,requests}=fixture(t);
 const site='https://monk-midnight.vladgavrikov72.chatgpt.site';
 const preflight=await call(input,{method:'OPTIONS',headers:{origin:site}});
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),site);
 assert.equal(preflight.headers.get('access-control-allow-methods'),'POST, OPTIONS');
 for(const [args,status] of [[{method:'GET'},405],[{headers:{origin:'https://example.net'}},403],[{headers:{'content-type':'text/plain'}},415],[{endpoint:'/v1/raider?name=X'},404]]){
  assert.equal((await call(input,args)).status,status)
 }
 for(const change of [{name:''},{name:'А&foo'},{region:'xx'},{realm:'../other'},{url:'https://example.net'},{token:'ignored'}]){
  assert.equal((await call({...input,...change})).status,400)
 }
 assert.equal((await call({...input,name:'Ю'.repeat(700)})).status,413);
 assert.equal(requests.length,0)
});
test('Normalized active Monk spec agrees with role, loadout ID and v2 export header',()=>{
 for(const [active_spec_name,active_spec_role,loadout_spec_id,prefix] of [['Brewmaster','TANK',268,'CwQ'],['Windwalker','DPS',269,'C0Q'],['Mistweaver','HEALING',270,'C4Q']]){
  const d={...example(),active_spec_name,active_spec_role,talentLoadout:{loadout_spec_id,loadout_text:code(prefix)}};
  assert.equal(normalizeRio(d,query).spec,active_spec_name.toLowerCase())
 }
 for(const patch of [{region:'us'},{name:'Другой'},{realm:'Other Realm'},{active_spec_name:'Frost'},{active_spec_role:'DPS'},
  {talentLoadout:{loadout_spec_id:269}},{talentLoadout:{loadout_text:code('CwQ')}},{talentLoadout:{loadout_text:'broken'}},{gear:{items:{neck:{item_id:-1}}}}]){
  assert.throws(()=>normalizeRio({...example(),...patch},query),{code:'INVALID_RESPONSE'})
 }
 assert.throws(()=>normalizeRio({...example(),class:'Mage'},query),{code:'NOT_MONK'});
 for(const patch of [{active_spec_name:null},{gear:null},{gear:{items:{shirt:{item_id:111}}}}]){
  assert.throws(()=>normalizeRio({...example(),...patch},query),{code:'INCOMPLETE'})
 }
});
test('Missing and inconsistent data stay unknown. Localized realm requires a matching identity',()=>{
 const d=example();d.talentLoadout=null;d.gear.updated_at='invalid';d.gear.items.head.enchants=[101,102];d.gear.items.head.gems=[false];d.realm='Ревущий фьорд';
 d.profile_url='https://raiderio.com/characters/eu/howling-fjord/'+encodeURIComponent(input.name);
 const p=normalizeRio(d,query);
 assert.equal(p.updatedAt,d.last_crawled_at);assert.equal(p.talents,'');assert.equal(p.level,null);
 assert.equal(p.items[0].enchant,null);assert.equal(p.items[0].gems,null);
 d.profile_url='https://example.net/characters/eu/howling-fjord/'+input.name;
 assert.throws(()=>normalizeRio(d,query),{code:'INVALID_RESPONSE'})
});
test('Raider.IO 429 is respected independently and stops upstream retries',async t=>{
 const {call,requests,advance}=fixture(t,(_url,_opts,n)=>n===1?new Response('not-for-client',{status:429,headers:{'Retry-After':'18'}}):Response.json(example()));
 const first=await call();assert.equal(first.status,429);assert.equal(first.headers.get('retry-after'),'18');
 advance(4);assert.deepEqual((await call()).data,{error:'TOO_MANY',retryAfter:14});assert.equal(requests.length,1);
 assert.equal((await call(input,{endpoint:'/v1/character'})).status,404);
 advance(14);assert.equal((await call()).status,200);assert.equal(requests.length,2)
});
for(const [status,expected,code] of [[400,400,'INVALID_INPUT'],[403,403,'PRIVATE'],[404,404,'NOT_FOUND'],[503,502,'UNAVAILABLE']]){
 test('Upstream HTTP '+status+' maps to '+code,async t=>{
  const {call}=fixture(t,()=>new Response('not-for-client',{status}));
  const r=await call();assert.equal(r.status,expected);assert.deepEqual(r.data,{error:code})
 })
}
test('Bound both declared and actual response size and isolate malformed responses',async t=>{
 const {call}=fixture(t,(_u,_o,n)=>{
  if(n===1)return Response.json(example(),{headers:{'content-length':'2000001'}});
  if(n===2)return Response.json({...example(),extra:'a'.repeat(2000001)});
  if(n===3)return new Response('invalid json');
  if(n===4)throw new DOMException('timeout','TimeoutError');
  throw new Error('not-for-client')
 });
 for(const expected of ['INVALID_RESPONSE','INVALID_RESPONSE','INVALID_RESPONSE','TIMEOUT','UNAVAILABLE'])assert.equal((await call()).data.error,expected)
});
test('Request counter rejects the seventeenth lookup without an upstream call',async t=>{
 const {call,requests}=fixture(t);
 for(let i=0;i<16;i++)assert.equal((await call()).status,200);
 const limited=await call();assert.equal(limited.status,429);assert(limited.headers.has('retry-after'));assert.equal(requests.length,16)
});

test('Only show a scroll for one consistent enchantment and a valid item id',()=>{
 const d=example(),head=d.gear.items.head;
 const item=()=>normalizeRio(d,query).items[0];
 head.enchants_detail[0].name='Fine enchant';
 assert.equal(item().enchantName,'Fine enchant');assert.equal(item().enchantItem,555);
 head.enchants=[1011];assert.equal(item().enchantItem,undefined);
 head.enchants=[1001];head.enchants_detail.push({id:556});assert.equal(item().enchantItem,undefined);
 head.enchants_detail=[{id:-1}];assert.equal(item().enchantItem,undefined)
});
