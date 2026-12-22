'use strict';
// A talent export uses six-bit symbols, least significant bit first.
// Reject incompatible trees rather than suggesting a misleading difference.
function monkTree(code) {
 if(!code)return null;
 try{
  const meta=LIBRARY.orders[spec], alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const bits=[...code].map(c=>alphabet.indexOf(c)).flatMap(v=>Array.from({length:6},(_,n)=>v>>n&1));
  let i=0;
  function read(n=1){let v=0;if(i+n>bits.length)throw Error(); for(let b=0;b<n;b++)v+=bits[i++]<<b;return v}
  if(read(8)!==2||read(16)!==meta.id)return null;
  const hash=Array.from({length:16},()=>read(8).toString(16).padStart(2,'0')).join('');
  if(!/^0+$/.test(hash)&&hash!=='d069e4b554f7224b2568824e5ef223ca')return null;
  const nodes=new Map();
  for(const [type,group] of Object.entries(trees))if(type!=='builds')for(const node of group)nodes.set(node.id,{node,type});
  let hero;const saved=[];
  for(const id of meta.order){
   if(!read())continue;
   const paid=read(),partial=paid&&read(),points=partial?read(6):null,idx=paid&&read()?read(2):0;
   if(id===meta.sub){hero=meta.options[idx];continue}
   const info=nodes.get(id);
   if(!info){if(paid)return null;continue}
   const {node,type}=info,rank=points??node.max;
   if(!node.spells[idx]||rank>node.max||rank===0||!!node.free===!!paid)return null;
   saved.push({id,type,spellId:node.spells[idx],rank:paid?rank:1,paid})
  }
  if(!hero||bits.length-i>5||bits.slice(i).some(Boolean))return null;
  const selected={},spent={class:0,spec:0,[hero]:0};
  for(const a of saved)if(a.type in spent){selected[a.id]={spellId:a.spellId,rank:a.rank};if(a.paid)spent[a.type]+=a.rank}
  return spent.class===34&&spent.spec===34&&spent[hero]===13?{hero,selected}:null;
 }catch{return null}
}
function changes(a,b){
 return Object.entries(a).filter(([id,x])=>x.spellId!==b[id]?.spellId||x.rank>b[id]?.rank).map(([id,x])=>({id:x.spellId,rank:x.rank-(b[id]?.spellId===x.spellId?b[id].rank:0)}))
}
const slotsRU={'Голова':'head','Шея':'neck','Плечи':'shoulder','Спина':'back','Грудь':'chest','Запястья':'wrist','Кисти рук':'hands','Пояс':'waist','Ноги':'legs','Ступни':'feet','Кольцо 1':'finger1','Кольцо 2':'finger2','Аксессуар 1':'trinket1','Аксессуар 2':'trinket2','Правая рука':'main_hand','Левая рука':'off_hand','Двуручное':'main_hand'};
const slLabel=k=>Object.keys(slotsRU).find(n=>slotsRU[n]===k);
const lookupName=x=>itemIndex.get(x.id)?.name||x.name||'Предмет №'+x.id;
const sourceLabel=x=>[x.zone,x.source].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' · ');
const equippedLink=x=>link('https://www.wowhead.com/ru/item='+x.id,lookupName(x),false)+(x.ilvl?' · '+x.ilvl:'');
const roleLabel=guideTitles[spec];
const profileKey='monk.s2.'+spec;
let profile=null,example=false,personalPage='farm',sourcing='best',intent='',report='',decoded=null;
const planBtn=(key,t,icon='',cls='secondary')=>'<button class="btn '+cls+'" data-personal="'+key+'">'+(icon?ic(icon):'')+esc(t)+'</button>';
function profileIntro(){
 MonkArmory.clean();MonkCabinet.guest();
 $('#mine').innerHTML=`<div id="netIntro"></div><div class="panel inputpanel">
 <div><h3>Импорт из игры · /simc</h3>
 <p>Сравни надетые вещи и таланты с гайдом. Получишь список боссов, заказов и покупок для своего монаха.</p>
 <ol><li>Скачай <a class="link" href="Monk-AddOns.zip" download>пак аддонов</a> или установи ${link('https://www.curseforge.com/wow/addons/simulationcraft','Simulationcraft')}.</li>
 <li>В игре выбери нужный спек и введи <button class="cmd" data-personal="simc">/simc nobags ${ic('copy')}</button>.</li>
 <li>Скопируй весь текст и вставь сюда.</li></ol>
 <p class="small">Если профиль закрыт или экипировка изменилась, используй этот способ. Браузер разберёт экспорт на устройстве. После импорта можно сохранить результат в историю.</p></div>
 <div id="dropzone"><label for="paste" class="overline">Профиль из игры</label>
 <textarea id="paste" autocapitalize="off" spellcheck="false" placeholder="Вставь текст /simc или перетащи файл .simc, .txt или .json"></textarea>
 <input type="file" id="filepick" hidden accept=".txt,.simc,.json">
 <div class="line">${planBtn('read','Разобрать профиль','user-round','primary')}${planBtn('file','Выбрать файл')}</div>
 <div class="err" role="alert" id="err"></div>
 ${location.protocol==='file:'?planBtn('example','Посмотреть пример','eye'):''}</div></div>`;
 OnlineMonk.mount($('#netIntro'));
 const dz=$('#dropzone');
 dz.ondragover=e=>{e.preventDefault();dz.classList.add('drag')};
 dz.ondragleave=()=>dz.classList.remove('drag');
 dz.ondrop=e=>{e.preventDefault();dz.classList.remove('drag');readFile(e.dataTransfer.files[0])};
 $('#filepick').onchange=e=>{readFile(e.target.files[0]);e.target.value=''}
}
async function readFile(file){
 if(!file)return;
 if(file.size>2e6){$('#err').textContent='Файл больше 2 МБ. Экспортируй одного персонажа через /simc nobags.';return}
 try{const txt=await file.text();if($('#paste')){$('#paste').value=txt;accept(txt)}}
 catch{$('#err').textContent='Не удалось прочитать файл. Вставь текст из игры.'}
}
function accept(text){
 let p;
 try{p=Journal.parse(text)}catch(e){$('#err').textContent=e.message;return}
 if(p.spec&&p.spec!==spec){
  try{sessionStorage.setItem('monk.switch.'+p.spec,JSON.stringify(p));location.href=(p.spec==='mistweaver'?'index':p.spec)+'.html'+(mode==='raid'?'?mode=raid':'')+(toolPage==='armory'?'#armory':'#character')}
  catch{$('#err').textContent='Открой «'+guideTitles[p.spec]+'» и вставь профиль там. Браузер блокирует перенос данных.'}
  return
 }
 setProfile(p,false);jump(toolPage==='armory'?'armory':'character')
}
function setProfile(p,demo,origin=null){
 OnlineMonk.clear();liveRecord=origin;
 toolPage=MonkCabinet.init();profile=p;example=demo;decoded=monkTree(p.talents);personalPage='farm';intent='';sourcing='best';
 renderPersonal()
}
function selectRecommended(){
 const list=builds.filter(x=>modeOf(x)===mode);
 const score=x=>changes(trees.builds[x.id].selected,decoded.selected).reduce((sum,r)=>sum+r.rank,0);
 const byChoice=list.find(b=>b.id===intent);
 const best=byChoice||(decoded?[...list].sort((a,b)=>score(a)-score(b)||Number(b.recommended)-Number(a.recommended))[0]:list.find(b=>b.recommended));
 const why=byChoice?'Выбран вручную под задачу':decoded?'Минимум изменений талантов среди билдов для этого режима':'Базовый билд режима';
 const goal=trees.builds[best.id].selected;
 const add=decoded?changes(goal,decoded.selected):[],lose=decoded?changes(decoded.selected,goal):[];
 return {list,best,why,add,lose}
}
function talentList(items){
 return items.map(({id,rank})=>'<button class="skillpick" data-action="spell:'+id+'">'+pic(spells[id])+esc(spells[id].name)+(rank>1?' ×'+rank:'')+'</button>').join('')
}
function matchGear(p,items){
 const eq=Object.fromEntries(p.items.map(x=>[x.slot,x]));
 const tier=gear.tier.pieces.filter(t=>eq[slotsRU[t.slot]]?.id===t.id);
 const assigned=new Map();
 for(const kind of ['trinket','finger']){
  const pair=items.filter(g=>slotsRU[g.slot].startsWith(kind));
  const available=[eq[kind+1],eq[kind+2]].filter(Boolean);
  for(const g of pair){
   const i=available.findIndex(x=>x.id===g.id);
   if(i>=0)assigned.set(g,available.splice(i,1)[0])
  }
  for(const g of pair)if(!assigned.has(g))assigned.set(g,available.shift())
 }
 const rows=items.map(g=>{
  const slot=slotsRU[g.slot],cur=assigned.has(g)?assigned.get(g):eq[slot];
  const set=tier.some(t=>t.id===cur?.id),match=cur?.id===g.id;
  const protectedSet=set&&!match,weight={main_hand:1,off_hand:2,trinket1:3,trinket2:3,neck:4};
  const knownSets=gear.tier.pieces.filter(t=>eq[slotsRU[t.slot]]).length;
  const targetTier=gear.tier.pieces.find(t=>t.slot===g.slot);
  const tierAction=!!(targetTier&&!set&&tier.length<4&&cur&&knownSets===5);
  const priority=tierAction?0:weight[slot]||5;
  return {g,slot,cur,match,protectedSet,tierAction,targetTier,priority}
 });
 const missing=rows.filter(r=>!r.match&&!r.protectedSet&&r.cur&&r.g.kind!=='craft'&&!r.tierAction);
 const upgrades=p.items.filter(x=>x.upgrade==null||x.maxUpgrade==null||x.upgrade<x.maxUpgrade);
 const order=['main_hand','off_hand','trinket1','trinket2','neck'];
 const focus=x=>order.indexOf(x.slot)<0?6:order.indexOf(x.slot);
 upgrades.sort((a,b)=>focus(a)-focus(b)||(a.ilvl||999)-(b.ilvl||999));
 const ench=gear.enchants.flatMap(x=>(x.slot==='Оба кольца'?['finger1','finger2']:x.slot==='Оружие'?['main_hand']:[slotsRU[x.slot]]).map(k=>({item:x,equip:eq[k],k}))).filter(x=>x.equip);
 const needs=ench.filter(r=>r.equip.enchant===0),unknown=ench.filter(r=>r.equip.enchant==null);
 const farm=rows.filter(r=>r.tierAction).concat(missing).sort((a,b)=>a.priority-b.priority||(a.cur.ilvl||999)-(b.cur.ilvl||999));
 return {eq,rows,tier,upgrades,needs,unknown,farm}
}
function planGear(){
 const setKey=sourcing==='best'?mode:sourcing;
 const data=matchGear(profile,gear[setKey]);
 const {eq,rows,tier,upgrades,needs,unknown,farm}=data;
 const parts=tier.length,missingSetSlots=gear.tier.pieces.filter(t=>!eq[slotsRU[t.slot]]).length;
 const worn=new Set(profile.items.map(x=>x.id)),buy=gear.consumables.slice(0,3);
 const made=rows.filter(r=>r.g.kind==='craft'&&!r.match&&r.cur&&!r.protectedSet).map(x=>x.g);
 const extras=gear.craft.filter(x=>[245770,244573,244569,244576,239656,251513,237847].includes(x.id)&&!worn.has(x.id)&&!made.some(y=>x.id===y.id));
 const sortedIL=profile.items.filter(x=>x.ilvl).map(x=>x.ilvl).sort((a,b)=>a-b);
 const median=sortedIL[Math.floor(sortedIL.length/2)];
 const canCheck=x=>x.upgrade!=null&&x.maxUpgrade!=null;
 const rank=x=>canCheck(x)?' · '+x.upgrade+'/'+x.maxUpgrade:'';
 const first=upgrades.find(canCheck);
 const tierText=parts>=4?'Бонусы за 2 и 4 части активны. Сохрани четыре вещи при замене.':(missingSetSlots?'В профиле не все слоты комплекта. Проверь их перед заменой.':'До бонуса за '+(parts<2?2:4)+' части осталось '+((parts<2?2:4)-parts)+'. Сравни подходящие слоты ниже.');
 const target=r=>r.tierAction?r.targetTier:r.g;
 const where=r=>r.tierAction?'Комплект · рейд или катализатор':sourceLabel(r.g);
 const gap=x=>median&&x.ilvl&&sortedIL.length>3&&median>x.ilvl?' · на '+(median-x.ilvl)+' ниже медианы':'';
 const left=r=>r.cur?equippedLink(r.cur):'Нет данных';
 const stage=x=>'<div class="compare">'+x+'</div>';
 const withHeading=(text,content)=>'<h4>'+text+'</h4>'+content;
 const farmNote=parts<4&&!missingSetSlots?'<p class="sub">Сначала собери '+(parts<2?'две':'четыре')+' части комплекта. Выбери нужное число слотов из вариантов. Для катализатора проверь заряд и доступность превращения в игре.</p>':'';
 const routes=new Map();
 for(const r of farm.filter(r=>!r.tierAction)){
  const k=r.g.kind;if(!tips[k])continue;
  const n=tips[k].findIndex(x=>x.name.replaceAll('’',"'")===r.g.source.replaceAll('’',"'"));
  if(n<0)continue;
  const key=k+':'+n;
  if(!routes.has(key))routes.set(key,{k,n,data:tips[k][n],slots:[]});
  routes.get(key).slots.push(r.g.slot.toLowerCase())
 }
 const stop=[...routes.values()].sort((a,b)=>b.slots.length-a.slots.length||Number(b.k===mode)-Number(a.k===mode))[0];
 const routeIndex=stop?LIBRARY.routes.findIndex(x=>x.name===stop.data.name):-1;
 const stopTitle=stop?'С чего начать · '+stop.data.name+' — '+stop.slots.join(', '):'';
 const destination=stop?'<div class="nextStop"><div class="together">'+pic(stop.data)+'<div><div class="overline">С чего начать · '+(stop.k==='mythic'?'М+':'Рейд')+'</div><h4>'+esc(stop.data.name)+'</h4></div></div><p>Подходящие слоты · '+esc(stop.slots.join(', '))+'. Добыча зависит от удачи.</p><div class="line">'+link(stop.data.url,'Тактика')+(routeIndex>=0?link(LIBRARY.routes[routeIndex].url,'Маршрут MDT'):'')+'</div></div>':'';
 const companion=rows.find(r=>r.slot==='off_hand'&&!r.cur&&eq.main_hand);
 const pair=companion?'<div class="nextStop"><div><h4>Если переходишь на одноручное оружие</h4><p class="small">Для пары понадобится предмет в левую руку. В профиле этот слот не указан.</p></div><div>'+itemName(companion.g)+sourceCell(companion.g)+'</div></div>':'';
 const kit=farmNote+destination+pair+farm.map(r=>stage('<div><small>'+r.g.slot+' · сейчас</small>'+left(r)+'</div><div>'+itemName(target(r))+'</div><div>'+(r.tierAction?link(gear.tier.url,'Комплект короля обезьян')+(r.cur.id===r.g.id&&r.g.catalyst?'<small>Проверь этот предмет в катализаторе.</small>':'<small>Рейд или катализатор</small>'):sourceCell(r.g)+'<small>'+esc(r.g.zone)+'</small>')+'</div>')).join('');
 const craft=made.map(x=>stage('<div>'+itemName(x)+'</div><div>'+sourceCell(x)+'</div><div>'+esc(x.note)+'</div>')).join('')+(made.length?'':'<p>В известных слотах выбранного набора заказов нет.</p>')+
 '<p class="sub">Варианты для замены. Проверь характеристики и лимит в два украшения до заказа.</p>'+extras.map(x=>stage('<div>'+itemName(x)+'</div><div class="double">'+esc(x.note)+'</div>')).join('')+'<a class="link" href="#supplies" data-personal="craft">Все реагенты и украшения '+ic('chevron-right')+'</a>';
 const improve='<p class="sub">Приоритет гайда — оружие, аксессуары, шея. Внутри остальных слотов первыми идут вещи меньшего уровня. Перед тратой валюты сверь ветку у мастера улучшений.</p>'+upgrades.map(x=>stage('<div>'+slLabel(x.slot)+'</div><div>'+equippedLink(x)+rank(x)+'</div><div>'+(canCheck(x)?'Можно проверить ранг '+(x.upgrade+1)+'/'+x.maxUpgrade:'Уточни доступный ранг')+gap(x)+'</div>')).join('')+'<div class="credit">'+link(gear.sources.bis,'Приоритет улучшений')+'</div>';
 const shop=withHeading('Чары для вещей без зачарования',needs.map(({item,equip,k})=>stage('<div>'+slLabel(k)+'</div><div>'+itemName(item)+'</div><div>'+esc(item.note)+'</div>')).join('')||'<p>Подтверждённых пропусков нет.</p>')+(unknown.length?'<p class="small">Нет данных о чарах · '+unknown.map(x=>slLabel(x.k)).join(', ')+'</p>':'')+'<p class="sub">Сравни с запасами в сумках. Перед покупкой камней проверь свободные гнёзда и лимит алмазов. Цены зависят от аукциона.</p>'+[...gear.gems.filter(x=>x!==gear.gems[0]||!profile.items.some(i=>i.gems?.includes(x.id))),...buy].map(x=>stage('<div>'+x.slot+'</div><div>'+itemName(x)+'</div><div>'+esc(x.note)+'</div>')).join('')+'<p class="small">Уже наложенные чары не проверяются на оптимальность. Для второго оружия в левой руке дополнительно проверь чары в игре.</p>';
 const comparison=rows.map(r=>stage('<div><small>'+r.g.slot+'</small>'+left(r)+'</div><div>'+itemName(r.g)+'</div><div>'+(r.match?'Совпадает по ID':r.protectedSet?'Часть комплекта · сохрани бонус':r.tierAction?'Сначала проверь комплект':!r.cur?'Слот не распознан':'Сравни варианты')+'</div>')).join('');
 const names={farm:'Добыть',craft:'Заказать',improve:'Улучшить',shop:'Купить',all:'Все слоты'};
 const text={farm:kit||'<p>Нет подтверждённых целей для добычи. Проверь другие вкладки и слоты без данных.</p>',craft,improve:upgrades.length?improve:'Все переданные ранги максимальны.',shop,all:comparison};
 const estimate=first?slLabel(first.slot)+' · '+first.upgrade+'/'+first.maxUpgrade:upgrades[0]?slLabel(upgrades[0].slot)+' · проверь ранг':'Известные ранги на максимуме';
 const itemTips=[...(stop?[stopTitle]:[]),...(companion?['При переходе на одноручное · '+companion.g.name+' — '+sourceLabel(companion.g)]:[]),...farm.map(r=>target(r).name+' — '+where(r)),...made.map(x=>'Заказ · '+x.name+' — '+sourceLabel(x)),...extras.map(x=>'Вариант крафта · '+x.name+' — '+x.note),...upgrades.slice(0,5).map(x=>'Проверить улучшение · '+lookupName(x)+rank(x)),...needs.map(r=>'Купить · '+r.item.name+' — '+slLabel(r.k)),...buy.map(x=>'Проверить запас · '+x.name)];
 return {text,names,parts,tierText,estimate,matched:rows.filter(r=>r.match).length,count:rows.length,needs:needs.length||(unknown.length||!profile.items.some(x=>x.enchant!=null)?'Нет данных':'0'),itemTips,median}
}

function renderPersonal(){
 if(!profile){if(!$('#paste'))profileIntro();studio();return}
 const p=profile,info=planGear(),r=selectRecommended(),b=r.best;
 const saved=Journal.saved();
 const diff=decoded?r.add.length||r.lose.length?detail('Что поменять в талантах','<h4>Взять или усилить</h4>'+talentList(r.add)+'<h4>Снять или ослабить</h4>'+talentList(r.lose)+'<p class="small">Переключая ветку героя, проверь весь набор. Используй код для импорта сразу всех изменений.</p>'):'<p class="ok">Таланты совпадают с этим билдом.</p>':'<p class="small">'+(p.talents?'Код не совпадает с полной структурой талантов 12.1.7.':'В профиле нет кода талантов.')+' Выбери задачу для своего спека.</p>';
 const arm=MonkArmory.html(info,(example||liveRecord?'':saved?planBtn('forget','Удалить эту запись'):planBtn('save','Сохранить в историю','check'))+OnlineMonk.controls()+planBtn('reset','Другой профиль','users'));
 const names=info.names;
 const under=p.level&&p.level<90;
 baseReport=[roleLabel+' · '+(mode==='raid'?'Рейд':'М+')+' · 12.1.7',b.title,b.code,(under?'План на 90-й уровень. ': '')+info.tierText,...info.itemTips].join('\n');
 const panels=arm.head+(under?'<p class="warning">Сначала прокачай монаха до 90-го уровня. Это ориентиры на максимальный уровень. Отложи покупку чар и крафт.</p>':'')+
 '<div id="cab-overview" data-cab-page="overview"><div class="cabOverview">'+
 '<div class="panel chosenBuild"><div class="cabBuild"><div class="overline">Билд для цели · '+esc(b.hero)+'</div><h3>'+esc(b.title)+'</h3><p>'+esc(b.description)+'</p><p class="small">'+r.why+'. '+(decoded?'Подсчёт по очкам талантов. ':'')+'Оценка без симуляции боя.</p></div>'+
 '<div class="cabIntent"><label for="intent">Задача</label><select id="intent"><option value="">Автоподбор</option>'+r.list.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===intent?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select></div>'+
 '<div class="line cabActions">'+planBtn('build','Копировать билд','copy','primary')+planBtn('tree','Дерево','network')+planBtn('myrotation','Моя ротация','refresh-cw')+planBtn('dojo','Тренажёр','swords')+'</div><div class="diff">'+diff+'</div></div>'+
 MonkCabinet.tasks(info)+'</div></div>'+
 '<div id="cab-armory" data-cab-page="armory">'+arm.body+'</div>'+
 '<div id="cab-growth" data-cab-page="growth"><div id="growthHost"></div></div>'+
 '<div id="cab-gear" data-cab-page="gear">'+
 '<div class="line planTop"><h3>План экипировки</h3><select id="where" aria-label="Где собирать экипировку">'+[['best','Все источники'],['dropMythic',mw?'Добыча из ключей':'Ключи и крафт'],['dropRaid',mw?'Добыча из рейда':'Рейд и крафт']].map(([key,title])=>'<option value="'+key+'" '+(key===sourcing?'selected':'')+'>'+title+'</option>').join('')+'</select></div><p>'+info.tierText+'</p>'+
 '<div class="tabs ownTabs">'+Object.entries(names).map(([k,t])=>'<button aria-pressed="'+(k===personalPage)+'" data-personal="page:'+k+'">'+t+'</button>').join('')+'</div>'+
 '<div class="panel plans">'+info.text[personalPage]+'</div><p class="small section-note">Сравнение по ID надетых вещей. Альтернативы и уровень добычи могут изменить выбор. Для смены двуручного оружия сравни всю пару. '+(tank?'Симуляция урона не учитывает выживаемость. ':'')+link(gear.sources.qe,mw?'Сравнить лечение в QE Live':'Сравнить урон в Raidbots')+'</p>'+
 '</div><div class="line controls cabExport">'+planBtn('copy','Скопировать план','clipboard')+planBtn('download','Скачать план','scroll-text')+'</div>';
 MonkCabinet.attach(panels);MonkArmory.bind();MonkGrowth.render($('#growthHost'));studio()
}
function redraw(selector){
 const el=$(selector),prev=el?.getBoundingClientRect().top;
 renderPersonal();
 if(!el)return;
 const next=$(selector);if(next){window.scrollBy({top:next.getBoundingClientRect().top-prev,behavior:'instant'});next.focus({preventScroll:true})}
}
window.updateMonkPlan=()=>{intent='';OnlineMonk.rememberMode();renderPersonal()};
document.addEventListener('change',e=>{
 if(e.target.id==='intent'){intent=e.target.value;redraw('#intent')}
 if(e.target.id==='where'){sourcing=e.target.value;redraw('#where')}
});
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-personal]');if(!button)return;
 const [act,key]=button.dataset.personal.split(':');
 switch(act){
 case 'simc':copyText('/simc nobags');break;
 case 'read':accept($('#paste').value);break;
 case 'file':$('#filepick').click();break;
 case 'example':{
 const x=players[0];setProfile(readMonkProfile(JSON.stringify({spec,name:x.name,realm:x.realmRu,region:x.region,talents:x.code,items:x.items.map(y=>({...y,slot:slotsRU[y.slot]}))})),true);jump(toolPage==='armory'?'armory':'character');break}
 case 'save':if(!liveRecord)Journal.save();break;
 case 'forget':try{Journal.forget();renderPersonal();notify('Запись удалена с устройства')}catch(e){notify(e.message)}break;
 case 'reset':OnlineMonk.reset();break;
 case 'build':copyText(selectRecommended().best.code,'Код скопирован');break;
 case 'dojo':window.MonkDojo.open('profile');break;
 case 'myrotation':goBuild(selectRecommended().best.id);jump('rotation');break;
 case 'tree':{const b=selectRecommended().best;goBuild(b.id);location.hash='build-'+b.id;$('#talents').scrollIntoView();break}
 case 'page':personalPage=key;redraw('[data-personal="page:'+key+'"]');break;
 case 'craft':sup='craft';renderSupplies();break;
 case 'copy':copyText(report,'План скопирован');break;
 case 'download':downloadMonk('Monk-'+spec+'-'+mode+'.txt',report,'text/plain');break

 }
});
try{
 const key='monk.switch.'+spec;
 const raw=sessionStorage.getItem(key)||(OnlineMonk.restore()?null:Journal.latest());
 if(raw){sessionStorage.removeItem(key);const data=Journal.parse(raw);if(!data.spec||data.spec===spec)setProfile(data,false)}
}catch{}
renderPersonal();OnlineMonk.start();
window.addEventListener('pagehide',()=>{
 if(liveRecord){MonkArmory.clean();MonkCabinet.guest();profile=null;liveRecord=null;decoded=null;report='';baseReport='';toolPage='overview';$('#workTabs').replaceChildren();$('#mine').replaceChildren();$('#toolFoot').replaceChildren();$('#personalTools').replaceChildren()}
});
window.addEventListener('pageshow',e=>{if(e.persisted&&!profile&&!$('#paste')){OnlineMonk.restore();renderPersonal()}});

const forRole=a=>a.roles.includes(spec);
const kit=LIBRARY.wowup[spec],barConfig=LIBRARY.bars[spec];
const addButton=(act,name,icon='copy',cls='secondary')=>'<button class="btn '+cls+'" data-kit="'+act+'">'+ic(icon)+name+'</button>';
let tabKey='pack',kitRequest=0;
function renderKit(){
 const tabs=[['pack','Мой пак'],['config','Профили'],['mdt','Маршруты М+'],['all','Все аддоны']];
 let html='<div class="tabs">'+tabs.map(([k,t])=>'<button aria-pressed="'+(k===tabKey)+'" data-kit="tab:'+k+'">'+t+'</button>').join('')+'</div>';
 if(tabKey==='pack'){
  html+='<div class="panel kitPack"><div><div class="overline">ZIP · Retail 12.1.7</div><h3>Два аддона для старта</h3><p>Simulationcraft выгрузит вещи и таланты. Twintop покажет '+(mw?'ману':tank?'энергию и «Пошатывание»':'энергию и ци')+'. В архиве также есть строки настроек и инструкции.</p><p class="small">Закрой игру, сохрани копии Interface и WTF. Из папки AddOns перенеси две папки аддонов в _retail_/Interface/AddOns/. Не заменяй более новые версии.</p><div class="line"><a href="#character" class="link">Разобрать персонажа '+ic('chevron-right')+'</a></div></div>'+
  '<div><div class="overline">WowUp with CurseForge · '+kit.addons.length+' аддонов</div><h3>Весь набор для спека</h3><p>'+esc(kit.addons.join(', '))+'.</p><p class="small">В WowUp выбери Retail → My Addons → меню → Import/Export Addons → Import. Вставь строку, проверь список и нажми Install.</p><div class="line">'+addButton('wowup','Скопировать набор','copy','primary')+link('https://wowup.io/guide/my-addons/addon-import','Как установить')+'</div></div></div>'
 }
 if(tabKey==='config'||tabKey==='pack')html+='<div class="panel barProfile"><div><div class="overline">Twintop’s Resource Bar · '+barConfig.width+' × '+barConfig.height+'</div><h3>'+barConfig.name+'</h3><div class="previewBar" style="--sample:#'+barConfig.color+';max-width:'+barConfig.width+'px;height:'+barConfig.height+'px"><i></i><span>'+ (mw?'Мана': 'Энергия')+'</span></div></div><div><p>Введи <b>/trb</b> → Profiles → Import Profile. Вставь строку, активируй новый профиль и перезагрузи интерфейс. Для размеров отключи Use global settings у основной шкалы этого спека.</p>'+addButton('trb','Копировать профиль')+'</div></div>';
 if(tabKey==='config')html+='<p class="sub">Сохрани резервную копию настроек. При нажатии сайт загрузит строку с Wago и сверит её контрольную сумму. Авторы не указали версию игры. Импортируй профили по одному и проверяй их вне боя.</p><div class="tiles addonGrid">'+LIBRARY.presets.map((x,i)=>forRole(x)?'<div><small>'+esc(x.addon)+'</small><h4>'+esc(x.name)+'</h4><p>'+esc(x.setup)+'</p><small>'+esc(x.version)+'</small>'+link(x.url,'Страница автора на Wago')+addButton('preset:'+i,'Скопировать профиль')+'</div>':'').join('')+'</div>';
 if(tabKey==='all')html+='<p class="sub">У каждого аддона есть релиз для Retail 12.1.7. Поддержку 12.2 нужно проверить после выхода патча. Настраивай аддоны по одному до входа в бой.</p><div class="tiles addonGrid">'+LIBRARY.addons.filter(forRole).map(x=>'<div id="addon'+LIBRARY.addons.indexOf(x)+'" tabindex="-1"><small>'+esc(x.group)+' · '+(kit.addons.includes(x.name)?'В наборе WowUp':'Альтернатива')+'</small><h4>'+esc(x.name)+'</h4><p>'+esc(x.purpose)+'</p><p class="small">'+esc(x.setup)+'</p>'+link(x.url,'CurseForge · '+x.version)+'</div>').join('')+'</div>';
 if(tabKey==='mdt')html+='<p class="sub">В Mythic Dungeon Tools открой Import, вставь строку и сверь маршрут с группой. Для копирования нужен интернет. Если браузер блокирует загрузку, импорт есть на странице Wago.</p><div class="tiles addonGrid">'+LIBRARY.routes.map((x,i)=>'<div><small>'+esc(x.version)+'</small><h4>'+esc(x.name)+'</h4><p>'+x.pulls+' групп · '+x.percent.toLocaleString('ru-RU')+'% сил</p>'+(x.note.includes('№')?'<p class="warning">'+esc(x.note)+'</p>':'')+'<div class="line">'+link(x.source,x.author)+link(x.url,'Wago')+'</div>'+addButton('route:'+i,'Скопировать MDT')+'</div>').join('')+'</div>';
 $('#addonsBody').innerHTML=html+'<p class="small section-note">Структура импортов проверена вне клиента. Протестируй настройки в WoW перед первым боем. '+link('https://worldofwarcraft.blizzard.com/en-us/news/24246290/combat-philosophy-and-addon-disarmament-in-midnight','Ограничения аддонов в Midnight')+'</p>'
}
window.findAddon=i=>{tabKey='all';renderKit();jump('addon'+i);$('#addon'+i)?.focus({preventScroll:true})};
async function copyWago(button,act,key,request){
 const route=act==='route';
 const row=(route?LIBRARY.routes:LIBRARY.presets)[Number(key)];
 if(!row||(!route&&!forRole(row)))return;
 const initial=button.innerHTML;
 const author=link(row.url,route?'Маршрут на Wago':'Страница автора на Wago');
 const active=()=>request===kitRequest&&button.isConnected;
 button.disabled=true;button.textContent='Загрузка…';
 try{
  if(!window.crypto?.subtle||!row.sha256)throw Error();
  const res=await fetch(row.importUrl,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
  if(!res.ok||Number(res.headers.get('content-length'))>500000)throw Error();
  const text=(await res.text()).trim();
  if(!text.startsWith(route?'!~MDT2~':row.prefix)||text.length>500000||(!route&&text.length!==row.length))throw Error();
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  if([...new Uint8Array(hash)].map(c=>c.toString(16).padStart(2,'0')).join('')!==row.sha256)throw Error();
  if(!active())return;
  await copyText(text,route?'Маршрут скопирован':'Профиль скопирован');
  const manual=$('#modal textarea.manual');
  if(manual?.value===text)manual.insertAdjacentHTML('afterend','<p>'+author+'</p>');
 }catch{
  if(active())openDialog(row.name,'<p>Не удалось загрузить и проверить строку. На странице автора нажми Copy Import String. '+(route?'Вставь строку в Mythic Dungeon Tools → Import.':'Сначала сохрани текущие настройки, затем импортируй строку в '+esc(row.addon)+'.')+'</p><p>'+author+'</p>');
 }finally{
  button.innerHTML=initial;button.disabled=false;
 }
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-kit]');if(!button)return;
 const [act,key]=button.dataset.kit.split(':');
 const request=++kitRequest;
 if(act==='tab'){tabKey=key;renderKit();$('[data-kit="tab:'+key+'"]').focus({preventScroll:true})}
 if(act==='wowup')copyText(kit.code,'Список для WowUp скопирован');
 if(act==='trb')copyText(barConfig.code,'Настройки '+barConfig.name+' скопированы');
 if(act==='route'||act==='preset')await copyWago(button,act,key,request);
});
renderKit();
