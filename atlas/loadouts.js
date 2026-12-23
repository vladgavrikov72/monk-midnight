window.Loadouts=(()=>{
 'use strict';
 const sets=window.AtlasLoadouts,modes={raid:'Рейд',keys:'Ключи М+'},groups={class:'Класс',spec:'Специализация',hero:'Герой'};
 const key=s=>s.cls+'/'+s.id;
 const copyIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="7" width="12" height="14" rx="2"/><path d="M15 4V3H4v13h1"/></svg>';
 function copy(s,m,label,style=''){
  return `<button type="button" class="ld-copy ${style}" data-loadout="${key(s)}" data-variant="${m}" title="${esc(s.name+' · '+sets[key(s)][m].title)}" aria-label="Скопировать билд · ${s.name} · ${modes[m]}">${copyIcon}<span>${label}</span></button>`
 }
 function quick(s){
  return `<div class="ld-quick localized-explicit"><b>Скопировать билд</b>${copy(s,'raid','Рейд')}${copy(s,'keys','М+')}</div>`
 }
 const feature=(s,m)=>copy(s,m,'Скопировать билд · '+(m==='keys'?'М+':'Рейд'),'btn secondary ld-fast localized-explicit');
 function section(s,mode){
  const pair=sets[key(s)];
  return `<section class="ld-book localized-explicit" id="loadoutJump" aria-label="Билды и таланты">
   <div class="ld-head"><h3>Билды и таланты</h3><span>Midnight · ${pair.raid.version}</span></div>
   <div class="ld-pair">${Object.entries(modes).map(([m,title])=>{
    const b=pair[m];
    return `<article class="ld-card" data-current="${mode===m}">
     <div class="ld-head"><b>${title}</b><a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer" aria-label="Источник билда · ${title} · ${b.source}">${b.source} ↗</a></div>
     <h4>${esc(b.title)}</h4>
     <div class="ld-actions">${copy(s,m,'Скопировать билд')}<button type="button" class="ld-more" aria-controls="ld-details" aria-expanded="false" data-which="${m}">Таланты</button></div>
     <button type="button" class="ld-train" data-lesson="${m}" data-lesson-key="${key(s)}">Тренироваться с этим билдом →</button><details class="ld-raw"><summary>Строка импорта</summary><textarea rows="3" readonly aria-label="Импорт · ${title}" spellcheck="false">${b.code}</textarea></details></article>`
   }).join('')}</div>
   <div class="ld-foot"><button type="button" class="ld-compare" data-which="diff" aria-controls="ld-details" aria-expanded="false">Сравнить билды</button>
    <span>В игре открой «Таланты» → список наборов → «Импорт». Вставь код и дай набору имя.</span></div>
   <div id="ld-details" data-set="${key(s)}" hidden></div></section>`
 }
 const cache=new Map();
 function talents(id,mode,data){
   const diff=mode==='diff',sel=mode==='keys'?['keys']:diff?['raid','keys']:['raid'];
   let sections=[];
   for(const [tab,title] of Object.entries(groups)){
     let cards=sel.map(m=>{
       const other=data[m==='raid'?'keys':'raid'][tab];
       const items=data[m][tab].filter(([spell,,pts])=>!diff||!other.some(a=>a[0]===spell&&a[2]===pts));
       return {m,items}
     });
     if(cards.every(x=>!x.items.length))continue;
     sections.push(`<section class="ld-group"><h5>${title}</h5><div class="ld-cols ${diff?'ld-split':''}">${cards.map(({m,items})=>{
       const title=modes[m]+' · '+sets[id][m].hero;
       return `<div>${diff?'<b>'+esc(title)+'</b>':''}<div class="ld-talents">${items.map(([spell,name,pts,max])=>{
         const entry=data.desc[spell],rank=pts===0?'Базовый':pts+'/'+max;
         const info=`<span>${esc(name)}</span><small>${rank}</small>`;
         return entry?`<details><summary>${info}</summary><p>${esc(entry)}</p></details>`:`<div>${info}</div>`
       }).join('')||'<span>Здесь нет отдельных талантов.</span>'}</div></div>`
     }).join('')}</div></section>`)
   }
   return `<div class="ld-head"><h4>${diff?'Разница между билдами':modes[mode]+' · '+esc(sets[id][mode].title)}</h4><button type="button" class="ld-fold">Свернуть ↑</button></div>
    <p>${diff?'Здесь только те таланты, у которых отличается выбор или число вложенных очков.':'Показаны все таланты выбранного набора.'} Нажми на название, чтобы прочитать описание. Числа рядом с названием показывают ранг. Эффекты зависят от талантов и уровня героя.</p>
    ${sections.join('')}<button type="button" class="ld-fold">Свернуть таланты ↑</button>`
 }
 async function toggle(btn){
  const panel=document.getElementById('ld-details'),section=panel.closest('.ld-book');
  const mode=btn.dataset.which,wasOpen=btn.getAttribute('aria-expanded')==='true';
  const last=section.querySelector('[data-which][aria-expanded=true]');
  section.querySelectorAll('[data-which]').forEach(x=>x.setAttribute('aria-expanded',x===btn&&!wasOpen?'true':'false'));
  panel.hidden=!mode||wasOpen;panel.replaceChildren();panel.dataset.whichOpen=panel.hidden?'':mode;
  if(panel.hidden){last?.focus({preventScroll:true});if(!mode)section.scrollIntoView({block:'start'});return}
  const id=panel.dataset.set,spec=sets[id].raid.specID;
  panel.textContent='Загружаем таланты…';
  try{
    if(!cache.has(spec)){
      const res=await fetch('assets/loadouts/'+spec+'.json?v=10.0');
      if(!res.ok)throw Error('load');
      cache.set(spec,await res.json())
    }
    if(!panel.isConnected||panel.dataset.whichOpen!==mode)return;
    panel.innerHTML=talents(id,mode,cache.get(spec));
    if(panel.getBoundingClientRect().top>innerHeight*.66)panel.scrollIntoView({block:'start'})
  }catch{if(panel.dataset.whichOpen===mode)panel.textContent='Не удалось загрузить список. Сверни и открой его ещё раз. Строки импорта доступны выше.'}
 }
 async function copyBuild(btn){
  const b=sets[btn.dataset.loadout][btn.dataset.variant];
  try{
    await navigator.clipboard.writeText(b.code);window.atlasGoal?.('build_copy');
    const label=btn.querySelector('span');btn.dataset.previous??=label.textContent;
    label.textContent='Скопировано';btn.classList.add('ld-ok');
    clearTimeout(btn.restoreText);
    btn.restoreText=setTimeout(()=>{label.textContent=btn.dataset.previous;btn.classList.remove('ld-ok')},2100);
    if(!btn.closest('dialog'))toast('Билд скопирован · '+modes[btn.dataset.variant])
  }catch{
    let box=btn.closest('.ld-card')?.querySelector('.ld-raw');
    if(!box){
      box=btn.parentNode.querySelector('.ld-manual');
      if(!box){box=document.createElement('label');box.className='ld-manual localized-explicit';box.innerHTML='Скопируй выделенную строку вручную<textarea readonly rows="4" spellcheck="false"></textarea>';btn.parentNode.append(box)}
      box.querySelector('textarea').value=b.code;
    }
    box.open=true;
    const field=box.querySelector('textarea');field.focus();field.select();
    toast('Скопируй выделенную строку вручную')
  }
 }
 document.addEventListener('click',e=>{
   const copy=e.target.closest('[data-loadout]');if(copy)return copyBuild(copy);
   const more=e.target.closest('.ld-book [data-which],.ld-book .ld-fold');if(more)return toggle(more);
   if(e.target.matches('.ld-raw textarea,.ld-manual textarea'))e.target.select()
 });
 return {section,quick,feature}
})();

/* The class catalogue can open the same two builds without navigating away. */
(()=>{
 let dialog;
 function show(id,first){
  const c=classBy(id),all=specsFor(id);
  if(!c||!all.length)return;
  if(!dialog){
   dialog=document.createElement('dialog');dialog.className='ld-dialog localized-explicit';
   dialog.setAttribute('aria-labelledby','ld-dialog-title');
   document.body.append(dialog);
   dialog.addEventListener('close',()=>{dialog.replaceChildren();document.documentElement.classList.remove('ld-lock')});
   dialog.addEventListener('click',e=>{
    if(e.target.closest('[data-ld-end]'))dialog.close();
    if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()}
   });
   window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()})
  }
  dialog.style.setProperty('--accent',c.color);
  dialog.innerHTML=`<div class="ld-dhead"><h2 id="ld-dialog-title">${c.name}</h2><button data-ld-end aria-label="Закрыть" type="button">×</button></div>
    <div class="ld-body"><div class="ld-choices" role="group" aria-label="Специализации">${all.map(s=>`<button type="button" data-ld-spec="${s.id}">${icon(s)}${s.name}</button>`).join('')}</div>
    <div class="ld-target"></div></div>`;
  function choose(s){
   dialog.querySelectorAll('[data-ld-spec]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.ldSpec===s.id)));
   dialog.querySelector('.ld-target').innerHTML=window.Loadouts.section(s,content);
  }
  dialog.querySelectorAll('[data-ld-spec]').forEach(x=>x.onclick=()=>choose(all.find(s=>s.id===x.dataset.ldSpec)));
  choose(all.find(s=>s.id===first)||all[0]);
  document.documentElement.classList.add('ld-lock');dialog.showModal();
 }
 document.addEventListener('click',e=>{const open=e.target.closest('[data-ld-open]');if(open)show(open.dataset.ldOpen,open.dataset.first)});
})();
