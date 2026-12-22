'use strict';
(()=>{
 const container=$('#feed'),time=$('#fresh'),baseline=new Map(builds.map(b=>[b.id,b.code]));
 const sections=[['all','Все новости'],['monk','Монах'],['live','Основная игра'],['ptr','PTR'],['history','Изменения билдов']];
 const short=d=>new Date(d).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short'});
 const moment=d=>new Date(d).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'short'})+' МСК';
 const validMoment=d=>typeof d==='string'&&Number.isFinite(Date.parse(d));
 let tab='all',n=5,snapshot,issue='';
 function adopt(data){
  if(data?.patch!=='12.1.7'||!validMoment(data.checkedAt)||!validMoment(data.buildsAt)||!Array.isArray(data.news)||!Array.isArray(data.history))throw new Error();
  if(snapshot&&Date.parse(data.checkedAt)<Date.parse(snapshot.checkedAt))return;
  const rows=data.builds?.[spec],verified=[];
  for(const b of builds){
   const x=rows?.[b.id];
   if(!x||typeof x.code!=='string'||!/^[a-zA-Z0-9+/]{26,2048}$/.test(x.code))throw new Error();
   const decoded=monkTree(x.code);
   if(!decoded||decoded.hero!==trees.builds[b.id].hero||!Object.values(decoded.selected).every(r=>spells[r.spellId]))throw new Error();
   verified.push({b,x,decoded})
  }
  const changed=verified.some(({b,x})=>b.code!==x.code);
  for(const {b,x,decoded} of verified){
   if(b.code===x.code)continue;
   trees.builds[b.id]=decoded;b.code=x.code;b.calculator='https://www.wowhead.com/ru/talent-calc/blizzard/'+x.code;
   b.changedAt=validMoment(x.changedAt)?x.changedAt:data.buildsAt;b.updated=b.changedAt;
   if(x.code!==baseline.get(b.id))b.note='Таланты обновлены из Method. Ротация и описание сохранены на дату основного гайда. Проверь изменившиеся узлы перед боем.'
  }
  snapshot=data;
  if(changed){
   renderBuild();renderSteps();if(profile)renderPersonal()
  }
 }
 function acceptArticle(x){
  if(!x||typeof x.title!=='string'||typeof x.url!=='string'||!Array.isArray(x.topics)||!Array.isArray(x.specs)||!validMoment(x.publishedAt))return false;
  return (x.source==='Wowhead'&&/^https:\/\/www\.wowhead\.com\/(?:wow\/retail\/)?news[=/][\w~/-]+$/.test(x.url))||(x.source==='Icy Veins'&&/^https:\/\/www\.icy-veins\.com\/wow\/news\/[\w~-]+\/?$/.test(x.url))
 }
 function article(a){
  const area=a.topics.includes('ptr')?'PTR':a.topics.includes('hotfix')?'Исправления':a.topics.includes('balance')?'Баланс':a.topics.includes('monk')?'Монах':'PvE';
  return '<a class="newsItem" href="'+esc(a.url)+'" target="_blank" rel="noreferrer noopener"><time datetime="'+esc(a.publishedAt)+'">'+esc(short(a.publishedAt))+'</time><span><b>'+esc(a.ru||a.title)+'</b><small>'+esc(a.source)+' · '+area+(a.ru?'':' · EN')+'</small></span>'+ic('external-link')+'</a>'
 }
 function diff(x){
  const b=builds.find(y=>y.id===x.id);if(!b||!validMoment(x.at))return '';
  const lines=(rows,label)=>Array.isArray(rows)?rows.filter(r=>Number.isSafeInteger(r?.id)&&spells[r.id]&&Number.isInteger(r.rank)&&r.rank>0).map(r=>'<button class="skillpick" data-action="spell:'+r.id+'">'+pic(spells[r.id])+label+esc(spells[r.id].name)+' ×'+r.rank+'</button>').join(''):'';
  return '<div class="dailyChange"><small>'+esc(moment(x.at))+'</small><h4>'+esc(b.title)+'</h4>'+lines(x.take,'+ ')+lines(x.drop,'− ')+'<p><button class="link" data-action="resultbuild:'+esc(b.id)+'">Текущий билд '+ic('chevron-right')+'</button></p></div>'
 }
 function paint(){
  const data=snapshot;
  if(!data){container.textContent='Сейчас не удаётся прочитать ленту. Базовые билды доступны в разделе талантов.';return}
  const age=Date.now()-Date.parse(data.checkedAt);
  time.textContent='Проверка · '+moment(data.checkedAt);
  const articles=data.news.filter(acceptArticle),log=data.history.filter(x=>x?.spec===spec);
  const filtered=tab==='history'?log:articles.filter(x=>{
   if(tab==='monk')return x.specs.includes(spec)||(!x.specs.length&&x.topics.includes('monk'));
   if(tab==='ptr')return x.topics.includes('ptr');
   if(tab==='live')return !x.topics.includes('ptr');
   return true
  });
  const held=[issue||'',age>36*3600000?'Проверка задерживается. Показаны последние доступные данные.':'',data.buildsOK?'':'Новые коды не прошли сверку или источник недоступен. Сохранены предыдущие билды.',data.newsOK?'':'Часть новостных лент недоступна. Сохранили предыдущие публикации.'].filter(Boolean).join(' ');
  const info=log.length?'Последнее изменение · '+esc(short(log[0].at)):'С начала наблюдения изменений нет.';
  container.innerHTML='<div class="dailyLayout"><div><div class="tabs newsTabs">'+sections.map(([key,title])=>'<button data-stream="'+key+'" aria-pressed="'+(key===tab)+'">'+title+'</button>').join('')+'</div>'+
   (held?'<p class="warning">'+esc(held)+'</p>':'')+
   '<div class="newsRows">'+(filtered.length?filtered.slice(0,n).map(tab==='history'?diff:article).join(''):'<p class="small">'+(tab==='history'?'Изменений билдов пока нет. При первом изменении здесь появятся добавленные и снятые очки талантов.':'За последние 30 дней подходящих новостей нет.')+'</p>')+'</div>'+
   (n<filtered.length?'<button class="link newsMore" data-stream="more">Ещё публикации · '+(filtered.length-n)+' '+ic('chevron-down')+'</button>':'')+
   (n>5?'<button class="link newsMore" data-stream="less">Свернуть '+ic('chevron-up')+'</button>':'')+'</div>'+
   '<aside class="panel newsAside"><span class="overline">'+esc(guideTitles[spec])+'</span><h3>'+builds.length+' '+(builds.length===4?'билда':'билдов')+' · 12.1.7</h3><p class="small">Сверено с Method<br>'+esc(moment(data.buildsAt))+'</p>'+
   '<p>'+info+'</p><button class="link" data-stream="history">История билдов '+ic('chevron-right')+'</button><hr>'+
   '<p class="small">Проверяем новости WoW Retail и PvE за 30 дней, включая изменения класса и PTR. Запуск каждый день в 06:37 по Москве.</p><div class="credit">'+link(builds[0].source,'Method')+link('https://www.wowhead.com/news/rss/retail','Wowhead')+link('https://www.icy-veins.com/wow/news/','Icy Veins')+'</div></aside></div>'
 }
 container.addEventListener('click',e=>{
  const b=e.target.closest('[data-stream]');if(!b)return;
  const action=b.dataset.stream;
  if(action==='more')n+=10;else{n=5;if(action!=='less')tab=action}
  paint();
  if(action==='more'){const a=container.querySelector('.newsRows').children[n-10];(a?.matches('a')?a:a?.querySelector('button'))?.focus({preventScroll:true})}
  else{container.querySelector('.newsTabs [aria-pressed=true]')?.focus({preventScroll:true});if(action==='less')jump('updates')}
 });
 try{adopt(monkSnapshot)}catch{issue='Работает базовая версия гайда.'}
 paint();
 if(location.protocol==='file:')return;
 async function refresh(){
  try{
   const url=location.hostname.endsWith('.chatgpt.site')?'https://vladgavrikov72.github.io/monk-midnight/daily.json':'daily.json';
   const r=await fetch(url,{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
   if(!r.ok)throw Error();
   const data=await r.json();issue='';adopt(data)
  }catch{issue='Не удалось обновить ленту. Показана сохранённая версия.'}
  paint()
 }
 refresh();setInterval(()=>{if(!document.hidden)refresh()},3600000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-Date.parse(snapshot?.checkedAt)>24*3600000)refresh()})
})();
