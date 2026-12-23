window.AtlasDesk=(()=>{
 'use strict';
 const sections=[
 ['Персонажи',['armory','Оружейная','Мои персонажи и экипировка'],['plan','Мой герой','План развития','AtlasPlanner'],['farm','Что фармить','Приоритеты и покупки','AtlasPlanner'],['week','Календарь','Дела и хранилище','AtlasPlanner'],['review','Разбор боя','Отчёт и ошибки','AtlasReview'],['compare','Сравнение героев','Два комплекта','AtlasCompare']],
 ['Боевые задачи',['arena','Карты и боссы','Маршруты и тренировки','AtlasArena'],['logs','Рейды и М+','Механики и добыча'],['meta','Рейтинги','Мета и лидеры','AtlasMeta'],['team','Состав группы','Роли и способности','AtlasStudio'],['mentor','Наставник','Вопросы по игре','AtlasMentor'],['model','Оружие и броня','Модели в 3D','AtlasCompare'],['screen','Второй экран','Подсказки в бою','AtlasStudio'],['saved','Избранное','Сохранённые гайды']],
 ['Путь в Азероте',['beginner','Начало пути','Десять уроков'],['create','Создание героя','Расы и классы'],['quiz','Мой класс','Подбор по стилю игры','AtlasStudio'],['lore','Энциклопедия','Мир и герои','AtlasLore'],['start','Сезон 3','Подготовка и игра в сезоне'],['news','Новости','Свежие публикации']],
 ['Мастерская',['trades','Профессии','Ремесло и торговля','AtlasTrades'],['addons','Аддоны','Каталог модификаций'],['macros','Макросы по специализации','Копирование и проверка талантов'],['studio','Интерфейс и макросы','Настройка панелей','AtlasStudio'],['collection','Коллекции','Маунты и облики','AtlasStudio'],['style','Оформление','Темы, фон и звук','AtlasStyle'],['app','Приложение','Офлайн, аддон и синхронизация','AtlasCompanion']]
 ];
 const pages=new Map(sections.flatMap(([, ...a])=>a.map(x=>[x[0],x])));let last,stopWatch;
 const key=s=>s.cls+'/'+s.id;
 const byKey=k=>SPECS.find(s=>key(s)===k);
 function current(path=''){
  const r=AtlasArmory.stored(),p=r&&AtlasArmory.project(r.data,r.q);
  const s=byKey(path)||byKey(getStore('desk-spec',''))||p?.spec||byKey(getStore('creation-select',[])?.slice?.(0,2)?.join?.('/'))||byKey(saved[0])||byKey('monk/mistweaver');
  const m=getStore('desk-mode','keys')==='raid'?'raid':'keys',k=key(s);
  let arm=null;
  try{if(p?.spec&&k===key(p.spec))arm=Forge.saved(s,r)}catch{}
  const user=Forge.current(s),hero=Forge.imported(s,r)||arm;
  const who=hero?[hero.region,hero.realm,hero.who].map(t=>String(t||'').trim().toLowerCase()).join('/'):'guide';
  const id=AtlasLoadouts[k][m].specID;
  return {s,k,id,m,p:arm?p:null,active:p,at:r?.at,hero,who,user,arm,guide:t=>'#spec/'+k+'/'+m+'/'+(m==='keys'?'pack':'single')+'/'+t+'/begin'}
 }
 const db=new Map();
 async function data(ctx){
  const one=async t=>{
   const url='assets/'+t+'/'+ctx.id+'.json?v=20';
   if(!db.has(url)){
    const r=await fetch(url);if(!r.ok)throw Error('load');
    const x=await r.json();if(x.key!==ctx.k)throw Error('spec');db.set(url,x)
   }
   return db.get(url)
  };
  const [gear,book,level]=await Promise.all(['gear','books','levels'].map(one));return {...ctx,gear,book,level}
 }
 function head(name,title,text,s){
  if(name==='Личный кабинет')name=title==='Наставник'?'Боевые задачи':'Персонажи';
  return `<header class="de-head" style="--art:url('assets/${s?'spec-art/'+s.cls+'-'+s.id:'capital'}.webp')"><div class="wrap"><a href="#hub" class="de-eye">${name} ›</a><h1>${esc(title)}</h1>${text?'<p>'+esc(text)+'</p>':''}</div></header>`
 }
 function roster(ctx){
  const rows=AtlasArmory.list();
  if(!rows.length)return '';
  const selected=ctx.arm&&ctx.hero===ctx.arm?AtlasArmory.identity(ctx.active.q):'';
  const prompt=ctx.hero?'Из игры · '+ctx.hero.who:'Выбрать персонажа';
  return `<label>Персонаж<select id="de-character">${selected?'':'<option value="" selected disabled>'+esc(prompt)+'</option>'}${rows.map(({q,data})=>{
   const id=AtlasArmory.identity(q),p=AtlasArmory.project(data,q);
   const name=[p?.char||q.name,p?.server?.name||q.realm,q.region.toUpperCase()].join(' · ');
   return `<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(name)}</option>`
  }).join('')}</select></label>`
 }
 function picker(ctx,profile=true){
  const {k,m,hero,user,arm}=ctx;
  return `<div class="de-switch${profile?' de-profiles':''}">
  ${profile?roster(ctx):''}
  <label>Специализация<select id="de-spec">${SPECS.map(x=>`<option value="${key(x)}" ${k===key(x)?'selected':''}>${x.className} · ${x.name}</option>`).join('')}</select></label>
  <div class="de-seg" role="group" aria-label="Режим">${['keys','raid'].map(v=>`<button data-de-mode="${v}" aria-pressed="${m===v}">${v==='keys'?'Ключи М+':'Рейд'}</button>`).join('')}</div>
  ${profile?`<div class="de-roster-actions"><a href="#armory" class="de-btn">Оружейная</a><a href="#armory/add" class="de-link">Добавить персонажа</a></div>`:''}</div>
  ${profile?`<div class="de-update" role="status" hidden><span></span><button type="button" class="de-btn">Обновить</button></div>
  <div class="de-source">${hero?`<strong>${esc(hero.who)} · ${esc(hero===arm?ctx.active.server?.name||hero.realm:hero.realm||'сервер не указан')}</strong> <span>${esc(hero.source)} · ${Object.keys(hero.items).length} слотов</span>`:'<span>Без персонажа доступны рекомендации для специализации.</span>'}
  ${user&&hero!==user?'<button data-de-import>Вернуть импорт · '+esc(user.who)+'</button>':''}
  <details><summary>Импорт из игры</summary><p>Скопируй вывод /simc или /aatlas. Экипировка из файла используется до перезагрузки страницы. Ник и вещи не отправляются на сервер.</p>
  <textarea id="de-import" rows="5" spellcheck="false" maxlength="120000" aria-label="Профиль из игры"></textarea><div class="de-row"><button class="de-main" id="de-apply">Загрузить</button><a href="#app">Скачать аддон</a></div><p role="status"></p></details></div>`:''}`
 }
 function bindRoster(el,ctx,reload){
  const note=el.querySelector('.de-update');if(!note)return;
  const original=ctx.active?AtlasArmory.identity(ctx.active.q):'';
  const select=el.querySelector('#de-character'),before=select?.value;
  const load=record=>{
   const spec=record&&AtlasArmory.project(record.data,record.q)?.spec;
   if(record&&!spec){location.hash='#armory';return}
   reload(spec?key(spec):ctx.k)
  };
  const warn=message=>{note.querySelector('span').textContent=message;note.hidden=false};
  if(select)select.onchange=()=>{
   const next=AtlasArmory.activate(select.value);
   if(!next){select.value=before;warn('Не удалось выбрать персонажа. Проверь список в Оружейной.');return}
   load(next)
  };
  note.querySelector('button').onclick=()=>load(AtlasArmory.stored());
  function changed(e){
   if(!el.isConnected||e.key!==null&&e.key!=='atlas.armory.v2')return;
   const record=AtlasArmory.stored(),id=record?AtlasArmory.identity(record.q):'';
   if(id===original&&record?.at===ctx.at){note.hidden=true;return}
   const typing=Array.from(el.querySelectorAll('textarea,input:not([type=checkbox],[type=radio],[type=button])'))
    .some(field=>field.value&&field.value!==field.defaultValue);
   if(typing){warn('Оружейная изменилась в другой вкладке. Сохрани введённые данные перед обновлением.');return}
   load(record)
  }
  window.addEventListener('storage',changed);
  stopWatch=()=>window.removeEventListener('storage',changed)
 }
 function bind(el,ctx,reload){
  const q=x=>el.querySelector(x);
  const pick=k=>{setStore('desk-spec',k);reload(k)};
  if(!q('#de-spec'))return;
  stopWatch?.();bindRoster(el,ctx,reload);
  q('#de-spec').onchange=e=>pick(e.target.value);
  for(const b of el.querySelectorAll('[data-de-mode]'))b.onclick=()=>{setStore('desk-mode',b.dataset.deMode);reload(ctx.k)};
  if(q('[data-de-import]'))q('[data-de-import]').onclick=()=>{Forge.connect(ctx.s,ctx.user);reload(ctx.k)};
  const load=q('#de-apply');if(load)load.onclick=()=>{
   const src=q('#de-import').value;let parsed,s,error;
   for(const candidate of [ctx.s,...SPECS.filter(x=>x!==ctx.s)]){
    try{parsed=Forge.parse(src,candidate);s=candidate;break}catch(e){error=e}
   }
   if(!s){q('.de-source [role=status]').textContent=error.message;return}
   Forge.connect(s,parsed);pick(key(s))
  }
 }
 function hub(){
  const ctx=current();
  return `<section class="de localized-explicit">${head('Путеводитель','Все разделы','Собери группу, подготовься к бою или продолжи изучать мир.')}
   <div class="wrap de-body"><div class="de-short">${icon(ctx.s)}<div><small>${ctx.hero?esc(ctx.hero.who):ctx.s.className}</small><strong>${ctx.s.name}</strong></div>
    <a class="de-main" href="${ctx.guide('train')}">Тренировка</a><a href="${ctx.guide('talent')}">Билды</a><a href="${ctx.guide('macros')}">Макросы</a><a href="#classes">Все классы →</a></div>
   <label class="de-find">Найти раздел<input type="search" id="de-search" placeholder="Например, маршруты" maxlength="100"></label>
   ${sections.map(([title,...a],i)=>`<section class="de-cluster"><h2>${title}</h2><div class="de-links">${a.map(([r,t,d])=>`<a href="${r==='macros'?ctx.guide('macros'):'#'+r}"><strong>${t}</strong><span>${d}</span></a>`).join('')}</div></section>`).join('')}<p role="status" id="de-empty" hidden>По этому запросу разделов нет.</p></div></section>`
 }
 function route(h){
  const [type,...parts]=h.split('/'),path=parts.join('/'),item=pages.get(type);
  if(type==='hub')return {title:'Все разделы',render:hub,mount(){
   const q=document.querySelector('#de-search');q.oninput=()=>{let found=0;
    for(const group of document.querySelectorAll('.de-cluster')){
     for(const a of group.querySelectorAll('a')){const tags={start:'старт подготовка к сезону 3 чек-листы третий сезон',beginner:'новичку обучение',review:'логи анализ',armory:'личный кабинет',plan:'личный кабинет развитие'};
      const text=[group.querySelector('h2').textContent,...[...a.children].map(c=>c.textContent),tags[a.hash.slice(1)]||''].join(' ');
      a.hidden=!text.toLowerCase().replaceAll('ё','е').includes(q.value.toLowerCase().trim().replaceAll('ё','е'));if(!a.hidden)found++}
     group.hidden=!group.querySelector('a:not([hidden])')
    }document.querySelector('#de-empty').hidden=!!found
   }
  }};
  if(!item?.[3]||!window[item[3]])return null;
  const mod=window[item[3]];last=mod;
  return {title:item[1],render:()=>type==="arena"?'<div class="wrap localized-explicit" style="padding-block:26px 90px">'+mod.render(path,type)+"</div>":mod.render(path,type),mount:()=>mod.mount(path,type)}
 }
 const account=sections[0].slice(1);
 const isAccount=type=>account.some(([id])=>id===type);
 function enhance(type){
  if(isAccount(type)){
   const bar=document.createElement('nav');
   bar.className='de-account wrap localized-explicit';
   bar.setAttribute('aria-label','Персонажи');
   const path=location.hash.split('/').slice(1,3).join('/');
   const spec=byKey(path);
   bar.innerHTML=account.map(([id,title])=>{
    const route=spec&&['plan','farm','week','review','compare'].includes(id)?id+'/'+key(spec):id;
    return '<a href="#'+route+'"'+(id===type?' aria-current="page"':'')+'>'+(id==='compare'?'Сравнение':title)+'</a>'
   }).join('');
   document.getElementById('view').prepend(bar)
  }
  if(type==='logs'||type==='addons'||type==='saved'||type==='beginner'){
   const dock=document.createElement('nav');dock.className='de-dock wrap localized-explicit';dock.setAttribute('aria-label','Связанные страницы');
   dock.innerHTML=({logs:['arena','review','meta','team'],saved:['plan','app','style'],addons:['app','studio'],beginner:['lore','quiz']})[type].map(k=>`<a href="#${k}">${pages.get(k)[1]}</a>`).join('');
   if(type==='beginner')document.querySelector('.jr-landscape .btns')?.insertAdjacentHTML('beforeend','<a class="de-link" href="#lore/story">История Азерота по главам →</a>');
   else document.getElementById('view').prepend(dock)
  }
  window.AtlasStyle?.apply?.(type);
  for(const nav of document.querySelectorAll('.top-inner>nav,.phone-nav,#mobileLinks')){
   if(!nav.querySelector('[aria-current]'))nav.querySelector('a[href="#hub"]')?.setAttribute('aria-current','page')
  }
 }
 return {route,enhance,isAccount,head,picker,bind,data,current,key,byKey,stop(){stopWatch?.();stopWatch=null;last?.destroy?.();last=null}}
})();
