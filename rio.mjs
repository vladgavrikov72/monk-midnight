// Raider.IO's public Retail endpoint. Never forward cookies, client-supplied URLs
// or credentials. Only the upstream rate-limit deadline survives a request.
const specs=new Map([['brewmaster',[268,'TANK']],['windwalker',[269,'DPS']],['mistweaver',[270,'HEALING']]]);
const slots='head neck shoulder back chest wrist hands waist legs feet finger1 finger2 trinket1 trinket2 mainhand offhand'.split(' ');
const keys={mainhand:'main_hand',offhand:'off_hand'};
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const positive=(x,max=2147483647)=>Number.isSafeInteger(x)&&x>0&&x<=max?x:null;
const label=x=>typeof x==='string'&&x.length<=250?x.normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,' ').trim():'';
const slug=name=>name.toLowerCase().replace(/['’‘ʼ]/g,'').replace(/[\s-]+/g,'-');
function reject(code='INVALID_RESPONSE'){throw Object.assign(new Error(code),{code})}
function iso(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(value))return null;
 const n=Date.parse(value);return Number.isFinite(n)?new Date(n).toISOString():null
}
function matchRealm(data,query){
 if(slug(data.realm)===query.realm)return true;
 // Localized realm names can differ from their canonical slug. Only read the
 // slug from a matching Raider.IO identity. No URL from the response is fetched.
 try{
  const url=new URL(data.profile_url);
  if(url.protocol!=='https:'||!['raider.io','raiderio.com','www.raider.io','www.raiderio.com'].includes(url.hostname))return false;
  const parts=url.pathname.replace(/\/$/,'').split('/').map(x=>decodeURIComponent(x).normalize('NFC').toLowerCase());
  return parts.length===5&&parts[1]==='characters'&&parts[2]===query.region&&parts[3]===query.realm&&parts[4]===query.name
 }catch{return false}
}
function portraits(thumbnail,query){
 const empty={avatar:'',render:''};
 if(typeof thumbnail!=='string'||thumbnail.length>1024)return empty;
 // Match only the public Retail avatar path for this region and realm.
 // The full-size transparent PNG shares the same immutable directory and ID.
 // Drop Raider.IO's fallback query and never fetch CDN assets on the server.
 const match=/^https:\/\/render\.worldofwarcraft\.com\/(eu|us|kr|tw)\/character\/([^/?#\\]+)\/(\d{1,3})\/([1-9]\d{0,19})-avatar\.jpg(?:\?[^#]*)?$/.exec(thumbnail);
 if(!match||match[1]!==query.region||Number(match[3])>255)return empty;
 try{
  if(decodeURIComponent(match[2]).normalize('NFC').toLowerCase()!==query.realm)return empty;
  const path='https://render.worldofwarcraft.com/'+match[1]+'/character/'+encodeURIComponent(query.realm)+'/'+match[3]+'/'+match[4];
  return {avatar:path+'-avatar.jpg',render:path+'-main-raw.png'}
 }catch{return empty}
}
function loadout(data,specId){
 if(data==null)return '';
 if(!object(data)||(data.loadout_spec_id!=null&&data.loadout_spec_id!==specId))reject();
 const code=data.loadout_text;
 if(code==null||code==='')return '';
 if(typeof code!=='string'||code.length<26||code.length>2048||!/^[A-Za-z0-9+/]+={0,2}$/.test(code))reject();
 // Only the export header is checked here. The browser validates the actual tree.
 let bits=0;for(let i=0;i<4;i++)bits|=alphabet.indexOf(code[i])<<(6*i);
 if((bits&255)!==2)return '';
 if((bits>>>8)!==specId)reject();
 return code
}
function equipment(rows){
 if(rows==null)reject('INCOMPLETE');
 if(!object(rows)||Object.keys(rows).length>64)reject();
 const items=[];
 for(const raw of slots){
  const it=rows[raw];
  if(it==null)continue;
  if(!object(it)||!positive(it.item_id))reject();
  // enchants_detail contains item IDs, not the enchantment ID used by SimC.
  // An absent or contradictory field does not prove a missing enchantment.
  const enchant=positive(it.enchant);
  const agrees=it.enchants==null||(Array.isArray(it.enchants)&&it.enchants.length===1&&it.enchants[0]===enchant);
  const detail=agrees&&enchant&&Array.isArray(it.enchants_detail)&&it.enchants_detail.length===1?it.enchants_detail[0]:null;
  const scroll=positive(detail?.id);
  const gems=Array.isArray(it.gems)&&it.gems.length<=16&&it.gems.every(x=>positive(x))?[...it.gems]:null;
  const icon=typeof it.icon==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(it.icon)?it.icon.toLowerCase():'';
  const quality=Number.isInteger(it.item_quality)&&it.item_quality>=0&&it.item_quality<=8?it.item_quality:null;
  items.push({slot:keys[raw]||raw,id:it.item_id,ilvl:positive(it.item_level,9999),name:label(it.name),icon,quality,...(scroll?{enchantItem:scroll,enchantName:label(detail.name)}:{}),enchant:agrees?enchant:null,gems,upgrade:null,maxUpgrade:null})
 }
 if(!items.length)reject('INCOMPLETE');
 return items
}
export function normalizeRio(data,query){
 if(!object(data))reject();
 const name=label(data.name),realm=label(data.realm),region=label(data.region).toLowerCase();
 if(!name||!realm||!region||!label(data.class))reject('INCOMPLETE');
 if(name.toLowerCase()!==query.name||region!==query.region||!matchRealm({...data,realm},query))reject();
 if(label(data.class).toLowerCase()!=='monk')reject('NOT_MONK');
 const spec=label(data.active_spec_name).toLowerCase();
 if(!spec)reject('INCOMPLETE');
 const active=specs.get(spec);
 if(!active||(data.active_spec_role!=null&&data.active_spec_role!==active[1]))reject();
 const race=label(data.race),faction=label(data.faction).toLowerCase(),ilvl=data.gear?.item_level_equipped;
 return {name,realm,region,level:positive(data.level,999),spec,talents:loadout(data.talentLoadout,active[0]),
  ...portraits(data.thumbnail_url,query),race:/^[\p{L}][\p{L}\p{M} ’'-]{0,59}$/u.test(race)?race:'',
  faction:['alliance','horde','neutral'].includes(faction)?faction:'',
  ilvl:Number.isFinite(ilvl)&&ilvl>0&&ilvl<=9999?ilvl:null,
  items:equipment(data.gear?.items),updatedAt:iso(data.gear?.updated_at)||iso(data.last_crawled_at)}
}
export function raiderClient({request=fetch,now=Date.now,validate,smallJSON,delayOf,fail}){
 let cooldown=0;
 async function lookup(raw,signal){
  const query=validate(raw);
  if(now()<cooldown)throw fail('TOO_MANY',Math.ceil((cooldown-now())/1000));
  const args=new URLSearchParams({...query,name:raw.name.normalize('NFC').trim(),fields:'gear,talents'});
  const response=await request('https://raider.io/api/v1/characters/profile?'+args,{
   signal,redirect:'error',cache:'no-store',credentials:'omit',headers:{Accept:'application/json'}
  });
  try{
   if(response.status===429){
    const seconds=delayOf(response);
    cooldown=Math.max(cooldown,now()+seconds*1000);throw fail('TOO_MANY',seconds)
   }
   if(response.status===400)throw fail('INVALID_INPUT');
   if(response.status===404)throw fail('NOT_FOUND');
   if(response.status===403)throw fail('PRIVATE');
   if(!response.ok)throw fail('UNAVAILABLE');
   const profile=normalizeRio(await smallJSON(response),query);
   return {source:'rio',profile,fetchedAt:new Date(now()).toISOString()}
  }finally{
   if(response.body&&!response.bodyUsed&&!response.body.locked)await response.body.cancel().catch(()=>{})
  }
 }
 return {lookup}
}
