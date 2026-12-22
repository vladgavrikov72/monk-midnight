'use strict';
let liveRecord=null;
const OnlineMonk=(()=>{
 const api='https://monk-midnight-api.onrender.com';
 const transferKey='monk.profile.transfer.1';
 const sources={blizzard:'Blizzard',rio:'Raider.IO'};
 const path={blizzard:'/v1/character',rio:'/v1/raider'};
 const fold=s=>String(s||'').trim().toLowerCase().replace(/ё/g,'е').normalize('NFC').replace(/[’' \-.\u00a0]/g,'');
 const lookup={};
 for(const [region,rows] of Object.entries(monkWorlds)){
  lookup[region]=rows.map(x=>({...x,terms:Array.from(new Set([x.name,x.slug,...x.aliases].map(fold)))}))
 }
 const find=(area,v)=>lookup[area]?.find(x=>x.terms.includes(fold(v))&&fold(v));
 const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
 const when=v=>new Date(v).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
 const msg={
  INVALID_INPUT:'Проверь ник и игровой мир. Для имени подходят только буквы.',
  NOT_FOUND:'Персонаж не найден. Проверь регион, мир и ник. Закрытые и недавно перенесённые профили могут быть недоступны.',
  PRIVATE:'Источник закрыл доступ к профилю. Проверь настройки видимости или вставь /simc.',
  NOT_MONK:'У этого персонажа другой класс. Укажи имя монаха.',
  INCOMPLETE:'В открытом профиле не хватает данных об экипировке или специализации. Вставь /simc из игры.',
  INVALID_RESPONSE:'Сведения о персонаже расходятся. Обнови профиль или используй /simc.',
  AUTH_FAILED:'Не удалось авторизовать приложение в Blizzard. Выбери Raider.IO или используй /simc.',
  NOT_CONFIGURED:'Прямое подключение к Blizzard пока не настроено. Выбери Raider.IO или используй /simc.',
  UNAVAILABLE:'Источник сейчас недоступен. Повтори попытку или вставь /simc.',
  TIMEOUT:'Сервер долго отвечает. Повтори попытку или используй /simc.',
  WRONG_ORIGIN:'Открой онлайн-версию Monk или используй /simc.',
  TOO_MANY:'Слишком много запросов. Попробуй позже.'
 };
 let cancel=()=>{}, configured=null, check=null, blockUntil={};
 function clear(){cancel();cancel=()=>{}}
 function info(raw){
  if(!raw||!Object.hasOwn(sources,raw.source)||!iso(raw.fetchedAt))return null;
  const realm=lookup[raw.region]?.find(x=>x.slug===raw.realm);
  if(!realm)return null;
  return {source:raw.source,realm:realm.slug,region:raw.region,updatedAt:iso(raw.updatedAt),fetchedAt:iso(raw.fetchedAt)}
 }
 function proof(){
  if(!liveRecord||!profile)return '';
  const r=liveRecord,source=r.source==='rio'?link('https://raider.io','Raider.IO'):link('https://worldofwarcraft.blizzard.com/ru-ru/worldsoul/'+r.region+'/armory/character/'+encodeURIComponent(r.realm)+'/'+encodeURIComponent(profile.name.toLowerCase()),'Оружейная Blizzard');
  const stale=r.updatedAt&&Date.now()-Date.parse(r.updatedAt)>7*864e5;
  return '<div class="netProof">'+ic('circle-check')+'<div>'+source+' · '+(r.updatedAt?'Экипировка от '+when(r.updatedAt):'Дата обновления неизвестна')+' · Запрос '+when(r.fetchedAt)+'<small>'+(stale?'Снимок старше недели. ':'')+(profile.level?'':'Источник не указал уровень персонажа. План рассчитан на 90-й. ')+'Проверь, в какой экипировке вышел из игры. Для сохранения в историю загрузи /simc.</small></div></div>'
 }
 function restore(){
  try{
   const data=sessionStorage.getItem(transferKey);if(!data)return false;
   sessionStorage.removeItem(transferKey);
   const x=JSON.parse(data),meta=info(x.meta);
   if(!meta||x.profile?.spec!==spec||!Number.isSafeInteger(x.time)||Math.abs(Date.now()-x.time)>90000)return false;
   const p=Journal.parse(x.profile);
   if(p.spec!==spec||p.region!==meta.region||!p.name)return false;
   setProfile(p,false,meta);return true
  }catch{return false}
 }
 function checkAPI(){
  if(!check)check=fetch(api+'/healthz',{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(55000)})
   .then(r=>r.ok?r.json():null).then(data=>{configured=data?.ok===true?data.blizzardConfigured===true:null;return configured}).catch(()=>null).finally(()=>{check=null});
  return check
 }
 function mount(box){
  clear();
  if(location.protocol==='file:'){
   box.innerHTML='<p class="small">Для поиска по нику открой '+link('https://vladgavrikov72.github.io/monk-midnight/'+(spec==='mistweaver'?'index':spec)+'.html'+(mode==='raid'?'?mode=raid':'')+'#character','онлайн-версию Monk')+'. Экспорт из игры работает без сети.</p>';return
  }
  box.innerHTML='<form class="panel netPanel" id="monkOnline" autocomplete="off" novalidate>'+
  '<div class="netTitle"><div><h3>Найти монаха</h3><p>Подберём билд и цели по экипировке для активной специализации.</p></div>'+
  '<label class="netProvider">Источник<select id="netSource"><option value="rio">Raider.IO</option><option value="blizzard">Blizzard</option></select></label></div>'+
  '<div class="netFields"><label>Регион<select id="netRegion"><option value="eu">Европа</option><option value="us">Америка и Океания</option><option value="kr">Корея</option><option value="tw">Тайвань</option></select></label>'+
  '<div class="netWorld"><label for="netRealm">Игровой мир</label><input id="netRealm" role="combobox" aria-controls="netOptions" aria-expanded="false" aria-autocomplete="list" maxlength="82" spellcheck="false" placeholder="Например, Гордунни" required><div id="netOptions" role="listbox" aria-label="Игровые миры" hidden></div></div>'+
  '<label>Ник персонажа<input id="netName" maxlength="24" placeholder="Имя в игре" spellcheck="false" autocapitalize="off" required></label>'+
  '<button class="btn primary" id="netGo" type="submit">'+ic('search')+'Получить план</button></div>'+
  '<div id="netFeedback" role="status" aria-live="polite"></div>'+
  '<div class="netNote"><span id="netNotice"></span><a class="link" href="privacy.html" target="_blank" rel="noopener noreferrer">Как используются данные</a></div></form>';
  const form=$('#monkOnline'),provider=$('#netSource'),region=$('#netRegion'),realm=$('#netRealm'),nick=$('#netName'),go=$('#netGo'),list=$('#netOptions'),status=$('#netFeedback');
  const normal=go.innerHTML,notice=$('#netNotice');
  let suggestions=[],index=-1,touched=false,pending,observer,timer;
  const alive=()=>form.isConnected&&!profile;
  function describe(){
   notice.innerHTML='Ник, регион и мир отправятся через сервер Monk в '+(provider.value==='rio'?link('https://raider.io','Raider.IO'):'Blizzard')+'. Пароль не нужен.'
  }
  function mark(text,bad=false){
   status.textContent=text;status.classList.toggle('netErr',bad)
  }
  function checkNow(){
   observer?.disconnect();
   checkAPI().then(ok=>{
    if(!alive()||pending)return;
    if(ok===false){provider.querySelector('[value=blizzard]').textContent='Blizzard · пока недоступно';provider.querySelector('[value=blizzard]').disabled=true}
    if(!touched)provider.value=ok?'blizzard':'rio';
    if(touched&&ok===false&&provider.value==='blizzard')mark(msg.NOT_CONFIGURED,true);
    describe()
   })
  }
  if(configured===true)provider.value='blizzard';
  describe();
  if('IntersectionObserver' in window){
   observer=new IntersectionObserver(events=>{if(events.some(x=>x.isIntersecting))checkNow()});
   observer.observe(form)
  }else form.addEventListener('focusin',checkNow,{once:true});
  function close(){list.hidden=true;index=-1;realm.setAttribute('aria-expanded','false');realm.removeAttribute('aria-activedescendant')}
  function select(n){if(suggestions[n]){realm.value=suggestions[n].name;touched=true;realm.removeAttribute('aria-invalid');close()}}
  function show(){
   const value=fold(realm.value);
   const rating=x=>x.terms.some(t=>t===value)?0:x.terms.some(t=>t.startsWith(value))?1:2;
   suggestions=lookup[region.value].filter(x=>x.terms.some(v=>v.includes(value))).sort((a,b)=>rating(a)-rating(b)).slice(0,20);
   close();if(!suggestions.length)return;
   list.innerHTML=suggestions.map((row,i)=>'<div id="netChoice'+i+'" role="option" aria-selected="false" data-world="'+i+'">'+esc(row.name)+'<span>'+esc(row.slug)+'</span></div>').join('');
   list.hidden=false;list.scrollTop=0;realm.setAttribute('aria-expanded','true')
  }
  realm.oninput=show;realm.onfocus=show;realm.onclick=show;realm.onblur=close;
  list.addEventListener('mousedown',e=>e.preventDefault());
  list.addEventListener('click',e=>{const el=e.target.closest('[data-world]');if(el){select(+el.dataset.world);nick.focus()}});
  realm.onkeydown=e=>{
   if(e.key==='Escape'){close();return}
   if(e.key==='Tab'&&index>=0){select(index);return}
   if(e.key==='Enter'&&(!list.hidden&&(index>=0||suggestions.length===1))){
    e.preventDefault();select(Math.max(0,index));nick.focus();return
   }
   if(!['ArrowDown','ArrowUp'].includes(e.key))return;
   e.preventDefault();if(list.hidden)show();if(!suggestions.length)return;
   index=e.key==='ArrowDown'?(index+1)%suggestions.length:(index<=0?suggestions.length-1:index-1);
   Array.from(list.children).forEach((el,i)=>el.setAttribute('aria-selected',String(index===i)));
   const selected=list.children[index];realm.setAttribute('aria-activedescendant',selected.id);selected.scrollIntoView({block:'nearest'})
  };
  region.onchange=()=>{realm.value='';close()};
  provider.onchange=()=>{touched=true;describe();mark('')};
  form.addEventListener('input',e=>{touched=true;e.target.removeAttribute('aria-invalid');mark('')});
  function done(){
   clearTimeout(timer);pending=null;
   for(const el of form.elements)el.disabled=false;
   go.innerHTML=normal;form.setAttribute('aria-busy','false')
  }
  cancel=()=>{observer?.disconnect();pending?.abort();done()};
  form.onsubmit=async e=>{
   e.preventDefault();if(pending)return;
   close();
   const area=region.value,world=find(area,realm.value),name=nick.value.normalize('NFC').trim(),source=provider.value;
   const bad=(input,text)=>{input.focus();close();input.setAttribute('aria-invalid','true');mark(text,true)};
   if(!world)return bad(realm,'Укажи игровой мир из списка. Проверь регион и написание.');
   if(!/^[\p{L}][\p{L}\p{M}]{1,23}$/u.test(name))return bad(nick,'Введи только ник персонажа, без названия сервера и BattleTag.');
   if(!Object.hasOwn(path,source))return;
   if(source==='blizzard'&&configured===false){mark(msg.NOT_CONFIGURED,true);return}
   const wait=Math.ceil(((blockUntil[source]||0)-Date.now())/1000);
   if(wait>0){mark('Повтори запрос через '+wait+' сек.',true);return}
   touched=true;realm.value=world.name;
   const run=new AbortController();pending=run;
   for(const el of form.elements)el.disabled=true;
   go.innerHTML=ic('refresh-cw')+'Загружаем…';form.setAttribute('aria-busy','true');mark('Проверяем профиль в '+sources[source]+'…');
   timer=setTimeout(()=>{if(pending===run)mark('Сервер запускается. Первый запрос может занять около минуты.')},4900);
   try{
    const res=await fetch(api+path[source],{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
     body:JSON.stringify({name,region:area,realm:world.slug}),signal:AbortSignal.any([run.signal,AbortSignal.timeout(70000)])});
    const result=await res.json().catch(()=>({}));
    if(!alive()||pending!==run||toolPage!=='overview')return;
    if(!res.ok){
     const key=Object.hasOwn(msg,result?.error)?result.error:'UNAVAILABLE';
     if(key==='TOO_MANY'){
      const retry=Math.max(1,Math.min(86400,Math.ceil(Number(result.retryAfter)||60)));blockUntil[source]=Date.now()+retry*1000;
      mark('Лимит запросов. Повтори через '+retry+' сек.',true)
     }else mark(msg[key],true);
     return
    }
    const meta=info({source:result?.source,region:area,realm:world.slug,updatedAt:result?.profile?.updatedAt,fetchedAt:result?.fetchedAt});
    if(!meta||meta.source!==source||!result.profile?.name||result.profile.name.toLowerCase()!==name.toLowerCase()||result.profile.region!==area)throw Error('INVALID_RESPONSE');
    const p=Journal.parse({...result.profile,realm:world.name});
    if(!Object.hasOwn(guideTitles,p.spec)||!p.items.length)throw Error('INVALID_RESPONSE');
    if(p.spec!==spec){
     try{
      sessionStorage.setItem(transferKey,JSON.stringify({time:Date.now(),profile:p,meta}));
      location.href=(p.spec==='mistweaver'?'index':p.spec)+'.html'+(mode==='raid'?'?mode=raid':'')+'#character'
     }catch{mark('В этой вкладке отключён перенос данных. Перейди в «'+guideTitles[p.spec]+'» и повтори поиск.',true)}
     return
    }
    setProfile(p,false,meta);jump('character');
    const title=$('.userline h3');if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
   }catch(e){
    if(alive()&&pending===run)mark(e.name==='TimeoutError'?msg.TIMEOUT:e.name==='TypeError'?'Нет соединения с сервером. Проверь сеть или используй /simc.':msg.INVALID_RESPONSE,true)
   }finally{if(pending===run)done()}
  }
 }
 return {mount,restore,proof,clear}
})();
