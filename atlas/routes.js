/* Atlas • Midnight S2. Order matches encounterKeys.
   Direct author links for Keystone.guru. MDT imports are a separate set from Tactyks. */
(() => {
 'use strict';
 const catalog = [
  {name:"Алтарь Клыков", slug:"altar-of-fangs", key:"qak6G3Uvs", version:"1.0.1",
   pulls:19, forces:100.2, sha256:"42a194a1bfe5d270aa8ed05a308d4d761bcfef73080f6fcf31640784834f1b89",
   maps:[
    ["+2–+14","Для сборной группы","Neflyn","ZJoHIh2/nefs-simple-pug-route-v1"],
    ["+12–+20","Для сыгранной группы","Supers","AZqt8I5/supers-12-20"],
    ["+20–+23","Высокий ключ","firinn","TeoEAHz/altar-20-23-double-writhe-lust"]
   ]},
  {name:"Закоулок душегубов", slug:"murder-row", key:"mWO70E5hA", version:"1.0.0",
   pulls:18, forces:100.5, sha256:"1297ef76e783751ea4356309beff48bd25652c17bb572d0c08a1606ade6e24a1",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","BNzZ8p6/nefs-simple-pug-route"],
    ["+12–+20","Для сыгранной группы","Supers","ufA3HPI/supers-12-20"],
    ["+19–+25","В обход големов","Gerkin","oT3mHtH/mr-s2-golem-skips"]
   ]},
  {name:"Берлога Налоракка", slug:"den-of-nalorakk", key:"b69_rKkRL", version:"1.0.2",
   pulls:17, forces:100.1, sha256:"6ebf080aa0c39212bd8575a6517f74ab2c11c4f7d8cc9c239ebf4a5cb3bc4229",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","YTzmeiV/nefs-simple-pug-route-v1"],
    ["+12–+18","Для сыгранной группы","titankuo","cAp5rSh/tk-den-of-nalorakk"],
    ["+18–+25","Высокий ключ","Ogast#2605","f5whRRN/den-of-nalorakk"]
   ]},
  {name:"Слепящая долина", slug:"the-blinding-vale", key:"HLI3Wq7sA", version:"1.0.1",
   pulls:15, forces:100.3, sha256:"43d41b3142828a904226985259bf0d9ff1e9353469f78208da885510374ada1a",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","zjJF4vG/nefs-simple-pug-route"],
    ["+12–+18","Для сыгранной группы","titankuo","kjqaehu/tk-the-blinding-vale"],
    ["+20–+22","С разбойником","firinn","KRBVKiW/vale-20-22-rogue-tech"]
   ]},
  {name:"Арена Шрама Бездны", slug:"voidscar-arena", key:"1s56kmJ_N", version:"1.0.0",
   pulls:16, forces:100.7, sha256:"5cc8733a9034f1a26cb8ce6deae8bc8a67d2eaed4271fecfefe4371cc58f8d1b",
   maps:[
    ["+2–+15","Базовый маршрут","xWolfey","KS5YPtz/primal-arena-wolf"],
    ["+12–+20","Для сыгранной группы","Supers","QSVb0lI/supers-12-20"],
    ["+22","Высокий ключ","lazarus114","HfZx1SG/main"]
   ]},
  {name:"Гробница королей", slug:"kings-rest", key:"U22_Bys16", version:"1.0.0",
   pulls:18, forces:101.5, sha256:"dab4abeb1a1e8c8124a9a59853afce8c34f75aa96c14bcc1d29ce17e36353a29",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","zeuy01S/nefs-simple-pug-route"],
    ["+12–+18","Для сыгранной группы","titankuo","mi2LtXU/tk-kings-rest"],
    ["+20–+22","Два пропуска","firinn","rmqKg5d/kr-20-double-skip"]
   ]},
  {name:"Храм Сетралисс", slug:"temple-of-sethraliss", key:"1pqM1h0ez", version:"1.0.1",
   pulls:19, forces:100.4, sha256:"c516a7e5277c29d218fb2a2e69a4538e851c5e6cff704d0884fb10dede4f2ef3",
   maps:[
    ["+2–+13","Для сборной группы","Neflyn","jIfDwJh/nefs-simple-pug-route"],
    ["+12–+18","Для сыгранной группы","titankuo","xfXGMu5/tk-temple-of-sethraliss"],
    ["+20–+25","Высокий ключ","lazarus114","gGC760J/main"]
   ]},
  {name:"Рубиновые Омуты Жизни", slug:"ruby-life-pools", key:"IEtQSuWgA", version:"1.0.2",
   pulls:14, forces:100.2, sha256:"d67ecce90b29248ec1272a41631c194dfb7441642687b320bf77f80540aa0509",
   maps:[
    ["+2–+14","Для сборной группы","Neflyn","o8vsoU3/nefs-simple-pug-route"],
    ["+12–+18","Для сыгранной группы","titankuo","nVXvDXZ/tk-ruby-life-pools"],
    ["+20–+22","Высокий ключ","firinn","KjGJ0CN/rlp-20-22-final"]
   ]}
 ];
 const icons={
  map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
  arrow:'<path d="M6 18 18 6M6 6h12v12"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
  link:'<path d="m9 15 6-6m-5-2 2-2a5 5 0 0 1 7 7l-2 2m-3 3-2 2a5 5 0 0 1-7-7l2-2"/>'
 };
 const icon=id=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[id]+'</svg>';
 const ext=' target="_blank" rel="noopener noreferrer"';
 const outbound=(href,label)=>'<a href="'+href+'"'+ext+'>'+label+icon('arrow')+'</a>';
 const mapURL=(row,n)=>'https://keystone.guru/route/'+row.slug+'/'+row.maps[n][3];
 const feedback='<div class="kr-feedback" role="status" aria-live="polite"></div>';
 const routeRow=(row,[level,desc,author],n)=>{
  const label='Скопировать ссылку на маршрут '+author+' для ключей '+level;
  return '<li class="kr-item"><div class="kr-actions"><span class="kr-level">'+level+'</span>'+
   '<div class="kr-meta"><strong>'+desc+'</strong><span>'+author+'</span></div>'+
   outbound(mapURL(row,n),'Карта')+'<button type="button" class="kr-link" data-kr-copy="'+n+'" aria-label="'+label+'" title="'+label+'">'+icon('link')+'</button></div>'+feedback+'</li>';
 };
 function render(i){
  if(!/^[0-7]$/.test(String(i)))return '';
  const row=catalog[+i];
  return '<section class="kr" data-atlas-route="'+i+'" aria-label="Маршруты · '+row.name+'">'+
   '<h3 class="kr-heading">'+icon('map')+'Маршруты <span>'+row.name+'</span></h3>'+
   '<div class="kr-feature"><div class="kr-actions"><div class="kr-info"><strong>Маршрут для сборной группы</strong>'+
    '<span>'+row.pulls+' пулов <i>·</i> '+row.forces.toLocaleString('ru-RU')+'% сил противника</span></div>'+
    '<button type="button" data-kr-copy="mdt" class="kr-mdt">'+icon('copy')+'Скопировать MDT</button></div>'+feedback+
    '<div class="kr-credit">'+outbound('https://www.method.gg/guides/dungeons/'+row.slug,'Tactyks · Method')+outbound('https://wago.io/'+row.key,'Wago '+row.version)+
     '<details><summary>Как импортировать</summary><p>Скопируйте строку MDT. В игре введите <code>/mdt</code>, выберите «Импорт» (Import) в Mythic Dungeon Tools и вставьте строку. Перед стартом проверьте маршрут с группой.</p></details></div></div>'+
   '<div class="kr-source"><strong>Другие маршруты</strong>'+outbound('https://keystone.guru/routes/expansion/midnight/season/2','Keystone.guru')+'</div>'+
   '<ul class="kr-list">'+row.maps.map((entry,j)=>routeRow(row,entry,j)).join('')+'</ul>'+
   '<p class="kr-hint">Для импорта одного из этих маршрутов откройте карту и нажмите «Copy MDT string».</p></section>';
 }
 async function loadMDT(row){
  const url='https://data.wago.io/api/raw/encoded?id='+row.key+'&version='+row.version;
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
  if(!response.ok||Number(response.headers.get('content-length'))>500000)throw Error();
  const data=(await response.text()).trim();
  if(!data.startsWith('!~MDT2~')||data.length>500000)throw Error();
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
  if(Array.from(new Uint8Array(hash),c=>c.toString(16).padStart(2,'0')).join('')!==row.sha256)throw Error();
  return data;
 }
 // A slower request cannot overwrite a more recent selection.
 let request=0;
 document.addEventListener('click',async event=>{
  const button=event.target.closest?.('[data-kr-copy]');
  const container=button?.closest('[data-atlas-route]');
  if(!container)return;
  const row=catalog[+container.dataset.atlasRoute];
  const type=button.dataset.krCopy, mdt=type==='mdt';
  if(!row||(!mdt&&!row.maps[+type]))return;
  const id=++request;
  const active=()=>id===request&&button.isConnected;
  const feedback=button.closest('.kr-item,.kr-feature').querySelector('.kr-feedback');
  container.querySelectorAll('.kr-feedback').forEach(el=>{el.textContent=''});
  let text;
  button.disabled=true;
  try{
   if(mdt)feedback.textContent='Загружаем маршрут с Wago…';
   text=mdt?await loadMDT(row):mapURL(row,+type);
   if(!active())return;
   await navigator.clipboard.writeText(text);
   if(active())feedback.textContent=mdt?'Строка скопирована. Вставьте её в Mythic Dungeon Tools → Импорт.':'Ссылка на карту скопирована.';
  }catch{
   if(!active())return;
   if(!text){
    feedback.textContent='Не удалось проверить строку MDT. Откройте Wago по ссылке ниже и нажмите «Copy Import String».';
    return;
   }
   feedback.textContent=mdt?'Скопируйте выделенную строку вручную.':'Скопируйте выделенную ссылку вручную.';
   const field=document.createElement('textarea');
   field.value=text;field.readOnly=true;field.rows=2;
   field.setAttribute('aria-label',mdt?'Строка импорта MDT':'Ссылка на карту');
   feedback.appendChild(field);field.focus();field.select();
  }finally{button.disabled=false}
 });
 window.AtlasRoutes={render};
})();
