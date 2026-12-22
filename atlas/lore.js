/* Atlas • Illustrated guide to Azeroth. Land outlines are schematic. */
(()=>{
 'use strict';
 const groups={world:'Карта мира',heroes:'Герои',races:'Расы',classes:'Классы',weapons:'Оружие',timeline:'Хронология'};
 const sub={world:'Выбери землю на схеме или в списке. Расстояния и очертания условны.',heroes:'Откуда пришли герои, какие решения приняли и с кем связаны их истории.',races:'Родные земли, традиции и судьбы всех игровых народов.',classes:'Школы, ордена и учителя тринадцати классов Азерота.',weapons:'Легендарные предметы, сюжетные реликвии и артефакты Legion. Категория указана у каждого оружия.',timeline:'Первые войны, основная игра и дополнения в порядке выхода. Годы относятся к изданиям игр.'};
 const esc=t=>String(t??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
 const key='atlas.lore.18a';
 const base='assets/creation/';
 const btn=(act,label,attr='')=>`<button type="button" data-lr="${act}" ${attr}>${label}</button>`;
 const ext=(url,txt)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${txt} ↗</a>`;
 const clean=t=>String(t).toLowerCase().replace(/ё/g,'е').replace(/[\s'’ʼ-]/g,'');
 const ready=()=>typeof SpeechSynthesisUtterance!=='undefined'&&'speechSynthesis' in window;
 const lands={
  kalimdor:[168,242,'M92 88L158 98 181 79 207 94 225 130 210 156 238 162 231 204 203 207 227 260 219 301 230 328 215 354 221 389 193 420 146 404 136 383 99 367 89 331 107 300 88 284 96 263 72 234 68 191 92 174 60 150 69 121 102 126Z M42 113l20 -26 23 10 -12 23Z M248 221l15 -5 5 18 -10 3Z'],
  'eastern-kingdoms':[829,301,'M824 132L849 121 881 144 858 171 882 201 867 226 874 251 842 267 856 293 837 302 858 333 848 367 867 391 847 413 814 423 791 470 760 449 773 397 741 378 753 354 736 335 763 315 794 321 808 295 795 264 742 243 738 214 723 197 748 170 791 183 812 166Z M879 247l19 11 -9 24 -14 -7Z'],
  northrend:[455,91,'M303 113L323 79 355 78 394 40 410 55 451 31 492 44 518 35 538 65 583 92 574 126 547 125 518 144 483 134 452 145 427 135 407 162 387 143 359 154 330 138 311 148Z M549 56l10 -12 17 20 -14 10Z'],
  pandaria:[476,489,'M347 491L362 453 394 445 407 420 451 431 480 415 525 432 562 431 587 462 565 479 587 505 547 511 520 545 483 536 455 556 428 534 400 539Z M560 536l25 -3 -12 16Z'],
  'broken-isles':[564,215,'M517 182L562 159 585 172 589 199 605 217 601 241 565 234 545 260 514 245 526 222 505 207Z M602 254l22 -15 12 10 -13 16Z'],
  zandalar:[368,348,'M308 345L314 318 336 295 376 303 399 291 424 328 408 370 372 392 353 374 317 377Z M427 355l13 -12 3 19 -15 10Z'],
  'kul-tiras':[670,309,'M617 321L641 275 670 286 703 271 717 294 702 313 698 342 667 338 658 354 631 341Z M718 312l16 -4 -6 15Z'],
  'dragon-isles':[700,87,'M631 78L645 60 675 53 703 27 719 40 747 41 751 67 781 73 765 100 732 111 711 134 683 121 659 132 651 108Z M771 33l20 -9 13 17 -18 13Z'],
  'khaz-algar':[267,442,'M242 420L273 403 300 419 311 448 279 474 235 459 225 441Z M227 475l10 -8 13 11 -7 18Z'],
  maelstrom:[421,234,'']
 };
 let data,promise,root,events,state,settings,uid=0,sound=null,version=0,local=true,index;
 const get=q=>root?.querySelector(q);
 const many=q=>[...(root?.querySelectorAll(q)||[])];
 function store(){
  try{localStorage.setItem(key,JSON.stringify(settings))}
  catch{local=false;const el=get('.lr-local');if(el)el.textContent='Изменения доступны только до перезагрузки.'}
 }
 function render(){return '<section id="lorePage" class="de"><div class="wrap"><p role="status">Открываем энциклопедию…</p></div></section>'}
 function destroy(){
  uid++;events?.abort();stop();root=null;state=null
 }
 async function mount(path=''){
  destroy();root=document.getElementById('lorePage');if(!root)return;
  const token=uid;
  if(!data)try{
   promise??=fetch('assets/lore/library.json?v=18.1').then(r=>{if(!r.ok)throw Error();return r.json()});
   data=await promise;index=Object.keys(data)
  }catch{
   promise=null;if(token!==uid)return;
   root.innerHTML='<div class="wrap"><p>Не удалось загрузить статьи.</p>'+btn('retry','Повторить')+'</div>';
   get('button').onclick=()=>mount(path);return
  }
  if(token!==uid||!root?.isConnected)return;
  try{settings??=JSON.parse(localStorage.getItem(key))||{}}catch{local=false}
  if(!settings||typeof settings!=='object')settings={};
  if(!Array.isArray(settings.favs))settings.favs=[];
  if(!Array.isArray(settings.read))settings.read=[];
  if(![.85,1,1.2].includes(settings.rate))settings.rate=1;
  let [group,slug]=String(path).split('/');
  if(!Object.hasOwn(groups,group))group='world';
  if(!Object.hasOwn(data,slug)||data[slug].group!==group)slug=index.find(k=>data[k].group===group);
  state={group,slug,show:false,query:'',scope:'',filter:'',paused:false};
  events=new AbortController();
  const on=(t,k,f)=>t.addEventListener(k,f,{signal:events.signal});
  on(root,'click',click);on(root,'input',input);on(root,'change',change);
  on(root,'keydown',e=>{if(e.key==='Escape'&&get('.lr-find')===e.target){e.target.value='';input(e)}});
  on(window,'pagehide',stop);
  draw()
 }
 function href(k){return '#lore/'+data[k].group+'/'+k}
 function jump(k,txt,cl=''){
  return `<a class="${cl}" href="${href(k)}" data-lr-link="${k}" ${k===state.slug?'aria-current="page"':''}>${txt||esc(data[k].title)}</a>`
 }
 function select(k,scroll=false){
  stop();
  const p=state.group;
  state.slug=k;state.group=data[k].group;state.show=false;
  try{history.replaceState(history.state,'',href(k))}catch{}
  if(p!==state.group||state.query||state.scope){
   state.query='';state.scope='';state.filter='';draw()
  }else{
   article();directory();
   if(p==='world')get('.lr-world').innerHTML=map()
  }
  if(scroll){
   const el=get('.lr-article');
   if(el.getBoundingClientRect().top<60||el.getBoundingClientRect().top>innerHeight*.45)el.scrollIntoView({block:'start',behavior:'instant'});
   el.focus({preventScroll:true})
  }
 }
 function groupKeys(){return index.filter(k=>data[k].group===state.group)}
 function draw(){
  const {group}=state;
  root.innerHTML=`<div class="wrap lr-wrap">
   <div class="lr-header"><div><div class="lr-kicker">Азерот · История и география</div><h1>Энциклопедия</h1></div>
    <div><label class="lr-toggle"><input data-setting="spoiler" type="checkbox" ${!settings.spoilers?'checked':''}> Без спойлеров</label>
    <div class="lr-count"></div></div></div>
   <nav class="lr-tabs" aria-label="Разделы энциклопедии">${Object.entries(groups).map(([v,t])=>`<a href="#lore/${v}" ${v===group?'aria-current="page"':''}>${t}</a>`).join('')}<a href="#beginner/dictionary">Словарь ↗</a></nav>
   <div class="lr-bar"><input class="lr-find" type="search" aria-label="Поиск по энциклопедии" placeholder="Поиск по 104 статьям" maxlength="80">
   ${btn('favs','Закладки','aria-pressed="false"')}${btn('read','Прочитано','aria-pressed="false"')}</div>
   <div class="lr-results" hidden></div>
   <p class="lr-sub">${sub[group]}</p>
   <div class="lr-grid ${group==='world'?'lr-atlas':''}">
    ${group==='world'?'<div class="lr-world">'+map()+'</div>':''}
    <div class="lr-directory"></div>
    <article tabindex="-1" class="lr-article"></article>
   </div>
   <div class="lr-foot"><span class="lr-local">${local?'Закладки, режим чтения и отметки сохраняются в этом браузере.':'Изменения доступны только до перезагрузки.'}</span>
   <span>${ext('https://worldofwarcraft.blizzard.com/en-us/news/24264003','История дополнений')} · ${ext('https://warcraft.wiki.gg/wiki/Expansion','Даты и порядок')}</span></div>
   </div>`;
  article();directory()
 }
 function directory(){
  const {group,slug}=state;
  const ids=groupKeys();
  get('.lr-count').textContent=settings.read.length+' / '+index.length+' прочитано';
  const options=ids.map(k=>`<option value="${k}" ${k===slug?'selected':''}>${esc(data[k].title)}</option>`).join('');
  const item=k=>{
   const d=data[k];
   const num=group==='timeline'?d.tag.split(' · ')[0]:'';
   return jump(k,`${d.art?`<img src="${base+d.art}.webp" width="38" height="42" alt="" loading="lazy">`:''}<span>${num?`<small>${num}</small>`:''}${esc(d.title)}</span><i>${settings.favs.includes(k)?'★':''}${settings.read.includes(k)?' ✓':''}</i>`,'lr-row')
  };
  get('.lr-directory').innerHTML=`<label class="lr-mobile">${groups[group]} · ${ids.length}<select data-setting="pick">${options}</select></label>
   <div class="lr-list">${group==='world'?`<div class="lr-kicker">Другие миры и глубины</div><div class="lr-extras">${ids.filter(k=>!lands[k]).map(item).join('')}</div>`:`<div class="lr-kicker">${groups[group]} · ${ids.length}</div>${ids.map(item).join('')}`}</div>`;
  const track=get('.lr-list'),el=track.querySelector('[aria-current]');
  if(el)track.scrollTop=Math.max(0,el.getBoundingClientRect().top-track.getBoundingClientRect().top-track.clientHeight*.42)
 }
 const showExtra=()=>settings.spoilers||state.show;
 function article(){
  const {slug,group}=state,d=data[slug],ids=groupKeys(),i=ids.indexOf(slug),fav=settings.favs.includes(slug),done=settings.read.includes(slug);
  const primary=d.url.includes('blizzard.com')?'World of Warcraft':'Warcraft Wiki';
  const voice=ready();
  const speed=[[.85,'0,85×'],[1,'1×'],[1.2,'1,2×']].map(([n,t])=>`<option value="${n}" ${settings.rate===n?'selected':''}>${t}</option>`).join('');
  get('.lr-article').innerHTML=`<div class="lr-title">${d.art?`<img src="${base+d.art}.webp" width="96" height="112" alt="">`:''}
   <div><div class="lr-kicker">${groups[group]} · ${String(i+1).padStart(2,'0')} / ${ids.length}</div>
   <h2>${esc(d.title)}</h2><p>${esc(d.tag)}${d.badge?' · '+esc(d.badge):''}</p></div></div>
   <div class="lr-audio">${voice?`${btn('say','▷ Слушать')}${btn('stop','Стоп','hidden')}<select data-setting="rate" aria-label="Скорость чтения">${speed}</select>`:'<span>В этом браузере чтение вслух недоступно.</span>'}
    ${btn('fav',fav?'★ В закладках':'☆ В закладки',`aria-pressed="${fav}"`)}
   </div>
   <p class="lr-status" role="status"></p>
   <div class="lr-story"><p>${esc(d.text)}</p>
    ${showExtra()?`<p>${esc(d.extra)}</p>`:''}</div>
   ${settings.spoilers?'':btn('reveal',state.show?'Скрыть продолжение':'Показать продолжение · спойлеры',`aria-expanded="${!!state.show}" class="lr-reveal"`)}
   ${d.specs?`<p class="lr-spec">${esc(d.specs)}</p>`:''}
   <div class="lr-kicker">По теме</div><div class="lr-rel">${d.rel.map(k=>jump(k)).join('')}</div>
   <div class="lr-links">${d.action?`<a href="${d.action[1]}">${d.action[0]} →</a>`:''}${ext(d.url,primary)}${d.blizz?ext(d.blizz,'Blizzard'):''}</div>
   <div class="lr-step">${i?jump(ids[i-1],'← Назад'):'<span></span>'}${btn('done',done?'✓ Прочитано':'Отметить прочитанным',`aria-pressed="${done}"`)}${i+1<ids.length?jump(ids[i+1],'Далее →'):'<span></span>'}</div>
   <p class="lr-subscript">${settings.spoilers?'Открыты сюжетные продолжения.':'Без спойлеров скрывает развязку этой статьи. Вводные к поздним эпохам и внешние материалы могут раскрывать ранние события.'}</p>`
 }
 function map(){
  const active=state.slug;
  const line=Object.values(lands).map(t=>t[2]).join(' ');
  return `<div class="lr-map"><svg viewBox="0 0 960 592" role="group" aria-label="Азерот. Выберите регион">
  <defs>
   <radialGradient id="lrSea"><stop stop-color="#21464d"/><stop offset="1" stop-color="#0e202e"/></radialGradient>
   <linearGradient id="lrGround" x1="0%" y1="0%" x2="95%" y2="85%"><stop stop-color="#637b66"/><stop offset=".58" stop-color="#354c42"/><stop offset="1" stop-color="#716345"/></linearGradient>
   <pattern id="lrLines" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" stroke="#adcec9" stroke-opacity=".14" fill="none"/></pattern>
   <pattern id="lrMtn" width="44" height="49" patternUnits="userSpaceOnUse"><path d="M3 16L11 7 19 16M14 16L22 4 32 16M27 37L33 29 39 37" stroke="#dcc394" stroke-width="1.4" fill="none" opacity=".21"/></pattern>
  </defs>
  <rect width="960" height="592" fill="url(#lrSea)"/><rect width="960" height="592" fill="url(#lrLines)"/>
  <g stroke="#86c0c5" fill="none" opacity=".13" stroke-linejoin="round"><path d="${line}" stroke-width="25"/><path d="${line}" stroke-width="11"/></g>
  <g fill="#e1c798" transform="translate(883 510)" opacity=".8"><circle r="37" fill="none" stroke="#d7c6a4" stroke-width="2"/><path d="M0 -46L10 -10L39 0L10 9L0 44L-10 9L-39 0L-10 -10Z"/><path fill="#18313a" d="M0 -36L3 -4L28 0L3 3L0 34L-3 3L-28 0L-3 -4Z"/><text y="-52" text-anchor="middle" font-size="17">С</text></g>
  <text x="598" y="389" text-anchor="middle" font-size="18" fill="#abcfcc" letter-spacing="3" font-family="Lora,serif" font-style="italic">Великое море</text>
  ${Object.entries(lands).map(([k,[x,y,path]])=>{
   const hot=active===k;
   return `<a href="${href(k)}" data-lr-link="${k}" aria-label="${esc(data[k].title)}" ${hot?'aria-current="page"':''}><title>${esc(data[k].title)}</title>
   ${path?`<path class="lr-coast" d="${path}" fill="${hot?'#98733f':'url(#lrGround)'}" stroke="${hot?'#ffe4a3':'#bcb58b'}" stroke-width="${hot?4:2}" stroke-linejoin="round"/><path d="${path}" fill="url(#lrMtn)"/>`:`<g transform="translate(${x} ${y})" fill="none" stroke="#5fb8c8" stroke-width="4">${[0,90,180,270].map(a=>`<path d="M-52 -7C-40 -58 12 -52 16 -18Q16 0 0 0" transform="rotate(${a})"/>`).join('')}</g>`}
   </a>`
  }).join('')}
  ${Object.entries(lands).map(([k,[x,y]])=>{
   const hot=active===k,name=data[k].title;
   return `<a href="${href(k)}" data-lr-link="${k}" tabindex="-1" aria-hidden="true"><g transform="translate(${x} ${y})">
    <circle r="16" stroke="${hot?'#ffe8b8':'#ddc69b'}" stroke-width="2" fill="#13212a"/><path d="M0 -10L8 0L0 10L-8 0Z" fill="${hot?'#ffcd68':'#addfce'}"/>
    <text text-anchor="middle" y="39" font-size="${name.length>17?17:19}" font-family="Lora,serif" font-weight="600" fill="${hot?'#ffdc8a':'#fff3cf'}" style="paint-order:stroke;stroke:#0b1c22;stroke-width:6;stroke-linejoin:round">${esc(name)}</text>
    </g></a>`
  }).join('')}
  <rect x="10" y="10" width="940" height="572" stroke="#bda16e" stroke-opacity=".55" fill="none" pointer-events="none"/>
  </svg></div>
  <div class="lr-landtabs">${Object.keys(lands).map(k=>jump(k)).join('')}</div>`
 }
 function results(){
  const box=get('.lr-results'),q=clean(state.query);
  many('.lr-bar button').forEach(el=>el.setAttribute('aria-pressed',state.scope===el.dataset.lr?'true':'false'));
  box.hidden=!q&&!state.scope;if(box.hidden){box.innerHTML='';return}
  const keys=index.filter(k=>{
   const d=data[k];
   if(state.scope&&!settings[state.scope].includes(k))return false;
   return clean([d.title,d.tag,d.badge,d.text,d.specs,settings.spoilers?d.extra:'',k].join(' ')).includes(q)
  });
  box.innerHTML=`<div class="lr-header"><strong>${keys.length?'Найдено · '+keys.length:'Здесь пока нет статей'}</strong>${btn('reset','Сбросить')}</div>
   <div class="lr-hits">${keys.map(k=>jump(k,`<small>${groups[data[k].group]}</small>${esc(data[k].title)}`)).join('')}</div>`
 }
 function input(e){
  if(e.target.matches('.lr-find')){state.query=e.target.value;results()}
 }
 function change(e){
  const el=e.target;
  if(el.dataset.setting==='spoiler'){
   stop();settings.spoilers=!el.checked;state.show=false;store();article();results()
  }
  if(el.dataset.setting==='pick')select(el.value,true);
  if(el.dataset.setting==='rate'){
   const playing=!!sound;stop();settings.rate=+el.value;store();if(playing)say()
  }
 }
 function click(e){
  const a=e.target.closest('[data-lr-link]');
  if(a&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&!e.altKey){
   e.preventDefault();select(a.dataset.lrLink,!a.closest('.lr-map,.lr-landtabs,.lr-extras')||innerWidth<960);return
  }
  const b=e.target.closest('[data-lr]');if(!b)return;
  const cmd=b.dataset.lr;
  if(cmd==='fav'||cmd==='done'){
   const list=cmd==='fav'?'favs':'read',k=state.slug;
   if(settings[list].includes(k))settings[list]=settings[list].filter(v=>v!==k);else settings[list].push(k);
   store();directory();results();
   const on=settings[list].includes(k);
   b.setAttribute('aria-pressed',String(on));
   b.textContent=cmd==='fav'?(on?'★ В закладках':'☆ В закладки'):(on?'✓ Прочитано':'Отметить прочитанным');
  }
  if(cmd==='read'||cmd==='favs'){state.scope=state.scope===cmd?'':cmd;results()}
  if(cmd==='reset'){state.scope='';get('.lr-find').value=state.query='';results()}
  if(cmd==='reveal'){stop();state.show=!state.show;article();get('[data-lr="reveal"]')?.focus({preventScroll:true})}
  if(cmd==='say')say();
  if(cmd==='stop')stop();
 }
 function playerUI(msg=''){
  const b=get('[data-lr="say"]');if(!b)return;
  b.textContent=sound?(state.paused?'Продолжить':'Пауза'):'▷ Слушать';
  get('[data-lr="stop"]').hidden=!sound;
  get('.lr-status').textContent=msg
 }
 function stop(){
  version++;
  if(sound&&ready()){
   const paused=state?.paused;sound=null;
   try{window.speechSynthesis.cancel();if(paused)window.speechSynthesis.resume()}catch{}
  }
  if(state)state.paused=false;
  playerUI()
 }
 function say(){
  if(!ready()){playerUI('Синтез речи недоступен.');return}
  const api=window.speechSynthesis;
  if(sound){
   if(state.paused)api.resume();else api.pause();state.paused=!state.paused;playerUI();return
  }
  const d=data[state.slug],ticket=++version;
  const chunks=[d.title+'.',d.tag+'.',d.text,...(showExtra()?[d.extra]:[])].flatMap(a=>a.split(/(?<=[.!?])\s+/));
  const next=()=>{
   if(ticket!==version||!state)return;
   if(!chunks.length){sound=null;playerUI('Чтение завершено.');return}
   const item=new SpeechSynthesisUtterance(chunks.shift());sound=item;item.lang='ru-RU';item.rate=settings.rate;
   const voice=api.getVoices().find(v=>/^ru/i.test(v.lang)&&v.localService)||api.getVoices().find(v=>/^ru/i.test(v.lang));
   if(voice)item.voice=voice;
   item.onend=()=>{if(ticket===version&&sound===item)next()};
   item.onerror=()=>{if(ticket===version&&sound===item){sound=null;playerUI('Не удалось озвучить текст. Проверь русский голос в настройках устройства.')}};
   playerUI();api.speak(item)
  };
  try{next()}catch{sound=null;playerUI('Голос недоступен на этом устройстве.')}
 }
 window.AtlasLore=Object.freeze({render,mount,destroy});
})();
