window.AtlasReview=(()=>{
 'use strict';
 const url='https://monk-midnight-api.onrender.com/api/atlas/logs?',latest=new Map();
 const safe=x=>String(x||'').trim().slice(0,100);
 const time=t=>Math.floor(t/60000)+':'+String(Math.floor(t/1000)%60).padStart(2,'0');
 function reportCode(str){
  const u=new URL(str);
  const code=u.pathname.match(/^\/reports\/([a-zA-Z0-9]{8,32})\/?$/)?.[1];
  if(!code||u.protocol!=='https:'||!/^([a-z0-9-]+\.)?warcraftlogs\.com$/i.test(u.hostname)||u.username||u.password||u.port)throw Error('Нужна ссылка на публичный отчёт вида https://www.warcraftlogs.com/reports/…');
  return {code,fight:new URLSearchParams(u.hash.slice(1)).get('fight')||u.searchParams.get('fight')}
 }
 function parse(src){
  if(!src.trim()||src.length>12000000)throw Error('Выбери JSON событий одного боя до 12 МБ.');
  let obj;try{obj=JSON.parse(src)}catch{throw Error('Не удалось прочитать JSON. Нужна выгрузка событий, текстовый WoWCombatLog.txt не подходит.')}
  const page=obj?.data?.reportData?.report?.events||obj?.events||obj;
  const raw=Array.isArray(page)?page:page?.data;
  if(!Array.isArray(raw)||!raw.length||raw.length>100000)throw Error('Нужно от 1 до 100 000 событий одного боя.');
  const events=[];
  for(const x of raw){
   if(!x||!Number.isFinite(x.timestamp)||x.timestamp<0||x.timestamp>1e13||typeof x.type!=='string')continue;
   const sourceID=Number(x.sourceID),targetID=Number(x.targetID);
   events.push({timestamp:x.timestamp,type:x.type.toLowerCase(),sourceID,targetID,abilityGameID:+(x.abilityGameID||x.ability?.guid)||0,name:safe(x.ability?.name),amount:Number(x.amount)||0,waste:Number(x.waste)||0})
  }
  events.sort((a,b)=>a.timestamp-b.timestamp);
  const ids=[...new Set(events.filter(e=>e.type==='cast'&&Number.isInteger(e.sourceID)&&e.sourceID>0).map(e=>e.sourceID))];
  if(!ids.length)throw Error('В выборке нет применения умений с числовым sourceID. Добавь события cast.');
  return {events,ids,partial:!!(obj.partial||page?.nextPageTimestamp)}
 }
 function analyse(data,actor,book,range={}){
  const spells=new Map(Object.values(book.book).map(x=>[+x.id,x]));
  const lines=data.events.filter(x=>x.sourceID===actor||x.targetID===actor);
  const casts=lines.filter(x=>x.type==='cast'&&x.sourceID===actor);
  if(!casts.length)throw Error('Этот игрок не применял способности в выбранном фрагменте.');
  const start=range.startTime??lines[0].timestamp,end=range.endTime??lines.at(-1).timestamp;
  const duration=Math.max(0,end-start),used=new Map(),gaps=[],deaths=[],over=[],faded=[],windows=new Map(),hits=[];
  const def=/защи(щ|т)|поглощает урон|уменьшает (получаемый|входящий) урон|снижает (получаемый|входящий) урон|снижает урон|неуязвим/i;
  const procs=book.guide.procs.map(x=>[x[0],x[2]]);
  let prev,defences=[];
  for(const ev of lines){
   const spell=spells.get(ev.abilityGameID),name=spell?.name||ev.name||('№'+ev.abilityGameID);
   const t=ev.timestamp-start;
   if(ev.type==='cast'&&ev.sourceID===actor){
    const row=used.get(ev.abilityGameID)||{name,n:0,spell};row.n++;used.set(ev.abilityGameID,row);
    if(prev&&t-prev.t>Math.max(5000,((prev.spell?.cast||0)+2)*1000))gaps.push([prev.t,t,prev.name,name]);
    prev={t,name,spell};
    if(spell&&def.test(spell.desc))defences.push({name,t});
    for(const [proc,p] of windows)if(p.consumer===name)windows.delete(proc)
   }
   if(ev.targetID===actor){
    if(ev.type==='damage')hits.push([name,t,ev.amount]);
    if(ev.type==='death'){
     deaths.push({t,hits:hits.filter(h=>h[1]<=t&&h[1]>=t-8000).slice(-4),defences:defences.filter(d=>t-d.t<12000)});hits.length=0;windows.clear()
    }
    const p=procs.find(x=>x[0]===name);
    if(p&&['applybuff','refreshbuff'].includes(ev.type))windows.set(name,{consumer:p[1],t});
    if(ev.type==='removebuff'&&windows.has(name)){const w=windows.get(name);if(t-w.t>1500)faded.push([name,w.consumer,w.t]);windows.delete(name)}
    if(['resourcechange','energize'].includes(ev.type)&&ev.waste>0)over.push([t,name,ev.waste])
   }
  }
  const rank=[...used.values()].sort((a,b)=>b.n-a.n),slow=rank.filter(x=>x.spell?.cd>=10&&duration/1000>=x.spell.cd*(x.n+1)&&x.spell?.charges<=1);
  const known=rank.filter(x=>x.spell).reduce((a,x)=>a+x.n,0);
  return {n:casts.length,duration,rank,slow,known,gaps,deaths,over,faded,partial:data.partial}
 }
 function render(path){
  const c=AtlasDesk.current(path);return `<section class="de localized-explicit" id="rv">${AtlasDesk.head('Личный кабинет','Разбор боя','Выбери одного игрока и один бой. Проверь паузы между действиями, потерю ресурсов и последние секунды перед гибелью.',c.s)}<div class="wrap de-body">${AtlasDesk.picker(c,false)}
   <div class="de-grid de-block"><section class="de-box"><h3>События боя</h3><p>Обработка файла идёт на устройстве. Загрузи JSON событий Warcraft Logs или вставь массив ниже.</p>
    <input id="rv-file" type="file" accept=".json,application/json" aria-label="Локальный файл событий">
    <details><summary>Вставить JSON и посмотреть формат</summary><p class="de-note">Время в миллисекундах. События cast нужны для ротации, damage и death для смертей, applybuff и removebuff для проков, resourcechange с полем waste для ресурсов. Поддерживаются массив, events и ответ API v2 с events.data.</p><code>[{"type":"cast","sourceID":1,"abilityGameID":116680,"timestamp":0}]</code>
    <textarea id="rv-input" rows="5" aria-label="JSON боя"></textarea><button id="rv-read" class="de-main">Прочитать события</button></details>
    <button id="rv-demo">Открыть учебный пример →</button></section>
   <section class="de-box"><h3>Warcraft Logs</h3><p>При подключённом клиенте можно выбрать игрока из публичного отчёта. Укажи только ссылку. На сервер уйдёт код отчёта.</p><label>Ссылка на отчёт<input id="rv-url" type="url" autocomplete="off" placeholder="https://www.warcraftlogs.com/reports/…"></label><button class="de-btn" id="rv-get">Загрузить отчёт</button><p class="de-note">Для прямого доступа к отчётам нужен клиент API Warcraft Logs на сервере. Приватные отчёты не загружаются.</p></section></div>
   <p role="status" id="rv-msg"></p><div id="rv-pick"></div><div id="rv-out"></div></div></section>`
 }
 function mount(path){
  const c=AtlasDesk.current(path),root=document.querySelector('#rv'),q=s=>root.querySelector(s),out=q('#rv-out'),pick=q('#rv-pick'),msg=q('#rv-msg');
  AtlasDesk.bind(root,c,k=>{if(location.hash==='#review/'+k)paint(true);else location.hash='review/'+k});
  let turn=0,local,reference,demo=false;
  async function get(args){
   let r;try{r=await fetch(url+new URLSearchParams(args),{signal:AbortSignal.timeout(30000),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})}catch{throw Error('Нет ответа сервера. Загрузи локальный файл или повтори позже.')}
   const x=await r.json().catch(()=>({}));if(!r.ok)throw Error(({WCL_NOT_CONFIGURED:'Сервер пока без ключей Warcraft Logs. Доступны локальный JSON и учебный пример.',NOT_FOUND:'Публичный отчёт не найден.',TOO_MANY:'Слишком много запросов. Повтори через минуту.'})[x.error]||'Отчёт недоступен. Проверь ссылку и публичный доступ.');
   return x
  }
  const fail=e=>{msg.textContent=e.message;out.innerHTML='';msg.classList.add('de-alert')};
  function begin(){msg.classList.remove('de-alert');msg.textContent='Читаем данные…';out.innerHTML=pick.innerHTML='';reference=null;return ++turn}
  function show(a,other){
   const rate=x=>x.duration?(x.n*60000/x.duration).toFixed(1):'—';
   msg.textContent=demo?'Учебные события. Они созданы для демонстрации и не относятся к твоему персонажу.':'Данные выбранного игрока. Содержимое отчёта не сохраняется в истории сайта.';
   if(!demo)latest.set(c.k,{n:a.n,gaps:a.gaps.length,deaths:a.deaths.length,lost:a.faded.length,over:a.over.length,at:Date.now()});
   const list=(arr,fn,empty)=>arr.length?arr.slice(0,8).map(fn).join(''):`<p>${empty}</p>`;
   out.innerHTML=`<section class="de-block"><h2>${demo?'Пример разбора':'Разбор попытки'}</h2><p>${time(a.duration)} · применений ${a.n} · распознано для специализации ${a.known} · действий за минуту ${rate(a)}</p>
    ${a.partial?'<p class="de-alert">Отчёт неполный. Часть событий не вошла в выборку.</p>':''}
    <p class="de-note">${other?'У второго игрока — '+other.n+' применений, '+rate(other)+' в минуту. Сравнивай одинаковую роль и время в бою. ':''}Интервалы между действиями включают движение и переходы босса. Без начала и конца боя считаем время между первым и последним событием.</p>
    <div class="de-grid">
    <div class="de-box"><h3>Частота действий</h3>${list(a.rank,x=>`<p>${esc(x.name)} · ${x.n}${other?' / '+(other.rank.find(y=>y.name===x.name)?.n||0):''}</p>`,'Нет событий.')}</div>
    <div class="de-box"><h3>Паузы дольше пяти секунд</h3>${list(a.gaps,x=>`<p>${time(x[0])}–${time(x[1])} · ${esc(x[2])} → ${esc(x[3])}</p>`,'Длинных интервалов между зарегистрированными действиями нет.')}</div>
    <div class="de-box"><h3>Срабатывания и ресурсы</h3>${list(a.faded,x=>`<p>${time(x[2])} · ${esc(x[0])} снят без замеченного применения «${esc(x[1])}». Проверь другие способы расхода эффекта.</p>`,'В записи нет подходящих пар появления и снятия эффекта без ожидаемого действия.')}${list(a.over,x=>`<p>${time(x[0])} · ${esc(x[1])} · потеря ресурса ${x[2]}</p>`,'События переполнения не зафиксированы.')}</div>
    <div class="de-box"><h3>Перед гибелью</h3>${list(a.deaths,x=>`<p><b>${time(x.t)}</b> · входящий урон за 8 с<br>${x.hits.map(y=>time(y[1])+' · '+esc(y[0])+' · '+y[2]).join('<br>')||'Нет событий урона'}<br>Защитные эффекты за 12 с по описаниям умений · ${x.defences.map(y=>esc(y.name)).join(', ')||'не распознаны'}</p>`,'События смерти не переданы.')}</div></div>
    <h3>Что проверить в следующем бою</h3>${list(a.slow,x=>`<p>${esc(x.name)} · использовано ${x.n}. Базовое восстановление ${x.spell.cd} с. Проверь, было ли полезное окно для ещё одного применения.</p>`,'Для расчёта дополнительных применений недостаточно оснований.')}
    <div class="de-row"><a class="de-main" href="${c.guide('train')}">Повторить в тренажёре</a><a href="${c.guide('proc')}">Проки →</a><a href="#mentor/${c.k}">Спросить наставника →</a></div></section>`
  }
  async function pickLocal(data,example=false){
   local=data;demo=example;const t=turn;
   pick.innerHTML=`<div class="de-grid"><label>Игрок<select id="rv-who">${data.ids.map(id=>`<option value="${id}">Игрок №${id}</option>`).join('')}</select></label><label>Сравнить с<select id="rv-other"><option value="">Без сравнения</option>${data.ids.map(id=>`<option value="${id}">Игрок №${id}</option>`).join('')}</select></label></div>`;
   const {book}=await AtlasDesk.data(c);if(!root.isConnected||t!==turn)return;
   function run(){const who=+q('#rv-who').value,op=+q('#rv-other').value;show(analyse(data,who,book),op&&op!==who?analyse(data,op,book):null)}
   q('#rv-who').onchange=q('#rv-other').onchange=run;run()
  }
  q('#rv-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=begin();try{if(f.size>12000000)throw Error('Выбери файл до 12 МБ.');const text=await f.text();if(t===turn)await pickLocal(parse(text))}catch(e){if(t===turn)fail(e)}};
  q('#rv-read').onclick=()=>{begin();try{pickLocal(parse(q('#rv-input').value)).catch(fail)}catch(e){fail(e)}};
  q('#rv-demo').onclick=async()=>{const t=begin();try{
   const {book}=await AtlasDesk.data(c);if(!root.isConnected||t!==turn)return;
   const names=book.guide[c.m].open,spells=Object.values(book.book),id=name=>spells.find(x=>x.name===name)?.id||spells.find(x=>!x.passive).id;
   const rows=[0,1700,3500,11800,13500,16000,24500].map((timestamp,i)=>({type:'cast',sourceID:1,timestamp,abilityGameID:id(names[i%names.length])}));
   rows.push({timestamp:23000,type:'damage',targetID:1,amount:15000,ability:{name:'Учебный удар'}},{timestamp:24900,type:'death',targetID:1},{timestamp:11800,type:'resourcechange',targetID:1,waste:3,abilityGameID:id(names[3])});
   await pickLocal(parse(JSON.stringify(rows)),true)
  }catch(e){fail(e)}};
  q('#rv-get').onclick=async()=>{const t=begin();try{
   const {code,fight}=reportCode(q('#rv-url').value),r=await get({report:code});if(!root.isConnected||t!==turn)return;
   if(!r.fights?.length||!r.actors?.length)throw Error('Список боёв или игроков пуст.');
   msg.textContent='Выбери бой и участника. Для сравнения загрузи файл со всеми игроками.';
   pick.innerHTML=`<div class="de-grid"><label>Бой<select id="rv-fight">${r.fights.map(f=>`<option value="${+f.id}" ${+fight===+f.id?'selected':''}>${esc(f.name)} · ${time(f.endTime-f.startTime)}</option>`).join('')}</select></label><label>Игрок<select id="rv-actor">${r.actors.map(x=>`<option value="${+x.id}">${esc(x.name)} · ${esc(x.subType)}</option>`).join('')}</select></label></div><button id="rv-run" class="de-main">Разобрать</button>`;
   q('#rv-run').onclick=async e=>{const button=e.target;button.disabled=true;const actor=+q('#rv-actor').value,id=+q('#rv-fight').value;
    try{const [res,{book}]=await Promise.all([get({report:code,actor,fight:id}),AtlasDesk.data(c)]);if(root.isConnected&&turn===t){demo=false;show(analyse(parse(JSON.stringify(res)),actor,book,r.fights.find(x=>+x.id===id)))}}catch(e){if(turn===t)fail(e)}finally{button.disabled=false}}
  }catch(e){if(turn===t)fail(e)}}
 }
 return {render,mount,parse,analyse,reportCode,summary:k=>latest.get(k)}
})();
