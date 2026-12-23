/* Manual public snapshots, optional local update checks, no profile access. */
window.AtlasCompanion=(()=>{
 'use strict';
 const base=new URL('./',location.href).href;
 const prefix='atlas.offline.v19:'+base,meta=new URL('__atlas_snapshot__.json',base).href;
 const notices='atlas.notices.v19:'+base;
 const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const specs=()=>window.SPECS||[],key=s=>s.cls+'/'+s.id,lookup=k=>specs().find(s=>key(s)===k);
 const title=s=>s.className+' · '+s.name;
 const stamp=t=>new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
 const btn=(a,t,main=false)=>'<button type="button" class="'+(main?'de-main':'de-btn')+'" data-ac="'+a+'">'+esc(t)+'</button>';
 const standalone=()=>window.matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
 let prompt=null,registration=null,root=null,busy=false,checking=false,selected='',noticeText='',progress='',progressPct=-1;
 let installed=standalone(),attempt=0;
 const q=s=>root?.isConnected?root.querySelector(s):null;
 const ready='serviceWorker' in navigator&&window.isSecureContext;
 const worker=ready?navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async r=>{
  registration=r;paintInstall();return r;
 }).catch(()=>null):Promise.resolve(null);
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;paintInstall()});
 window.addEventListener('appinstalled',()=>{installed=true;prompt=null;paintInstall()});
 function paintInstall(){
  const slot=q('[data-ac-install]');if(!slot)return;
  slot.innerHTML=installed?'<b>Приложение запущено отдельно</b>':prompt?btn('install','Установить ATLASWOW',true):btn('how','Как установить');
 }
 function state(t,p=-1){
  progress=t;progressPct=p;
  const msg=q('[data-ac-progress]'),z=q('[data-ac-bar]');
  if(msg)msg.textContent=t;
  if(z){z.hidden=p<0;z.value=Math.max(0,p)}
  for(const n of root?.querySelectorAll('[data-ac=save],[data-ac-spec],[data-ac=remove],[data-ac=refresh]')||[])n.disabled=busy;
 }
 async function readIndex(){
  if(!('caches' in window))throw Error('cache');
  const raw=await caches.match(meta,{cacheName:prefix});
  const data=raw?await raw.json():{};
  const safe=e=>e&&typeof e.cache==='string'&&e.cache.startsWith(prefix+'@');
  return {shell:safe(data.shell)?data.shell:null,guides:Array.isArray(data.guides)?data.guides.filter(e=>safe(e)&&lookup(e.k)):[]};
 }
 async function commit(index,obsolete){
  const manifest=await caches.open(prefix);
  await manifest.put(meta,new Response(JSON.stringify(index),{headers:{'Content-Type':'application/json'}}));
  for(const r of obsolete.filter(Boolean))if(r.cache.startsWith(prefix+'@'))await caches.delete(r.cache).catch(()=>{});
 }
 async function fetchPublic(path){
  const u=new URL(path,base);
  if(u.origin!==location.origin||!u.href.startsWith(base))throw Error('origin');
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),22000);
  try{
   const r=await fetch(u,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{'X-Atlas-Direct':'1'},signal:ctrl.signal});
   if(!r.ok||r.status!==200||r.type==='opaque'||r.redirected)throw Error('fetch');
   return r;
  }finally{clearTimeout(timer)}
 }
 async function add(cache,file,required=true){
  try{
   const res=await fetchPublic(file),mime=(res.headers.get('Content-Type')||'').toLowerCase();
   if(mime.includes('text/html')||mime.includes('xhtml'))throw Error('html');
   if(/\.js(?:\?|$)/.test(file)&&!/javascript|ecmascript/.test(mime))throw Error('script');
   if(/\.css(?:\?|$)/.test(file)&&!mime.includes('text/css'))throw Error('style');
   let obj;
   if(/\.json$/.test(file))obj=await res.clone().json();
   await cache.put(new URL(file,base).href,res);
   return obj||true;
  }catch(err){if(required)throw err;return false}
 }
 async function each(files,fn){
  let i=0,error=null;
  const run=async()=>{while(i<files.length&&!error){const file=files[i++];try{await fn(file)}catch(e){error=e}}};
  await Promise.all(Array.from({length:6},run));
  if(error)throw error;
 }
 async function snapshot(s){
  if(!ready||!await worker)throw Error('worker');
  if(!navigator.serviceWorker.controller){
   await Promise.race([navigator.serviceWorker.ready,new Promise((_,fail)=>setTimeout(()=>fail(Error('worker')),10000))]);
  }
  const old=await readIndex(),k=key(s),id=AtlasLoadouts[k].raid.specID;
  const stem=prefix+'@'+Date.now()+'-'+Math.random().toString(36).slice(2);
  const shell={cache:stem+'-core'},entry={cache:stem+'-'+id,k,at:Date.now(),missing:0};
  const files=new Set(['assets/atlas.svg','assets/capital.webp','assets/midnight-logo.png','manifest.webmanifest','assets/app-192.png','assets/app-512.png']);
  const c=await caches.open(shell.cache),g=await caches.open(entry.cache);
  try{
   state('Проверяем версию приложения…',2);
   const index=await fetchPublic('./'),html=await index.clone().text();
   const release=html.match(/<meta\s+name=["']atlas-release["']\s+content=["']([.\d]+)["']/i)?.[1];
   if(!release||release!==document.querySelector('meta[name=atlas-release]')?.content)throw Error('release');
   for(const hit of html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["'](?:\.\/)?([\w-]+\.(?:js|css)(?:\?v=[\d.]{1,14})?)["']/gi))files.add(hit[1]);
   for(const f of ['atlas.js','companion.js','codex.js','loadout-data.js'])if(!Array.from(files).some(n=>n.split('?')[0]===f))throw Error('release');
   await c.put(base,index);
   for(const font of ['manrope-cyrillic-wght-normal.woff2','manrope-latin-wght-normal.woff2','plex-400.woff','plex-700.woff','cinzel-latin-600-normal.woff2','cormorant-garamond-cyrillic-700-normal.woff2','cormorant-garamond-latin-700-normal.woff2','lora-cyrillic-wght-normal.woff2','lora-latin-wght-normal.woff2'])files.add('assets/fonts/'+font);
   for(const x of specs()){
    const slug=window.SPEC_ICON_SLUGS?.[key(x)];
    if(window.SPEC_ICON_LOCAL?.[slug]&&/^[\w-]+$/.test(slug))files.add('assets/spec-icons/'+slug+'.jpg');
    files.add('assets/creation/class-'+x.cls+'.webp');
   }
   let done=0;
   await each([...files],async file=>{
    const essential=!file.startsWith('assets/');
    if(!await add(c,file,essential))entry.missing++;
    state('Сохраняем приложение · '+(++done)+' / '+files.size,3+42*done/files.size);
   });
   let book;
   await each(['books','levels','loadouts','variants','gear'],async part=>{
    const value=await add(g,'assets/'+part+'/'+id+'.json');
    if(part!=='loadouts'&&value.key!==k)throw Error('format');
    if(part==='books')book=value;
   });
   if(!book.book||book.id!==id)throw Error('format');
   const art=new Set(['assets/spec-art/'+s.cls+'-'+s.id+'.webp']);
   for(const a of Object.values(book.book))if(/^[\w-]+$/.test(a.icon||''))art.add('assets/spells/'+a.icon+'.jpg');
   done=0;
   await each([...art],async file=>{
    if(!await add(g,file,false))entry.missing++;
    state('Сохраняем иллюстрации · '+(++done)+' / '+art.size,46+53*done/art.size);
   });
   entry.release=release;shell.release=release;
   const outdated=old.guides.filter(z=>z.k===k);
   await commit({shell,guides:[entry,...old.guides.filter(z=>z.k!==k)]},[old.shell,...outdated]);
   return entry;
  }catch(e){
   await Promise.allSettled([caches.delete(shell.cache),caches.delete(entry.cache)]);throw e;
  }
 }
 async function remove(k){
  const old=await readIndex(),guides=old.guides.filter(e=>e.k!==k),obsolete=old.guides.filter(e=>e.k===k);
  if(!guides.length)obsolete.push(old.shell);
  await commit({guides,shell:guides.length?old.shell:null},obsolete);
 }
 async function library(){
  const region=q('[data-ac-library]');if(!region)return;
  try{
   const data=await readIndex();
   if(!region.isConnected)return;
   region.innerHTML=data.guides.length?data.guides.map(e=>'<article data-ac-key="'+esc(e.k)+'"><div><a href="#spec/'+esc(e.k)+'/raid/single/fight/begin">'+esc(title(lookup(e.k)))+' ↗</a><small>Сохранено '+stamp(e.at)+(e.missing?' · без части изображений':'')+(e.release!==document.querySelector('meta[name=atlas-release]')?.content?' · обнови гайд':'')+'</small></div><div class="de-row">'+btn('refresh','Обновить')+btn('remove','Удалить')+'</div></article>').join(''):'<p>Пока нет сохранённых гайдов.</p>';
  }catch{region.textContent='Браузер ограничил доступ к локальному хранилищу.'}
  state(progress,progressPct);
 }
 async function update(k,removeOnly=false){
  if(busy||!lookup(k))return;busy=true;state(removeOnly?'Удаляем копию…':'Подготовка…',1);
  try{
   const action=()=>removeOnly?remove(k):snapshot(lookup(k));
   const result=navigator.locks?await navigator.locks.request(prefix,action):await action();
   state(removeOnly?'Локальная копия удалена.':'Гайд сохранён. '+(result.missing?'Некоторые изображения недоступны. ':'')+'Открой его из списка ниже.');
  }catch(e){
   state(e.message==='worker'?'Для офлайн-доступа открой сайт через HTTPS в браузере с поддержкой сервис-воркеров.':e.message==='release'?'Версия приложения изменилась. Обнови страницу и повтори сохранение.':e.name==='QuotaExceededError'?'Недостаточно места. Удали ненужную копию и повтори.':'Сохранить гайд не удалось. Проверь подключение. Предыдущая копия не изменилась.');
  }finally{busy=false;await library()}
 }
 function prefs(){
  try{const p=JSON.parse(localStorage.getItem(notices)||'{}');return p&&typeof p==='object'?p:{}}catch{return {}}
 }
 function write(p){
  try{localStorage.setItem(notices,JSON.stringify(p));return true}catch{noticeText='Настройки недоступны. Разреши сайту использовать хранилище.';paintNotices();return false}
 }
 async function feed(name){
  const filename='assets/'+name+'.json';
  if((location.hostname.endsWith('.chatgpt.site')||location.hostname==='atlaswow.ru')){
   try{
    const r=await fetch('https://vladgavrikov72.github.io/monk-midnight/atlas/'+filename,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)});
    if(r.ok){const d=await r.json();if(d.schema===1)return d}
   }catch{}
  }
  return (await fetchPublic(filename)).json();
 }
 function paintNotices(){
  const target=q('[data-ac-alerts]');if(!target)return;
  const p=prefs(),available='Notification' in window&&ready;
  const last=p.message&&p.message.at?'<p class="ac-announcement">'+esc(p.message.body)+' <a href="'+(p.message.target==='news'?'#news':'#app')+'">'+stamp(p.message.at)+'</a></p>':'';
  target.innerHTML='<div class="de-row">'+btn('watch',p.enabled?'Отключить проверку':'Включить проверку',!p.enabled)+
   (p.enabled&&available?btn('notify',p.system?'Отключить уведомления':'Системные уведомления'):'')+btn('check','Проверить сейчас')+'<a href="#news">Новости ↗</a></div>'+
   '<p role="status" class="de-note">'+esc(noticeText||(p.checked?'Последняя проверка · '+stamp(p.checked):'Проверка ещё не проводилась.'))+'</p>'+last+
   (Array.isArray(p.changed)&&p.changed.length?'<div class="ac-links">'+p.changed.filter(lookup).map(k=>'<a href="#spec/'+esc(k)+'/raid/single/talent/begin">'+esc(title(lookup(k)))+' ↗</a>').join('')+'</div>':'');
  if(checking)for(const b of target.querySelectorAll('button'))b.disabled=true;
 }
 async function check(automatic=false){
  const p=prefs();
  if(checking||automatic&&(!p.enabled||document.hidden||Date.now()-attempt<900000))return;
  attempt=Date.now();checking=true;noticeText='Сверяем публикации и билды…';paintNotices();
  try{
   const [news,watch,book]=await Promise.allSettled([feed('news'),feed('watch'),fetchPublic('loadout-data.js').then(r=>r.text()).then(t=>JSON.parse(t.replace(/^\s*window\.AtlasLoadouts\s*=\s*/,'').replace(/;\s*$/,'')))]);
   const changed=new Set(),updated=new Set();
   let patches=[],checked=0;
   const articles=news.value?.items;
   if(Array.isArray(articles)&&news.value.schema===1&&news.value.status!=='unavailable'){
    const rows=articles.filter(x=>x&&['all','retail'].includes(x.edition)&&/^blizzard-\d+$/.test(x.id)&&(/hotfix|patch notes|content update/i.test(x.sourceTitle)||x.tags?.some(t=>t==='Исправления'||t==='Обновление')));
    const ids=rows.map(x=>x.id+'@'+String(x.updatedAt||x.date).slice(0,32));
    if(p.news)patches=rows.filter((x,i)=>!p.news.includes(ids[i]));
    p.news=ids.slice(0,100);checked++;
   }
   if(watch.value?.schema===1&&watch.value.specs){
    const map={...p.pages};
    let found=0;
    for(const s of specs()){
     const k=key(s),row=watch.value.specs[k]?.pages?.talents;
     if(!row?.digest||row.status==='unavailable')continue;
     if(map[k]&&map[k]!==row.digest)changed.add(k);
     map[k]=row.digest;found++;
    }
    if(found){p.pages=map;checked++}
   }
   if(book.value){
    const codes={...p.codes};let found=0;
    for(const s of specs()){
     const k=key(s),row=book.value[k];
     if(!row?.raid?.code||!row?.keys?.code)continue;
     const code=row.raid.code+' '+row.keys.code;
     if(codes[k]&&codes[k]!==code)updated.add(k);
     codes[k]=code;found++;
    }
    if(found){p.codes=codes;checked++}
   }
   if(!checked)throw Error('offline');
   const bits=[];
   if(patches.length)bits.push('Новости об обновлениях · '+patches.length);
   if(updated.size)bits.push('Изменились основные коды ATLASWOW · '+updated.size);
   if(changed.size)bits.push('Method обновил страницы талантов · '+changed.size);
   p.checked=Date.now();
   if(bits.length){
    p.message={at:p.checked,body:bits.join('. '),target:patches.length?'news':'app'};
    p.changed=[...new Set([...updated,...changed])];
   }
   noticeText=(bits.length?'Обнаружены изменения.':'Новых изменений с предыдущей сверки нет.')+(checked<3?' Часть источников недоступна.':'')+' '+stamp(p.checked);
   if(!write(p))return;
   if(bits.length&&p.enabled&&p.system&&'Notification' in window&&Notification.permission==='granted'){
    try{
     const reg=await worker;
     await reg.showNotification('ATLASWOW · Билды и патчи',{body:p.message.body,tag:'atlas-guides',icon:new URL('assets/app-192.png',base).href,data:{target:p.message.target}});
    }catch{noticeText+=' Система не показала уведомление.'}
   }
  }catch{noticeText='Проверить изменения не удалось. Попробуй снова при стабильном подключении.'}
  finally{checking=false;paintNotices()}
 }
 async function alerts(action){
  if(checking)return;
  const p=prefs();
  if(action==='watch'){
   p.enabled=!p.enabled;
   if(!p.enabled)p.system=false;
   if(!write(p))return;
   if(p.enabled)return check();
   noticeText='Проверка и системные уведомления отключены.';
  }else if(action==='notify'){
   if(!p.system){
    let permission='denied';
    try{permission=await Notification.requestPermission()}catch{}
    if(permission!=='granted'){noticeText='Браузер не разрешил уведомления. Результаты можно смотреть здесь.';paintNotices();return}
   }
   p.system=!p.system;
   noticeText=p.system?'Системные уведомления включены.':'Системные уведомления отключены.';
   write(p);
  }else return check();
  paintNotices();
 }
 const auto=()=>{if(prefs().enabled)check(true)};
 window.addEventListener('online',auto);
 document.addEventListener('visibilitychange',auto);
 setInterval(auto,60*60*1000);
 window.addEventListener('load',auto,{once:true});
 function render(path){
  const s=lookup(path)||lookup(selected)||specs()[0];
  selected=key(s);
  return '<section class="de localized-explicit" id="ac-app">'+AtlasDesk.head('Все разделы','ATLASWOW с собой','Сохрани гайд на устройстве или перенеси экипировку из игры вручную.')+
    '<div class="de-body wrap"><div id="de-sync"></div>'+
    '<section class="ac-install"><img src="assets/app-192.png" alt="" width="68" height="68"><div><h2>Приложение ATLASWOW</h2><p>Быстрый доступ с домашнего экрана или рабочего стола.</p></div><div data-ac-install></div></section>'+
    '<details class="ac-how"><summary>Установка на телефоне и компьютере</summary><p>В Chrome или Edge открой меню страницы и выбери установку приложения. В Safari на iPhone или iPad открой «Поделиться» и выбери «На экран Домой». Способ установки зависит от браузера. Чтобы читать без сети, сохрани гайд отдельно в установленном приложении.</p></details>'+
    '<div class="ac-columns"><section class="ac-copy"><span class="ac-over">На устройстве</span><h2>Гайды без сети</h2>'+
    '<p>Сохрани одну специализацию с рейдом и М+, талантами, экипировкой, прокачкой и тренировками. Для видео, музыки, внешних ссылок и поиска персонажей нужен интернет.</p>'+
    '<label>Специализация<select data-ac-spec>'+specs().map(x=>'<option value="'+esc(key(x))+'" '+(selected===key(x)?'selected':'')+'>'+esc(title(x))+'</option>').join('')+'</select></label>'+
    '<div class="de-row">'+btn('save','Сохранить гайд',true)+'<a data-ac-open href="#spec/'+esc(selected)+'">Открыть гайд ↗</a></div>'+
    '<progress hidden max="100" data-ac-bar aria-label="Сохранение"></progress><p role="status" class="de-note" data-ac-progress></p>'+
    '<div data-ac-library></div><small>Копии обновляются вручную. Браузер может освободить место и удалить их. Личные профили и импорт в копии не записываются.</small></section>'+
    '<section class="ac-addon"><span class="ac-over">WoW Retail · 12.1.7</span><h2>Вещи из игры</h2>'+
    '<p>Atlas Companion переносит надетые вещи, уровни, постоянные чары и установленные камни. В тексте будет имя AtlasHero без ника и сервера.</p>'+
    '<a class="de-main" href="assets/AtlasCompanion.zip" download="AtlasCompanion.zip">Скачать аддон · ZIP</a>'+
    '<ol><li>Закрой игру. Распакуй папку <b>AtlasCompanion</b> в <code>_retail_/Interface/AddOns/</code>.</li>'+
    '<li>Включи аддон при выборе героя. Вне боя введи в чат <code>/aatlas</code>.</li>'+
    '<li>Скопируй выделенный текст. В разделе <a href="#plan">«Мой герой»</a> выбери ту же специализацию и открой «Импорт из игры».</li></ol>'+
    '<small>Экспорт запускается только по команде. Аддон не отправляет сообщения, не загружает профиль и не переносит таланты.</small></section></div>'+
    '<section class="ac-alerts"><span class="ac-over">Изменения</span><h2>Патчи и билды</h2>'+
    '<p>Сверяем новости Blizzard об обновлениях, основные коды ATLASWOW и страницы талантов Method. Первая проверка запоминает текущую версию. При включённой проверке изменения ищем при открытии и возврате в приложение, затем раз в час на активной вкладке. При закрытом приложении уведомлений нет.</p>'+
    '<div data-ac-alerts></div></section></div></section>';
 }
 async function clicked(e){
  const b=e.target.closest('button[data-ac]');if(!b||!root?.contains(b))return;
  const act=b.dataset.ac;
  if(act==='how'){const detail=q('.ac-how');detail.open=true;detail.scrollIntoView({block:'nearest'});return}
  if(act==='install'&&prompt){const event=prompt;prompt=null;try{await event.prompt();await event.userChoice}catch{}paintInstall();return}
  if(act==='save')return update(selected);
  if(act==='refresh'||act==='remove'){
   const k=b.closest('[data-ac-key]').dataset.acKey;
   if(act==='remove'&&!window.confirm('Удалить копию «'+title(lookup(k))+'» с этого устройства?'))return;
   return update(k,act==='remove');
  }
  if(['check','watch','notify'].includes(act))return alerts(act);
 }
 function mount(){
  root=document.querySelector('#ac-app');if(!root)return;
  window.AtlasSync?.mount();
  root.addEventListener('click',clicked);
  q('[data-ac-spec]').onchange=e=>{selected=e.target.value;q('[data-ac-open]').href='#spec/'+selected};
  paintInstall();paintNotices();library();
  state(progress,progressPct);
 }
 function destroy(){root?.removeEventListener('click',clicked);root=null}
 return Object.freeze({render,mount,destroy});
})();
