window.AtlasPlanner=(()=>{
 'use strict';
 const titles={plan:'План развития',farm:'Что фармить',week:'Календарь героя'};
 const txt=escSafe;
 function escSafe(x){return esc(String(x??''))}
 const role={heal:'лечение группы',tank:'защиту и контроль',melee:'урон в ближнем бою',ranged:'урон на расстоянии',support:'поддержку группы'};
 const zone={eu:[3,4],us:[2,15],tw:[3,23],kr:[3,23]};
 const time=(ms)=>new Date(ms).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' мск';
 function periods(region,ms=Date.now()){
  const [day,hour]=zone[region]||zone.eu,ds=86400000,start=Math.floor((ms-hour*36e5)/ds)*ds+hour*36e5;
  const week=start-(new Date(start).getUTCDay()+7-day)%7*ds;
  return {day:start,week,next:week+7*ds,tomorrow:start+ds}
 }
 function key(c,t){return 'diary:'+c.who+':'+c.k+':'+t}
 function detect(c){
  const g=c.gear,h=c.hero,w=h?.items||{},m=c.m,owned=Object.values(w).map(x=>x.item_id),purchases=[],checks=[],low=[],goals=[],make=[];
  const from=x=>g.names[x]||AtlasItemRU.name(+x,null)||'Предмет №'+x;
  const stats=g.stats[m==='keys'?1:0]||g.stats[0],parts=Object.keys(g.sets).filter(sl=>w[sl]?.item_id===g.sets[sl]);
  const order=[m,'all','order','token','backup',m==='raid'?'keys':'raid'];
  const slots=[...new Set(g.rows.map(x=>x.slot))];
  const shown=slots.map(sl=>{
   const equipped=(['finger','trinket'].includes(sl)?[sl+'1',sl+'2']:[sl]).filter(n=>w[n]);
   const rows=g.rows.filter(x=>x.slot===sl).sort((a,b)=>order.indexOf(a.table)-order.indexOf(b.table));
   const unique=rows.filter((x,i)=>rows.findIndex(y=>y.id===x.id)===i);
   for(const at of equipped){
    const it=w[at],label=Forge.label(at),lv=+it.item_level;
    const es=AtlasItemRU.extras(it,'enchants'),gs=AtlasItemRU.extras(it,'gems').reduce((n,a)=>n+(a.count||1),0);
    const needs=it.enchant===0||Array.isArray(it.enchants)&&it.enchants.length===0;
    const ids=g.enchants[sl]||[];
    if(ids.length&&!es.length&&needs)purchases.push({at,label,id:ids[0],alts:ids,count:1,kind:'Чары'});
    if(ids.length&&!es.length&&!needs)checks.push(label+' · чары');
    const cnt=Number.isInteger(it.socket_count)?it.socket_count:g.sockets.includes(it.item_id)&&Array.isArray(it.gems)?1:0;
    if(cnt>gs&&g.gems.length)purchases.push({at,label,id:g.gems.at(-1),alts:g.gems,count:cnt-gs,kind:'Камни'});
    if(lv>0)low.push({at,label,lv})
   }
   const missing=unique.filter(r=>!owned.includes(r.id));
   const best=missing.find(r=>r.type===m&&[m,'all'].includes(r.table))||missing.find(r=>[m,'all'].includes(r.table)&&r.type!=='craft'&&r.type!=='token');
   const craft=missing.find(r=>r.type==='craft');
   let priority=sl==='mainhand'?6:sl==='trinket'?4:g.sets[sl]&&parts.length<4?5:1;
   const at=equipped.slice().sort((a,b)=>(w[a].item_level||999)-(w[b].item_level||999))[0];
   if(!h||at&&!(parts.includes(sl)||equipped.length>0&&equipped.every(n=>rows.some(r=>r.id===w[n].item_id&&[m,'all'].includes(r.table))))){
    if(best)goals.push({row:best,priority,at});if(craft)make.push({row:craft,priority,at})
   }
   return {sl,equipped,unique}
  });
  const sort=(a,b)=>b.priority-a.priority||(w[a.at]?.item_level||999)-(w[b.at]?.item_level||999);
  goals.sort(sort);make.sort(sort);low.sort((a,b)=>a.lv-b.lv);
  const a=Forge.nodes(h?.talents||'',g),b=Forge.nodes(AtlasLoadouts[c.k][m].code,g);
  return {shown,purchases,checks,goals,make,low,parts,stats,from,w,diff:a&&b?Forge.change(a,b):null}
 }
 const item=(d,n)=>`<a href="https://www.wowhead.com/ru/item=${+n}" target="_blank" rel="noopener noreferrer">${txt(d.from(n))} ↗</a>`;
 const img=r=>r.art?`<img loading="lazy" class="de-token" width="46" height="46" src="assets/encounter-icons/${r.art}.jpg" alt="">`:'';
 function progress(root,k){
  const checks=Array.from(root.querySelectorAll('[data-mark]')),done=new Set(getStore(k,[]));
  function display(){
   const n=checks.filter(i=>i.checked).length;
   if(root.querySelector('progress'))root.querySelector('progress').value=n;
   if(root.querySelector('[data-score]'))root.querySelector('[data-score]').textContent=n+' из '+checks.length
  }
  for(const a of checks){a.checked=done.has(a.dataset.mark);a.onchange=()=>{if(a.checked)done.add(a.dataset.mark);else done.delete(a.dataset.mark);setStore(k,[...done].slice(-150));display()}}
  display()
 }
 function todo(t){return `<label class="de-task"><input type="checkbox" data-mark="${txt(t[0])}"><div><strong>${txt(t[1])}</strong><p>${txt(t[2])}</p>${t[3]?`<a href="${t[3]}">${t[4]||'Открыть'} →</a>`:''}</div></label>`}
 const tabs=(c,type)=>`<nav class="de-dock">${Object.entries({...titles,review:'Разбор боя',mentor:'Наставник'}).filter(([k])=>k!==type).map(([v,n])=>`<a href="#${v}/${c.k}">${n}</a>`).join('')}</nav>`;
 let timer;
 function plan(root,c,d){
  const h=c.hero,b=c.book.guide,k=c.k,m=c.m;
  const goals=[],history=(window.AtlasPractice?.history?.()||[]).filter(x=>x.key===k&&x.mode===m),last=history[0];
  const heroLink='#farm/'+k;
  if(!h)goals.push(['link','Загрузи профиль','Сохрани героя в Оружейной или импортируй текст из игры выше. Тогда здесь появятся задачи по конкретным вещам.','#armory','Найти героя']);
  if(d.diff?.length)goals.push(['diff'+h.talents.slice(-14),'Проверь выбранные таланты',d.diff.length+' отличий от основного билда. Первое изменение — '+d.diff[0]+'. Варианты зависят от боя.',c.guide('talent'),'Сравнить билды']);
  else if(!d.diff)goals.push(['build','Примени билд для '+(m==='keys'?'ключей':'рейда'),AtlasLoadouts[k][m].title+'. Если профиль не передал дерево, обнови его в Оружейной или вставь выгрузку /simc с талантами.',c.guide('talent'),'Выбрать билд']);
  d.purchases.forEach(x=>goals.push(['shop'+x.at+x.id+d.w[x.at].item_id,x.label+' · '+x.kind,d.from(x.id)+' × '+x.count+'. Проверь подходящий ранг перед покупкой.',heroLink,'К покупкам']));
  if(d.checks.length)goals.push(['verify','Проверь улучшения в игре','Источник не показал данные по слотам. '+d.checks.join(', ')+'.','#armory','Проверить вещи']);
  if(h&&d.parts.length<4&&Object.keys(d.w).length>=10)goals.push(['set'+d.parts.length,'Собери бонус комплекта','Найдено частей по ID — '+d.parts.length+'. Следующая цель — '+(d.parts.length<2?2:4)+'. Проверь возможные замены через катализатор.',c.guide('gear'),'Показать комплект']);
  d.goals.slice(0,h?3:1).forEach(({row:r})=>goals.push(['item'+r.id,'Сравни с добычей · '+Forge.label(r.slot),d.from(r.id)+' · '+r.src+'. Проверь уровень награды и бонусы перед заменой.',heroLink,'Список добычи']));
  if(last&&(last.errors||last.lost))goals.push(['redo'+last.at,'Повтори упражнение «'+last.title+'»','Ошибок — '+last.errors+', пропущенных срабатываний — '+last.lost+'. '+b.error,c.guide('train'),'Повторить']);
  goals.push(['role','Отработай '+role[c.s.role],b.drill,c.guide('train'),'Тренироваться'],['boss','Разбери опасную механику',m==='keys'?'Выбери маршрут и проверь, какие заклинания нужно прерывать.':'Открой тактику босса и пройди упражнение по своей роли.','#arena','Карты и боссы'],['vault','Проверь Великое хранилище','Заполни календарь по зачтённым активностям и посмотри, сколько осталось до следующего варианта награды.','#week/'+k,'К календарю']);
  root.innerHTML=`<div class="de-cols de-block"><div><div class="de-eye">${c.s.className} · ${c.s.name}</div><h2>Ближайшие цели</h2>${goals.map(todo).join('')}</div>
   <aside><div class="de-box"><div class="de-eye">Выполнено по плану</div><strong class="de-stat" data-score></strong><progress max="${goals.length}" value="0" aria-label="Задачи"></progress><p class="de-note">Отметь выполненные шаги. Это твой список дел, оценка силы героя зависит от конкретного боя.</p>
   ${h?`<p>${h===c.arm&&c.p?.data?.gear?.item_level_equipped?'Уровень предметов · '+Number(c.p.data.gear.item_level_equipped)+'<br>':''}Частей комплекта по ID · ${d.parts.length}<br>${d.diff?d.diff.length?'Отличий в талантах · '+d.diff.length:'Таланты совпадают':'Таланты не сверены'}</p><small>Профиль от ${time(h.at)}</small>${d.diff?.length?`<details data-build-check><summary>Сравнить таланты · ${m==='keys'?'М+':'рейд'}</summary><p class="de-note">Слева твой выбор, справа основной билд. Для конкретного боя часть отличий может быть полезна.</p><ul>${d.diff.map(t=>'<li>'+txt(t)+'</li>').join('')}</ul><a href="${c.guide('talent')}">Открыть дерево и код билда →</a></details>`:''}`:''}
   <div class="de-row"><a href="${heroLink}">Что фармить →</a><a href="#mentor/${k}">Задать вопрос →</a><a href="#compare">Сравнить героев →</a><a href="#model">Броня в 3D →</a></div></div>
   <section class="de-block"><h3>Последние тренировки</h3>${history.length?history.slice(0,4).map(x=>`<p>${txt(x.title)} · ${+x.ok} из ${+x.total}<small>${time(x.at)} · ошибок ${+x.errors} · потеряно проков ${+x.lost}</small></p>`).join(''):'<p>Здесь появятся результаты для этой специализации и режима.</p>'}
   <a class="de-main" href="${c.guide('train')}">В тренажёр</a></section>
   <div class="de-box"><h3>Следующий бой</h3><p>${txt(b[m].plan)}</p><a href="${c.guide('fight')}">Порядок действий →</a></div></aside></div>`;
  progress(root,key(c,'plan:'+m))
 }
 function farm(root,c,d){
  const g=c.gear,m=c.m,src={keys:'Ключи',raid:'Рейд',craft:'Ремесло'},gear=d.w;
  const route=({row:r,at},i)=>`<div class="pl-row">${img(r)}<div><small>${i+1} · ${Forge.label(r.slot)}${gear[at]?.item_level?' · сейчас '+Number(gear[at].item_level):''}</small>${item(d,r.id)}<p>${txt(r.src)} ${r.cost?' · искр '+r.cost:''}</p></div></div>`;
  const list=d.purchases.map(p=>[p.at+p.id,p.label+' · '+p.kind,p.alts.map(d.from).join(' или ')+' · нужно '+p.count]);
  root.innerHTML=`<div class="de-block"><h2>${c.hero?'План замены вещей':'Цели для специализации'}</h2><p>${txt(d.stats)}. Выше в списке оружие, части комплекта и аксессуары. При равном приоритете сначала показаны слабые по уровню слоты. Точный прирост зависит от полного набора вещей.</p>
   <div class="de-grid"><section class="de-list de-box"><h3>Добыча</h3>${d.goals.slice(0,6).map(route).join('')||'<p>Подтверждённых кандидатов для замены нет.</p>'}</section>
   <div><section class="de-list de-box"><h3>Заказы мастеру</h3>${d.make.slice(0,3).map(route).join('')||'<p>Нет кандидатов по загруженным слотам.</p>'}<a href="#trades/market">Калькулятор затрат →</a></section>
   <section id="pl-buy" class="de-block"><h3>Список покупок</h3>${list.map(todo).join('')||'<p>Список появится, когда профиль подтвердит пустое гнездо или отсутствие чар.</p>'}
   ${list.length?'<button class="de-btn" id="pl-copy">Скопировать список</button>':''}<p class="de-note">${d.checks.length?'Нет данных · '+txt(d.checks.join(', ')):''}</p></section></div></div></div>
   <section class="de-block"><h2>Сравнение по слотам</h2><p>Наведи курсор на предмет или раскрой его нажатием. Введи уровень конкретной награды для сравнения с надетой вещью.</p>
    <div class="de-grid"><label>Слот<select id="pl-slot">${d.shown.map(({sl})=>`<option value="${sl}">${Forge.label(sl)}</option>`).join('')}</select></label><label>Уровень награды<input type="number" id="pl-level" min="1" max="999" placeholder="Из подсказки в игре"></label></div><div id="pl-results"></div></section>
   <section class="de-block"><h2>Цена улучшения</h2><p>Подставь цену одной ступени из окна улучшения. При смене типа гербов рассчитай ступени отдельно.</p>
   <div class="de-grid">${['Сколько ступеней','Гербов за ступень','Есть в сумке','Золота за ступень'].map((a,i)=>`<label>${a}<input id="pl-cost${i}" type="number" min="0" max="9999999" value="${i===0?1:0}"></label>`).join('')}</div><p role="status" id="pl-price"></p><a href="${c.guide('gear')}">Все варианты, чары и камни →</a></section>`;
  const q=s=>root.querySelector(s),buy=q('#pl-buy'),sl=q('#pl-slot');
  progress(buy,key(c,'buy'));
  if(q('#pl-copy'))q('#pl-copy').onclick=async()=>{const text=list.filter((_,i)=>!buy.querySelectorAll('input')[i].checked).map(x=>x[1]+' · '+x[2]).join('\n');if(!text)return toast('Все покупки отмечены');try{await navigator.clipboard.writeText(text);toast('Список скопирован')}catch{prompt('Скопируй список',text)}};
  function show(){
   const {equipped,unique}=d.shown.find(a=>a.sl===sl.value),level=+q('#pl-level').value;
   q('#pl-results').innerHTML=`<div class="pl-current">${equipped.map(n=>`<div><small>${Forge.label(n)} · надето</small>${item(d,gear[n].item_id)} · ${+gear[n].item_level||'уровень неизвестен'}</div>`).join('')||'Слот в профиле не найден.'}</div>
    <div class="de-grid">${unique.map(r=>`<details class="de-box pl-item"><summary>${img(r)}<span>${txt(d.from(r.id))}<small>${txt(src[r.type]||'Источник')} · ${txt(r.src)}</small></span></summary>
    <div class="pl-compare"><p>${txt((r.stats||[]).join(' · ')||d.stats)}${r.tier?' · Комплект':''}${r.cat?' · Катализатор':''}</p>
    ${equipped.map(at=>{const x=gear[at],delta=level-x.item_level;return `<p>${Forge.label(at)} · ${x.item_id===r.id?'та же вещь · ':''}${Number.isInteger(level)&&level>0&&level<=999&&x.item_level?(delta>0?'+':'')+delta+' ур.':'укажи уровень для сравнения'}${g.sets[sl.value]===x.item_id&&r.id!==x.item_id?' · проверь потерю бонуса комплекта':''}</p>`}).join('')}${item(d,r.id)}</div></details>`).join('')}</div>`
  }
  sl.onchange=q('#pl-level').oninput=show;show();
  function price(){const vals=[0,1,2,3].map(i=>+q('#pl-cost'+i).value);const [n,cost,own,gold]=vals;q('#pl-price').textContent=vals.some((v,i)=>!Number.isFinite(v)||v<0||v>9999999||i<3&&!Number.isInteger(v))||n<1||n>25?'Проверь цены и число ступеней от 1 до 25.':`Всего гербов · ${n*cost}. Не хватает · ${Math.max(n*cost-own,0)}. Золото · ${(n*gold).toLocaleString('ru-RU')}.`}
  root.querySelectorAll('[id^=pl-cost]').forEach(x=>x.oninput=price);price()
 }

 function week(root,c){
  const reg=Object.hasOwn(zone,c.hero?.region)?c.hero.region:getStore('week-region','eu'),period=periods(reg);
  const scope=key(c,'calendar:'+reg),timeline=getStore(scope,{}),first=timeline.week===period.week;
  const state={week:period.week,day:period.day,daily:timeline.day===period.day?timeline.daily||[]:[],weekly:first?timeline.weekly||[]:[],counts:first?timeline.counts||[0,0,0]:[0,0,0],events:(timeline.events||[]).filter(x=>x.when>period.day-7*864e5)};
  const marks={daily:['Проверить локальные задания и доступные вылазки','Освободить сумки, починить вещи и пополнить расходники','Пройти упражнение для своей роли'],weekly:['Проверить награду за прошлую неделю','Взять недельное задание в Луносвете','Сверить рейдовые сохранения в окне информации о рейдах','Выполнить задания профессий','Проверить доступные улучшения и заказы мастерам']};
  const vault=[['Боссы рейда',[2,4,6]],['Подземелья',[1,4,8]],['Мир и вылазки',[2,4,8]]];
  const q=x=>root.querySelector(x),save=()=>setStore(scope,state);
  const recent=c.hero===c.arm&&c.p?(c.p.data.mythic_plus_recent_runs||[]).filter(r=>Date.parse(r.completed_at)>=period.week):[];
  root.innerHTML=`<div class="de-block"><div class="de-grid"><div><div class="de-eye">Сброс недели · ${txt(reg.toUpperCase())}</div><b id="pl-time" class="de-stat"></b><small>${time(period.next)} · до ежедневного сброса <span id="pl-daily"></span></small></div>
   <div><label>Регион<select id="pl-reg" ${c.hero?.region&&Object.hasOwn(zone,c.hero.region)?'disabled':''}>${Object.keys(zone).map(k=>`<option ${k===reg?'selected':''} value="${k}">${k.toUpperCase()}</option>`).join('')}</select></label><p class="de-note">Отметки обновятся при сбросе. Время обслуживания серверов может отличаться.</p></div></div></div>
   <div class="de-grid">${Object.entries(marks).map(([k,arr],j)=>`<section class="de-box"><h3>${j?'На неделю':'Сегодня'}</h3>${arr.map((t,i)=>`<label class="de-check"><input type="checkbox" data-time="${k}" value="${i}" ${state[k].includes(i)?'checked':''}>${t}</label>`).join('')}</section>`).join('')}</div>
   <div class="de-block"><h2>Великое хранилище</h2><p>Введи число зачтённых активностей из игры за эту неделю. Из открытых вариантов можно будет выбрать одну награду. ${recent.length?'В последних прохождениях Raider.IO за эту неделю видно ключей — '+recent.length+'. История может быть неполной.':''}</p>
   <div class="pl-vault">${vault.map(([label,limits],i)=>`<div class="de-box"><label>${label}<input type="number" value="${+state.counts[i]||0}" min="0" max="999" data-count="${i}"></label><div class="pl-cells">${limits.map(x=>`<span data-goal="${x}">${x}</span>`).join('')}</div><small></small></div>`).join('')}</div>
   <p role="status" id="pl-vstatus"></p><a href="https://www.icy-veins.com/wow/great-vault-guide" target="_blank" rel="noopener noreferrer">Условия хранилища ↗</a></div>
   <section class="de-block"><h2>События группы</h2><form class="de-grid" id="pl-event"><label>Название<input required maxlength="76" name="title" placeholder="Например, рейд гильдии"></label><label>Дата и время на устройстве<input required type="datetime-local" name="start"></label><div><button class="de-btn">Добавить в календарь</button></div></form><div class="de-list" id="pl-events"></div></section>
   <section class="de-block"><h2>Анонсы событий</h2><div class="de-list" id="pl-latest"></div><a href="#news">Все новости →</a></section>`;
  q('#pl-reg').onchange=e=>{setStore('week-region',e.target.value);week(root,c)};
  root.querySelectorAll('[data-time]').forEach(x=>x.onchange=()=>{state[x.dataset.time]=[...root.querySelectorAll('[data-time="'+x.dataset.time+'"]:checked')].map(y=>+y.value);save()});
  function score(){
   let n=0;root.querySelectorAll('[data-count]').forEach(x=>{
    const v=Math.max(0,Math.min(999,Math.floor(+x.value||0)));state.counts[+x.dataset.count]=v;
    let left=0;
    for(const a of x.closest('.de-box').querySelectorAll('[data-goal]')){
     const goal=+a.dataset.goal;a.textContent=(v>=goal?'✓ ':'')+goal;a.classList.toggle('filled',v>=goal);
     if(v>=goal)n++;else if(!left)left=goal-v
    }x.closest('.de-box').querySelector('small').textContent=left?'До следующей ячейки · '+left:'Открыты все три ячейки'
   });q('#pl-vstatus').textContent='Доступно вариантов по твоим отметкам · '+n+' из 9'
  }
  root.querySelectorAll('[data-count]').forEach(x=>{x.oninput=()=>{score();save()};x.onchange=()=>x.value=state.counts[+x.dataset.count]});score();
  function events(){
   q('#pl-events').innerHTML=state.events.map((ev,i)=>`<div class="de-row"><strong>${txt(ev.title)}</strong><small>${time(ev.when)}</small><button data-rm="${i}">Убрать</button></div>`).join('')||'<p class="de-note">Добавь сбор своей группы. События остаются на устройстве.</p>';
   root.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{state.events.splice(+b.dataset.rm,1);save();events()})
  }
  q('#pl-event').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),title=f.get('title').trim(),when=Date.parse(f.get('start'));if(!title||!Number.isFinite(when)||when<Date.now())return toast('Выбери будущее время и введи название');if(state.events.length>=60)return toast('Удали прошедшее событие');state.events.push({title,when});state.events.sort((a,b)=>a.when-b.when);save();events();e.target.reset()};events();
  const target=q('#pl-latest');
  fetch('assets/news.json',{cache:'no-cache'}).then(x=>x.json()).then(x=>target.innerHTML=x.items.filter(i=>i.tags.includes('События')).slice(0,4).map(i=>`<div><a href="#news/${txt(i.id)}">${txt(i.title)}</a><small>Опубликовано · ${txt(i.date)}</small></div>`).join('')).catch(()=>{target.textContent='Лента временно недоступна.'});
  const remaining=ms=>{const t=Math.max(0,Math.floor(ms/1000));return (t>=86400?Math.floor(t/86400)+' дн. ':'')+[Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':')};
  function tick(){if(!root.isConnected)return clearInterval(timer);if(Date.now()>=period.tomorrow){week(root,c);return}q('#pl-time').textContent=remaining(period.next-Date.now());q('#pl-daily').textContent=remaining(period.tomorrow-Date.now())}
  clearInterval(timer);timer=setInterval(tick,1000);tick()
 }
 function render(path,type){
  const c=AtlasDesk.current(path);return `<section class="de localized-explicit" id="pl" style="--ink:color-mix(in srgb,${classBy(c.s.cls).color} 68%,white)">${AtlasDesk.head('Личный кабинет',titles[type],c.s.className+' · '+c.s.name,c.s)}<div class="wrap de-body">${AtlasDesk.picker(c)}${tabs(c,type)}<div id="pl-out" role="region" aria-label="${titles[type]}"><p role="status">Готовим рекомендации…</p></div></div></section>`
 }
 async function mount(path,type){
  const c=AtlasDesk.current(path),root=document.querySelector('#pl'),out=root.querySelector('#pl-out');
  AtlasDesk.bind(root,c,k=>{const dest='#'+type+'/'+k;if(dest===location.hash)paint(true);else location.hash=dest});
  if(type==='week')return week(out,c);
  let all;
  try{all=await AtlasDesk.data(c)}catch{out.innerHTML='<button class="de-btn">Повторить загрузку</button>';out.firstElementChild.onclick=()=>mount(path,type);return}
  if(!out.isConnected)return;
  const d=detect(all);(type==='farm'?farm:plan)(out,all,d)
 }
 return {render,mount,periods,detect,destroy(){clearInterval(timer)}}
})();
