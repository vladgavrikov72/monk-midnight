/* WoW 12.1.7.71586 ruRU: ItemSparse + SpellItemEnchantment. A gem uses
 * an item ID, a raw enchant uses an enchant ID. These spaces overlap. */
window.AtlasItemRU=(()=>{
 'use strict';
 const chunks=new Map(),values=new Map(),queries=new Map(),valid=id=>Number.isSafeInteger(id)&&id>0&&id<2147483648;
 const clean=s=>typeof s==='string'&&/[а-яё]/i.test(s)?s.replace(/\|c(?:nIQ\d+:|[0-9a-f]{8})|\|r/gi,'').trim().slice(0,240):'';
 const key=(id,type)=>type+(id>>>11);
 const local=(id,type)=>clean(chunks.get(key(id,type))?.[id])||values.get(type+id);
 function name(id,obj,type='i'){
  return local(id,type)||clean(obj?.name_ru)||clean(obj?.name)||(type==='e'?'Чары №':'Предмет №')+id
 }
 const running=new Map();
 async function json(url){
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),5800);
  try{
   const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:c.signal});
   if(!r.ok)throw Error('No data');
   return await r.json()
  } finally {clearTimeout(timer)}
 }
 function read(part){
  if(chunks.has(part))return Promise.resolve();
  if(!running.has(part))running.set(part,json('assets/ru-71586/'+part+'.json').then(data=>{
   if(data&&typeof data==='object')chunks.set(part,data)
  }).catch(()=>{}).finally(()=>running.delete(part)));
  return running.get(part)
 }
 function missing(id){
  if(queries.has(id))return queries.get(id);
  const p=json('https://nether.wowhead.com/tooltip/item/'+id+'?dataEnv=1&locale=7')
    .then(x=>{const title=clean(x?.name);if(title)values.set('i'+id,title)})
    .catch(()=>{}).finally(()=>queries.delete(id));
  queries.set(id,p);return p
 }
 function extras(obj,field){
  const ids=new Map(),ench=field==='enchants';
  if(!obj)return [];
  // Raider.IO may supply one detail per socket or one detail per gem ID.
  // They describe the same sockets as the raw array, so never sum the two.
  const raw=Array.isArray(obj[field])?obj[field]:[];
  if(!ench){
   const counts=new Map();
   for(const id of raw)if(valid(id))counts.set(id,(counts.get(id)||0)+1);
   for(const x of (Array.isArray(obj.gems_detail)?obj.gems_detail:[])){
    if(!valid(x?.id))continue;
    const entry=ids.get(x.id)||{id:x.id,type:'i',obj:x,count:0};
    entry.count+=valid(x.count)?x.count:1;
    ids.set(x.id,entry)
   }
   for(const [id,n] of counts){
    const entry=ids.get(id)||{id,type:'i',count:0};
    entry.count=Math.max(entry.count,n);
    ids.set(id,entry)
   }
   return [...ids.values()]
  }
  // An enchant detail is an item ID. The raw enchant IDs belong to a
  // different dictionary and cannot be deduplicated against those item IDs.
  for(const x of (Array.isArray(obj[field+'_detail'])?obj[field+'_detail']:[])){
   if(valid(x?.id))ids.set(x.id,{id:x.id,type:'i',obj:x})
  }
  if(!ids.size){
   for(const x of (Array.isArray(obj.enchants_detail)?obj.enchants_detail:[])){
    const id=x?.enchantment_id;if(valid(id))ids.set(id,{id,type:'e',obj:x})
   }
   for(const id of raw)if(valid(id)&&!ids.has(id))ids.set(id,{id,type:'e'});
   if(!ids.size&&valid(obj.enchant))ids.set(obj.enchant,{id:obj.enchant,type:'e'})
  }
  return [...ids.values()]
 }
 async function load(items,signal,update){
  const parts=new Set(),itemIds=new Set();
  for(const x of Object.values(items).slice(0,22)){
   if(!valid(x?.item_id))continue;
   for(const {id,type} of [{id:x.item_id,type:'i'},...extras(x,'gems'),...extras(x,'enchants')]){
    if(type==='i')itemIds.add(id);
    if(type==='i'?id<300000:id<10240)parts.add(key(id,type))
   }
  }
  await Promise.all([...parts].map(read));
  if(signal.aborted)return;
  update();
  // Only numeric item IDs missing from the game build are requested externally.
  const queue=[...itemIds].filter(id=>!local(id,'i'));
  await Promise.all(Array.from({length:Math.min(3,queue.length)},async()=>{
   while(queue.length&&!signal.aborted){await missing(queue.shift());if(!signal.aborted)update()}
  }))
 }
 return Object.freeze({name,extras,load});
})();
