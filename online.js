'use strict';
let liveRecord=null;
const OnlineMonk=(()=>{
 const api='https://monk-midnight-api.onrender.com';
 const transferKey='monk.profile.transfer.1';
 const fold=s=>String(s||'').trim().toLowerCase().replace(/ё/g,'е').normalize('NFC').replace(/[’' \-.\u00a0]/g,'');
 const lookup={};
 for(const [region,rows] of Object.entries(monkWorlds)){
  lookup[region]=rows.map(x=>({...x,terms:Array.from(new Set([x.name,x.slug,...x.aliases].map(fold)))}))
 }
 const find=(area,v)=>lookup[area]?.find(x=>x.terms.includes(fold(v))&&fold(v));
 const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
 const when=v=>new Date(v).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
 const msg={
  TRANSFER:'Открой нужную специализацию и повтори поиск. Браузер блокирует перенос профиля.',
  INVALID_INPUT:'Проверь ник и игровой мир. Для имени подходят только буквы.',
  NOT_FOUND:'Персонаж не найден в Raider.IO. Проверь мир, регион и ник. Если профиль закрыт или ещё не обновился, вставь /simc ниже.',
  PRIVATE:'Профиль закрыт. Вставь текст /simc в форму ниже.',
  NOT_MONK:'У этого персонажа другой класс. Укажи имя монаха.',
  INCOMPLETE:'В открытом профиле не хватает данных об экипировке или специализации. Вставь /simc из игры.',
  INVALID_RESPONSE:'Сведения о персонаже расходятся. Обнови профиль или используй /simc.',
  UNAVAILABLE:'Raider.IO сейчас недоступен. Повтори попытку или вставь /simc ниже.',
  TIMEOUT:'Сервер долго отвечает. Повтори попытку или используй /simc.',
  WRONG_ORIGIN:'Открой онлайн-версию Monk или используй /simc.',
  TOO_MANY:'Слишком много запросов. Попробуй позже.'
 };
 let cancel=()=>{}, blockUntil=0;
 function clear(){cancel();cancel=()=>{}}
 const savedKey='monk.s2.hero.2',removeKey='monk.s2.toForget',day=86400000;
 const validKey=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),i=>i.toString(16).padStart(2,'0')).join('');
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 const write=(k,x)=>{try{if(x)localStorage.setItem(k,JSON.stringify(x));else localStorage.removeItem(k);return true}catch{return false}};
 const get=()=>{
  const x=read(savedKey),q=x?.q;
  if(!validKey(x?.token)||!q||!Object.hasOwn(lookup,q.region)||!find(q.region,q.realm)||typeof q.name!=='string'||!/^\p{L}[\p{L}\p{M}]{1,23}$/u.test(q.name))return null;
  try{const item=parse(x);return item?x:null}catch{return null}
 };
 let checking=false,nextTry=0,choosing=false;
 function parse(x){
  const {q,raw}=x,hero=raw?.profile,world=find(q.region,q.realm);
  if(!world||raw?.source!=='rio'||!iso(raw.fetchedAt)||!hero?.name||hero.name.toLowerCase()!==q.name.toLowerCase()||hero.region!==q.region||!Array.isArray(hero.items)||!Object.hasOwn(guideTitles,hero.spec))throw Error('INVALID_RESPONSE');
  const p=Journal.parse({...hero,realm:world.name});
  if(!p.items.length||p.spec!==hero.spec)throw Error('INVALID_RESPONSE');
  const path='https://render.worldofwarcraft.com/'+q.region+'/character/'+encodeURIComponent(q.realm)+'/';
  const picture=(src,end)=>typeof src==='string'&&src.startsWith(path)&&/^\d{1,3}\/\d{1,20}-(main-raw\.png|avatar\.jpg)$/.test(src.slice(path.length))&&src.endsWith(end)?src:'';
  const meta={source:'rio',region:q.region,realm:world.slug,name:q.name,updatedAt:iso(hero.updatedAt),fetchedAt:iso(raw.fetchedAt),
   token:validKey(x.token)?x.token:'',cloud:raw.remembered===true,nextAt:iso(raw.nextAt),race:String(hero.race||'').slice(0,40),
   render:picture(hero.render,'-main-raw.png'),avatar:picture(hero.avatar,'-avatar.jpg'),ilvl:Number.isFinite(hero.ilvl)&&hero.ilvl>0&&hero.ilvl<9999?hero.ilvl:null,
   images:Object.fromEntries(hero.items.filter(i=>i&&Number.isSafeInteger(i.id)).map(i=>[i.slot,{scroll:Number.isSafeInteger(i.enchantItem)&&i.enchantItem>0?i.enchantItem:null,scrollName:typeof i.enchantName==='string'?i.enchantName.slice(0,160):'',icon:typeof i.icon==='string'&&/^[a-z0-9_-]{1,128}$/.test(i.icon)?i.icon:'',quality:Number.isInteger(i.quality)?i.quality:null}]))};
  return {p,meta}
 }
 async function request(route,body,signal){
  if(route!=='forget'&&Date.now()<blockUntil)throw Error('TOO_MANY');
  const timeout=AbortSignal.timeout(75000);
  const res=await fetch(api+'/v1/'+route,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
   body:JSON.stringify(body),signal:signal?AbortSignal.any([signal,timeout]):timeout});
  const data=await res.json().catch(()=>({}));
  if(res.ok)return data;
  if(data.error==='TOO_MANY')blockUntil=Date.now()+1000*Math.max(1,Math.min(86400,Math.ceil(Number(data.retryAfter)||60)));
  throw Error(data.error||'UNAVAILABLE')
 }
 const describeError=e=>e.message==='TOO_MANY'?'Лимит запросов. Повтори через '+Math.max(1,Math.ceil((blockUntil-Date.now())/1000))+' сек.':Object.hasOwn(msg,e.message)?msg[e.message]:e.name==='TimeoutError'?msg.TIMEOUT:e.name==='TypeError'?'Нет соединения с сервером. Проверь сеть или используй /simc.':msg.INVALID_RESPONSE;
 async function discard(t){
  if(!validKey(t))return true;
  const list=()=>{const v=read(removeKey);return Array.isArray(v)?v.filter(validKey):[]};
  write(removeKey,[...new Set([...list(),t])].slice(-30));
  try{
   if(!(await request('forget',{token:t})).ok)return false;
   const pending=list().filter(v=>v!==t);write(removeKey,pending.length?pending:null);return true
  }catch{return false}
 }
 const inCabinet=()=>['#character','#armory'].includes(location.hash);
 function target(key){return (key==='mistweaver'?'index':key)+'.html'+(mode==='raid'?'?mode=raid':'')+(toolPage==='armory'||location.hash==='#armory'?'#armory':'#character')}
 function display(x,scroll=true,replace=false){
  const {p,meta}=parse(x);
  choosing=false;
  if(p.spec!==spec){
   try{sessionStorage.setItem(transferKey,JSON.stringify({time:Date.now(),x}))}
   catch{if(!x.token)throw Error('TRANSFER')}
   if(replace)location.replace(target(p.spec));else location.href=target(p.spec);
   return
  }
  if(!scroll&&profile&&liveRecord&&liveRecord.name===meta.name&&liveRecord.region===meta.region&&liveRecord.realm===meta.realm){
   for(const k of ['week','budget','vault'])p[k]=profile[k];
   profile=p;liveRecord=meta;decoded=monkTree(p.talents);renderPersonal()
  }else setProfile(p,false,meta);
  if(scroll){jump(toolPage==='armory'?'armory':'character');const el=$('.userline h3');if(el){el.tabIndex=-1;el.focus({preventScroll:true})}}
 }
 function cache(x){
  const old=get();
  if(!write(savedKey,x)){
   discard(x.token);x.token='';x.raw.remembered=false;notify('Браузер не разрешил запомнить персонажа. Профиль открыт на один раз.');return
  }
  if(old&&old.token!==x.token)discard(old.token)
 }
 function restore(){
  if(location.protocol==='file:')return false;
  try{
   const move=JSON.parse(sessionStorage.getItem(transferKey));sessionStorage.removeItem(transferKey);
   if(move?.x?.raw?.profile?.spec===spec&&Math.abs(Date.now()-move.time)<90000&&(!move.x.token||get()?.token===move.x.token)){
    display(move.x,false);return true
   }
  }catch{}
  const kept=get();
  if(!kept)return false;
  if(kept.raw.profile.spec===spec){
   if(!location.search&&!location.hash.startsWith('#build-')&&kept.mode==='raid'&&mode!=='raid')switchMode('raid');
   display(kept,false);return true
  }
  if(inCabinet()||(!location.hash&&location.pathname.endsWith('/'))){
   if(!location.search&&kept.mode==='raid')mode='raid';
   location.replace(target(kept.raw.profile.spec))
  }
  return true
 }
 function pinLink(){
  const s=get();if(!s||s.token===liveRecord?.token&&s.raw.profile.spec===spec)return '';
  return '<button class="btn secondary remembered" type="button" data-sync="return">'+ic('star')+esc(s.raw.profile.name)+' · '+esc(guideTitles[s.raw.profile.spec])+'</button>'
 }
 function updateLink(){
  $$('#mine [data-sync=return]').forEach(b=>b.remove());
  ($('#mine .armCommands')||$('#netIntro'))?.insertAdjacentHTML('afterbegin',pinLink())
 }
 function proof(){
  if(!liveRecord||!profile)return '';
  const r=liveRecord,saved=!!r.token;
  const source=link('https://raider.io/characters/'+r.region+'/'+encodeURIComponent(r.realm)+'/'+encodeURIComponent(profile.name),'Raider.IO');
  const stale=r.updatedAt&&Date.now()-Date.parse(r.updatedAt)>7*day;
  return '<div class="netProof">'+ic(saved?'circle-check':'clock-3')+'<div>'+source+' · '+(r.updatedAt?'Экипировка от '+when(r.updatedAt):'Дата экипировки неизвестна')+' · Проверка '+when(r.fetchedAt)+
   '<small>'+(stale?'Снимок старше недели. ':'')+(saved?(r.cloud?'Автообновление каждый день в 06:37 МСК.':'Запомнили в браузере. Фоновая проверка временно недоступна.'):'Открыт на один раз.')+' '+(!profile.level?'План рассчитан на 90-й уровень.':'')+'</small><small id="syncAlert" role="status" aria-live="polite"></small></div></div>'
 }
 function controls(){
  let html=pinLink();
  if(liveRecord)html+='<button class="btn secondary" data-sync="refresh">'+ic('refresh-cw')+'Обновить</button>'+
   (liveRecord.token?'<button class="btn secondary" data-sync="forget">Забыть</button>':'<button class="btn secondary" data-sync="save">'+ic('star')+'Запомнить</button>');
  return html
 }
 function reset(){
  choosing=true;
  liveRecord=null;clear();MonkCabinet.pending='';toolPage='overview';profile=null;decoded=null;report='';baseReport='';profileIntro();studio();
  ($('#netRealm')||$('#paste')).focus({preventScroll:true});jump('character')
 }
 function rememberMode(){
  const x=get();if(!x||liveRecord?.token!==x.token)return;
  x.mode=mode;write(savedKey,x)
 }
 async function refresh(manual=false,save=false){
  if(checking||!liveRecord||!profile)return;
  const current=liveRecord,old=get(),onDisk=!!current.token&&old?.token===current.token;
  if(!manual&&(!onDisk||Date.now()<nextTry))return;
  const visible=()=>current===liveRecord;
  const say=text=>{if(visible()&&$('#syncAlert'))$('#syncAlert').textContent=text};
  const q={name:current.name,region:current.region,realm:current.realm},id=onDisk?current.token:save?token():'';
  const due=Date.now()-Date.parse(current.fetchedAt)>=day;
  const later=current.nextAt&&Date.parse(current.nextAt)+6e5<=Date.now();
  if(!manual&&!due&&!later&&(!current.cloud||Date.now()-(old.checked||0)<21600000))return;
  checking=true;nextTry=Date.now()+600000;
  say('Проверяем обновления…');
  $$('#mine [data-sync]').forEach(b=>b.disabled=true);
  try{
   let raw;
   if(onDisk&&!manual&&current.cloud){
    try{raw=await request('saved',{token:id})}catch(e){if(e.message!=='EXPIRED')throw e}
    if(raw?.retryAt&&Date.parse(raw.retryAt)>Date.now()){nextTry=Date.parse(raw.retryAt);throw Error('UNAVAILABLE')}
    if(raw&&(Date.now()-Date.parse(raw.fetchedAt)>=day||raw.issue||Date.parse(raw.nextAt)+6e5<=Date.now()))raw=null
   }
   if(!raw)raw=await request(id?'watch':'raider',id?{...q,token:id}:q);
   if(!visible()||(onDisk&&get()?.token!==id)){if(save)discard(id);return}
   const x={raw,q,token:id,mode,checked:Date.now()};parse(x);
   if(id)cache(x);
   if(!manual&&raw.fetchedAt===current.fetchedAt){say('');return}
   if(raw.profile.spec!==spec&&!manual&&!inCabinet()){
    say('У монаха изменилась специализация.');updateLink();return
   }
   display(x,false,!manual);if(manual&&(!save||x.token))notify(save?'Персонаж запомнен':'Экипировка и билд проверены')
  }catch(e){
   if(save&&id)discard(id);
   if(!visible())return;
   if(onDisk&&['PRIVATE','NOT_FOUND','NOT_MONK'].includes(e.message)){
    write(savedKey,null);discard(id);reset();notify('Профиль больше не доступен. Проверь видимость или используй /simc.');return
   }
   say(describeError(e)+' Показан последний доступный снимок.')
  }finally{checking=false;$$('#mine [data-sync]').forEach(b=>b.disabled=false)}
 }
 function start(){
  if(location.protocol==='file:')return;
  const sync=()=>{if(!document.hidden)refresh()};
  const backlog=read(removeKey);
  if(Array.isArray(backlog))backlog.filter(validKey).slice(0,5).forEach(discard);
  document.addEventListener('visibilitychange',sync);window.addEventListener('online',sync);
  window.addEventListener('pageshow',sync);
  setInterval(sync,60000);
  window.addEventListener('hashchange',()=>{
   if(!inCabinet())return;
   const x=get();
   if(x&&x.raw.profile.spec!==spec&&(x.token===liveRecord?.token||(!choosing&&!profile)))display(x,false,true)
  });
  window.addEventListener('storage',e=>{
   if(e.key!==savedKey&&e.key!==null)return;
   const x=get();
   if(!liveRecord?.token){
    updateLink();
    const box=$('#netRemember');
    if(box){
     const label=$('.saveHero span');
     if(label)label.firstChild.textContent=(x?'Заменить сохранённого персонажа':'Запомнить персонажа')+' и обновлять раз в сутки';
     if(x)box.checked=false
    }
    return
   }
   if(!x||x.token!==liveRecord.token){reset();return}
   if(x.raw.profile.spec===spec){if(x.raw.fetchedAt!==liveRecord.fetchedAt)display(x,false)}
   else if(inCabinet())display(x,false,true);
   else updateLink()
  });
  document.addEventListener('click',async e=>{
   const b=e.target.closest('[data-sync]');if(!b)return;
   e.preventDefault();
   const action=b.dataset.sync;
   if(action==='return'){const x=get();if(x)display(x);return}
   if(action==='refresh'||action==='save'){refresh(true,action==='save');return}
   if(action==='forget'&&liveRecord?.token){
    if(!b.dataset.again){b.dataset.again='yes';b.textContent='Подтвердить удаление';return}
    const t=liveRecord.token;
    if(get()?.token===t&&!write(savedKey,null)){notify('Не удалось очистить данные браузера');return}
    MonkGrowth.forget(profile);reset();
    notify(await discard(t)?'Персонаж забыт. Обновления остановлены.':'Локально удалено. Повторим удаление на сервере при следующем открытии.')
   }
  });
  sync()
 }
 function mount(box){
  clear();
  if(location.protocol==='file:'){
   box.innerHTML='<p class="small">Для поиска по нику открой '+link('https://vladgavrikov72.github.io/monk-midnight/'+(spec==='mistweaver'?'index':spec)+'.html'+(mode==='raid'?'?mode=raid':'')+'#character','онлайн-версию Monk')+'. Экспорт из игры работает без сети.</p>';return
  }
  const previous=get();
  box.innerHTML=pinLink()+'<form class="panel netPanel" id="monkOnline" autocomplete="off" novalidate>'+
  '<div class="netTitle"><div class="overline">Монах · '+esc(guideTitles[spec])+'</div><h3>Оружейная</h3><p>Найди персонажа, чтобы проверить вещи, таланты и цели на неделю.</p><button class="link armDemo" type="button" data-personal="example">'+ic('eye')+' Посмотреть пример</button></div>'+
  '<div class="netFields"><label>Регион<select id="netRegion"><option value="eu">Европа</option><option value="us">Америка и Океания</option><option value="kr">Корея</option><option value="tw">Тайвань</option></select></label>'+
  '<div class="netWorld"><label for="netRealm">Игровой мир</label><input id="netRealm" role="combobox" aria-controls="netOptions" aria-expanded="false" aria-autocomplete="list" maxlength="82" spellcheck="false" placeholder="Например, Гордунни" required><div id="netOptions" role="listbox" aria-label="Игровые миры" hidden></div></div>'+
  '<label>Ник персонажа<input id="netName" maxlength="24" placeholder="Имя в игре" spellcheck="false" autocapitalize="off" required></label>'+
  '<button class="btn primary" id="netGo" type="submit">'+ic('search')+'Получить план</button></div>'+
  '<label class="saveHero"><input type="checkbox" id="netRemember" '+(previous?'':'checked')+'><span>'+(previous?'Заменить сохранённого персонажа':'Запомнить персонажа')+' и обновлять раз в сутки<small>На этом устройстве и на сервере Monk. Можно отключить в любой момент.</small></span></label>'+
  '<div id="netFeedback" role="status" aria-live="polite"></div>'+
  '<div class="netNote"><span id="netNotice">Ник, мир и регион передаются через Monk в '+link('https://raider.io','Raider.IO')+'.</span><a class="link" href="privacy.html" target="_blank" rel="noopener noreferrer">Как используются данные</a></div></form>';
  const form=$('#monkOnline'),region=$('#netRegion'),realm=$('#netRealm'),nick=$('#netName'),go=$('#netGo'),list=$('#netOptions'),status=$('#netFeedback');
  const normal=go.innerHTML;
  let suggestions=[],index=-1,pending,timer;
  const alive=()=>form.isConnected&&!profile;
  function mark(text,bad=false){
   status.textContent=text;status.classList.toggle('netErr',bad)
  }
  function close(){list.hidden=true;index=-1;realm.setAttribute('aria-expanded','false');realm.removeAttribute('aria-activedescendant')}
  function select(n){if(suggestions[n]){realm.value=suggestions[n].name;realm.removeAttribute('aria-invalid');close()}}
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
  form.addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');mark('')});
  function done(){
   clearTimeout(timer);pending=null;
   for(const el of form.elements)el.disabled=false;
   go.innerHTML=normal;form.setAttribute('aria-busy','false')
  }
  cancel=()=>{pending?.abort();done()};
  form.onsubmit=async e=>{
   e.preventDefault();if(pending)return;
   close();
   const area=region.value,world=find(area,realm.value),name=nick.value.normalize('NFC').trim();
   const bad=(input,text)=>{input.focus();close();input.setAttribute('aria-invalid','true');mark(text,true)};
   if(!world)return bad(realm,'Укажи игровой мир из списка. Проверь регион и написание.');
   if(!/^[\p{L}][\p{L}\p{M}]{1,23}$/u.test(name))return bad(nick,'Введи только имя персонажа без названия мира и других символов.');
   const wait=Math.ceil((blockUntil-Date.now())/1000);
   if(wait>0){mark('Повтори запрос через '+wait+' сек.',true);return}
   realm.value=world.name;
   const run=new AbortController();pending=run;
   const q={name,region:area,realm:world.slug};
   let id=$('#netRemember').checked?token():'';
   if(id&&!write('monk.storage.probe',{ok:true})){id='';notify('Браузер блокирует сохранение. Покажем персонажа один раз.')}
   if(id)write('monk.storage.probe',null);
   for(const el of form.elements)el.disabled=true;
   go.innerHTML=ic('refresh-cw')+'Загружаем…';form.setAttribute('aria-busy','true');mark('Проверяем профиль в Raider.IO…');
   timer=setTimeout(()=>{if(pending===run)mark('Сервер запускается. Первый запрос может занять около минуты.')},4900);
   try{
    const raw=await request(id?'watch':'raider',id?{...q,token:id}:q,run.signal);
    if(!alive()||pending!==run||!['overview','armory'].includes(toolPage)){if(id)discard(id);return}
    const x={q,raw,mode,token:id,checked:Date.now()};
    parse(x);
    if(id)cache(x);
    display(x);
   }catch(e){
    if(id&&get()?.token!==id)discard(id);
    if(alive()&&pending===run)mark(describeError(e),true)
   }finally{if(pending===run)done()}
  }
 }
 return {mount,restore,proof,clear,start,controls,rememberMode,reset}
})();
