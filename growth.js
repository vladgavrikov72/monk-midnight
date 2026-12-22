'use strict';
// Each stage compares one kind of goal. A manual check never changes the
// imported profile, the automatic comparisons or the recommendation itself.
const MonkGrowth=(()=>{
 let active=null,view=null;
 const temp=new WeakMap();
 const itemUrl=x=>'https://www.wowhead.com/ru/item='+x.id;
 const itemLabel=x=>x?link(itemUrl(x),lookupName(x),false)+(x.ilvl?' · '+x.ilvl+' ур.':''):'Нет данных о предмете';
 const weapon=k=>k==='main_hand'||k==='off_hand';
 // Compact identifiers only. No raw nickname, import or talent code in the marks.
 function tag(value){
  const text=JSON.stringify(value);
  let a=5381,b=7;
  for(let i=0;i<text.length;i++){
   const c=text.charCodeAt(i);a=Math.imul(a,33)^c;b=Math.imul(b,31)+c
  }
  return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)
 }
 function owner(p){
  if(!p?.name||!p.realm||!p.region)return '';
  return 'monk.s2.growth.1.'+tag([p.name,p.realm,p.region].map(s=>s.trim().toLowerCase().normalize('NFC')))
 }
 function forget(p=profile){
  if(!p)return;
  temp.delete(p);
  const key=owner(p);
  if(key)try{localStorage.removeItem(key)}catch{}
  if(view?.p===p){view=null;active=null}
 }
 function readMarks(key){
  if(!key)return temp.get(profile)||{};
  try{
   const obj=JSON.parse(localStorage.getItem(key));
   if(obj&&typeof obj==='object'&&!Array.isArray(obj))return obj
  }catch{}
  return {}
 }
 function writeMark(key,id,value){
  const marks=readMarks(key);
  if(value)marks[id]=value;else delete marks[id];
  if(!key){temp.set(profile,marks);return true}
  try{
   if(Object.keys(marks).length)localStorage.setItem(key,JSON.stringify(marks));
   else localStorage.removeItem(key);
   return true
  }catch{return false}
 }
 function route(x){
  const origin=x.sourceUrl?link(x.sourceUrl,x.source):esc(x.source);
  const mdt=x.kind==='mythic'&&LIBRARY.routes.find(r=>r.name===x.source);
  return [x.zone&&x.source!==x.zone?esc(x.zone):'',origin,mdt?link(mdt.url,'Маршрут MDT'):''].filter(Boolean).join(' · ')
 }
 const firstPending=list=>list.find(x=>!x.done)||list[0];
 function collect(){
  const data=matchGear(profile,gear[sourcing==='best'?mode:sourcing]);
  const {tier,eq,rows}=data;
  // A single ring or trinket may match the guide's opposite slot. Reserve
  // the other socket for the unmatched target instead of repeating a slot.
  function actualSlot(r){
   if(r.cur)return r.cur.slot;
   if(!eq[r.slot]||!/(finger|trinket)[12]$/.test(r.slot))return r.slot;
   return r.slot.slice(0,-1)+(r.slot.endsWith('1')?'2':'1')
  }
  const {best,add,lose}=selectRecommended();
  const buildOK=!!decoded&&!add.length&&!lose.length;
  const difference=add.reduce((n,x)=>n+x.rank,0);
  const build={id:'build',label:'Таланты',icon:spells[best.spellIds[0]],
   summary:!decoded?'Нет кода':buildOK?'Совпадают':'Очки · '+difference,auto:buildOK,
   token:[best.code,profile.talents],options:[{
    title:esc(best.title),kind:best.hero,
    lead:!decoded?'Активные таланты не удалось сверить. Проверь предложенный билд в игре.':buildOK?'Таланты в профиле совпадают с выбранным билдом.':'Импортируй билд или перераспредели очки вручную. Очков на замену — '+difference+'.',
    more:!buildOK&&decoded&&add.length?'Взять или усилить · '+add.slice(0,2).map(x=>link(spells[x.id].url,spells[x.id].name,false)).join(', ')+(add.length>2?' и ещё '+(add.length-2):''):'Задачу можно изменить в настройках билда.',
    source:'<button type="button" class="link" data-gm-copy>'+ic('copy')+' Копировать билд</button> · '+link(best.calculator,'Калькулятор')
   }]};
  const known=gear.tier.pieces.every(x=>eq[slotsRU[x.slot]]);
  const pieces=gear.tier.pieces.map(item=>{
   const slot=slotsRU[item.slot],worn=eq[slot],done=worn?.id===item.id;
   const source=[gear.raid,gear.mythic,gear.dropRaid].flat().find(x=>x.id===item.id&&x.kind==='raid');
   const token=[slot,worn?.id,item.id];
   const lead=tier.length>=4?'Бонусы за 2 и 4 части активны. При замене оставь минимум четыре части.':
    !known?'В профиле видны не все слоты комплекта. Проверь их перед превращением вещи.':
    'До бонуса за '+(tier.length<2?2:4)+' части осталось собрать '+((tier.length<2?2:4)-tier.length)+'. '+(done?'Этот предмет уже надет.':'Выбери удобный слот и проверь заряд катализатора.');
   return {slot,item,worn,token,done,kind:'Комплект · '+item.slot,title:link(item.url,item.name),
    lead,more:done?'Надето · '+itemLabel(worn):'Сейчас · '+itemLabel(worn),
    source:link(gear.tier.url,gear.tier.name)+(source?' · '+route(source):' · Рейд или катализатор')};
  });
  const primaryPiece=tier.length>=4?pieces.find(x=>x.done):firstPending(pieces);
  const tierStage={id:'tier',label:'Комплект',summary:tier.length+' из 5',auto:tier.length>=4,
   icon:primaryPiece.item,main:primaryPiece,options:pieces,token:pieces.map(x=>x.token)};
  function targets(isWeapon){
   const options=rows.filter(x=>weapon(x.slot)===isWeapon)
    .sort((a,b)=>a.priority-b.priority||(a.cur?.ilvl||9999)-(b.cur?.ilvl||9999))
    .map(r=>{
     const {cur,g,match,protectedSet}=r,slot=actualSlot(r);
     const caution=protectedSet?'Сохрани бонус комплекта. Сравни вариант из гайда после подбора четырёх других частей.':
      r.tierAction?'Сначала выбери четыре части комплекта. Проверь этот слот в катализаторе.':
      r.slot==='off_hand'&&!cur?'Для перехода с двуручного оружия сравни оба предмета вместе. В профиле нет данных о левой руке.':
      !cur?'Нет данных об этом слоте. Сравни цель из гайда со своей вещью в игре.':
      match?'Предмет совпадает с целью по ID. Перед заменой проверь уровень вещи и характеристики.':
      g.kind==='craft'?'Проверь характеристики и лимит украшений до заказа у мастера.':
      isWeapon?'Сравни оружие с учётом обеих рук, урона и уровня предметов.':'Сравни с надетой вещью по уровню и характеристикам.';
     const pinned=protectedSet||r.tierAction;
     return {slot,worn:cur,item:g,done:match||pinned,pinned,unknown:!cur,
      token:[slot,cur?.id,cur?.ilvl,g.id,pinned],kind:(g.kind==='craft'?'Заказ':'Цель')+' · '+(g.slot==='Двуручное'?g.slot:slLabel(slot)),
      title:link(g.url,g.name),lead:caution+(g.note&&!pinned&&!match?' '+esc(g.note):''),
      more:'Сейчас · '+itemLabel(cur),source:route(g)};
    });
   const left=options.filter(x=>!x.done&&!x.unknown).length;
   const missing=options.some(x=>x.unknown);
   const pin=options.some(x=>x.pinned);
   const main=options.find(x=>!x.done&&!x.unknown)||firstPending(options);
   return {id:isWeapon?'weapon':'loot',label:isWeapon?'Оружие':'Добыча',auto:!left&&!missing&&!pin,
    options,main,icon:main.item,token:options.map(x=>x.token),summary:left?'Сравнить · '+left:missing?'Нет данных':pin?'См. комплект':'Совпадает'};
  }
  const upgrades=data.upgrades.concat(profile.items.filter(x=>!data.upgrades.includes(x))).map(worn=>{
   const {slot,upgrade,maxUpgrade}=worn,unknown=upgrade==null||maxUpgrade==null,done=!unknown&&upgrade>=maxUpgrade;
   return {slot,worn,item:itemIndex.get(worn.id),done,unknown,token:[slot,worn.id,worn.ilvl,upgrade,maxUpgrade],
    kind:'Улучшения · '+slLabel(slot),title:itemLabel(worn),
    lead:unknown?'В профиле нет ранга улучшения. Уточни у мастера, можно ли поднять уровень этой вещи.':done?'В профиле указан максимальный ранг. Оставь валюту для другой вещи.':
     'Сейчас ранг '+upgrade+' из '+maxUpgrade+'. Проверь стоимость перехода на '+(upgrade+1)+'-й ранг и доступную валюту.',
    more:weapon(slot)||slot.startsWith('trinket')?esc(gear.upgrades[weapon(slot)?0:1]):'Сначала проверь основные приоритеты — оружие, аксессуары и шею.',source:link(gear.sources.bis,'Приоритет улучшений')};
  });
  const pending=upgrades.filter(x=>!x.done&&!x.unknown);
  const allRanks=upgrades.every(x=>x.done)&&rows.every(x=>x.cur);
  const rank={id:'rank',label:'Улучшения',summary:pending.length?'Поднять · '+pending.length:allRanks?'Максимум':'Сверь ранг',
   symbol:'chevrons-up',main:pending[0]||firstPending(upgrades),options:upgrades,token:upgrades.map(x=>x.token),auto:allRanks};
  const enchants=gear.enchants.flatMap(item=>(item.slot==='Оба кольца'?['finger1','finger2']:item.slot==='Оружие'?['main_hand']:[slotsRU[item.slot]]).map(slot=>{
   const worn=eq[slot],unknown=worn?.enchant==null,done=!unknown&&worn.enchant>0;
   return {slot,item,worn,done,unknown,token:[slot,worn?.id,worn?.enchant,item.id],
    kind:'Чары · '+slLabel(slot),title:link(item.url,item.name),
    lead:(unknown?'Сначала проверь чары в игре. В профиле нет данных об этом слоте.':done?'Предмет уже зачарован. Сравни эффект с рекомендацией перед покупкой.':'Чар нет. Проверь запасы и стоимость на аукционе.')+' '+esc(item.note),
    more:'Сейчас · '+itemLabel(worn),source:link(gear.sources.enchants,'Чары и камни')};
  }));
  const main=enchants.find(x=>!x.unknown&&!x.done)||firstPending(enchants);
  const enchant={id:'ench',label:'Чары',summary:data.needs.length?'Купить · '+data.needs.length:enchants.some(x=>x.unknown)?'Нет данных':'Наложены',
   icon:main.item,options:enchants,main,token:enchants.map(x=>x.token),auto:enchants.every(x=>x.done)};
  return [build,tierStage,targets(true),targets(false),rank,enchant];
 }
 // The map and its route have separate view boxes so that the item images,
 // captions and keyboard targets stay aligned even on a narrow phone.
 function scenery(){
  const pagoda='<path d="M-23 0 V-12 H-12 V-52 H12 V-12 H23 V0 M-25 -64 Q-10 -64 0 -81 Q10 -64 25 -64 L20 -59 H-20Z M-34 -43 Q-8 -44 0 -61 Q8 -44 34 -43 L29 -38 H-29Z M-41 -22 Q-10 -22 0 -40 Q10 -22 41 -22 L36 -17 H-36Z"/><path d="M0 -94 V-72 M-21 -12 V-19 M21 -12 V-19 M-16 -32 V-40 M16 -32 V-40" fill="none" stroke="currentColor" stroke-width="2"/>';
  return '<svg class="gmHills" aria-hidden="true" viewBox="0 0 1200 210" preserveAspectRatio="xMidYMax slice">'+
   '<g fill="currentColor"><circle cx="982" cy="68" r="44" opacity=".19"/><circle cx="982" cy="68" r="51" fill="none" stroke="currentColor" opacity=".16"/>'+
   '<path opacity=".13" d="M0 113 48 72 69 83 92 69 135 97 195 61 235 95 264 86 274 98 316 64 323 70 385 24 419 62 446 56 524 136 609 90 663 81 694 60 732 77 775 66 820 97 877 53 882 58 920 31 946 62 964 60 1029 116 1112 66 1200 118 V210 H0Z"/>'+
   '<path opacity=".17" d="M0 72 27 88 60 122 95 117 139 142 201 104 222 94 229 99 263 70 288 80 312 103 351 85 424 129 481 96 540 137 619 91 649 110 658 103 721 144 778 86 799 96 806 90 854 132 919 97 957 116 979 105 1026 117 1105 75 1139 110 1159 102 1200 74 V210 H0Z"/>'+
   '<g opacity=".34" transform="translate(193 124) scale(.93)">'+pagoda+'</g><g opacity=".34" transform="translate(1004 122) scale(.85)">'+pagoda+'</g>'+
   '<path opacity=".3" d="M0 125 67 161 89 158 177 112 202 114 277 161 356 139 407 157 490 142 552 190 635 141 741 185 846 134 915 160 992 117 1024 114 1075 151 1144 116 1171 122 1200 98 V210 H0Z"/>'+
   '<path opacity=".44" d="M0 121 124 180 157 157 225 169 274 149 346 193 478 158 637 192 732 153 853 183 965 143 1005 169 1035 155 1089 163 1200 109 V210 H0Z"/></g></svg>'
 }
 const heights=[64,40,59,38,61,40];
 function roads(stages,small){
  return '<svg class="gmRoad '+(small?'gmNarrow':'gmWide')+'" aria-hidden="true" viewBox="0 0 '+(small?'600 240':'1200 160')+'" preserveAspectRatio="none">'+
   stages.slice(0,-1).map((s,i)=>{
    const x=small?[100,300,500,500,300][i]:100+200*i;
    const y=small?(i>=3?161:41):heights[i];
    const x2=small?[300,500,500,300,100][i]:x+200;
    const y2=small?(i>=2?161:41):heights[i+1];
    const mid=small&&i===2?618:(x+x2)/2;
    const d='M'+x+' '+y+' C'+mid+' '+y+' '+mid+' '+y2+' '+x2+' '+y2;
    return '<g class="'+(s.auto||s.mark?'gmPassed':'')+'"><path d="'+d+'"/><path d="'+d+'"/><path d="'+d+'"/></g>'
   }).join('')+'</svg>'
 }
 function render(host){
  if(!host||!profile)return;
  const roleNames={best:'Все источники',dropMythic:mw?'Добыча из ключей':'Ключи и крафт',dropRaid:mw?'Добыча из рейда':'Рейд и крафт'};
  const p=profile, key=example?'':owner(p), marks=readMarks(key), stages=collect();
  const context=[spec,mode,sourcing].join('.');
  for(const s of stages){
   s.ref=context+'.'+s.id;
   s.sig=tag(s.token);
   s.mark=!s.auto&&marks[s.ref]===s.sig;
   s.pick=s.main||firstPending(s.options)
  }
  let stage=stages.find(x=>x.id===active?.stage&&active.p===profile&&active.context===context)
   ||stages.find(x=>!x.auto&&!x.mark)||stages[0];
  if(active?.p===profile&&active.context===context)stage.pick=stage.options.find(x=>x.slot===active.slot)||stage.pick;
  host.innerHTML='<div class="gmMap" role="region" aria-label="Карта развития">'+
   '<div class="gmTop"><div><h3>Карта развития</h3><span>'+(mode==='raid'?'Рейд':'Ключи М+')+' · '+roleNames[sourcing]+'</span></div><div class="gmCount" role="status"></div></div>'+
   '<div class="gmTrail">'+scenery()+'<div role="tablist" aria-label="Этапы развития" class="gmStops"></div></div>'+
   '<div class="gmDetail" id="gmDetail" role="tabpanel"></div></div>';
  const root=host.querySelector('.gmMap');
  const stops=root.querySelector('.gmStops'),panel=root.querySelector('.gmDetail');
  function paint(focus){
   active={p,stage:stage.id,slot:stage.pick.slot,context};
   const auto=stages.filter(s=>s.auto).length,manual=stages.filter(s=>s.mark).length;
   root.querySelector('.gmCount').innerHTML='<b>Проверено '+(auto+manual)+' из '+stages.length+'</b><span>По профилю '+auto+' · Вручную '+manual+'</span>';
   stops.innerHTML=roads(stages,false)+roads(stages,true)+stages.map((s,i)=>
    '<button type="button" class="gmStop" role="tab" id="gmStep-'+s.id+'" data-gm-step="'+s.id+'" aria-selected="'+(s===stage)+'" aria-controls="gmDetail" tabindex="'+(s===stage?0:-1)+'" style="--gm-y:'+heights[i]+'px" data-state="'+(s.auto?'auto':s.mark?'manual':'open')+'">'+
    '<span class="gmIcon">'+(s.icon?pic(s.pick.item||s.icon,'gmImage'):ic(s.symbol))+'<span class="gmNumber">'+(s.auto||s.mark?ic('check'):i+1)+'</span></span>'+
    '<span class="gmName">'+s.label+'</span><span class="gmHint">'+(s.mark?'Вручную':s.summary)+'</span></button>').join('');
   const t=stage.pick;
   const slotLabel=x=>slLabel(x.slot)+(x.done&&!x.pinned?' ✓':x.unknown?' · ?':'');
   const options=stage.options.length<2?'':'<select aria-label="Слот для проверки" data-gm-slot>'+stage.options.map(x=>
    '<option value="'+esc(x.slot)+'"'+(x===t?' selected':'')+'>'+esc(slotLabel(x))+'</option>').join('')+'</select>';
   const verified=stage.auto?'Проверено по профилю':stage.mark?'Отмечено вручную':'Этап '+(stages.indexOf(stage)+1)+' из 6';
   const mark=stage.auto?'':'<button type="button" class="btn secondary" data-gm-mark aria-pressed="'+stage.mark+'">'+ic(stage.mark?'refresh-cw':'check')+(stage.mark?'Снять отметку':'Отметить этап')+'</button>';
   const next=stages.find(x=>!x.auto&&!x.mark&&x!==stage);
   panel.setAttribute('aria-labelledby','gmStep-'+stage.id);
   const route=stage.id==='build'?'overview:build':stage.id==='rank'?'gear:improve':stage.id==='ench'?'gear:shop':t.item?.kind==='craft'?'gear:craft':t.done?'gear:all':'gear:farm';
   const label={'overview:build':'Сравнить таланты','gear:improve':'План улучшений','gear:shop':'Список покупок','gear:craft':'Заказы','gear:all':'Сравнить предметы','gear:farm':'Где добыть'}[route];
   panel.innerHTML='<div class="gmInfo"><div class="gmKicker">'+esc(verified)+' · '+esc(t.kind)+'</div><h4>'+t.title+'</h4>'+
    '<p>'+t.lead+'</p><p class="gmMore">'+t.more+'</p><div class="gmSource">'+t.source+' · <button type="button" class="link" data-cab-go="'+route+'">'+label+' '+ic('chevron-right')+'</button></div></div>'+
    '<div class="gmActions">'+options+mark+(next?'<button type="button" class="link" data-gm-next>Следующий этап '+ic('chevron-right')+'</button>':'')+
    (!stage.auto?'<small>'+(key?'Отметка об этапе хранится в этом браузере.':'Отметка действует до смены профиля.')+'</small>':'')+'</div>';
   const el=focus==='step'?stops.querySelector('[aria-selected=true]'):focus?panel.querySelector('[data-gm-'+focus+']'):null;
   el?.focus({preventScroll:true})
  }
  function choose(s,task,scroll){
   stage=s;if(task)s.pick=task;
   paint('step');
   if(scroll)root.scrollIntoView({block:'start'})
  }
  stops.onclick=e=>{
   const b=e.target.closest('[data-gm-step]');
   if(b)choose(stages.find(x=>x.id===b.dataset.gmStep))
  };
  stops.onkeydown=e=>{
   if(!e.target.closest('[data-gm-step]'))return;
   const idx=stages.indexOf(stage);
   const target={Home:0,End:stages.length-1,ArrowLeft:idx-1,ArrowRight:idx+1}[e.key];
   if(!Number.isInteger(target))return;
   e.preventDefault();choose(stages[(target+stages.length)%stages.length])
  };
  panel.onchange=e=>{
   if(!e.target.matches('[data-gm-slot]'))return;
   const task=stage.options.find(x=>x.slot===e.target.value);
   if(task){stage.pick=task;paint('slot')}
  };
  panel.onclick=e=>{
   if(e.target.closest('[data-gm-copy]'))copyText(selectRecommended().best.code,'Код билда скопирован');
   if(e.target.closest('[data-gm-mark]')){
    if(!writeMark(key,stage.ref,stage.mark?null:stage.sig)){notify('Браузер заблокировал сохранение отметки');return}
    stage.mark=!stage.mark;paint('mark')
   }
   if(e.target.closest('[data-gm-next]')){
    const i=stages.indexOf(stage);
    const next=stages.slice(i+1).concat(stages.slice(0,i)).find(s=>!s.auto&&!s.mark);
    if(next)choose(next,null,true)
   }
  };
  view={p,root,stages,choose};paint()
 }
 function selectSlot(slot){
  if(!view||view.p!==profile||!view.root.isConnected||!slot||!slLabel(slot))return false;
  const {stages,choose}=view;
  const find=id=>stages.find(s=>s.id===id);
  const target=id=>find(id).options.find(x=>x.slot===slot);
  const kind=weapon(slot)?'weapon':'loot';
  let id=kind;
  if(slot==='off_hand'&&!target('weapon'))slot='main_hand';
  const equip=target(kind);
  if(!equip)return false;
  if(target('tier')&&(equip.pinned||!find('tier').auto))id='tier';
  else if(equip.done){
   if(target('ench')?.worn?.enchant===0)id='ench';
   else if(target('rank')&&!target('rank').done)id='rank'
  }
  choose(find(id),target(id),true);
  return true
 }
 return {render,selectSlot,forget}
})();
