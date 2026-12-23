// Read only the public Armory's embedded JSON. No cookies, account access,
// client-side code or fallback to private endpoints. If Blizzard disallows
// this request, defer to the documented OAuth character equipment API.
const origins=new Set(['https://atlaswow.ru','https://atlaswow.vladgavrikov72.chatgpt.site','https://azeroth-atlas-ru.vladgavrikov72.chatgpt.site','https://vladgavrikov72.github.io']);
const base='https://worldofwarcraft.blizzard.com/ru-ru/worldsoul/';
const maxBytes=4*1024*1024;
const slots=new Map(Object.entries({
 HEAD:'head',NECK:'neck',SHOULDER:'shoulder',BACK:'back',CHEST:'chest',SHIRT:'shirt',
 TABARD:'tabard',WRIST:'wrist',HANDS:'hands',WAIST:'waist',LEGS:'legs',FEET:'feet',
 FINGER_1:'finger1',FINGER_2:'finger2',TRINKET_1:'trinket1',TRINKET_2:'trinket2',
 MAIN_HAND:'mainhand',OFF_HAND:'offhand'
}));
const qualities=['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','ARTIFACT','HEIRLOOM','WOW_TOKEN'];
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const positive=(x,max=2000000)=>Number.isSafeInteger(x)&&x>0&&x<=max;
const label=x=>typeof x==='string'&&x.length<=200&&!/[<>\p{Cc}\p{Cf}\uFFFD]/u.test(x)?x.trim():'';
const lower=s=>typeof s==='string'?s.normalize('NFC').toLowerCase():'';

async function readModel(response,fail){
 const {headers,body}=response;
 if(!body||headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='text/html'||
    Number(headers.get('content-length'))>maxBytes)throw fail('INVALID_RESPONSE');
 const chunks=[];
 let size=0;
 for await(const chunk of body){
  size+=chunk.byteLength;
  if(size>maxBytes)throw fail('INVALID_RESPONSE');
  chunks.push(chunk)
 }
 const html=Buffer.concat(chunks).toString('utf8');
 const tag=/<script\s+id=(?:"model"|'model')\s*>/ig;
 const found=tag.exec(html),start=tag.lastIndex,end=html.indexOf('</script>',start);
 if(!found||end<0||tag.test(html))throw fail('INVALID_RESPONSE');
 const script=html.slice(start,end).trim();
 if(!/^model\s*=/.test(script))throw fail('INVALID_RESPONSE');
 let model;
 try{model=JSON.parse(script.replace(/^model\s*=\s*/,'').replace(/;$/,''))}
 catch{throw fail('INVALID_RESPONSE')}
 const mounts=model?.reactMounts;
 if(!Array.isArray(mounts)||mounts.length>16)throw fail('INVALID_RESPONSE');
 const profiles=mounts.filter(m=>m?.id==='character-profile-mount');
 if(profiles.length!==1)throw fail('INVALID_RESPONSE');
 return profiles[0].initialState?.character
}

function equipment(hero,person,checkedAt,fail){
 if(hero?.isPrivate===true||hero?.isHidden===true)throw fail('PRIVATE');
 if(!record(hero)||lower(hero.name)!==person.name||lower(hero.region)!==person.region||
    lower(hero.realm?.slug)!==person.realm||!record(hero.gear))throw fail('INVALID_RESPONSE');
 const items={},gear=Object.values(hero.gear);
 if(gear.length>32)throw fail('INVALID_RESPONSE');
 function list(xs,max=8){
  if(xs==null)return [];
  if(!Array.isArray(xs)||xs.length>max)throw fail('INVALID_RESPONSE');
  return xs
 }
 for(const row of gear){
  if(row==null)continue;
  const slot=slots.get(row?.slot?.type),id=row?.item?.id,level=row?.level?.value,name=label(row?.name);
  if(!slot||items[slot]||!positive(id)||!positive(level,2000)||!name||row.id!=null&&row.id!==id)
   throw fail('INVALID_RESPONSE');
  const sockets=list(row.sockets);
  const item={item_id:id,item_level:level,name,bonuses:list(row.bonus_list,64).filter(x=>positive(x)),
   enchants:[],enchants_detail:[],gems:[],gems_detail:[],socket_count:sockets.length};
  const quality=qualities.indexOf(row.quality?.type);
  if(quality>=0)item.item_quality=quality;
  const assets=row.media?.content?.assets;
  if(Array.isArray(assets)){
   const icon=assets.slice(0,8).find(a=>a?.key==='icon')?.value;
   const match=typeof icon==='string'&&/^https:\/\/render\.worldofwarcraft\.com\/(?:eu|us|kr|tw)\/icons\/\d{1,3}\/([a-z0-9_-]{1,120})\.jpg$/i.exec(icon);
   if(match)item.icon=match[1]
  }
  for(const socket of sockets){
   if(!record(socket))throw fail('INVALID_RESPONSE');
   if(socket.item==null)continue;
   const id=socket.item.id,name=label(socket.item.name);
   if(!positive(id))throw fail('INVALID_RESPONSE');
   item.gems.push(id);item.gems_detail.push({id,...name&&{name}})
  }
  for(const enchant of list(row.enchantments)){
   if(enchant?.enchantment_slot?.type!=='PERMANENT')continue;
   const key=enchant.enchantment_id,id=enchant.source_item?.id;
   if(!positive(key)||item.enchant)throw fail('INVALID_RESPONSE');
   const name=label(enchant.source_item?.name)||label(enchant.display_string).replace(/^(?:Чары|Enchanted):\s*/i,'');
   item.enchant=key;item.enchants.push(key);
   item.enchants_detail.push({enchantment_id:key,...positive(id)&&{id},...name&&{name}})
  }
  items[slot]=item
 }
 if(!Object.keys(items).length)throw fail('INCOMPLETE');
 const result={source:'blizzard',region:person.region,realm:person.realm,name:hero.name,checkedAt,items};
 const stamp=hero.lastUpdatedTimestamp?.epoch;
 if(Number.isSafeInteger(stamp)&&stamp>=1e12&&stamp<=Date.parse(checkedAt)+60000)result.updatedAt=new Date(stamp).toISOString();
 return result
}

export function atlasOfficialRoute({validate,delayOf,fail,request=fetch,now=Date.now}){
 const cache=new Map(),pending=new Map(),buckets=new Map();
 let reset=0,total=0,cooldown=0,restricted=0;
 const seconds=until=>Math.max(1,Math.ceil((until-now())/1000));
 function limit(req){
  if(now()>=reset){reset=now()+60000;total=0;buckets.clear()}
  const address=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',').at(-1).trim().slice(0,64);
  const hits=(buckets.get(address)||0)+1;
  if(hits>10||++total>60)throw fail('TOO_MANY',seconds(reset));
  buckets.set(address,hits)
 }
 async function load(person){
  const url=base+person.region+'/armory/character/'+encodeURIComponent(person.realm)+'/'+encodeURIComponent(person.name);
  const response=await request(url,{method:'GET',headers:{Accept:'text/html'},credentials:'omit',
   redirect:'error',signal:AbortSignal.timeout(7000)});
  try{
   if(response.status===429){
    const delay=delayOf(response);
    cooldown=Math.max(cooldown,now()+delay*1000);
    throw fail('TOO_MANY',delay)
   }
   if(response.status===404||response.status===410)throw fail('NOT_FOUND');
   if([401,403,451].includes(response.status)){
    restricted=now()+300000;
    throw fail('UNAVAILABLE')
   }
   if(response.status!==200||response.redirected)throw fail('UNAVAILABLE');
   const hero=await readModel(response,fail);
   return equipment(hero,person,new Date(now()).toISOString(),fail)
  }finally{
   if(response.body&&!response.bodyUsed)await response.body.cancel().catch(()=>{})
  }
 }
 function lookup(person){
  const key=[person.region,person.realm,person.name].join('/');
  const hit=cache.get(key);
  if(hit?.until>now())return hit.value;
  if(pending.has(key))return pending.get(key);
  if(now()<restricted)throw fail('UNAVAILABLE');
  if(now()<cooldown)throw fail('TOO_MANY',seconds(cooldown));
  if(pending.size>=3)throw fail('TOO_MANY',10);
  const work=load(person).then(value=>{
   if(cache.size>=200)cache.delete(cache.keys().next().value);
   cache.set(key,{value,until:now()+300000});
   return value
  }).finally(()=>pending.delete(key));
  pending.set(key,work);
  return work
 }
 return async(req,res,reply)=>{
  const origin=req.headers.origin;
  if(origin&&!origins.has(origin))throw fail('WRONG_ORIGIN');
  if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Expose-Headers','Retry-After');
  if(req.method==='OPTIONS'){
   res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');
   res.setHeader('Access-Control-Max-Age','600');
   return reply(204)
  }
  if(req.method!=='GET')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  limit(req);
  if(req.url.length>1024)throw fail('INVALID_INPUT');
  const params=new URL(req.url,'http://localhost').searchParams;
  if(params.size!==3)throw fail('INVALID_INPUT');
  const person=validate(Object.fromEntries(params));
  return reply(200,await lookup(person))
 }
}
