/* Atlas • Training grounds. Schematic positions and exercises are illustrative. */
(() => {
 'use strict';
 const esc=s=>String(s??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
 const max=(n,l,h)=>Math.max(l,Math.min(h,n));
 const pct=(n,r)=>Number(100*n/r.den).toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
 const count=(r,n)=>r.packs[n-1][0]-(r.packs[n-2]?.[0]||0);
 const form=(n,a,b,c)=>n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c;
 const roles=['Танк','Лекарь','Боец'];
 const link=(text,url)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
 const option=(v,t,ok=false)=>`<option value="${esc(v)}" ${ok?'selected':''}>${esc(t)}</option>`;
 const button=(cmd,t,cl='',attr='')=>`<button type="button" class="${cl}" data-aa="${cmd}" ${attr}>${t}</button>`;
 const storeKey='atlas.arena.v14a';
 let db,promise,root,events,s,cache,unavailable=false,raf,epoch=0;
 const find=selector=>root?.querySelector(selector);
 const all=selector=>[...(root?.querySelectorAll(selector)||[])];
 function save(){
  try{localStorage.setItem(storeKey,JSON.stringify(cache));}
  catch{unavailable=true;const el=find('.aa-local');if(el) el.textContent='Хранилище недоступно. Записи действуют до перезагрузки.';}
 }
 function render(){return '<section id="arenaPage" aria-label="Маршруты и тренажёр тактик"><p role="status">Загружаем схемы и упражнения…</p></section>'}
 function destroy(){
  epoch++;events?.abort();cancelAnimationFrame(raf);root=null;s=null;
 }
 function navigate(path){location.hash='arena/'+path}
 async function mount(path=''){
  destroy();
  root=document.getElementById('arenaPage');if(!root)return;
  const token=epoch;
  if(!db)try{
   promise??=fetch('assets/arena/atlas.json?v=14.3').then(r=>{if(!r.ok)throw Error();return r.json()});
   db=await promise;
  }catch{
   promise=null;if(token!==epoch)return;
   root.innerHTML='<p>Не удалось загрузить схемы.</p>'+button('reload','Повторить');
   find('button').onclick=()=>mount(path);return;
  }
  if(token!==epoch||!root?.isConnected)return;
  try{cache??=JSON.parse(localStorage.getItem(storeKey))||{}}catch{unavailable=true}
  if(!cache||typeof cache!=='object')cache={};
  const [slug,n]=String(path).split('/');
  const id=Number.isInteger(+n)?max(+n,0,db.bosses.length-1):0;
  const b=slug==='boss'?db.bosses[id]:null;
  const r=db.maps.find(x=>x.slug===(b?b.slug:slug))||db.maps[0];
  const p=b?b.pull||1:max(parseInt(n)||1,1,r.packs.length);
  const local=cache[r.slug]??={done:{},notes:{}};
  s={b,r,id,p,local,role:roles[cache.role]?+cache.role:2,zoom:1,view:[400,248],filter:'',speed:[0,5,8,12].includes(cache.speed)?cache.speed:8,mode:'ready',keys:new Set(),hints:cache.hints!==false};
  const on=(t,k,f,opts={})=>t.addEventListener(k,f,{...opts,signal:events.signal});
  events=new AbortController();
  on(root,'click',click);on(root,'change',change);
  on(root,'input',e=>{if(e.target.matches('[data-note]')){s.local.notes[s.p]=e.target.value;save()}});
  on(root,'pointerdown',down);on(root,'pointermove',drag);on(root,'pointerup',up);on(root,'pointercancel',up);
  on(root,'keydown',e=>{if(e.target.matches('g[data-aa]')&&['Enter',' '].includes(e.key)){e.preventDefault();select(+e.target.dataset.aa.split(':')[1],true)}});
  if(b){
   on(window,'keydown',keysDown);on(window,'keyup',e=>s.keys.delete(e.code));
   on(window,'blur',()=>{s.keys.clear();if(s.mode==='play')pause()});
   on(document,'visibilitychange',()=>{if(document.hidden&&s.mode==='play')pause()});
   trainer()
  } else route();
 }
 const roleBar=()=>`<div class="aa-role" role="group" aria-label="Советы для роли">${roles.map((t,i)=>button('role:'+i,t,'',`aria-pressed="${s.role===i}"`)).join('')}</div>`;
 function head(){
  const {b,r,id}=s;
  const title=b?'Тренажёр тактик':'Карты подземелий';
  const rooms=[...new Set(db.bosses.map(x=>x.room))];
  const options=b?rooms.map(k=>`<optgroup label="${esc(k)}">${db.bosses.map((x,i)=>x.room===k?option(i,x.name,i===id):'').join('')}</optgroup>`).join(''):db.maps.map(x=>option(x.slug,x.name,x===r)).join('');
  const ref=b?.slug?b.slug+'/'+b.pull:r.slug+'/'+s.p;
  return `<header class="aa-top"><div><small>Midnight &nbsp; / &nbsp; Сезон 2</small><h1>${title}</h1></div>
   <nav aria-label="Практика"><a ${!b?'aria-current="page"':''} href="#arena/${ref}">8 карт</a><a ${b?'aria-current="page"':''} href="#arena/boss/${b?id:r.boss[s.p]??Object.values(r.boss)[0]}">37 боссов</a></nav></header>
   <div class="aa-tools"><label><span>${b?esc(b.room):'Маршрут Tactyks · Mythic+'}</span><select data-select="location" aria-label="${b?'Босс':'Подземелье'}">${options}</select></label>${roleBar()}</div>`
 }
 const localText=()=>`<p class="aa-local">${unavailable?'Хранилище недоступно. Записи действуют до перезагрузки.':'Прогресс сохраняется в этом браузере.'}</p>`;
 const risk=(r,id)=>r.risks.find(t=>t[0].includes(+id));
 const match=(r,n)=>!s.filter||s.filter==='boss'&&r.boss[n]!=null||s.filter==='open'&&!s.local.done[n]||r.packs[n-1][1].some(([m])=>risk(r,m)?.[1]===s.filter);
 function route(){
  const {r}=s;
  const ci=window.AtlasRoutes?.catalog?.findIndex(x=>x.slug===r.slug)??-1;
  const maps=window.AtlasRoutes?.catalog[ci]?.maps||[];
  root.innerHTML=head()+`<div class="aa-grid">
   <div class="aa-left"><div class="aa-frame">
    <div class="aa-row aa-maptools"><select data-select="filter" aria-label="Подсветить пулы">
     ${option('','Все пулы')+option('!','Прерывания и контроль')+option('+','Защита и лечение')+option('boss','Боссы')+option('open','Оставшиеся')}</select>
     <div>${button('minus','−','','aria-label="Отдалить"')+button('zoom','К пулу')+button('plus','+','','aria-label="Приблизить"')+button('home','Вся карта')}</div>
    </div>
    <div class="aa-stage"></div>
    <div class="aa-legend"><span>● Выбран</span><span>◆ Босс</span><span>! Контроль</span><span>✓ Пройден</span><span>· Противник</span></div>
   </div>
   <div class="aa-progress"></div>
   <div class="aa-track"></div>
   <div class="aa-note"><strong>Схема MDT</strong> · Нажимай номера или перемещай увеличенную карту. Линии показывают порядок пулов. Координаты нормализованы, метки раздвинуты для чтения. Стены и обходы смотри в аддоне.</div>
   ${r.missing.length?'<p class="aa-warn">В импорте есть две отсутствующие на карте копии противников. Без них учтено 690 из 687 очков. Сверь пулы 3 и 10 в своей версии аддона.</p>':''}
   <div class="aa-import kr-feature" data-atlas-route="${ci}">
    <div class="aa-row"><div><small>Mythic Dungeon Tools</small><h3>${r.packs.length} ${form(r.packs.length,"пул","пула","пулов")} · ${pct(r.packs.at(-1)[0],r)} сил</h3></div>
     ${ci>=0?'<button type="button" class="aa-gold" data-kr-copy="mdt">Скопировать MDT</button>':link('Строка MDT',r.wago)}</div>
     <div class="kr-feedback" role="status"></div>
     <p>Открой <code>/mdt</code> в игре, выбери «Импорт» и вставь строку. Пометки на карте в неё не входят.</p>
     <div class="aa-links">${link('Tactyks · Method',r.source)} ${link('Wago '+r.version,r.wago)}<span>Версия от ${r.date.split('-').reverse().join('.')}</span></div>
     ${maps.length?`<details><summary>Другие маршруты на Keystone.guru</summary>${maps.map(([a,t,k,u])=>`<p>${link(a+' · '+t+' · '+k,'https://keystone.guru/route/'+r.slug+'/'+u)}</p>`).join('')}</details>`:''}
    </div>${localText()}
   </div><aside class="aa-detail"></aside>
  </div>`;
  select(s.p);
 }
 function select(n,focus=false){
  const {r,local}=s;
  s.p=max(n,1,r.packs.length);s.clear=false;
  if(s.zoom>1)s.view=r.pos[s.p-1].slice();
  if(location.hash!=='#arena/'+r.slug+'/'+s.p)try{history.replaceState(history.state,'','#arena/'+r.slug+'/'+s.p)}catch{}
  const passed=r.packs.reduce((t,_,i)=>t+(local.done[i+1]?count(r,i+1):0),0);
  const marked=r.packs.filter((_,i)=>local.done[i+1]).length;
  find('.aa-progress').innerHTML=`<div class="aa-row"><strong>${pct(passed,r)} сил</strong><span>${passed} / ${r.den} ${form(r.den,"очко","очка","очков")} · ${marked} из ${r.packs.length} ${r.packs.length===21?"пула":"пулов"}</span>${button('clear',s.clear?'Подтвердить':'Сбросить','aa-flat',marked?'':'disabled')}</div><div class="aa-line"><i style="width:${Math.min(100,passed/r.den*100)}%"></i></div>`;
  find('.aa-track').innerHTML=r.packs.map((v,i)=>button('sel:'+(i+1),i+1,`${r.boss[i+1]!=null?'aa-boss':''} ${local.done[i+1]?'aa-done':''} ${match(r,i+1)?'':'aa-dim'}`,`aria-label="Пул ${i+1}" aria-pressed="${s.p===i+1}"`)).join('');
  map();detail();
  if(focus)find('g[aria-pressed="true"]')?.focus({preventScroll:true});
 }
 function map(){
  const {r,p,local}=s;
  const track=r.pos.map(q=>q.join(',')).join(' ');
  const relief=`<g pointer-events="none" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="${track}" stroke="#71878c" stroke-opacity=".09" stroke-width="103"/>
    <polyline points="${track}" stroke="#18242b" stroke-width="100"/>
    <polyline points="${track}" stroke="#738e91" stroke-opacity=".15" stroke-width="83"/>
    <polyline points="${track}" stroke="#1b272d" stroke-width="80"/>
    <polyline points="${track}" stroke="#8c9b95" stroke-opacity=".18" stroke-width="59"/>
    <polyline points="${track}" stroke="#202f35" stroke-width="56"/>
   </g>`;
  let terrain='',roads='',dots='',pins='',selected='';
  r.pos.forEach(([x,y],i)=>{
   const n=i+1,b=r.boss[n]!=null,active=n===p,done=local.done[n],dim=!match(r,n);
   const coords=r.packs[i][1],warn=coords.some(([id])=>risk(r,id)?.[1]==='!');
   if(i){
    const [a,c]=r.pos[i-1],angle=Math.atan2(y-c,x-a),cx=(a+x)/2,cy=(c+y)/2;
    const clr=active||i===p?'#ffe1a2':done&&local.done[i]?'#79dac5':'#bc9156';
    roads+=`<path d="M${a} ${c}L${x} ${y}" stroke="#0a1015" stroke-width="7"/><path d="M${a} ${c}L${x} ${y}" stroke="${clr}" stroke-width="${active?3:2}" stroke-dasharray="${active||i===p?'none':'6 4'}"/><path transform="translate(${cx} ${cy}) rotate(${angle*180/Math.PI})" d="M-5 -5L6 0L-5 5L-2 0Z" fill="${clr}"/>`;
   }
   terrain+=`<circle cx="${x}" cy="${y}" r="73" fill="url(#aaFog)"/>`;
   coords.forEach(([m,a,c])=>{
    const col=risk(r,m)?.[1]==='!'?'#ff8b76':active?'#ffe4ab':'#b4c3ce';
    dots+=`<g data-aa="sel:${n}" opacity="${active?1:dim?.18:.57}"><title>${esc(r.mobs[m][1])} · Пул ${n}</title>${active?`<path d="M${a} ${c}L${x} ${y}" stroke="${col}" opacity=".4" stroke-dasharray="3"/>`:''}<circle cx="${a}" cy="${c}" r="${active?5:3.4}" fill="${col}" stroke="#111820" stroke-width="1.5"/></g>`;
   });
   const color=active?'#ffe2a0':done?'#69d2b3':b?'#efa589':'#d6bd90';
   const pin=`<g transform="translate(${x},${y})" data-aa="sel:${n}" role="button" tabindex="0" aria-label="Пул ${n}${b?', '+esc(db.bosses[r.boss[n]].name):''}" aria-pressed="${active}" opacity="${!active&&dim?.25:1}">
    <title>Пул ${n} · ${b?esc(db.bosses[r.boss[n]].name):coords.length+' '+form(coords.length,'цель','цели','целей')} · ${pct(r.packs[i][0],r)}</title>
    <circle r="30" fill="transparent"/>
    ${active?'<circle r="27" stroke="#f9da98" fill="#ffbb5533" stroke-width="1.6"/>':''}
    <path d="${b?'M0 -25L25 0L0 25L-25 0Z':'M0 -19a19 19 0 1 1 0 38a19 19 0 1 1 0 -38'}" stroke="${color}" fill="${active?color:'#131b24'}" stroke-width="2.1"/>
    <text y="6.4" text-anchor="middle" fill="${active?'#222028':color}" font-size="18" font-weight="800">${n}</text>
    ${warn?'<circle cx="16" cy="-16" r="9" fill="#ff9c88"/><text x="16" y="-11" fill="#201319" text-anchor="middle" font-weight="800" font-size="14">!</text>':''}
    ${done?'<circle cx="-16" cy="15" r="10" fill="#74d2b2"/><path d="M-21 15l4 4 7-8" stroke="#102027" fill="none" stroke-width="3"/>':''}
    </g>`;
   if(active)selected=pin;else pins+=pin;
  });
  find('.aa-stage').innerHTML=`<svg role="group" aria-label="${esc(r.name)}. Интерактивный маршрут" class="aa-map" viewBox="0 0 800 496"><defs>
   <pattern id="aaGrid" patternUnits="userSpaceOnUse" width="32" height="32"><path d="M32 0H0V32" fill="none" stroke="#8098ae" stroke-opacity=".14"/><circle r="1.5" fill="#96aaba" opacity=".3"/></pattern>
   <radialGradient id="aaFog"><stop stop-color="#94774d" stop-opacity=".14"/><stop offset="1" stop-color="#94774d" stop-opacity="0"/></radialGradient>
   </defs>
   ${relief}<rect width="800" height="496" fill="url(#aaGrid)"/>
   <g>${terrain}</g><g>${roads}</g><g>${dots}</g>${pins}${selected}</svg>`;
  viewport();
 }
 function viewport(){
  const [x,y]=s.view,w=800/s.zoom,h=496/s.zoom;
  const vx=max(x-w/2,0,800-w),vy=max(y-h/2,0,496-h);
  s.view=[vx+w/2,vy+h/2];
  const svg=find('.aa-map');svg.setAttribute('viewBox',[vx,vy,w,h].join(' '));
  svg.style.touchAction=s.zoom>1?'none':'pan-y';svg.style.cursor=s.zoom>1?'grab':'auto';
  find('[data-aa="minus"]').disabled=s.zoom<=1;find('[data-aa="plus"]').disabled=s.zoom>=3.5;
 }
 function detail(){
  const {r,p,local,role}=s;
  const j=r.boss[p],b=db.bosses[j],done=!!local.done[p];
  const [v,coords]=r.packs[p-1],gain=count(r,p);
  const mobs={};coords.forEach(([id])=>mobs[id]=(mobs[id]||0)+1);
  const types=Object.keys(mobs).map(k=>[k,...(risk(r,k)?.slice(1)||['',''])]).sort((a,b)=>('!+- '.indexOf(a[1]||' ')-'!+- '.indexOf(b[1]||' ')));
  const list=types.map(([k,type,t])=>`<div class="aa-mob"><strong>${mobs[k]} × ${esc(r.mobs[k][1])}</strong>
    ${type?`<span class="aa-tag aa-t${type==='!'?1:type==='+'?2:3}">${type==='!'?'Контроль':type==='+'?'Защита':'Тактика'}</span>`:''}
    ${t?`<p>${esc(t)}</p>`:''}</div>`).join('');
  find('.aa-detail').innerHTML=`<div class="aa-row"><small>Пул ${p} / ${r.packs.length} · ${coords.length} ${form(coords.length,"цель","цели","целей")}</small>
   <div>${button('prev','←','','aria-label="Предыдущий пул" '+(p===1?'disabled':''))+button('next','→','','aria-label="Следующий пул" '+(p===r.packs.length?'disabled':''))}</div></div>
   ${b?`<h2>${esc(b.name)}</h2><a class="aa-go" href="#arena/boss/${j}">Отработать бой →</a>`:''}
   <div class="aa-stats"><div><b>+${gain}</b> ${form(gain,"очко","очка","очков")}</div><div><b>${pct(gain,r)}</b> за пул</div><div><b>${pct(v,r)}</b> по плану</div></div>
   ${button('done',done?'✓ Пройден · отменить':'Отметить пройденным',done?'aa-green aa-wide':'aa-gold aa-wide')}
   ${r.missing.some(([n])=>n===p)?'<p class="aa-warn">В этой группе один отсутствующий в базе противник. Проверь состав в MDT.</p>':''}
   <div class="aa-tip"><strong>${roles[role]} · ${b?'босс':'подземелье'}</strong> ${esc((b||r).role[role])}</div>
   <label class="aa-notelabel">Заметка к пулу<textarea data-note rows="2" maxlength="400" placeholder="Например, кто прерывает первым">${esc(local.notes[p])}</textarea></label>
   ${list}`;
 }

 // Encounter practice. Each exercise is an independent snapshot of a team assignment.
 const acts={guard:'Защита',heal:'Лечение',strike:'Атака',kick:'Прерывание',use:'Действие',swap:'Смена танка',hold:'Стоп'};
 const objectives={
  stay:'Позиция свободная.',
  zone:'Займи назначенную область с ромбом.',
  stack:'Соберись с союзниками в области с ромбом.',
  aim:'Встань за ромбом, чтобы линия от босса прошла через цель.',
  cover:'Войди в обозначенное укрытие.',
  pick:'Дойди до отмеченного объекта.',
  add:'Сместись к отмеченной цели.',
  near:'Подойди к боссу в выделенную область.',
  beam:'Перехвати выделенный луч между источником и целью.',
  far:'Увеличь дистанцию. Покинь большой круг.',
  edge:'Вынеси метку к внешнему краю площадки.',
  line:'Уйди с полосы поперечным шагом.',
  cone:'Выйди из сектора перед боссом.',
  spread:'Разойдись с союзниками. Выйди из всех кругов.',
  pool:'Покинь отмеченные области поражения.',
  wind:'Иди против ветра к отметке и удерживай позицию.',
  pull:'Держись вне центра, преодолевая притяжение.',
  rim:'Займи узкую зону рядом с центром, не попадая внутрь.'
 };
 const recordKey=()=>[s.id,s.speed,+s.hints].join('-');
 const record=()=>cache.best?.[recordKey()]??0;
 function trainer(){
  const {b,speed,hints}=s;
  root.innerHTML=head()+`<div class="aa-grid aa-training">
   <div class="aa-left"><div class="aa-frame">
   <div class="aa-row aa-mode"><select data-select="speed" aria-label="Учебное время на эпизод">${[[0,'Без таймера'],[12,'Учебный · 12 с'],[8,'Обычный · 8 с'],[5,'Быстрый · 5 с']].map(([n,t])=>option(n,t,speed===n)).join('')}</select>
    <label><input type="checkbox" data-select="hints" ${hints?'checked':''}> Подсказки</label><span class="aa-best">Рекорд ${record()} / ${b.waves.length}</span></div>
   <div class="aa-wave"></div>
   <div class="aa-floor"></div>
   <div class="aa-caption"></div>
   <div class="aa-actions"></div>
   <div class="aa-commands"></div>
   </div>
   <div class="aa-note"><strong>Управление</strong> · Нажми на пол для движения к точке или удерживай WASD / стрелки. Клавиши 1–7 выбирают одно действие группы, 0 отменяет. Пробел проверяет ответ, P ставит на паузу.</div>
   <div class="aa-legend"><span>● Вы</span><span>◆ Цель</span><span>▧ Опасность</span><span>● Союзники</span></div>
   <div class="aa-note">В каждом эпизоде новая позиция. С подсказками зелёная рамка маркера означает верную позицию. Проверяется положение центра маркера и выбранное действие к моменту удара. Роль меняет совет, в заданиях ты по очереди выполняешь поручения всей группы. «Действие» означает взаимодействие или особый контроль, «Стоп» — прекращение атак или чтения.</div>
   ${localText()}</div>
   <aside class="aa-detail"><div class="aa-result"></div>
   <div class="aa-tip"></div>
   <div class="aa-lessons"></div>
   <p class="aa-note"><strong>Учебная схема.</strong> Отобраны отдельные механики разных сложностей. Порядок, дальность, время, расположение и скорость зон условны. Сверяй назначения с группой.</p>
   <div class="aa-links">${link(b.slug?'Method':'Icy Veins',b.guide)} ${link('Wowhead',b.journal)}</div>
   ${b.slug?`<a class="aa-go" href="#arena/${b.slug}/${b.pull}">К пулу ${b.pull} · ${esc(b.room)} →</a>`:''}</aside>
   </div>`;
  roleTip();preview();
 }
 function roleTip(){find('.aa-tip').innerHTML=`<strong>${roles[s.role]}</strong> ${esc(s.b.role[s.role])}`}
 function preview(){
  s.mode='ready';s.order=s.b.waves.map((_,i)=>i);s.index=0;s.results=[];s.history=[];
  find('.aa-result').innerHTML='<small>Выбери урок или пройди бой</small>';
  exercise(false)
 }
 function lessons(){
  find('.aa-lessons').innerHTML=`<small>Механики · ${s.b.waves.length}</small>${s.b.waves.map((w,i)=>{
   const result=s.results.find(t=>t.id===i);
   return button('practice:'+i,`<i>${result?(result.pass?'✓':'×'):i+1}</i><span>${esc(w[0])}</span>`,'aa-lesson '+(result?(result.pass?'is-good':'is-bad'):''),`aria-pressed="${s.order[s.index]===i}" ${['play','pause'].includes(s.mode)?'disabled':''}`)
  }).join('')}`;
 }
 function start(order=null){
  cancelAnimationFrame(raf);
  s.order=order||s.b.waves.map((_,i)=>i);s.index=0;s.results=[];s.mode='play';
  find('.aa-result').innerHTML='';
  exercise();
  const el=find('.aa-frame');
  if(el.getBoundingClientRect().top<40||el.getBoundingClientRect().bottom>innerHeight)el.scrollIntoView({block:'start',behavior:'instant'})
 }
 function exercise(run=true){
  s.mode=run?'play':'ready';
  s.wave=s.b.waves[s.order[s.index]];
  s.player=[360,266];s.dest=null;s.keys.clear();s.act='';s.time=0;
  s.side=(s.id+s.order[s.index])%2?-1:1;
  s.goal=[360+164*s.side,202];
  s.target=[360,100];s.now=performance.now();
  const [name,note,shape,act]=s.wave;
  all('[data-select="speed"],[data-select="hints"]').forEach(el=>el.disabled=run);
  find('.aa-wave').innerHTML=`<div class="aa-row"><div><small>${run?'Эпизод':'Пример'} ${s.index+1} / ${s.order.length}</small><h2>${esc(name)}</h2></div><b class="aa-clock">${s.speed?s.speed+' с':'∞'}</b></div><div class="aa-line"><i></i></div>`;
  find('.aa-caption').innerHTML=`<p>${objectives[shape]} ${act?(s.hints?'Ответ группы — «'+acts[act]+'».':'Выбери действие группы.'):'Только движение.'}</p>`;
  find('.aa-result').innerHTML=`<small>${run?'Механика боя':'До старта'} </small><h3>${esc(name)}</h3><p>${esc(note)}</p>`;
  find('.aa-actions').innerHTML=run&&act?Object.entries(acts).map(([k,t],i)=>button('act:'+k,`<kbd>${i+1}</kbd> ${t}`,'','aria-pressed="false"')).join(''):'';
  find('.aa-actions').hidden=!(run&&act);
  floor();commands();lessons();update();
  if(run)raf=requestAnimationFrame(tick);
 }
 function commands(){
  const el=find('.aa-commands');
  if(s.mode==='play')el.innerHTML=button('check','Проверить','aa-gold')+button('pause','Пауза')+button('stop','К началу','aa-flat');
  if(s.mode==='pause')el.innerHTML=button('pause','Продолжить','aa-gold')+button('stop','К началу');
  if(s.mode==='ready')el.innerHTML=button('start','Начать тренировку →','aa-gold aa-wide');
  if(s.mode==='review')el.innerHTML=button('advance','Дальше →','aa-gold')+button('stop','К началу');
  if(s.mode==='finish')el.innerHTML=button('start','Весь бой заново','aa-gold')+(s.results.some(t=>!t.pass)?button('retry','Повторить ошибки'):'')+button('stop','К началу','aa-flat');
 }
 function floor(){
  const k=s.wave[2],side=s.side,label=esc(s.wave[4]);
  const red='#ff887b',green='#74dfbc',gold='#ffd890',blue='#91b6fc';
  const circle=(x,y,r,c,opacity=.19)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${opacity}" stroke="${c}" stroke-width="2.5"/>`;
  const symbol=(x,y,name,c)=>`<g transform="translate(${x} ${y})"><path d="M0 -14L14 0L0 14L-14 0Z" fill="#19242a" stroke="${c}" stroke-width="3"/><circle r="4" fill="${c}"/><text y="-21" fill="${c}">${name}</text></g>`;
  const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity=".26" stroke="${c}" stroke-width="2"/>`;
  const [gx,gy]=s.goal;
  let zone='',center='Босс',cx=360,cy=100;
  const ally=(x,y)=>circle(x,y,10,blue,.88);
  const target=(x,y,t,r=61)=>circle(x,y,r,green)+symbol(x,y,t,green);
  const hex=`<path d="M0 -21L18 -10V10L0 21L-18 10V-10Z" fill="#392923" stroke="${gold}" stroke-width="3"/><path d="M-9 -6L0 7L9 -6M0 -11V0" fill="none" stroke="${gold}" stroke-width="3"/>`;
  switch(k){
   case 'zone':case 'add':case 'pick':case 'cover':zone=target(gx,gy,label||({zone:'Точка',add:'Цель',pick:'Объект',cover:'Укрытие'})[k]);break;
   case 'near':zone=circle(360,100,81,green);break;
   case 'stack':s.goal=[360+side*76,154];zone=target(...s.goal,'Вместе',62)+ally(s.goal[0]-27,167)+ally(s.goal[0]+23,146)+ally(s.goal[0]+4,193);break;
   case 'aim':zone=`<path d="M360 100L${360+side*201} 338" fill="none" stroke="${green}" stroke-width="4" stroke-dasharray="12 6"/>`+symbol(360+side*109,229,label||'Цель',green);s.goal=[360+side*171,302];zone+=circle(...s.goal,44,green);break;
   case 'beam':zone=rect(330,128,60,115,green)+symbol(360,244,'',green)+`<text fill="${green}" x="436" y="233">${label||'Луч'}</text>`+`<path d="M360 124V244" stroke="${green}" stroke-width="4" stroke-dasharray="8 6"/>`;break;
   case 'far':zone=circle(360,213,181,red)+(label?symbol(360,201,label,gold):ally(322,219)+ally(384,235));break;
   case 'edge':zone='<ellipse cx="360" cy="224" rx="268" ry="144" fill="#e771641f" stroke="#ff8976" stroke-dasharray="8 6" stroke-width="3"/><ellipse cx="360" cy="224" rx="291" ry="166" fill="none" stroke="#73dfbb36" stroke-width="42"/>';break;
   case 'line':zone=`<g transform="translate(360 266) rotate(${side*23})">${rect(-460,-52,920,104,red)}<path d="M-400 0H420" stroke="${red}" stroke-dasharray="22 10" stroke-width="3"/></g>`;break;
   case 'cone':zone='<path d="M360 100L96 440H624Z" fill="#de64534c" stroke="#ff8b79" stroke-width="3"/>';break;
   case 'pool':case 'spread':s.pools=[[360,266],[360-175*side,184],[360+164*side,300]];
     zone=s.pools.map(([x,y])=>circle(x,y,86,red)+(k==='spread'?ally(x+12,y):'')).join('');break;
   case 'wind':s.goal=[360-side*171,208];zone=target(...s.goal,'Против ветра',78)+`<g stroke="#bce9fe" stroke-width="3" opacity=".65" fill="none">${[153,211,278,339].map(y=>`<path d="M${360+15*side} ${y}h${180*side}l${-18*side} -11m${18*side} 11l${-18*side} 11"/>`).join('')}</g>`;break;
   case 'pull':case 'rim':zone=(k==='rim'?circle(360,223,155,green):'')+circle(360,223,88,red)+circle(360,223,45,red)+circle(360,223,23,red);break;
   default:zone=circle(360,224,145,gold,.03)+ally(272,218)+ally(411,180)+ally(469,264);
  }
  find('.aa-floor').innerHTML=`<svg class="aa-board" viewBox="0 0 720 448" aria-label="Учебная площадка. ${esc(objectives[k])}" role="img">
   <defs><clipPath id="aaMask"><ellipse cx="360" cy="224" rx="319" ry="190"/></clipPath>
   <radialGradient id="aaGround"><stop stop-color="#293a44"/><stop offset="1" stop-color="#131a22"/></radialGradient></defs>
   <ellipse cx="360" cy="224" rx="332" ry="202" fill="#13191e" stroke="#795e3a" stroke-width="1.5"/>
   <ellipse cx="360" cy="224" rx="325" ry="196" fill="url(#aaGround)" stroke="#b38d58" stroke-width="2" stroke-dasharray="3 8"/>
   <g clip-path="url(#aaMask)" text-anchor="middle" font-weight="800" font-size="18">
   <g stroke="#b6cee1" opacity=".13" fill="none">${[1,2,3,4,5].map(i=>`<ellipse cx="360" cy="224" rx="${64*i}" ry="${38*i}"/>`).join('')}
   ${Array.from({length:12},(_,i)=>`<path d="M360 224l${319*Math.cos(i*Math.PI/6)} ${190*Math.sin(i*Math.PI/6)}"/>`).join('')}</g>
   ${zone}<g transform="translate(${cx} ${cy})">${hex}<text y="-29" fill="${gold}">${center}</text></g>
   <path class="aa-way" stroke="#ffeeaf" stroke-width="2" fill="none" stroke-dasharray="6 6"/>
   <g class="aa-you"><circle r="18" stroke="#fff9d6" stroke-width="2" fill="#182632"/><circle r="11" fill="#ffe2a0"/><path d="M-4 3L0 -5L4 3Z" fill="#372b1c"/><text fill="#fff3cd" y="38">Вы</text></g></g></svg>`;
  s.ui={player:find('.aa-you'),way:find('.aa-way'),clock:find('.aa-clock'),bar:find('.aa-wave .aa-line i')};
 }
 const dist=(x,y,a,b)=>Math.hypot(x-a,y-b);
 function correct(){
  const [x,y]=s.player,close=r=>dist(x,y,...s.goal)<=r;
  switch(s.wave[2]){
   case 'near':return dist(x,y,360,100)<=81;
   case 'stack':return close(62);
   case 'aim':return close(44);
   case 'wind':return close(78);
   case 'zone':case 'add':case 'cover':case 'pick':return close(61);
   case 'beam':return Math.abs(x-360)<=30&&y>=128&&y<=243;
   case 'edge':return Math.hypot((x-360)/268,(y-224)/144)>=1;
   case 'far':return dist(x,y,360,213)>181;
   case 'line':return Math.abs((y-266)*Math.cos(23*Math.PI/180)-(x-360)*Math.sin(23*Math.PI/180)*s.side)>52;
   case 'cone':return y<100||Math.abs(x-360)>(y-100)*264/340;
   case 'spread':case 'pool':return s.pools.every(([a,b])=>dist(x,y,a,b)>86);
   case 'pull':return dist(x,y,360,223)>88;
   case 'rim':return dist(x,y,360,223)>88&&dist(x,y,360,223)<=155;
   default:return true;
  }
 }
 function update(){
  const {ui,player:[x,y],dest,speed,time}=s;
  const pulse=ui.player.querySelector('circle');
  if(s.hints&&s.mode==='play'&&s.wave[2]!=='stay'){
   pulse.setAttribute('stroke',correct()?'#71f9ce':'#ff7d73');pulse.setAttribute('stroke-width','4');
  }
  ui.player.setAttribute('transform',`translate(${x} ${y})`);
  ui.way.setAttribute('d',dest?`M${x} ${y}L${dest[0]} ${dest[1]}m-6 0h12m-6 -6v12`:'');
  ui.bar.style.width=(speed?max(1-time/speed,0,1)*100:100)+'%';
  ui.clock.textContent=speed?Math.max(0,speed-time).toFixed(1).replace('.',',')+' с':'∞';
  ui.clock.classList.toggle('aa-danger',!!speed&&speed-time<2);
 }
 function bound(x,y){
  const n=Math.max(1,Math.hypot((x-360)/300,(y-224)/172));return [360+(x-360)/n,224+(y-224)/n]
 }
 function tick(t){
  if(!s||s.mode!=='play')return;
  const elapsed=max((t-s.now)/1000,0,.25),dt=Math.min(.06,elapsed);
  s.time+=elapsed;s.now=t;
  const key=(a,b)=>+(s.keys.has('Arrow'+a)||s.keys.has('Key'+b));
  let [x,y]=s.player,dx=key('Right','D')-key('Left','A'),dy=key('Down','S')-key('Up','W');
  if(dx||dy)s.dest=null;
  else if(s.dest){
   dx=s.dest[0]-x;dy=s.dest[1]-y;
   if(Math.hypot(dx,dy)<dt*216){[x,y]=s.dest;s.dest=null;dx=dy=0}
  }
  const step=216*dt/(Math.hypot(dx,dy)||1);
  x+=dx*step;y+=dy*step;
  if(s.wave[2]==='wind')x+=s.side*dt*38;
  if(s.wave[2]==='pull'){
   const n=Math.max(1,dist(x,y,360,223));x+=dt*41*(360-x)/n;y+=dt*41*(223-y)/n;
  }
  s.player=bound(x,y);update();
  if(s.speed&&s.time>=s.speed)grade();else raf=requestAnimationFrame(tick);
 }
 function press(action){
  if(s.mode!=='play'||!s.wave[3])return;
  s.act=action===s.act?'':action;
  all('.aa-actions button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.aa==='act:'+s.act?'true':'false'))
 }
 function pause(){
  if(!['play','pause'].includes(s.mode))return;
  s.keys.clear();s.mode=s.mode==='play'?'pause':'play';
  if(s.mode==='pause'){
   cancelAnimationFrame(raf);find('.aa-floor').insertAdjacentHTML('beforeend','<div class="aa-paused">Пауза</div>');
  }else{
   find('.aa-paused')?.remove();s.now=performance.now();raf=requestAnimationFrame(tick)
  }
  all('.aa-actions button').forEach(el=>el.disabled=s.mode==='pause');
  commands();
 }
 function grade(){
  if(s.mode!=='play')return;
  cancelAnimationFrame(raf);s.keys.clear();
  const [name,note,shape,act]=s.wave,ok=correct(),right=s.act===act,pass=ok&&right;
  const error=[];
  if(!ok)error.push('Позиция не подошла. '+objectives[shape]);
  if(!right)error.push((s.act?'Выбрано «'+acts[s.act]+'».':'Ответ пропущен.')+' Требовалось «'+acts[act]+'».');
  s.results.push({id:s.order[s.index],name,note,pass,time:s.time,error:error.join(' ')});
  s.mode=s.index===s.order.length-1?'finish':'review';
  const score=s.results.filter(x=>x.pass).length;
  if(s.mode==='finish'&&s.order.length===s.b.waves.length){
   cache.best??={};cache.best[recordKey()]=Math.max(record(),score);save();
   find('.aa-best').textContent='Рекорд '+record()+' / '+s.b.waves.length
  }
  find('.aa-actions').hidden=true;
  find('.aa-caption').innerHTML=`<div aria-live="polite" class="${pass?'is-good':'is-bad'}"><strong>${pass?'Верно':'Ошибка'} · ${score} / ${s.results.length}</strong> ${esc(pass?note:error.join(' '))}</div>`;
  const title=s.mode==='finish'?'Итог':'Разбор';
  find('.aa-result').innerHTML=`<h2>${title} · ${score} / ${s.results.length}</h2>${s.results.slice().reverse().map(t=>`<div class="aa-check"><strong class="${t.pass?'is-good':'is-bad'}">${t.pass?'✓':'×'} ${esc(t.name)}</strong> · ${t.time.toFixed(1).replace('.',',')} с${t.error?`<p>${esc(t.error)}</p><p>${esc(t.note)}</p>`:''}</div>`).join('')}`;
  if(s.mode==='finish')all('[data-select="speed"],[data-select="hints"]').forEach(el=>el.disabled=false);
  commands();lessons();
 }
 function keysDown(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select,[contenteditable=true]'))return;
  if(!['play','pause','review'].includes(s.mode))return;
  const k=e.code;
  if(!/^(Arrow(Up|Down|Left|Right)|Key[WASDP]|Digit[0-7]|Space)$/.test(k))return;
  e.preventDefault();if(e.repeat)return;
  if(k==='KeyP'){pause();return}
  if(k==='Space'){if(s.mode==='review'){s.index++;exercise()}else grade();return}
  if(s.mode!=='play')return;
  if(k.startsWith('Digit'))press(Object.keys(acts)[Number(k[5])-1]||'');else s.keys.add(k)
 }
 function movePointer(e){
  const svg=find('.aa-board');if(!svg||s.mode!=='play')return;
  const c=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  s.dest=bound(c.x,c.y)
 }
 function down(e){
  if(e.button!==0)return;
  const svg=e.target.closest('.aa-map,.aa-board');if(!svg)return;
  if(s.b){if(s.mode!=='play')return;e.preventDefault();movePointer(e);svg.setPointerCapture(e.pointerId)}
  else if(s.zoom>1){s.drag={x:e.clientX,y:e.clientY,id:e.pointerId,v:s.view.slice(),el:svg}}
 }
 function drag(e){
  if(s.b){if(find('.aa-board')?.hasPointerCapture(e.pointerId))movePointer(e);return}
  const d=s.drag;if(!d||d.id!==e.pointerId||!e.buttons)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.active&&Math.hypot(dx,dy)<5)return;
  d.active=true;d.el.setPointerCapture(e.pointerId);
  const scale=800/s.zoom/d.el.clientWidth;
  s.view=[d.v[0]-dx*scale,d.v[1]-dy*scale];viewport();
 }
 function up(e){if(s.drag?.id===e.pointerId){if(s.drag.active)s.suppress=performance.now()+220;s.drag=null}}
 function change(e){
  const el=e.target;
  switch(el.dataset.select){
   case 'location':navigate(s.b?'boss/'+el.value:el.value+'/1');break;
   case 'filter':s.filter=el.value;select(s.p);break;
   case 'speed':cache.speed=s.speed=+el.value;save();trainer();break;
   case 'hints':cache.hints=s.hints=el.checked;save();trainer();break;
  }
 }
 function click(e){
  const el=e.target.closest('[data-aa]');if(!el||el.disabled||!s)return;
  const [cmd,arg]=el.dataset.aa.split(':');
  if(cmd!=='clear'&&s.clear){s.clear=false;const c=find('[data-aa="clear"]');if(c)c.textContent='Сбросить'}
  switch(cmd){
   case 'role':s.role=cache.role=+arg;save();all('.aa-role button').forEach((el,i)=>el.setAttribute('aria-pressed',i===s.role?'true':'false'));if(s.b)roleTip();else detail();break;
   case 'sel':if(el.closest('svg')&&performance.now()<s.suppress)return;select(+arg);break;
   case 'prev':select(s.p-1);break;
   case 'next':select(s.p+1);break;
   case 'done':s.local.done[s.p]=!s.local.done[s.p];save();select(s.p);break;
   case 'clear':if(!s.clear){s.clear=true;el.textContent='Подтвердить';break}s.local.done={};save();s.clear=false;select(s.p);break;
   case 'plus':case 'minus':case 'zoom':case 'home':
    s.zoom=cmd==='home'?1:cmd==='zoom'?2.4:max(s.zoom+(cmd==='plus'?.5:-.5),1,3.5);
    if(cmd==='zoom'||cmd==='plus'&&s.zoom===1.5)s.view=s.r.pos[s.p-1].slice();viewport();break;
   case 'start':start();break;
   case 'practice':start([+arg]);break;
   case 'act':press(arg);break;
   case 'pause':pause();break;
   case 'stop':cancelAnimationFrame(raf);preview();break;
   case 'check':grade();break;
   case 'advance':s.index++;exercise();break;
   case 'retry':start(s.results.filter(x=>!x.pass).map(x=>x.id));break;
  }
 }
 window.AtlasArena=Object.freeze({render,mount,destroy});
})();
