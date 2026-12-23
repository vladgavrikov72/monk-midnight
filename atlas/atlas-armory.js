'use strict';
window.AtlasArmory=(()=>{
 const day=86400000,oldKey='atlas.armory.v1',storeKey='atlas.armory.v2';
 const array=x=>Array.isArray(x)?x:[];
 const text=x=>typeof x==='string'?x.trim().slice(0,200):'';
 const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=x=>text(x).normalize('NFC').toLowerCase().replace(/ё/g,'е').replace(/[\s'’._-]/g,'');
 const num=x=>Number.isFinite(x)&&x>=0?x:null;
 const fmt=x=>num(x)===null?'—':x.toLocaleString('ru-RU',{maximumFractionDigits:1});
 const when=s=>Number.isFinite(new Date(s||'').getTime())?new Date(s).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'';
 const yesId=x=>Number.isSafeInteger(x)&&x>0&&x<2147483648;
 const svg={
  helmet:'M4 13V9a8 8 0 0 1 16 0v9l-5 3V11l5-3M4 8l5 3v10l-5-3v-5M12 2v5',
  necklace:'M3 3l2 7 7 4 7-4 2-7M12 14l3 3-3 5-3-5zM4 7l4 2M20 7l-4 2',
  shoulder:'M2 14l4-9 10-2 6 8-7 4-6-3zM4 16l5-2 6 3 5-3M5 19l4-2 6 3 4-3',
  cloak:'M8 3h8l2 4 3 13-9 2-9-2L6 7zM6 7h12M9 10L7 20m8-10 2 10',
  bracer:'M4 4h16l-2 16H6zM5 8h14M6 16h12M12 9l2 3-2 3-2-3z',
  glove:'M7 17l-5-7 2-2 4 4V4h3V2h3v2h3v2h3l-2 11zM8 17v4h10v-4',
  belt:'M2 7l6 1v8l-6-1zM16 8l6-1v8l-6 1M8 7h8v10H8zM12 12h4',
  pants:'M5 3h14l2 18h-6l-3-11-3 11H3zM5 7h14',
  boot:'M9 3h11l-2 10 2 7-16 1-1-4 8-5zM10 7h9M4 18l15-1',
  ring:'M7 5l2-3h6l2 3-5 5zM8 7a7.5 7.5 0 1 0 8 0M7 5h10',
  trinket:'M12 1l4 5 5 3-2 8-7 6-7-6-2-8 5-3zM12 6l4 5-4 6-4-6z',
  sword:'M8 13 17 3l5-1-1 5-10 9M6 11l7 7M9 15l-6 6m-1-2 3 3',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  external:'M14 4h6v6M20 4l-9 9M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  shield:'M12 2l8.4 3v6c0 4.6-3 8.5-8.4 11-5.4-2.5-8.4-6.4-8.4-11V5zM12 7l2.7 4L12 15l-2.7-4z',
  enchant:'M10 3c1 6 2 7 8 8-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-8ZM19 2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5',
  gem:'M6 4h12l4 6-10 11L2 10zM2 10h20M12 4l-4 6 4 11 4-11-4-6Z',
  gear:'M4 3h4l4 4 4-4h4l2 6-4 2v9l-6 2-6-2v-9L2 9zM8 3l1 5 3 2 3-2 1-5M6 16l6 2 6-2',
  raid:'M9 4V2l3 2 3-2v2a4 4 0 0 1 4 4v1l3 2-3 2v4l-7 5-7-5v-4l-3-2 3-2V8a4 4 0 0 1 4-4ZM8 10l2 2M16 10l-2 2M10 17l2-2 2 2',
  key:'M21 7a5 5 0 0 1-7.5 4.4L8 17l-2-2-3 3v3h4v-3h3l5.8-6M21 7a5 5 0 0 0-10 0l.1 1M16 6l1 1',
  log:'M4 20V4m0 16h16M8 16v-5m5 5V6m5 10V9',
  refresh:'M20 11a8 8 0 0 0-14-4L3 10m0-6v6h6M4 13a8 8 0 0 0 14 4l3-3m0 6v-6h-6',
  x:'M6 6l12 12M6 18 18 6',right:'M9 5l7 7-7 7',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2',
  calendar:'M6 4h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 2v5m8-5v5M4 10h16'
 };
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+svg[k]+'"/></svg>';
 const out=(url,title)=>'<a class="aaLink" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+' '+icon('external')+'</a>';
 const btn=(act,title,k)=>'<button type="button" class="aaBtn" data-aa="'+act+'">'+(k?icon(k):'')+esc(title)+'</button>';
 const race={'Night Elf':'Ночной эльф','Blood Elf':'Эльф крови','Void Elf':'Эльф Бездны',Dwarf:'Дворф',Human:'Человек',Troll:'Тролль',Orc:'Орк',Pandaren:'Пандарен',Tauren:'Таурен','Dark Iron Dwarf':'Дворф Чёрного Железа',Gnome:'Гном',Undead:'Нежить',Vulpera:'Вульпера',Draenei:'Дреней',Goblin:'Гоблин',Nightborne:'Ночнорождённый','Zandalari Troll':'Зандалар',Worgen:'Ворген',Earthen:'Земельник','Highmountain Tauren':'Таурен Крутогорья',Mechagnome:'Механогном','Kul Tiran':'Култирасец','Lightforged Draenei':'Озарённый дреней',"Mag'har Orc":'Маг’хар',Dracthyr:'Драктир',Haranir:'Харанир'};
 const regions={eu:'Европа',us:'Америка и Океания',tw:'Тайвань',kr:'Корея'};
 const worlds=()=>typeof monkWorlds==='object'?monkWorlds:window.ATLAS_REALMS||{};
 const names=w=>[w.name,w.slug,...array(w.aliases)].map(norm);
 const world=(r,s)=>array(worlds()[r]).find(w=>norm(s)&&names(w).includes(norm(s)));
 const valid=q=>q&&typeof q.region==='string'&&typeof q.name==='string'&&typeof q.realm==='string'&&Object.hasOwn(regions,q.region)&&world(q.region,q.realm)?.slug===q.realm&&/^\p{L}[\p{L}\p{M}]{1,23}$/u.test(q.name);
 const identity=q=>[q.region,q.realm,q.name.normalize('NFC').toLowerCase()].join('/');
 const zone=v=>{
  const id=norm(v);
  return window.ATLAS_LOCAL?.enc?.find(x=>x[2]==='zone'&&norm(x[0])===id)?.[1]||text(v)
 };
 function project(data,q){
  const char=text(data?.name);
  if(!char||norm(char)!==norm(q.name)||data.region!==q.region||(!text(data.class)&&data.officialOnly!==true))return null;
  const server=world(q.region,q.realm),same=names(server).includes(norm(data.realm));
  const canonical=/^https:\/\/(?:www\.)?raider(?:io\.com|\.io)\/characters\/([a-z]+)\/([^/?#]+)\/[^/?#]+/i.exec(text(data.profile_url));
  if(!same&&!(canonical&&canonical[1]===q.region&&canonical[2]===q.realm))return null;
  const specs=array(window.SPECS);
  const c=specs.find(s=>norm(s.cls)===norm(data.class)||norm(s.className)===norm(data.class));
  const spec=c&&specs.find(s=>s.cls===c.cls&&(norm(s.id)===norm(data.active_spec_name)||norm(s.name)===norm(data.active_spec_name)));
  const part=[q.region,q.realm,char.toLowerCase()].map(encodeURIComponent).join('/');
  let avatar='',model='';
  const raw=/^https:\/\/render\.worldofwarcraft\.com\/(eu|us|kr|tw)\/character\/([^/?#\\]+)\/(\d{1,3})\/([1-9]\d{0,19})-avatar\.jpg(?:\?[^#]*)?$/.exec(data.thumbnail_url);
  if(raw&&raw[1]===q.region&&raw[2]===q.realm&&Number(raw[3])<=255){
   const src='https://render.worldofwarcraft.com/'+q.region+'/character/'+encodeURIComponent(q.realm)+'/'+raw[3]+'/'+raw[4];
   avatar=src+'-avatar.jpg';model=src+'-main-raw.png'
  }
  const scores=array(data.mythic_plus_scores_by_season)[0]?.scores||{};
  const raids=Object.entries(data.raid_progression||{}).filter(([id,x])=>/^[\w-]{1,100}$/.test(id)&&yesId(x?.total_bosses));
  const biggest=raids.filter(([id,x])=>!id.startsWith('tier-')&&[x.mythic_bosses_killed,x.heroic_bosses_killed,x.normal_bosses_killed].some(n=>num(n)>0)).sort((a,b)=>b[1].total_bosses-a[1].total_bosses)[0];
  const base='https://www.warcraftlogs.com/character/'+part;
  return {data,q,char,c,spec,server,avatar,model,scores,raids,biggest,items:data.gear?.items||{},
   rio:'https://raider.io/characters/'+part,wow:'https://worldofwarcraft.blizzard.com/ru-ru/worldsoul/'+q.region+'/armory/character/'+encodeURIComponent(q.realm)+'/'+encodeURIComponent(char.toLowerCase()),
   wcl:base,logs:base+'?metric='+(spec?.role==='heal'?'hps':'dps')+'&mode=detailed'}
 }
 const slots={head:'Голова',neck:'Шея',shoulder:'Плечи',back:'Спина',chest:'Грудь',wrist:'Запястья',hands:'Кисти рук',waist:'Пояс',legs:'Ноги',feet:'Ступни',finger1:'Кольцо 1',finger2:'Кольцо 2',trinket1:'Аксессуар 1',trinket2:'Аксессуар 2',mainhand:'Правая рука',offhand:'Левая рука',shirt:'Рубашка',tabard:'Гербовая накидка'};
 const quality=['Низкое','Обычное','Необычное','Редкое','Эпическое','Легендарное','Артефакт','Наследуемое','Особое'];
 const dict=window.AtlasItemRU,label=i=>dict.name(i.item_id,i);
 const itemUrl=id=>'https://www.wowhead.com/ru/item='+id;
 const upgradeName=({id,type,obj,count})=>dict.name(id,obj,type)+(count>1?' ×'+count:'');
 const upgrades=item=>['enchants','gems'].flatMap(field=>dict.extras(item,field).map(extra=>({
  gem:field==='gems',name:upgradeName(extra)
 })));
 function itemText(slot,item){
  const real=yesId(item?.item_id),name=real?label(item):'Нет данных',ilvl=num(item?.item_level);
  const extra=real?upgrades(item):[];
  const accessible=[slots[slot],name,ilvl||'',...extra.map(x=>(x.gem?'Камень · ':'Чары · ')+x.name)].filter(Boolean).join(' · ');
  const detail=extra.map(x=>'<span class="aaUpgrade '+(x.gem?'aaGem':'aaEnchant')+'">'+
    icon(x.gem?'gem':'enchant')+'<span>'+esc(x.name)+'</span></span>').join('');
  return {accessible,html:'<small>'+slots[slot]+'</small><strong>'+esc(name)+'</strong>'+detail}
 }
 const slotOf=el=>el.dataset.aaSlot||el.dataset.aaEntry;
 const gearSelector='[data-aa-slot],[data-aa-entry]';
 // Prefer the local artwork for this item ID. Some profile providers send a
 // question mark (or an icon name missing from their CDN) for newer loot.
 const localArt=new Map();
 for(const boss of array(window.ATLAS_ENCOUNTER_EXTRA)){
  for(const item of array(boss.loot)){
   if(item.localIcon&&yesId(item.id)&&/^[a-z0-9_-]+$/i.test(item.icon))localArt.set(item.id,'assets/encounter-icons/'+item.icon+'.jpg')
  }
 }
 let indexPromise;
 function loadIconIndex(){
  // Item.IconFileDataID or its default ItemModifiedAppearance → ItemAppearance
  // in client 12.1.7.71586. The index contains only locally available files.
  return indexPromise??=fetch('assets/armory-icons/index.json?v=71586',{signal:AbortSignal.timeout?.(3500),credentials:'omit'})
   .then(r=>r.ok?r.json():Promise.reject()).then(index=>{
    for(const [path,ids] of Object.entries(index)){
     if(!/^(?:armory|encounter)-icons\/[a-z0-9_-]+\.jpg$/i.test(path))continue;
     for(const id of array(ids))if(yesId(id))localArt.set(id,'assets/'+path)
    }
   }).catch(()=>{indexPromise=null})
 }
 const iconKey=value=>{
  const k=yesId(value)?String(value):text(value).toLowerCase();
  return /^[a-z0-9_-]{1,128}$/.test(k)&&!/(?:question[_-]?mark|^question$|placeholder|^unknown$|^null$|^undefined$|^0*(?:134400|0)$)/.test(k)?k:''
 };
 function equipArt(stage,items,signal){
  const ready=loadIconIndex();
  async function draw(slot){
   const item=items[slot],id=item?.item_id;if(!yesId(id))return;
   const frames=stage.querySelectorAll('[data-aa-slot="'+slot+'"] .aaIcon,[data-aa-entry="'+slot+'"] .aaIcon');
   if(!frames.length)return;
   if(!localArt.has(id))await ready;
   if(signal.aborted)return;
   const local=localArt.get(id),file=local?.match(/\/(\d+)\.jpg$/)?.[1];
   const sources=[local];
   for(const name of [item.icon,item.altIcon,file].map(iconKey).filter(Boolean)){
    const numeric=/^\d+$/.test(name);
    sources.push((numeric?'https://render.worldofwarcraft.com/eu/icons/56/':'https://wow.zamimg.com/images/wow/icons/large/')+name+'.jpg')
   }
   for(const src of new Set(sources.filter(Boolean))){
    if(signal.aborted)return;
    const image=new Image(48,48);
    image.alt='';image.referrerPolicy='no-referrer';image.src=src;
    try{await image.decode()}catch{continue}
    if(signal.aborted)return;
    for(const frame of frames)frame.prepend(image.cloneNode());
    return
   }
  }
  for(const slot of Object.keys(slots))draw(slot)
 }
 // The slot remains identifiable even with a missing item or a blocked CDN.
 const slotGlyph={head:'helmet',neck:'necklace',shoulder:'shoulder',back:'cloak',chest:'gear',wrist:'bracer',hands:'glove',waist:'belt',legs:'pants',feet:'boot',finger1:'ring',finger2:'ring',trinket1:'trinket',trinket2:'trinket',mainhand:'sword',offhand:'shield'};
 // Each view keeps its own source. Never carry modifications from an earlier
 // item into the same slot of a newer equipment snapshot.
 const armoryEndpoint='https://monk-midnight-api.onrender.com/api/atlas/blizzard';
 function checkedItems(p,data){
  if(data?.source!=='blizzard'||data.region!==p.q.region||data.realm!==p.q.realm||
     data.name?.normalize('NFC').toLowerCase()!==p.char.normalize('NFC').toLowerCase()||!data.items)return null;
  const items={};
  for(const [slot,item] of Object.entries(data.items)){
   if(!Object.hasOwn(slots,slot)||!yesId(item?.item_id)||!yesId(item.item_level)||
      !Array.isArray(item.gems)||!Array.isArray(item.enchants)||!(item.gems.concat(item.enchants)).every(yesId))return null;
   const prior=p.data.gear?.items?.[slot];
   items[slot]={...item,sourceLabel:'Blizzard',altIcon:prior?.item_id===item.item_id?prior.icon:undefined}
  }
  return Object.keys(items).length?items:null
 }
 function compare(p,official){
  const first=p.data.gear?.items||{},mixed={};let matched=0,all=0,differ=0,added=0;
  const second=official.items;
  for(const slot of Object.keys(slots)){
   const current=first[slot],other=second[slot],gear=slot!=='shirt'&&slot!=='tabard';
   if(!current&&!other)continue;
   if(gear)all++;
   if(!current){if(!gear||!Object.keys(first).length)mixed[slot]=other;continue}
   const x=mixed[slot]={...current,sourceLabel:'Raider.IO'};
   if(!other||other.item_id!==x.item_id||other.item_level!==x.item_level)continue;
   if(gear)matched++;
   x.sourceLabel='Raider.IO и Blizzard';x.name_ru=other.name;
   x.icon=other.icon;x.altIcon=current.icon;
   const ench=dict.extras(x,'enchants').length,gem=dict.extras(x,'gems').length;
   if(!ench&&other.enchant){
    x.enchant=other.enchant;x.enchants=other.enchants;x.enchants_detail=other.enchants_detail;added++
   }
   if(!gem&&other.gems.length){
    x.gems=other.gems;x.gems_detail=other.gems_detail;added+=other.gems.length
   }
   const eq=(a,b)=>a.slice().sort().join(',')===b.slice().sort().join(',');
   const currentEnchants=array(x.enchants).length?x.enchants:(x.enchant?[x.enchant]:[]);
   const changed=(ench&&currentEnchants.length&&!eq(currentEnchants,other.enchants))||
    (gem&&!eq(dict.extras(x,'gems').flatMap(g=>Array(Math.min(16,g.count||1)).fill(g.id)),other.gems));
   if(changed){x.sourceLabel='Raider.IO · улучшения отличаются у Blizzard';differ++}
   else x.socket_count=other.socket_count
  }
  return {mixed,all,matched,differ,added}
 }
 function verification(profile,signal,swap,onMatch){
  const box=document.querySelector('#aaVerify');if(!box)return;
  if(profile.data.officialOnly){
   box.dataset.source='blizzard';
   box.querySelector('span').textContent='Экипировка из Оружейной Blizzard. Данные Raider.IO недоступны. Нажми «Обновить», чтобы повторить поиск.';
   return
  }
  const controller=new AbortController();
  signal.addEventListener('abort',()=>controller.abort(),{once:true});
  const timer=setTimeout(()=>controller.abort(),45000);
  const a=profile.q,params=new URLSearchParams({region:a.region,realm:a.realm,name:a.name});
  const status=box.querySelector('span');
  const failed=msg=>{
   if(signal.aborted||!box.isConnected)return;
   status.textContent=msg+' Показана экипировка Raider.IO.';
   const retry=document.createElement('button');retry.type='button';retry.className='aaBtn';retry.textContent='Повторить';
   retry.onclick=()=>{retry.remove();status.textContent='Сверяем предметы с Blizzard…';verification(profile,signal,swap,onMatch)};
   box.append(retry)
  };
  fetch(armoryEndpoint+'?'+params,{signal:controller.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'}).then(async response=>{
   if(signal.aborted||!box.isConnected)return;
   if(!response.ok){failed(response.status===404?'Blizzard не нашла персонажа.':response.status===429?'Слишком много запросов к Blizzard.':'Оружейная Blizzard временно недоступна.');return}
   const data=await response.json();if(signal.aborted||!box.isConnected)return;
   const items=checkedItems(profile,data);if(!items)throw Error('profile');
   const {mixed,all,matched,differ,added}=compare(profile,{items});
   onMatch?.(mixed,matched);
   const summary='Сверено с Blizzard. Совпадений по ID и уровню — '+matched+' из '+all+'.'+(added?' Добавлено чар и камней из Blizzard — '+added+'.':'')+(differ?' Отличаются улучшения в '+differ+' слотах. Приоритет у Raider.IO.':'');
   const stamp=when(data.updatedAt||data.checkedAt);
   const actions=document.createElement('div');actions.className='aaChoice';
   const choose=(key,refresh=true)=>{
    for(const b of actions.children)b.setAttribute('aria-pressed',String(b.dataset.snapshot===key));
    const full=key==='blizzard';
    status.textContent=full?'Оружейная Blizzard'+(stamp?' · '+stamp:'')+'. Уровень в шапке и прогресс взяты из Raider.IO.':summary;
    box.dataset.source=key;
    if(refresh)swap(full?items:mixed)
   };
   for(const [id,title] of [['checked','Сверка'],['blizzard','Blizzard']]){
    const b=document.createElement('button');b.type='button';b.textContent=title;b.dataset.snapshot=id;
    b.onclick=()=>{if(box.dataset.source!==id)choose(id)};actions.append(b)
   }
   box.append(actions);
   // Do not move an item while its details are open during a network update.
   const apply=()=>{
    if(!box.isConnected||signal.aborted||box.dataset.source)return;
    const tip=document.querySelector('#aaTip');
    if(tip&&!tip.hidden){setTimeout(apply,220);return}
    choose('checked')
   };
   if(!document.querySelector('#aaTip')?.hidden)status.textContent='Сверка завершена. Закрой подсказку, чтобы обновить предметы.';
   apply()
  }).catch(()=>failed('Не удалось сверить предметы с Blizzard.')).finally(()=>clearTimeout(timer))
 }

 function tooltip(p,slot){
  const item=p.items[slot],real=yesId(item?.item_id);
  const extra=(key,caption)=>{
   const links=dict.extras(item,key).map(x=>x.type==='e'?esc(upgradeName(x)):out(itemUrl(x.id),upgradeName(x)));
   return '<div class="aaMetaLine"><b>'+caption+'</b><span>'+(links.length?links.join(', '):key==='gems'&&item.socket_count===0?'Нет гнёзд':'Не указаны в профиле')+'</span></div>'
  };
  return '<button class="aaX" type="button" data-aa="dismiss" aria-label="Закрыть предмет">'+icon('x')+'</button><small>'+slots[slot]+'</small>'+
   (real?'<h3>'+esc(label(item))+'</h3><div class="aaType">'+esc(quality[item.item_quality]||'')+(num(item.item_level)?' · Уровень предмета '+item.item_level:'')+'</div>'+
    extra('enchants','Чары')+extra('gems','Камни')+
    (Number.isSafeInteger(item.socket_count)&&item.socket_count>0?'<div class="aaMetaLine"><b>Гнёзда</b><span>'+array(item.gems).length+' из '+item.socket_count+' занято</span></div>':'')+
    '<div class="aaMetaLine"><b>Источник</b><span>'+esc(item.sourceLabel||'Raider.IO')+'</span></div>'+
    '<div class="aaMetaLine"><b>ID</b><span>'+item.item_id+'</span></div>'+out(itemUrl(item.item_id),'Предмет на Wowhead'):
    '<h3>Нет данных о предмете</h3>'+(slot==='offhand'?'<p>При двуручном оружии вторая рука может оставаться пустой.</p>':''))
 }
 function equipment(p){
  const item=(slot,summary=false)=>{
   const x=p.items[slot],real=yesId(x?.item_id),ilvl=num(x?.item_level);
   const {html,accessible}=itemText(slot,x);
   const attrs=summary?'class="aaEntry" data-aa-entry':'class="aaItem" data-aa-slot';
   return '<button type="button" '+attrs+'="'+slot+'" data-quality="'+(real&&num(x.item_quality)!==null?x.item_quality:0)+'" aria-label="'+esc(accessible)+'" aria-expanded="false" aria-controls="aaTip">'+
    '<span class="aaIcon">'+icon(slotGlyph[slot]||'shield')+(ilvl?'<b>'+ilvl+'</b>':'')+'</span>'+
    '<span class="aaLabel">'+html+'</span></button>'
  };
  const equipped=Object.keys(slots).slice(0,16).filter(s=>yesId(p.items[s]?.item_id));
  const enhanced=equipped.filter(s=>upgrades(p.items[s]).length);
  const cosmetic=['shirt','tabard'].filter(s=>yesId(p.items[s]?.item_id));
  const id=p.c?.cls,art=id?'assets/class-cards/'+id+'.webp':'assets/atlas.svg';
  const defined=Object.keys(slots).some(k=>yesId(p.items[k]?.item_id));
  return (!defined?'<p class="aaEmpty">В профиле нет экипировки. Проверь видимость персонажа в Raider.IO.</p>':'')+
   '<div class="aaStage" style="--aa-picture:url('+art+')"><div class="aaColumn">'+Object.keys(slots).slice(0,7).map(s=>item(s)).join('')+'</div>'+
   '<div class="aaModel'+(['Dwarf','Gnome','Dark Iron Dwarf','Goblin','Vulpera','Mechagnome','Earthen'].includes(p.data.race)?' aaShort':'')+'"><div class="aaOrbit"></div><div class="aaPicture"><img class="aaBackdrop" alt="" src="'+art+'">'+
   (p.model?'<img referrerpolicy="no-referrer" class="aaRender" alt="Облик персонажа '+esc(p.char)+'" src="'+esc(p.model)+'">':'')+'</div>'+
   '<small>'+(id?'Иллюстрация класса':'Облик недоступен')+'</small></div><div class="aaColumn aaRight">'+Object.keys(slots).slice(7,14).map(s=>item(s)).join('')+'</div>'+
   '<div class="aaWeapons">'+item('mainhand')+item('offhand')+'</div>'+
   (enhanced.length?'<div class="aaUpgradeList"><h3>Чары и камни</h3>'+enhanced.map(s=>item(s,true)).join('')+'</div>':'')+
   (cosmetic.length?'<div class="aaCosmetic">'+cosmetic.map(s=>out(itemUrl(p.items[s].item_id),slots[s]+' · '+label(p.items[s]))).join('')+'</div>':'')+
   (equipped.length?'<div class="aaUpgradeNote">'+(enhanced.length?'<span class="aaEnchant">'+icon('enchant')+'Чары</span><span class="aaGem">'+icon('gem')+'Камни</span>':'')+
    '<span>Отображаются улучшения, которые передал источник.</span></div>':'')+
   '<div class="aaTip" id="aaTip" role="dialog" aria-label="Сведения о предмете" hidden></div></div>'
 }
 const levels=[['mythic','Эпохальный'],['heroic','Героический'],['normal','Обычный']];
 const raidsRU={'the-venomous-abyss':'Отравленная бездна','the-unbinding-of-kithix':'Освобождение Кит’икса','tier-mn-1':'Midnight · 1-й сезон'};
 const raidName=id=>raidsRU[id]||zone(id.replaceAll('-',' ').replace(/\b\w/g,x=>x.toUpperCase()));
 const bestTier=x=>levels.find(([key])=>num(x[key+'_bosses_killed'])>0);
 function raidProgress(p){
  if(p.data.officialOnly)return '<p class="aaEmpty">Нет связи с Raider.IO. Прогресс рейдов можно посмотреть в профиле Blizzard.</p>'+out(p.wow,'Профиль Blizzard');
  const cards=p.raids.map(([id,x])=>{
   const level=bestTier(x),total=x.total_bosses;
   const bars=levels.slice().reverse().map(([key,title])=>{
    const n=num(x[key+'_bosses_killed']),value=n!==null&&n<=total?n:null;
    return '<div class="aaProgress"><span>'+title+'</span><div aria-hidden="true"><i style="width:'+((value||0)*100/total)+'%"></i></div><b>'+(value===null?'—':value+' / '+total)+'</b></div>'
   }).join('');
   return {id,x,html:'<div class="aaRaid"><h3>'+esc(raidName(id))+'</h3>'+bars+'</div>',active:!!level&&!id.startsWith('tier-')}
  }).sort((a,b)=>b.x.total_bosses-a.x.total_bosses);
  const rest=cards.filter(x=>!x.active);
  return '<div class="aaSub"><h3>Прогресс по рейдам</h3>'+out(p.logs,'Бои в Warcraft Logs')+'</div><p class="aaNote">По данным Raider.IO. Для каждой сложности показано число побеждённых боссов.</p>'+
   '<div class="aaRaids">'+cards.filter(x=>x.active).map(x=>x.html).join('')+'</div>'+
   (rest.length?'<details class="aaRest" '+(!cards.some(x=>x.active)?'open':'')+'><summary>Другие рейды и сезоны · '+rest.length+'</summary><div class="aaRaids">'+rest.map(x=>x.html).join('')+'</div></details>':'')+
   (!cards.length?'<p class="aaEmpty">Рейдового прогресса в этом профиле пока нет.</p>':'')
 }
 const mmss=x=>num(x)===null?'—':Math.floor(x/60000)+':'+String(Math.floor(x/1000)%60).padStart(2,'0');
 function keys(p){
  if(p.data.officialOnly)return '<p class="aaEmpty">Не удалось загрузить рейтинг и ключи из Raider.IO.</p>'+out(p.rio,'Профиль Raider.IO');
  const score=[['all','Общий рейтинг'],['tank','Танк'],['healer','Лекарь'],['dps','Урон']].map(([key,role])=>'<div><small>'+role+'</small><b>'+fmt(p.scores[key])+'</b></div>').join('');
  function rows(list){
   const runs=array(list).filter(x=>x&&text(x.dungeon)&&yesId(x.mythic_level)).slice(0,20);
   return runs.length?'<div class="aaRuns">'+runs.map(r=>{
    const name=zone(r.dungeon),u=text(r.url);
    const valid=/^https:\/\/(?:www\.)?(?:raiderio\.com|raider\.io)\/mythic-plus-runs\/[a-z0-9-]+\/[a-z0-9_-]+$/i.test(u);
    const elapsed=num(r.clear_time_ms),limit=num(r.par_time_ms),cleared=num(r.num_keystone_upgrades);
    const ok=cleared===null?(elapsed===null||!limit?null:elapsed<=limit):cleared>0;
    const url=valid?u.replace('raiderio.com/','raider.io/'):'';
    const result=ok===true?'Вовремя'+(cleared>1?' · +'+cleared:''):ok===false?'Вне таймера':'Без таймера';
    return '<div class="aaRun"><b class="aaKey">+'+r.mythic_level+'</b><div class="aaDungeon">'+(url?out(url,name):esc(name))+'<small>'+esc(when(r.completed_at)||'Дата неизвестна')+'</small></div>'+
     '<div class="aaRunTime">'+mmss(elapsed)+(limit?' / '+mmss(limit):'')+'<small class="'+(ok===true?'aaIn':'')+'">'+result+'</small></div>'+
     '<div class="aaRunScore">'+fmt(r.score)+'<small>Очки</small></div></div>'
   }).join('')+'</div>':'<p class="aaEmpty">Raider.IO пока не передал данные об этих прохождениях.</p>'
  }
  return '<div class="aaSub"><h3>Рейтинг М+ за сезон</h3>'+out(p.rio,'Raider.IO')+'</div><div class="aaRoleScores">'+score+'</div>'+
   '<div class="aaSwitch" role="group" aria-label="Прохождения ключей"><button type="button" aria-pressed="true" data-runs="best">Лучшие</button><button type="button" data-runs="recent" aria-pressed="false">Последние</button></div>'+
   '<div data-runlist="best">'+rows(p.data.mythic_plus_best_runs)+'</div><div data-runlist="recent" hidden>'+rows(p.data.mythic_plus_recent_runs)+'</div>'
 }
 function logInfo(p){
  const healing=p.spec?.role==='heal';
  return '<div class="aaSub"><h3>Разбор боёв</h3>'+out(p.wcl,'Профиль Warcraft Logs')+'</div>'+
   '<div id="aaLogs"></div><p class="aaNote">В Warcraft Logs выбери рейд, сложность и конкретный бой. Для просмотра нужен опубликованный отчёт.</p>'+
   '<div class="aaLogs">'+[['dps','Урон','Сравни применение способностей и простои с игроками той же специализации.'],['hps','Лечение','Сопоставь периоды входящего урона и применение мощных заклинаний.']].sort((a,b)=>Number(b[0]===(healing?'hps':'dps'))-Number(a[0]===(healing?'hps':'dps'))).map(([m,title,copy])=>'<div><h3>'+title+'</h3><p>'+copy+'</p>'+out(p.wcl+'?metric='+m+'&mode=detailed','Открыть '+m.toUpperCase())+'</div>').join('')+'</div>'+
   '<p class="aaNote">Текущая экипировка берётся из Raider.IO и Оружейной Blizzard. Состав экипировки в боевом отчёте может отличаться.</p>'
 }
 const tabs=[['gear','gear','Экипировка'],['mplus','key','Ключи М+'],['raid','raid','Рейды'],['logs','log','Логи']];
 const itemCount=p=>Object.keys(slots).slice(0,16).filter(k=>yesId(p.items[k]?.item_id)).length;
 function character(p,at,pinned){
  const data=p.data,profileArt=p.c?'assets/class-cards/'+p.c.cls+'.webp':'assets/atlas.svg';
  const fallback=p.spec&&window.SPEC_ICON_SLUGS?.[p.c.cls+'/'+p.spec.id];
  const avatar=p.avatar||(fallback?'assets/spec-icons/'+fallback+'.jpg':'assets/atlas.svg');
  const top=p.biggest,kind=top&&bestTier(top[1]);
  const progress=top?top[1][kind[0]+'_bosses_killed']+' / '+top[1].total_bosses:'—';
  const raceName=Object.hasOwn(race,data.race)?race[data.race]:text(data.race);
  const guild=text(data.guild?.name);
  const about=data.officialOnly?['Оружейная Blizzard']:[raceName,p.c?.className||text(data.class),p.spec?.name||text(data.active_spec_name)].filter(Boolean);
  const title=p.c?'<a href="#'+(p.spec?'spec/'+p.c.cls+'/'+p.spec.id:'class/'+p.c.cls)+'">'+esc(about.join(' · '))+' '+icon('right')+'</a>':esc(about.join(' · '));
  const stats=(key,title,value,sub)=>'<button data-aa-target="'+key+'" type="button"><small>'+title+'</small><b>'+esc(value)+'</b><span>'+esc(sub)+'</span></button>';
  const loc=[p.server.name,p.q.region.toUpperCase(),data.faction==='alliance'?'Альянс':data.faction==='horde'?'Орда':'',guild?'«'+guild+'»':''].filter(Boolean).join(' · ');
  return '<div class="aaProfile"><div class="aaIdentity" style="--aa-picture:url('+profileArt+')"><div class="aaWho"><img class="aaPortrait" alt="" referrerpolicy="no-referrer" src="'+esc(avatar)+'" width="82" height="82">'+
   '<div><div class="aaSpec">'+title+'</div><h2 tabindex="-1">'+esc(p.char)+'</h2><p>'+esc(loc)+'</p></div></div>'+
   '<div class="aaStats">'+(data.officialOnly?stats('gear','Предметов',itemCount(p),'Данные Blizzard'):stats('gear','Уровень вещей',num(data.gear?.item_level_equipped)||'—',itemCount(p)?'Предметов · '+itemCount(p):'Нет экипировки'))+
   stats('mplus','Рейтинг М+',fmt(p.scores.all),'Текущий сезон')+
   stats('raid',kind?kind[1]:'Рейды',progress,top?raidName(top[0]):'Нет прогресса')+'</div></div>'+
   '<div class="aaTools">'+btn('refresh','Обновить','refresh')+(pinned?btn('forget','Убрать из списка','x'):btn('save','Сохранить персонажа','user'))+
   '<span>Проверено '+esc(when(at))+(when(data.gear?.updated_at)?' · Экипировка от '+esc(when(data.gear.updated_at)):'')+'</span></div></div>'+
   '<div class="aaTabs" role="tablist" aria-label="Разделы персонажа">'+tabs.map(([key,i,name])=>'<button type="button" role="tab" id="aaTab-'+key+'" data-aa-target="'+key+'" aria-controls="aaPanel-'+key+'" aria-selected="'+(key==='gear')+'" tabindex="'+(key==='gear'?0:-1)+'">'+icon(i)+name+'</button>').join('')+'</div>'+
   [equipment(p),keys(p),raidProgress(p),logInfo(p)].map((s,i)=>'<div id="aaPanel-'+tabs[i][0]+'" class="aaPane" role="tabpanel" aria-labelledby="aaTab-'+tabs[i][0]+'" '+(i?'hidden':'')+'>'+(i?'':'<div id="aaVerify" class="aaVerify"><span role="status">Сверяем предметы с Blizzard…</span></div><div id="aaGearBody">')+s+(i?'':'</div>')+'</div>').join('')+
   '<div class="aaFoot"><div>'+out(p.wow,'Профиль Blizzard')+out(p.rio,'Raider.IO')+out(p.wcl,'Warcraft Logs')+'</div><span>'+(pinned?'Обновление при открытии раз в 24 часа':'Разовый просмотр')+'</span></div>'
 }
 function render(){
  return '<section class="wrap" id="atlasArmory"><div class="aaOpening">'+
   '<div class="aaIntro"><span>ATLASWOW <i></i> ПЕРСОНАЖИ</span><h1>Оружейная</h1><p>Найди персонажа по нику и игровому миру. Проверь экипировку, ключи М+ и прогресс в рейдах.</p></div>'+
   '<form id="aaFind" autocomplete="off" novalidate><div class="aaFields">'+
   '<label>Регион<select id="aaRegion">'+Object.entries(regions).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select></label>'+
   '<div class="aaRealmBox"><label for="aaRealm">Игровой мир</label><input id="aaRealm" type="text" spellcheck="false" maxlength="80" placeholder="Например, Гордунни" role="combobox" aria-controls="aaRealms" aria-expanded="false" aria-autocomplete="list"><div role="listbox" aria-label="Игровые миры" id="aaRealms" hidden></div></div>'+
   '<label>Ник персонажа<input id="aaName" type="text" maxlength="32" placeholder="Имя в игре" spellcheck="false"></label><button class="btn primary" type="submit" id="aaGo">'+icon('search')+'Найти персонажа</button></div>'+
   '<div class="aaOptions"><label><input id="aaRemember" type="checkbox" checked>Сохранить в «Мои персонажи» на этом устройстве</label><span>Публичные профили Raider.IO и Blizzard · Без входа в Battle.net</span></div>'+
   '<p class="aaPrivacy">Для поиска передаются регион, игровой мир и ник. Выбранный профиль обновляется раз в сутки при открытии Оружейной.</p><div id="aaBack"></div></form></div>'+
   '<section id="aaRoster" aria-label="Сохранённые персонажи"></section><div id="aaStatus" role="status" aria-live="polite"></div><div id="aaResult"></div></section>'
 }
 function useRealm(root){
  const area=root.querySelector('#aaRegion'),entry=root.querySelector('#aaRealm'),list=root.querySelector('#aaRealms');
  let choices=[],index=-1;
  function close(){index=-1;entry.removeAttribute('aria-activedescendant');entry.setAttribute('aria-expanded','false');list.hidden=true}
  function select(i){
   if(!choices[i])return;
   entry.value=choices[i].name;entry.removeAttribute('aria-invalid');close()
  }
  function show(){
   let s=norm(entry.value),all=array(worlds()[area.value]);
   choices=all.map(v=>({v,rank:!s?1:names(v).includes(s)?0:names(v).some(k=>k.startsWith(s))?1:names(v).some(k=>k.includes(s))?2:3}))
    .filter(x=>x.rank<3).sort((a,b)=>a.rank-b.rank).slice(0,8).map(x=>x.v);
   close();if(!choices.length)return;
   list.innerHTML=choices.map((w,i)=>'<div id="aaWorld'+i+'" role="option" aria-selected="false" data-world="'+i+'">'+esc(w.name)+'<span>'+esc(w.slug)+'</span></div>').join('');
   list.hidden=false;list.scrollTop=0;entry.setAttribute('aria-expanded','true')
  }
  entry.oninput=()=>{entry.removeAttribute('aria-invalid');show()};
  entry.onfocus=show;entry.onblur=()=>setTimeout(close,130);
  entry.onkeydown=e=>{
   if(e.key==='Escape'){close();return}
   if(e.key==='Enter'&&!list.hidden&&index>=0){e.preventDefault();select(index);root.querySelector('#aaName').focus();return}
   if(!['ArrowDown','ArrowUp'].includes(e.key))return;
   e.preventDefault();if(list.hidden)show();if(!choices.length)return;
   index=(index+(e.key==='ArrowDown'?1:index===-1?0:-1)+choices.length)%choices.length;
   [...list.children].forEach((el,k)=>el.setAttribute('aria-selected',String(k===index)));
   entry.setAttribute('aria-activedescendant',list.children[index].id);list.children[index].scrollIntoView({block:'nearest'})
  };
  list.onpointerdown=e=>{if(e.pointerType==='mouse')e.preventDefault()};
  list.onclick=e=>{const el=e.target.closest('[data-world]');if(el)select(+el.dataset.world)};
  area.onchange=()=>{close();entry.value='';entry.removeAttribute('aria-invalid')};
  return close
 }
 const makeError=message=>Object.assign(new Error(message),{known:true});
 const messages={400:'Не удалось распознать ник или мир. Проверь оба поля.',403:'Raider.IO ограничил доступ. Проверь видимость профиля.',404:'Персонаж не найден. Проверь регион, игровой мир, ник и видимость в Raider.IO.',429:'Raider.IO временно ограничил число запросов. Попробуй чуть позже.'};
 async function load(q,signal){
  const args=new URLSearchParams({...q,fields:'gear,raid_progression,mythic_plus_scores_by_season:current,mythic_plus_recent_runs,mythic_plus_best_runs'});
  const query=fields=>fetch('https://raider.io/api/v1/characters/profile?'+new URLSearchParams({...q,fields}),{signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'});
  const fields=args.get('fields');
  let response=await query(fields+',talents');
  if(response.status===400)response=await query(fields);
  if(!response.ok)throw Object.assign(makeError(messages[response.status]||'Raider.IO временно недоступен. Повтори попытку.'),{status:response.status});
  const data=await response.json();
  if(!project(data,q))throw makeError('Данные ответа не совпали с запросом. Проверь ник и игровой мир.');
  // Keep the export string only. The verbose talent tree duplicates the guide.
  if(data.talentLoadout){
   const {loadout_spec_id,loadout_text}=data.talentLoadout;
   data.talentLoadout={loadout_spec_id,loadout_text:typeof loadout_text==='string'?loadout_text.slice(0,610):''}
  }
  return {data,q,at:Date.now()}
 }
 // A single atomic write keeps the active ID and its equipment in sync. Read
 // the old single-profile key until the first successful migration.
 function roster(){
  const blank={records:[],pending:[],active:''};
  try{
   const raw=localStorage.getItem(storeKey),legacy=!raw&&JSON.parse(localStorage.getItem(oldKey));
   const snapshot=raw?JSON.parse(raw):{records:legacy?[legacy]:[]};
   const seen=new Set(),records=[],pending=[];
   for(const r of array(snapshot?.records)){
    if(!valid(r?.q)||!num(r.at)||r.at>Date.now()+60000||!project(r.data,r.q))continue;
    const k=identity(r.q);
    if(!seen.has(k)){seen.add(k);records.push(r)}
   }
   for(const q of array(snapshot?.pending)){
    if(valid(q)&&!seen.has(identity(q))){seen.add(identity(q));pending.push(q)}
   }
   const active=records.some(r=>identity(r.q)===snapshot.active)?snapshot.active:records[0]?identity(records[0].q):'';
   const list={records,pending,active};
   if(legacy&&records.length)persist(list);
   return list
  }catch{return blank}
 }
 function persist(book){
  try{localStorage.setItem(storeKey,JSON.stringify(book))}catch{return false}
  try{localStorage.removeItem(oldKey)}catch{}
  return true
 }
 const list=()=>roster().records;
 const chosen=b=>b.records.find(x=>identity(x.q)===b.active)||null;
 const stored=()=>chosen(roster());
 function useProfile(record){
  const spec=record&&project(record.data,record.q)?.spec;
  if(spec&&typeof setStore==='function'){
   const k=spec.cls+'/'+spec.id;
   setStore('desk-spec',k);setStore('use-import-'+k,false)
  }
 }
 function activate(id){
  const b=roster(),r=b.records.find(x=>identity(x.q)===id);
  if(!r||!persist({...b,active:id}))return null;
  useProfile(r);return r
 }
 function write(r,select=true){
  const b=roster();
  if(!r){
   b.records=b.records.filter(x=>identity(x.q)!==b.active);
   b.active=b.records.length?identity(b.records[0].q):'';
  }else{
   if(!valid(r.q)||!project(r.data,r.q)||!num(r.at)||r.at>Date.now()+60000)return false;
   const id=identity(r.q),i=b.records.findIndex(x=>identity(x.q)===id);
   if(!select&&(i<0||b.active!==id))return false;
   if(i<0)b.records.push(r);else b.records[i]=r;
   b.pending=b.pending.filter(q=>identity(q)!==id);
   b.active=id
  }
  if(!persist(b))return false;
  if(select)useProfile(chosen(b));
  return true
 }
 // A portable roster contains public search coordinates only. No raw API
 // response or imported image URL is trusted or rendered from a transfer file.
 const publicQuery=q=>({region:q.region,realm:q.realm,name:q.name});
 function exportList(){
  const b=roster(),queries=[...b.records.map(r=>r.q),...b.pending];
  if(!queries.length)return;
  const body=JSON.stringify({format:'atlaswow-characters-1',profiles:queries.map(publicQuery)},null,2);
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'application/json'}));
  a.href=url;a.download='ATLASWOW-characters.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 function importList(src){
  let parsed;try{parsed=JSON.parse(src)}catch{}
  const rows=array(parsed?.profiles);
  if(parsed?.format!=='atlaswow-characters-1'||!rows.length||rows.length>500||!rows.every(q=>typeof q?.region==='string'&&valid(q)))return -1;
  const b=roster(),seen=new Set([...b.records.map(x=>identity(x.q)),...b.pending.map(identity)]);
  const before=b.pending.length;
  for(const q of rows)if(!seen.has(identity(q))){seen.add(identity(q));b.pending.push(publicQuery(q))}
  if(b.pending.length===before)return 0;
  return persist(b)?b.pending.length-before:-2
 }
 function cards(root,p,signal){
  const tip=root.querySelector('#aaTip'),stage=root.querySelector('.aaStage');
  let current,pinned=false,leave;
  function place(){
   if(!current||tip.hidden)return;
   if(innerWidth<=680){tip.style.removeProperty('left');tip.style.removeProperty('top');return}
   const r=current.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight;
   const bottom=document.querySelector('.phone-nav')?.offsetHeight||0;
   const safeTop=(document.querySelector('.top')?.offsetHeight||0)+9;
   const x=r.left+r.width*.5>innerWidth*.5?r.left-width-12:r.right+12;
   tip.style.left=maxX(x,9,innerWidth-width-9)+'px';
   tip.style.top=maxX(r.top+r.height*.5-height*.38,safeTop,innerHeight-height-10-bottom)+'px'
  }
  function maxX(x,a,b){return Math.max(a,Math.min(x,b))}
  function close(){
   clearTimeout(leave);
   if(current)current.setAttribute('aria-expanded','false');
   tip.hidden=true;tip.replaceChildren();current=null;pinned=false
  }
  function open(el,lock){
   clearTimeout(leave);
   if(current===el){if(lock)pinned=true;return}
   close();current=el;pinned=lock;
   el.setAttribute('aria-expanded','true');tip.innerHTML=tooltip(p,slotOf(el));tip.dataset.quality=el.dataset.quality;
   tip.hidden=false;tip.scrollTop=0;place()
  }
  function later(){clearTimeout(leave);if(!pinned)leave=setTimeout(()=>{if(!pinned)close()},180)}
  function dismiss(){const prev=current;prev?.focus({preventScroll:true});close()}
  for(const el of stage.querySelectorAll(gearSelector)){
   el.onpointerenter=e=>{if(e.pointerType==='mouse'&&innerWidth>680&&!pinned)open(el,false)};
   el.onpointerleave=later;
   el.onfocus=()=>{if(el.matches(':focus-visible')&&!pinned)open(el,false)};
   el.onblur=e=>{if(!tip.contains(e.relatedTarget))later()};
   el.onclick=e=>{
    if(current===el&&pinned){close();return}
    open(el,true);
    if(e.detail===0)tip.querySelector('.aaX').focus({preventScroll:true})
   }
  }
  tip.onpointerenter=()=>clearTimeout(leave);tip.onpointerleave=later;
  tip.onclick=e=>{if(e.target.closest('.aaX'))dismiss()};
  tip.onfocusout=e=>{if(e.relatedTarget&&!tip.contains(e.relatedTarget)&&!current?.contains(e.relatedTarget))close()};
  document.addEventListener('keydown',e=>{if(current&&e.key==='Escape')dismiss()},{signal});
  document.addEventListener('pointerdown',e=>{if(current&&!tip.contains(e.target)&&!e.target.closest(gearSelector))close()},{signal});
  window.addEventListener('resize',place,{passive:true,signal});
  window.addEventListener('scroll',()=>{
   if(!current)return;
   const r=current.getBoundingClientRect();
   if(r.top>innerHeight||r.bottom<(document.querySelector('.top')?.offsetHeight||0))close();else place()
  },{passive:true,signal});
  signal.addEventListener('abort',close,{once:true});
  const update=()=>{
   for(const button of stage.querySelectorAll(gearSelector)){
    const slot=slotOf(button),x=p.items[slot];if(!yesId(x?.item_id))continue;
    const {html,accessible}=itemText(slot,x);
    if(button.getAttribute('aria-label')===accessible)continue;
    button.querySelector('.aaLabel').innerHTML=html;
    button.setAttribute('aria-label',accessible)
   }
   for(const a of stage.querySelectorAll('.aaCosmetic .aaLink')){
    const slot=['shirt','tabard'].find(s=>yesId(p.items[s]?.item_id)&&itemUrl(p.items[s].item_id)===a.href);
    if(slot)a.firstChild.textContent=slots[slot]+' · '+label(p.items[slot])+' '
   }
   if(current&&!tip.hidden){
    const focus=tip.contains(document.activeElement);
    const idx=focus?[...tip.querySelectorAll('button,a')].indexOf(document.activeElement):-1;
    const content=tooltip(p,slotOf(current));
    if(tip.innerHTML!==content){
     tip.innerHTML=content;
     if(focus)(tip.querySelectorAll('button,a')[idx]||tip.querySelector('button'))?.focus({preventScroll:true})
    }
    place()
   }
   stage.dataset.translated='ru'
  };
  equipArt(stage,p.items,signal);
  dict.load(p.items,signal,update);
  return close
 }
 let dispose=null;
 function unmount(){if(dispose)dispose();dispose=null}
 function mount(){
  unmount();
  const root=document.querySelector('#atlasArmory');if(!root)return;
  const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const form=$('#aaFind'),status=$('#aaStatus'),result=$('#aaResult'),submit=$('#aaGo'),entry=$('#aaRealm'),nick=$('#aaName'),remember=$('#aaRemember'),region=$('#aaRegion');
  const lifecycle=new AbortController(),signal=lifecycle.signal,closeRealm=useRealm(root);
  let verifyEvents=null,request=null,current=null,view=null,cardEvents=null,closeCard=()=>{},timer=0,retry=0,logsMounted=false,logsStop;
  const active=()=>root.isConnected&&!signal.aborted;
  function message(msg='',bad=false){status.textContent=msg;status.classList.toggle('aaProblem',bad)}
  const shelf=$('#aaRoster');
  let expanded=false;
  const noSpace='Не удалось сохранить изменения. Проверь разрешения и свободное место в браузере.';
  function drawRoster(){
   const b=roster(),count=b.records.length+b.pending.length;
   const entries=[...b.records.map(r=>({q:r.q,p:project(r.data,r.q)})),...b.pending.map(q=>({q}))];
   const shown=expanded?entries:entries.slice(0,4);
   const main=entries.find(x=>identity(x.q)===b.active);
   if(main&&!expanded&&!shown.includes(main))shown[3]=main;
   const cards=shown.map(({q,p})=>{
    const id=identity(q),isCurrent=id===b.active,attr=isCurrent?'true':'false';
    const slug=p?.spec&&window.SPEC_ICON_SLUGS?.[p.spec.cls+'/'+p.spec.id];
    const image=slug?'assets/spec-icons/'+slug+'.jpg':'assets/atlas.svg';
    const ilvl=num(p?.data?.gear?.item_level_equipped);
    const sub=p?[p.c?.className||'Blizzard',p.spec?.name].filter(Boolean).join(' · '):'Загрузить профиль';
    const art=p?.c?' style="--aa-class:url(assets/class-cards/'+esc(p.c.cls)+'.webp)"':'';
    return '<div class="aaTile"'+art+'><button type="button" class="aaChoose" data-hero="'+esc(id)+'" aria-pressed="'+attr+'">'+
     '<img alt="" src="'+esc(image)+'" width="38" height="38"><span class="aaNameBlock"><b>'+esc(p?.char||q.name)+'</b><small>'+esc(world(q.region,q.realm).name)+' · '+esc(q.region.toUpperCase())+'</small></span>'+
     '<span class="aaRole">'+esc(sub)+'</span>'+(ilvl?'<span class="aaLevel" title="Уровень предметов">'+esc(fmt(ilvl))+'</span>':'')+
     (isCurrent?'<span class="aaMark" aria-label="Активный персонаж">✓</span>':'')+'</button>'+
     (!p?'<button type="button" class="aaDrop" aria-label="Убрать из списка '+esc(q.name)+'" data-pending="'+esc(id)+'">'+icon('x')+'</button>':'')+'</div>'
   }).join('');
   const previous=shelf.querySelector('details')?.open;
   shelf.innerHTML='<div class="aaRosterHead"><h2>Мои персонажи'+(count?' <span>'+count+'</span>':'')+'</h2>'+
    (count>4?'<button type="button" class="aaMore" data-aa="more" aria-expanded="'+expanded+'">'+(expanded?'Свернуть':'Все персонажи')+'</button>':'')+
    (form.hidden?'<button type="button" class="aaAdd" data-aa="search"><span aria-hidden="true">+</span> Добавить персонажа</button>':'')+'</div>'+
    (count?'<div class="aaGridRoster">'+cards+'</div>':'<p class="aaEmpty">Найди героя в Оружейной и оставь галочку «Сохранить». Здесь можно собрать персонажей с разных серверов.</p>')+
    '<details class="aaTransfer" '+(previous?'open':'')+'><summary>Перенести список на другой адрес или устройство</summary>'+
    '<p>Скачай список здесь и открой файл на новом сайте. В нём только ники, регионы и игровые миры. Экипировка загрузится при выборе героя. Задачи и настройки останутся в этом браузере.</p><div>'+
    (count?btn('export','Скачать список','user'):'')+'<label class="aaBtn">Загрузить список<input type="file" id="aaImport" accept="application/json,.json"></label></div></details>';
   $('#aaImport').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
     if(file.size>160000)throw Error();
     const src=await file.text();if(!active())return;
     const n=importList(src);
     if(n<0){message(n===-2?noSpace:'Выбери файл списка персонажей ATLASWOW с корректными никами и мирами.',true);return}
     expanded=true;drawRoster();message(n?'Добавлено в список — '+n+'. Выбери героя, чтобы загрузить его экипировку.':'Все персонажи из файла уже есть в списке.')
    }catch{message('Не удалось прочитать файл. Выбери список персонажей ATLASWOW до 160 КБ.',true)}
    finally{e.target.value=''}
   }
  }
  function returnToSheet(){
   if(location.hash==='#armory/add')history.replaceState(history.state,'','#armory')
  }
  function busy(value){
   form.setAttribute('aria-busy',String(value));submit.disabled=value;
   for(const input of [entry,region,nick,remember,...all('[data-aa=refresh],[data-aa=save]')])input.disabled=value
  }
  function cancel(){
   if(request)request.abort();
   request=null;busy(false)
  }
  function clear(){
   verifyEvents?.abort();verifyEvents=null;closeCard();cardEvents?.abort();cardEvents=null;
   if(typeof logsStop==='function')logsStop();
   logsStop=null;logsMounted=false;clearTimeout(timer)
  }
  dispose=()=>{lifecycle.abort();clear();cancel()};
  const savedMatch=r=>{const x=stored();return !!r&&!!x&&identity(x.q)===identity(r.q)};
  function statusRefresh(){
   clearTimeout(timer);
   if(!active()||!current||!form.hidden||!savedMatch(current)||document.hidden)return;
   const until=Math.max(current.at+day,retry)-Date.now();
   if(until>0){timer=setTimeout(statusRefresh,until+100);return}
   if(!request)fetchHero(current.q,true,true)
  }
  function find(reset=false){
   cancel();clear();closeRealm();
   if(reset){current=null;view=null;entry.value='';nick.value='';region.value='eu'}
   const s=stored();
   $('#aaBack').innerHTML=(current?btn('return','Вернуться к персонажу','user'):'')+
    (s&&!savedMatch(current)?btn('pinned','Открыть '+s.data.name,'user'):'');
   form.hidden=false;root.classList.remove('aaLoaded');
   if(current){entry.value='';nick.value='';region.value=current.q.region}
   result.replaceChildren();remember.checked=true;drawRoster();message()
  }
  function select(key,focus=false){
   if(!tabs.some(t=>t[0]===key))return;
   closeCard();
   for(const button of all('.aaTabs button')){
    const yes=button.dataset.aaTarget===key;
    button.setAttribute('aria-selected',String(yes));button.tabIndex=yes?0:-1;
    if(yes&&focus)button.focus({preventScroll:true})
   }
   for(const panel of all('.aaPane'))panel.hidden=panel.id!=='aaPanel-'+key;
   if(key==='logs'&&!logsMounted&&window.AtlasLogs?.mount){
    logsMounted=true;
    try{logsStop=window.AtlasLogs.mount($('#aaLogs'),current.data);logsStop?.catch?.(()=>{})}catch{}
   }
  }
  function open(record,scroll=false,keepTab=false){
   const profile=project(record.data,record.q);if(!profile)return;
   const before=keepTab?$('.aaTabs [aria-selected=true]')?.dataset.aaTarget:null;
   clear();closeRealm();current=record;view=profile;
   form.hidden=true;root.classList.add('aaLoaded');message();
   cardEvents=new AbortController();
   returnToSheet();drawRoster();result.innerHTML=character(view,current.at,savedMatch(current));
   if(!savedMatch(current)&&stored())$('.aaTools').insertAdjacentHTML('beforeend',btn('pinned','Вернуться к '+stored().data.name,'user'));
   for(const img of all('#aaResult img')){
    function success(){if(img.classList.contains('aaRender'))img.closest('.aaModel').classList.add('isReady')}
    function fallback(){
     if(img.classList.contains('aaPortrait')){img.onerror=null;img.src='assets/atlas.svg'}
     else img.hidden=true
    }
    img.onload=success;img.onerror=fallback;if(img.complete){if(img.naturalWidth)success();else fallback()}
   }
   closeCard=cards(root,profile,cardEvents.signal);
   verifyEvents=new AbortController();
   verification(profile,verifyEvents.signal,items=>{
    if(current!==record||!active())return;
    closeCard();cardEvents.abort();cardEvents=new AbortController();
    profile.items=items;
    $('#aaGearBody').innerHTML=equipment(profile);
    for(const img of all('#aaGearBody img')){
     img.onload=()=>{if(img.classList.contains('aaRender'))img.closest('.aaModel').classList.add('isReady')};
     img.onerror=()=>{img.hidden=true};if(img.complete)img.naturalWidth?img.onload():img.onerror()
    }
    closeCard=cards(root,profile,cardEvents.signal)
   },(mixed,matched)=>{
    // Never change a different hero or the timestamp of a saved Raider.IO profile.
    if(!matched||!active()||current!==record)return;
    const pin=stored();
    if(!pin||pin.at!==record.at||identity(pin.q)!==identity(record.q))return;
    const extra={};
    for(const [slot,x] of Object.entries(mixed)){
     if(x.sourceLabel!=='Raider.IO и Blizzard')continue;
     const {item_id,item_level,gems,gems_detail,enchant,enchants,enchants_detail,socket_count}=x;
     extra[slot]={item_id,item_level,gems,gems_detail,enchant,enchants,enchants_detail,socket_count}
    }
    write({...pin,compared:{at:Date.now(),extra}},false)
   });
   select(before||'gear');
   if(scroll){$('.aaWho h2')?.focus({preventScroll:true});root.scrollIntoView({block:'start'})}
   statusRefresh()
  }
  async function fetchHero(q,pin=false,refresh=false){
   cancel();clearTimeout(timer);const ctl=new AbortController();request=ctl;busy(true);
   const timeout=setTimeout(()=>ctl.abort(),52000);
   message(refresh?'Обновляем профиль…':'Ищем персонажа в Raider.IO…');
   let trouble=false;
   try{
    let record;
    try{record=await load(q,AbortSignal.any([ctl.signal,AbortSignal.timeout(14000)]))}
    catch(primary){
     if(!active()||request!==ctl||ctl.signal.aborted||[400,403].includes(primary.status)||primary.known&&!primary.status)throw primary;
     if(refresh&&current&&!current.data.officialOnly)throw primary;
     message('Проверяем публичную Оружейную Blizzard…');
     const fallback=await fetch(armoryEndpoint+'?'+new URLSearchParams(q),{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal}).then(async res=>{
       if(!res.ok)return null;
       const data=await res.json(),items=checkedItems({q,char:q.name,data:{}},data);
       if(!items)return null;
       return {data:{name:data.name,region:q.region,realm:q.realm,officialOnly:true,gear:{items,updated_at:data.updatedAt||data.checkedAt}},q,at:Date.now()}
     }).catch(()=>null);
     if(!fallback)throw primary;
     record=fallback
    }
    if(!active()||request!==ctl)return;
    if(refresh&&pin&&!savedMatch(current))return;
    const unpinned=pin&&!write(record,!refresh);retry=0;
    if(refresh&&pin&&!unpinned&&view?.spec!==project(record.data,record.q)?.spec)useProfile(record);
    open(record,!refresh,refresh);
    if(unpinned){retry=Date.now()+900000;message('Профиль открыт для просмотра. '+noSpace,true)}
    else if(refresh)message('Профиль обновлён.')
   }catch(e){
    if(!active()||request!==ctl)return;
    const remove=refresh&&e.status===403;
    if(remove){
     const b=roster(),id=identity(q);
     if(pin&&b.active===id){
      b.records=b.records.filter(r=>identity(r.q)!==id);
      b.pending.push(publicQuery(q));
      b.active=b.records.length?identity(b.records[0].q):'';
      if(persist(b))useProfile(chosen(b))
     }
     find(true);region.value=q.region;entry.value=world(q.region,q.realm).name;nick.value=q.name
    }
    const note=e.known?e.message:ctl.signal.aborted?'Сервис долго отвечает. Попробуй ещё раз.':'Не удалось связаться с Raider.IO. Проверь соединение и повтори поиск.';
    message(note+(refresh&&!remove?' Показан предыдущий снимок.':''),true);
    if(!refresh&&e.status===400)nick.setAttribute('aria-invalid','true');
    retry=Date.now()+900000;trouble=true
   }finally{
    clearTimeout(timeout);
    if(request===ctl){request=null;busy(false);if(trouble)statusRefresh()}
   }
  }
  form.onsubmit=e=>{
   e.preventDefault();if(request)return;
   const server=world(region.value,entry.value),q={region:region.value,realm:server?.slug,name:nick.value.trim().normalize('NFC')};
   if(!server){entry.setAttribute('aria-invalid','true');entry.focus();message('Выбери игровой мир из списка для этого региона.',true);return}
   if(!valid(q)){nick.setAttribute('aria-invalid','true');nick.focus();message('Проверь ник. Введи только имя персонажа без игрового мира.',true);return}
   closeRealm();entry.value=server.name;fetchHero(q,remember.checked)
  };
  nick.oninput=()=>nick.removeAttribute('aria-invalid');
  root.onclick=e=>{
   const el=e.target.closest('button');if(!el)return;
   const d=el.dataset;
   if(d.hero){
    cancel();retry=0;
    const b=roster(),q=b.pending.find(x=>identity(x)===d.hero);
    if(q){fetchHero(q,true);return}
    const record=activate(d.hero);
    if(!record){message(noSpace,true);drawRoster();return}
    open(record,false,true);
    all('[data-hero]').find(x=>x.dataset.hero===d.hero)?.focus({preventScroll:true});
    return
   }
   if(d.pending){
    const b=roster();cancel();b.pending=b.pending.filter(q=>identity(q)!==d.pending);
    if(!persist(b))message(noSpace,true);else{drawRoster();message('Имя удалено из списка.')}
    return
   }
   if(d.aaTarget){select(d.aaTarget,true);return}
   if(d.runs){
    for(const b of all('[data-runs]'))b.setAttribute('aria-pressed',String(b===el));
    for(const area of all('[data-runlist]'))area.hidden=area.dataset.runlist!==d.runs;
    return
   }
   switch(d.aa){
    case 'more':expanded=!expanded;drawRoster();$('[data-aa=more]')?.focus({preventScroll:true});break;
    case 'export':exportList();break;
    case 'forget':{
     if(!el.dataset.again){el.dataset.again='yes';el.textContent='Подтвердить удаление';return}
     cancel();retry=0;
     if(!current||!savedMatch(current)){drawRoster();message('Выбранный герой изменился. Открой его заново.',true);return}
     if(!write(null)){message('Браузер не разрешил удалить запись. Очисти данные сайта в настройках браузера.',true);return}
     const next=stored();
     if(next)open(next);else{find(true);entry.focus()}
     message('Персонаж удалён из списка на этом устройстве.');break
    }
    case 'search':find();entry.focus();break;
    case 'return':cancel();if(current)open(current);break;
    case 'pinned':{cancel();const x=stored();if(x)open(x);else find(true);break}
    case 'refresh':if(current)fetchHero(current.q,savedMatch(current),true);break;
    case 'save':if(current){
     if(!write(current)){message(noSpace,true);return}
     open(current,false,true);message('Персонаж сохранён в этом браузере.')
    }break
   }
  };
  root.onkeydown=e=>{
   const el=e.target.closest('[role=tab]');if(!el||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
   e.preventDefault();const n=tabs.length,index=tabs.findIndex(x=>x[0]===el.dataset.aaTarget);
   const dest=e.key==='Home'?0:e.key==='End'?n-1:(index+(e.key==='ArrowRight'?1:-1)+n)%n;
   select(tabs[dest][0],true)
  };
  document.addEventListener('visibilitychange',statusRefresh,{signal});
  window.addEventListener('pageshow',statusRefresh,{signal});
  window.addEventListener('storage',e=>{
   if(e.key!==storeKey&&e.key!==null)return;
   if(!active())return;
   const x=stored();
   if(form.hidden&&result.querySelector('[data-aa=forget]')){
    if(!x){find(true);return}
    if(!current||identity(current.q)!==identity(x.q)||current.at!==x.at){
     cancel();retry=0;open(x,false,true);return
    }
   }else if(!form.hidden&&current){
    current=x;
    $('#aaBack').innerHTML=x?btn('return','Вернуться к '+x.data.name,'user'):''
   }
   drawRoster()
  },{signal});
  const previous=stored();if(location.hash==='#armory/add'){current=previous;find()}else if(previous)open(previous);else find(true)
 }
 return {render,mount,unmount,stored,project,list,activate,identity}
})();
