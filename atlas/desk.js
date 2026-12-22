window.AtlasDesk=(()=>{
 'use strict';
 const sections=[
 ['Личный кабинет',['plan','Мой герой','План развития','AtlasPlanner'],['armory','Оружейная','Поиск и экипировка'],['farm','Что фармить','Приоритеты и покупки','AtlasPlanner'],['week','Календарь','Дела и хранилище','AtlasPlanner'],['review','Разбор боя','Отчёт и ошибки','AtlasReview'],['mentor','Наставник','Вопросы по игре','AtlasMentor']],
 ['Боевые задачи',['arena','Карты и боссы','Маршруты и тренировки','AtlasArena'],['logs','Рейды и М+','Механики и добыча'],['meta','Рейтинги','Мета и лидеры','AtlasMeta'],['team','Состав группы','Роли и способности','AtlasStudio'],['compare','Сравнение героев','Два комплекта','AtlasCompare'],['model','Оружие и броня','Модели в 3D','AtlasCompare'],['screen','Второй экран','Подсказки в бою','AtlasStudio'],['saved','Избранное','Сохранённые гайды']],
 ['Путь в Азероте',['beginner','Новичку','Десять уроков'],['create','Создание героя','Расы и классы'],['quiz','Мой класс','Подбор по стилю игры','AtlasStudio'],['lore','Энциклопедия','Мир и герои','AtlasLore'],['start','Старт дополнения','Чек-листы сезона'],['news','Новости','Свежие публикации']],
 ['Мастерская',['trades','Профессии','Ремесло и торговля','AtlasTrades'],['addons','Аддоны','Каталог модификаций'],['macros','Макросы по специализации','Копирование и проверка талантов'],['studio','Интерфейс и макросы','Настройка панелей','AtlasStudio'],['collection','Коллекции','Маунты и облики','AtlasStudio'],['style','Оформление','Темы, фон и звук','AtlasStyle'],['app','Приложение','Офлайн, аддон и синхронизация','AtlasCompanion']]
 ];
 const pages=new Map(sections.flatMap(([, ...a])=>a.map(x=>[x[0],x])));let last;
 const key=s=>s.cls+'/'+s.id;
 const byKey=k=>SPECS.find(s=>key(s)===k);
 function current(path=''){
  const r=AtlasArmory.stored(),p=r&&AtlasArmory.project(r.data,r.q);
  const s=byKey(path)||byKey(getStore('desk-spec',''))||p?.spec||byKey(getStore('creation-select',[])?.slice?.(0,2)?.join?.('/'))||byKey(saved[0])||byKey('monk/mistweaver');
  const m=getStore('desk-mode','keys')==='raid'?'raid':'keys',k=key(s);
  let arm=null;
  try{if(p?.spec&&k===key(p.spec))arm=Forge.saved(s)}catch{}
  const user=Forge.current(s),useImport=getStore('use-import-'+k,false),hero=useImport&&user?user:arm||user;
  const who=hero?[hero.region,hero.realm,hero.who].map(t=>String(t||'').trim().toLowerCase()).join('/'):'guide';
  const id=AtlasLoadouts[k][m].specID;
  return {s,k,id,m,p,hero,who,user,arm,guide:t=>'#spec/'+k+'/'+m+'/'+(m==='keys'?'pack':'single')+'/'+t+'/begin'}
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
  return `<header class="de-head" style="--art:url('assets/${s?'spec-art/'+s.cls+'-'+s.id:'capital'}.webp')"><div class="wrap"><a href="#hub" class="de-eye">${name} ›</a><h1>${esc(title)}</h1>${text?'<p>'+esc(text)+'</p>':''}</div></header>`
 }
 function picker(ctx,profile=true){
  const {s,k,m,p,hero,user,arm}=ctx;
  return `<div class="de-switch">
  <label>Специализация<select id="de-spec">${SPECS.map(x=>`<option value="${key(x)}" ${k===key(x)?'selected':''}>${x.className} · ${x.name}</option>`).join('')}</select></label>
  <div class="de-seg" role="group" aria-label="Режим">${['keys','raid'].map(v=>`<button data-de-mode="${v}" aria-pressed="${m===v}">${v==='keys'?'Ключи М+':'Рейд'}</button>`).join('')}</div>
  ${profile?`<a href="#armory" class="de-link">Оружейная ↗</a>`:''}</div>
  ${profile?`<div class="de-source">${hero?`<strong>${esc(hero.who)} · ${esc(hero.realm||'сервер не указан')}</strong> <span>${esc(hero.source)} · ${Object.keys(hero.items).length} слотов</span>`:'<span>Без персонажа доступны рекомендации для специализации.</span>'}
  ${p?.spec&&(p.spec!==s||user&&hero===user&&arm)?`<button data-de-use="${key(p.spec)}">Выбрать героя из Оружейной</button>`:''}
  ${user&&hero!==user&&!user.source.startsWith('Raider')?'<button data-de-import>Вернуть импорт</button>':''}
  <details><summary>Импорт из игры</summary><p>Скопируй вывод /simc или /aatlas. Экипировка из файла используется до перезагрузки страницы. Ник и вещи не отправляются на сервер.</p>
  <textarea id="de-import" rows="5" spellcheck="false" maxlength="120000" aria-label="Профиль из игры"></textarea><div class="de-row"><button class="de-main" id="de-apply">Загрузить</button><a href="#app">Скачать аддон</a></div><p role="status"></p></details></div>`:''}`
 }
 function bind(el,ctx,reload){
  const q=x=>el.querySelector(x);
  const pick=k=>{setStore('desk-spec',k);reload(k)};
  if(!q('#de-spec'))return;
  q('#de-spec').onchange=e=>pick(e.target.value);
  for(const b of el.querySelectorAll('[data-de-mode]'))b.onclick=()=>{setStore('desk-mode',b.dataset.deMode);reload(ctx.k)};
  const use=q('[data-de-use]');if(use)use.onclick=()=>{setStore('use-import-'+use.dataset.deUse,false);pick(use.dataset.deUse)};
  if(q('[data-de-import]'))q('[data-de-import]').onclick=()=>{setStore('use-import-'+ctx.k,true);reload(ctx.k)};
  const load=q('#de-apply');if(load)load.onclick=()=>{
   const src=q('#de-import').value;let parsed,s,error;
   for(const candidate of [ctx.s,...SPECS.filter(x=>x!==ctx.s)]){
    try{parsed=Forge.parse(src,candidate);s=candidate;break}catch(e){error=e}
   }
   if(!s){q('.de-source [role=status]').textContent=error.message;return}
   Forge.connect(s,parsed);setStore('use-import-'+key(s),true);pick(key(s))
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
     for(const a of group.querySelectorAll('a')){a.hidden=!a.textContent.toLowerCase().replaceAll('ё','е').includes(q.value.toLowerCase().trim().replaceAll('ё','е'));if(!a.hidden)found++}
     group.hidden=!group.querySelector('a:not([hidden])')
    }document.querySelector('#de-empty').hidden=!!found
   }
  }};
  if(!item?.[3]||!window[item[3]])return null;
  const mod=window[item[3]];last=mod;
  return {title:item[1],render:()=>type==="arena"?'<div class="wrap localized-explicit" style="padding-block:26px 90px">'+mod.render(path,type)+"</div>":mod.render(path,type),mount:()=>mod.mount(path,type)}
 }
 function enhance(type){
  if(type==='logs'||type==='armory'||type==='addons'||type==='saved'||type==='beginner'){
   const dock=document.createElement('nav');dock.className='de-dock wrap localized-explicit';dock.setAttribute('aria-label','Связанные страницы');
   dock.innerHTML=({logs:['arena','review','meta','team'],armory:['plan','farm','compare','week','review','mentor'],saved:['plan','app','style'],addons:['app','studio'],beginner:['lore','quiz']})[type].map(k=>`<a href="#${k}">${pages.get(k)[1]}</a>`).join('');
   if(type==='beginner')document.querySelector('.jr-landscape .btns')?.insertAdjacentHTML('beforeend','<a class="de-link" href="#lore">Карта мира и лор →</a>');
   else document.getElementById('view').prepend(dock)
  }
  window.AtlasStyle?.apply?.(type);
  if(!document.querySelector('[data-nav][aria-current]'))document.querySelectorAll('[data-nav=hub],[data-phone=hub]').forEach(x=>x.setAttribute('aria-current','page'))
 }
 return {route,enhance,head,picker,bind,data,current,key,byKey,stop(){last?.destroy?.();last=null}}
})();
