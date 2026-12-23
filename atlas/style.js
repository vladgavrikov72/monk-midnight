/* ATLASWOW appearance. Theme and sound preferences are local to the current browser.
   All interface cues are synthesised at the time of a user gesture. */
window.AtlasStyle=(()=>{
 'use strict';
 const themes=[
  ['atlas','ATLASWOW','#edcf96','#785c38','Золотой звон','',392,[0,7,12],.16,.52,.62],
  ['warrior','Воин','#eac18a','#934824','Стальной удар','arms',146.83,[0,12,7],.07,.24,1.31],
  ['paladin','Паладин','#ffb8d5','#9d415a','Перезвон','retribution',349.23,[0,4,12],.12,.63,.94],
  ['hunter','Охотник','#bfe991','#456530','Тетива','marksmanship',293.66,[12,7,2],.085,.27,1.12],
  ['rogue','Разбойник','#fff193','#967426','Лезвия','subtlety',415.3,[7,6,0],.068,.16,.68],
  ['priest','Жрец','#e8f4ff','#748fb2','Тихий хор','holy',329.63,[0,7,16],.15,.82,1],
  ['shaman','Шаман','#98c9ff','#32599b','Гром','elemental',130.81,[12,5,0],.103,.4,1.38],
  ['mage','Маг','#97edff','#246587','Кристаллы','frost',523.25,[0,12,7],.107,.37,1.03],
  ['warlock','Чернокнижник','#cab3ff','#58388f','Тёмный аккорд','demonology',196,[7,3,0],.13,.53,.83],
  ['monk','Монах','#86f4ce','#26735c','Чаша','mistweaver',293.66,[0,7,14],.165,.8,1.005],
  ['druid','Друид','#ffc182','#a14d29','Лесная флейта','balance',440,[0,2,7],.125,.36,.91],
  ['death-knight','Рыцарь смерти','#ff9eb4','#8d233d','Рунный клинок','frost',164.81,[0,6,12],.105,.43,1.18],
  ['demon-hunter','Охотник на демонов','#dea3ff','#70288a','Разлом','havoc',233.08,[0,12,11],.074,.34,.72],
  ['evoker','Пробудитель','#91e6da','#246563','Дыхание','devastation',261.63,[0,5,9],.132,.5,.86]
 ].map(([id,name,ink,shade,cue,spec,hz,steps,spacing,tail,glide])=>({id,name,ink,shade,cue,spec,hz,steps,spacing,tail,glide}));
 const byID=id=>themes.find(t=>t.id===id);
 const homes={normal:'Полная обложка',compact:'Короткая обложка',catalog:'Сразу каталог классов'};
 const sources={default:'Фон каждого раздела',theme:'По выбранной теме',plain:'Без иллюстрации',...Object.fromEntries(themes.map(t=>[t.id,t.id==='atlas'?'Столица':t.name]))};
 const sounds={theme:'По выбранной теме',...Object.fromEntries(themes.map(t=>[t.id,t.name+' · '+t.cue]))};
 const choices={beginner:'Начало пути',start:'Сезон 3',compare:'Сравнение',lore:'Энциклопедия',plan:'Мой герой',farm:'Что фармить',week:'Календарь',saved:'Избранное',armory:'Оружейная',news:'Новости',logs:'Рейды и М+',arena:'Карты и боссы',review:'Разбор боя',team:'Состав группы',screen:'Второй экран',app:'Приложение',style:'Оформление'};
 const storage='atlas.style.v18',html=document.documentElement;
 const mq=matchMedia('(prefers-reduced-motion: reduce)'),contrast=matchMedia('(prefers-contrast: more)');
 const defaults=()=>({theme:'atlas',background:'default',tone:'theme',sound:false,volume:28,home:'normal',links:[],editorial:true,banner:true,motion:true,high:false,eco:false});
 function read(){
  const cfg=defaults();
  try{
   const user=JSON.parse(localStorage.getItem(storage)||'{}');
   if(byID(user.theme))cfg.theme=user.theme;
   for(const [key,map] of Object.entries({background:sources,tone:sounds,home:homes}))if(typeof user[key]==='string'&&Object.hasOwn(map,user[key]))cfg[key]=user[key];
   for(const k of ['sound','editorial','banner','motion','high','eco'])if(typeof user[k]==='boolean')cfg[k]=user[k];
   if(Number.isInteger(user.volume))cfg.volume=Math.max(0,Math.min(100,user.volume));
   if(Array.isArray(user.links))cfg.links=[...new Set(user.links.filter(k=>typeof k==='string'&&Object.hasOwn(choices,k)))].slice(0,6);
  }catch{}
  return cfg;
 }
 let cfg=read(),box=null,route='',nativePaused=false,forced=false,voice=null,bus=null,lastTone=-Infinity;
 const $=s=>box?.isConnected?box.querySelector(s):null;
 const art=t=>t.spec?'assets/spec-art/'+t.id+'-'+t.spec+'.webp':'assets/capital.webp';
 const crest=t=>t.id==='atlas'?'assets/atlas.svg':'assets/creation/class-'+t.id+'.webp';
 const chosenSound=()=>byID(cfg.tone)||byID(cfg.theme);
 const quiet=()=>cfg.eco||!cfg.motion||mq.matches;
 function tell(s){const out=$('[data-as-status]');if(out)out.textContent=s}
 function soundNote(text){
  const node=$('[data-as-soundnote]');if(node)node.textContent=text;
 }
 function store(msg='Настройки сохранены в этом браузере.'){
  try{localStorage.setItem(storage,JSON.stringify(cfg));tell(msg)}catch{tell('Браузер ограничил хранилище. Изменения действуют до перезагрузки.')}
 }
 function silence(){
  if(!voice||!bus)return;
  try{bus.gain.cancelScheduledValues(voice.currentTime);bus.gain.setTargetAtTime(0,voice.currentTime,.008)}catch{}
 }
 async function play(sample=false,short=false){
  if(!sample&&(!cfg.sound||cfg.eco||document.hidden||performance.now()-lastTone<165))return;
  if(!cfg.volume){if(sample)soundNote('Громкость сигналов сейчас 0%. Подними ползунок.');return}
  lastTone=performance.now();
  const t=chosenSound(),level=cfg.volume/100;
  try{
   if(!voice||voice.state==='closed'){
    const Audio=window.AudioContext||window.webkitAudioContext;
    voice=new Audio({latencyHint:'interactive'});
   }
   if(voice.state!=='running')await voice.resume();
   if(document.hidden)return;
   silence();
   const out=voice.createGain(),now=voice.currentTime+.008;
   bus=out;out.gain.setValueAtTime((sample ? .115 : .064)*level,now);out.connect(voice.destination);
   const count=sample?3:short?1:2;
   let end=now;
   for(let j=0;j<count;j++){
    const freq=t.hz*Math.pow(2,t.steps[j]/12);
    const start=now+j*t.spacing*(sample?1:.64);
    const length=t.tail*(sample?1:.45);
    // Quiet overtone and independently damped fundamental. No audio files.
    for(const high of [false,true]){
     const osc=voice.createOscillator(),env=voice.createGain();
     const finalHz=freq*(high?2.002:1),decay=length*(high ? .57 : 1);
     osc.type=high?'sine':t.hz<240?'triangle':'sine';
     osc.frequency.setValueAtTime(finalHz*t.glide,start);
     osc.frequency.exponentialRampToValueAtTime(finalHz,start+Math.min(.075,decay*.28));
     const top=(high ? .17 : .78)/(1+.18*j);
     env.gain.setValueAtTime(.0001,start);
     env.gain.exponentialRampToValueAtTime(top,start+Math.min(.018,decay*.16));
     env.gain.exponentialRampToValueAtTime(.0001,start+decay);
     osc.connect(env);env.connect(out);
     osc.onended=()=>{osc.disconnect();env.disconnect()};
     osc.start(start);osc.stop(start+decay+.01);
     end=Math.max(start+decay+.015,end);
    }
   }
   setTimeout(()=>{out.disconnect();if(bus===out)bus=null},Math.ceil((end-now+.15)*1000));
   if(sample)soundNote('Пробный сигнал «'+t.cue+'» · '+cfg.volume+'%');
  }catch{if(sample)soundNote('Браузер не смог запустить Web Audio. Проверь разрешения на звук.')}
 }
 // Respect the original pause switch. The extra class is temporary and never written
 // to the soundtrack or native motion preferences.
 function motion(){
  const stop=quiet();
  if(stop&&!forced){nativePaused=document.body.classList.contains('pause');forced=true}
  else if(!stop&&forced){
   forced=false;
   try{const item=JSON.parse(localStorage.getItem('atlas-pause'));if(typeof item==='boolean')nativePaused=item}catch{}
   document.body.classList.toggle('pause',nativePaused);
  }
  if(stop&&!document.body.classList.contains('pause'))document.body.classList.add('pause');
  html.toggleAttribute('data-as-static',stop);
  html.toggleAttribute('data-as-eco',cfg.eco);
  html.toggleAttribute('data-as-contrast',cfg.high||contrast.matches);
 }
 const observer=new MutationObserver(()=>{if(forced&&!document.body.classList.contains('pause'))document.body.classList.add('pause')});
 observer.observe(document.body,{attributes:true,attributeFilter:['class']});
 function home(){
  const body=document.querySelector('#view #classes');
  if(!body)return;
  body.querySelector('[data-as-nav]')?.remove();
  if(!cfg.links.length&&cfg.home!=='catalog')return;
  const header=document.createElement('div');header.dataset.asNav='';
  if(cfg.home==='catalog'){
   const heading=document.createElement('h1');heading.textContent='Выбери свой класс';header.append(heading);
  }
  if(cfg.links.length){
   const links=document.createElement('nav');links.setAttribute('aria-label','Быстрые ссылки');
   for(const name of cfg.links){const a=document.createElement('a');a.href='#'+name;a.textContent=choices[name];links.append(a)}
   header.append(links);
  }
  body.prepend(header);
 }
 function apply(type){
  route=type||route;
  const t=byID(cfg.theme),active=t.id!=='atlas',custom=cfg.background!=='default';
  const skin=html.style;
  html.toggleAttribute('data-as-theme',active);
  if(active){skin.setProperty('--skin',t.ink);skin.setProperty('--as-shade',t.shade)}
  else{skin.removeProperty('--skin');skin.removeProperty('--as-shade')}
  html.dataset.asHome=cfg.home;
  html.toggleAttribute('data-as-newsless',!cfg.editorial);
  html.toggleAttribute('data-as-clean',!cfg.banner);
  const background=cfg.eco?'plain':cfg.background;
  html.toggleAttribute('data-as-backdrop',custom||cfg.eco);
  if(background==='default')skin.removeProperty('--as-art');
  else skin.setProperty('--as-art',background==='plain'?'none':'url("'+art(byID(background)||t)+'")');
  motion();
  if(route==='home')home();
  if(cfg.eco||!cfg.sound)silence();
 }
 function check(field,label,text){
  return '<label class="as-toggle"><span><strong>'+label+'</strong><small>'+text+'</small></span><input type="checkbox" role="switch" data-as-pref="'+field+'"'+(cfg[field]?' checked':'')+'></label>';
 }
 function select(field,label,values){
  const row=Object.entries(values).map(([v,title])=>'<option value="'+v+'"'+(cfg[field]===v?' selected':'')+'>'+title+'</option>').join('');
  return '<label class="as-select">'+label+'<select data-as-pref="'+field+'">'+row+'</select></label>';
 }
 function theme(t){
  return '<button type="button" class="as-tile" data-as-choice="'+t.id+'" aria-pressed="'+(cfg.theme===t.id)+'" style="--as-ink:'+t.ink+';--as-hue:'+t.shade+'"><img alt="" src="'+crest(t)+'" width="50" height="50"><b>'+t.name+'</b><i aria-hidden="true">✓</i></button>';
 }
 function render(){
  return '<section class="de localized-explicit" id="as-style">'+AtlasDesk.head('Все разделы','Оформление','Выбери цвет класса, фон кабинета и звук интерфейса.')+
   '<div class="wrap de-body"><div class="as-banner"><p data-as-status role="status">Изменения применяются сразу и сохраняются в этом браузере.</p><button class="de-btn" type="button" data-as-reset>Сбросить оформление</button></div>'+
   '<section class="as-main"><div class="as-head"><h2>Тема класса</h2><a href="#plan">Мой герой ↗</a></div>'+
   '<div class="as-themes" role="group" aria-label="Цвет интерфейса">'+themes.map(theme).join('')+'</div>'+
   '<div class="as-preview" data-as-preview><div><span class="as-eye">Фон кабинета</span><strong data-as-name></strong><p data-as-caption></p></div>'+
   '<div class="as-adjust">'+select('background','Иллюстрация в разделах кабинета',sources)+'<span data-as-backnote></span></div></div></section>'+
   '<div class="as-columns"><section><h2>Звуки</h2>'+
   check('sound','Сигналы интерфейса','При открытии разделов, смене класса и вкладки гайда.')+
   select('tone','Звучание',sounds)+
   '<label class="as-volume"><span>Громкость сигналов <output id="as-out" for="as-gain">'+cfg.volume+'%</output></span><input type="range" min="0" max="100" step="1" value="'+cfg.volume+'" data-as-pref="volume" id="as-gain"></label>'+
   '<div class="de-row"><button type="button" class="de-main" data-as-play>Прослушать</button><button type="button" class="de-btn" data-as-stop>Остановить</button></div>'+
   '<small data-as-soundnote role="status"></small><small>Пробный сигнал играет по нажатию. Музыка настраивается отдельно через динамик в шапке.</small></section>'+
   '<section><h2>Экран и эффекты</h2>'+check('motion','Анимация','Движение иллюстраций и переходы между страницами.')+
   check('high','Высокий контраст','Яркий текст, контуры кнопок и заметный фокус клавиатуры.')+
   check('eco','Экономный режим','Отключает движение, размытие, фон кабинета и автоматические сигналы. Музыка остаётся под твоим управлением.')+
   '<small data-as-access></small></section></div>'+
   '<section class="as-home"><div class="as-head"><h2>Главная страница</h2><a href="#home">Открыть главную ↗</a></div>'+
   '<div class="as-columns"><div>'+select('home','Первый экран',homes)+check('banner','Начало пути','Баннер под каталогом классов.')+
    check('editorial','Что внутри гайдов','Обзор возможностей сервиса под каталогом.')+
   '</div><div><h3>Быстрые ссылки <span data-as-count></span></h3><p>До шести разделов над каталогом. Порядок задаётся нажатием.</p>'+
   '<div class="as-pins" role="group" aria-label="Быстрые ссылки">'+Object.entries(choices).map(([key,title])=>'<button type="button" data-as-pin="'+key+'" aria-pressed="'+cfg.links.includes(key)+'"><i></i>'+title+'</button>').join('')+'</div></div></div></section>'+
   '</div></section>';
 }
 function refresh(){
  if(!box?.isConnected)return;
  const t=byID(cfg.theme),audio=chosenSound();
  for(const node of box.querySelectorAll('[data-as-choice]'))node.setAttribute('aria-pressed',String(node.dataset.asChoice===cfg.theme));
  for(const node of box.querySelectorAll('[data-as-pin]')){
   const i=cfg.links.indexOf(node.dataset.asPin);
   node.setAttribute('aria-pressed',String(i!==-1));
   node.querySelector('i').textContent=i===-1?'+':String(i+1);
   node.disabled=i===-1&&cfg.links.length>=6;
  }
  $('[data-as-name]').textContent=t.name;
  $('[data-as-caption]').textContent='Сигнал «'+audio.cue+'» · '+(cfg.sound&&!cfg.eco&&cfg.volume?cfg.volume+'%':'выключен');
  $('[data-as-count]').textContent=cfg.links.length+' / 6';
  $('[data-as-preview]').style.setProperty('--as-preview',cfg.eco||cfg.background==='plain'?'none':'url("'+art(byID(cfg.background)||t)+'")');
  $('[data-as-backnote]').textContent=cfg.eco?'Фон скрыт до выхода из экономного режима.':cfg.background==='default'?'В каждом разделе останется собственная обложка.':'Фон появится в кабинете и связанных разделах.';
  $('[data-as-pref=motion]').checked=!quiet();
  $('[data-as-pref=high]').checked=cfg.high||contrast.matches;
  $('[data-as-pref=sound]').checked=cfg.sound&&!cfg.eco;
  $('[data-as-pref=background]').disabled=cfg.eco;
  $('[data-as-pref=motion]').disabled=cfg.eco||mq.matches;
  $('[data-as-pref=high]').disabled=contrast.matches;
  $('[data-as-pref=sound]').disabled=cfg.eco;
  $('[data-as-soundnote]').textContent=cfg.eco?'Сигналы меню приостановлены экономным режимом.':'Звук «'+audio.cue+'» синтезируется в браузере.';
  const reasons=[];
  if(mq.matches)reasons.push('Движение отключено системной настройкой.');
  else if(cfg.eco)reasons.push('Экономный режим действует до отключения.');
  else if(cfg.motion&&document.body.classList.contains('pause'))reasons.push('Анимация на паузе. Её можно запустить кнопкой в шапке.');
  if(contrast.matches)reasons.push('Повышенный контраст задан системой.');
  $('[data-as-access]').textContent=reasons.join(' ');
  $('#as-out').textContent=cfg.volume+'%';$('#as-gain').setAttribute('aria-valuetext',cfg.volume+'%');
 }
 function input(e){
  const field=e.target.dataset.asPref;
  if(!field||!Object.hasOwn(cfg,field))return;
  if(field!=='volume'&&e.type!=='change')return;
  const value=e.target.type==='checkbox'?e.target.checked:e.target.value;
  if(field==='volume'){cfg.volume=Math.min(100,Math.max(0,Number(value)||0));if(!cfg.volume)silence()}
  else if(e.target.type==='checkbox')cfg[field]=value;
  else if(Object.hasOwn(({background:sources,tone:sounds,home:homes})[field]||{},value))cfg[field]=value;
  if(field!=='volume')apply('style');
  refresh();store();
 }
 function click(e){
  const node=e.target.closest('button');
  if(!node||!box.contains(node))return;
  const d=node.dataset;
  if(d.asChoice&&byID(d.asChoice)){cfg.theme=d.asChoice;apply('style');refresh();store('Тема «'+byID(cfg.theme).name+'» сохранена.');if(e.isTrusted)play();return}
  if(d.asPin&&Object.hasOwn(choices,d.asPin)){
   if(cfg.links.includes(d.asPin))cfg.links=cfg.links.filter(k=>k!==d.asPin);
   else if(cfg.links.length<6)cfg.links.push(d.asPin);
   refresh();store();return;
  }
  if('asPlay' in d){play(true);return}
  if('asStop' in d){silence();soundNote('Пробный сигнал остановлен.');return}
  if('asReset' in d){
   if(!window.confirm('Вернуть стандартное оформление, сигналы и главную страницу? Остальные данные останутся.'))return;
   cfg=defaults();apply('style');
   for(const el of box.querySelectorAll('[data-as-pref]')){
    const v=cfg[el.dataset.asPref];
    if(el.type==='checkbox')el.checked=v;else el.value=v;
   }
   refresh();store('Стандартное оформление восстановлено.');
  }
 }
 function updateSystem(){apply(route);refresh()}
 function mount(){
  box=document.getElementById('as-style');if(!box)return;
  apply('style');refresh();
  box.addEventListener('change',input);box.addEventListener('input',input);box.addEventListener('click',click);
 }
 function destroy(){
  box?.removeEventListener('change',input);box?.removeEventListener('input',input);box?.removeEventListener('click',click);box=null;
 }
 document.addEventListener('click',e=>{
  if(!e.isTrusted||!cfg.sound||cfg.eco||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const node=e.target.closest('a[href^="#"],button[data-cx-tab],button[data-de-mode],button[data-filter]');
  if(node&&!node.closest('.au-player'))play(false,node.tagName==='BUTTON');
 },true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
 for(const query of [mq,contrast])query.addEventListener?.('change',updateSystem);
 return Object.freeze({render,mount,destroy,apply});
})();
