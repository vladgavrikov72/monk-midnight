/* Atlas • Illustrated guide to Azeroth. Midnight world map. */
(()=>{
 'use strict';
 const groups={world:'Карта мира',heroes:'Герои',races:'Расы',classes:'Классы',weapons:'Оружие',timeline:'Хронология'};
 const sub={world:'Выбери регион на игровой карте Азерота или в списке под ней.',heroes:'Откуда пришли герои, какие решения приняли и с кем связаны их истории.',races:'Родные земли, традиции и судьбы всех игровых народов.',classes:'Школы, ордена и учителя тринадцати классов Азерота.',weapons:'Легендарные предметы, сюжетные реликвии и артефакты Legion. Категория указана у каждого оружия.',timeline:'Первые войны, основная игра и дополнения в порядке выхода. Годы относятся к изданиям игр.'};
 const esc=t=>String(t??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
 const key='atlas.lore.18a';
 const btn=(act,label,attr='')=>`<button type="button" data-lr="${act}" ${attr}>${label}</button>`;
 const ext=(url,txt)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${txt} ↗</a>`;
 const clean=t=>String(t).toLowerCase().replace(/ё/g,'е').replace(/[\s'’ʼ-]/g,'');
 const lands={
 kalimdor:[237,445,225,1],'eastern-kingdoms':[1120,550,266,2],northrend:[635,120,255,1],pandaria:[618,692,232,1],
 'broken-isles':[717,294,194,2],zandalar:[719,544,226,1],'kul-tiras':[916,365,160,2],
 'dragon-isles':[1075,147,203,2],'khaz-algar':[345,768,210,2],maelstrom:[574,465,170,1]
 };
 let data,promise,root,events,state,settings,uid=0,local=true,index;
 const get=q=>root?.querySelector(q);
 const many=q=>[...(root?.querySelectorAll(q)||[])];
 function store(){
  try{localStorage.setItem(key,JSON.stringify(settings))}
  catch{local=false;const el=get('.lr-local');if(el)el.textContent='Изменения доступны только до перезагрузки.'}
 }
 function render(){return '<section id="lorePage" class="de"><div class="wrap"><p role="status">Открываем энциклопедию…</p></div></section>'}
 function destroy(){
  uid++;events?.abort();root=null;state=null
 }
 async function mount(path=''){
  destroy();root=document.getElementById('lorePage');if(!root)return;
  const token=uid;
  if(!data)try{
   promise??=fetch('assets/lore/library.json?v=20.4').then(r=>{if(!r.ok)throw Error();return r.json()});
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
  let [group,slug]=String(path).split('/');
  if(group==='story')return window.AtlasStory(root,data,slug);if(!Object.hasOwn(groups,group))group='world';
  if(!Object.hasOwn(data,slug)||data[slug].group!==group)slug=index.find(k=>data[k].group===group);
  state={group,slug,show:false,query:'',scope:'',filter:''};
  events=new AbortController();
  const on=(t,k,f)=>t.addEventListener(k,f,{signal:events.signal});
  on(root,'click',click);on(root,'input',input);on(root,'change',change);
  on(root,'keydown',e=>{if(e.key==='Escape'&&get('.lr-find')===e.target){e.target.value='';input(e)}});
  draw()
 }
 function href(k){return '#lore/'+data[k].group+'/'+k}
 function jump(k,txt,cl=''){
  return `<a class="${cl}" href="${href(k)}" data-lr-link="${k}" ${k===state.slug?'aria-current="page"':''}>${txt||esc(data[k].title)}</a>`
 }
 function select(k,scroll=false){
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
   <nav class="lr-tabs" aria-label="Разделы энциклопедии"><a href="#lore/story">История Азерота</a>${Object.entries(groups).map(([v,t])=>`<a href="#lore/${v}" ${v===group?'aria-current="page"':''}>${t}</a>`).join('')}<a href="#beginner/dictionary">Словарь ↗</a></nav>
   <div class="lr-bar"><input class="lr-find" type="search" aria-label="Поиск по энциклопедии" placeholder="Поиск по 104 статьям" maxlength="80">
   ${btn('favs','Закладки','aria-pressed="false"')}${btn('read','Прочитано','aria-pressed="false"')}</div>
   <div class="lr-results" hidden></div>
   <p class="lr-sub">${sub[group]}</p>
   <div class="lr-grid ${group==='world'?'lr-atlas':''}">
    ${group==='world'?'<div class="lr-world">'+map()+'</div>':''}
    <div class="lr-directory"></div>
    <article tabindex="-1" class="lr-article"></article>
   </div>
   <div class="lr-foot"><span class="lr-local">${local?'Закладки, настройки спойлеров и отметки о прочтении сохраняются в этом браузере.':'Изменения доступны только до перезагрузки.'}</span>
   <span>${ext('https://worldofwarcraft.blizzard.com/en-us/news/24264003','История дополнений')} · ${ext('https://warcraft.wiki.gg/wiki/Expansion','Даты и порядок')}</span></div>
   </div>`;
  article();directory()
 }
 function illustration(d,thumb=false){
  const kind=d.compact?'icon':d.group;
  const crop=d.image.endsWith('frostmourne.webp')?' lr-sword':'';
  return `<span class="lr-art lr-art-${kind}${crop}${thumb?' lr-thumb':''}"><img src="${esc(d.image)}" alt="${thumb?'':esc(d.title)}" loading="${thumb?'lazy':'eager'}" decoding="async"></span>`
 }
 function directory(){
  const {group,slug}=state;
  const ids=groupKeys();
  get('.lr-count').textContent=settings.read.length+' / '+index.length+' прочитано';
  const options=ids.map(k=>`<option value="${k}" ${k===slug?'selected':''}>${esc(data[k].title)}</option>`).join('');
  const item=k=>{
   const d=data[k];
   const num=group==='timeline'?d.tag.split(' · ')[0]:'';
   return jump(k,`${illustration(d,true)}<span>${num?`<small>${num}</small>`:''}${esc(d.title)}</span><i>${settings.favs.includes(k)?'★':''}${settings.read.includes(k)?' ✓':''}</i>`,'lr-row')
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
  get('.lr-article').innerHTML=`<div class="lr-title">${illustration(d)}
   <div><div class="lr-kicker">${groups[group]} · ${String(i+1).padStart(2,'0')} / ${ids.length}</div>
   <h2>${esc(d.title)}</h2><p>${esc(d.tag)}${d.badge?' · '+esc(d.badge):''}</p></div></div>
   <div class="lr-tools">
    ${d.imageSource?ext(d.imageSource,'Иллюстрация · '+esc(d.credit)):''}
    ${btn('fav',fav?'★ В закладках':'☆ В закладки',`aria-pressed="${fav}"`)}
   </div>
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
  return `<div class="lr-map"><svg viewBox="0 0 1280 853" role="group" aria-label="Игровая карта Азерота">
  <image href="assets/lore/azeroth.jpg" width="1280" height="853"/>
  ${Object.entries(lands).map(([k,[x,y,w,lines]])=>{
   const name=esc(data[k].title),words=lines===2?name.split(' '):[name],height=lines===2?85:53;
   return `<a href="${href(k)}" data-lr-link="${k}" aria-label="${name}" ${k===state.slug?'aria-current="page"':''}>
   <g transform="translate(${x} ${y})"><rect x="${-w/2}" y="${-height/2}" width="${w}" height="${height}" rx="14" fill="#17232b" fill-opacity=".95" stroke="#e1bf80" stroke-width="2"/>
   ${words.map((word,i)=>`<text fill="#fff1cd" text-anchor="middle" y="${9+32*(i-(words.length-1)/2)}" font-family="Lora,serif" font-weight="700" font-size="${Math.min(26,(w-12)/(word.length*.67))}">${word}</text>`).join('')}</g></a>`
  }).join('')}</svg></div>
  <div class="lr-landtabs">${Object.keys(lands).map(k=>jump(k)).join('')}</div>
  <div class="lr-subscript">© Blizzard Entertainment · Midnight · ${ext('https://warcraft.wiki.gg/wiki/File:WorldMap-World.jpg','Источник карты')} · ${ext('assets/lore/azeroth.jpg','Оригинал')}</div>`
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
   settings.spoilers=!el.checked;state.show=false;store();article();results()
  }
  if(el.dataset.setting==='pick')select(el.value,true);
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
  if(cmd==='reveal'){state.show=!state.show;article();get('[data-lr="reveal"]')?.focus({preventScroll:true})}
 }
 window.AtlasLore=Object.freeze({render,mount,destroy});
})();
