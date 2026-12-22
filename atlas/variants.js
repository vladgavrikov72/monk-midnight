/* Azeroth Atlas · extra complete talent builds. Source links are user-initiated. */
window.AtlasVariants=(()=>{
 'use strict';
 const cache=new Map();
 const labels={all:'Все',r:'Рейд',k:'Ключи М+',b:'Рейд и М+',d:'Вылазки'}, groups={class:'Класс',spec:'Специализация',hero:'Герой'};
 const esc=v=>String(v??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const btn=(act,label,opts='')=>'<button type="button" class="av-btn" data-av-action="'+act+'" '+opts+'>'+label+'</button>';
 const modeOf=st=>st.mode==='keys'?'k':'r';
 const inMode=(x,m)=>m==='all'||x.mode===m||x.mode==='b'&&m!=='d';
 const ico='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="7" width="13" height="14" rx="2"/><path d="M15 4V3H4v13h1"/></svg>';
 function render(st){
  return '<section class="atlas-variants localized-explicit" id="variantsJump" aria-label="Другие варианты талантов" data-av-key="'+esc(st.volume.key)+'"><div role="status">Загружаем варианты…</div></section>';
 }
 async function load(d){
  if(cache.has(d.id))return cache.get(d.id);
  if(!Number.isSafeInteger(d.id))throw Error();
  const res=await fetch('assets/variants/'+d.id+'.json?v=11.0',{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!res.ok)throw Error();
  const payload=await res.json();
  if(payload.id!==d.id||payload.key!==d.key||!Array.isArray(payload.rows)||payload.version!=='12.1.7')throw Error();
  cache.set(d.id,payload.rows);return payload.rows;
 }
 function spell(d,id,rank='',cls='av-change'){
  const a=d.book[id];if(!a)return '—';
  return '<button type="button" class="'+cls+'" data-cx-info="'+Number(id)+'" aria-expanded="false">'+esc(a.name)+(rank?' · '+rank:'')+'</button>';
 }
 function changesHTML(d,changes,current){
  const point=(p,max)=>p?spell(d,p.id,max>1?p.rank+'/'+max:''):'<span class="av-no">Не выбран</span>';
  const items=Object.entries(groups).map(([g,title])=>{
   const list=changes.filter(t=>t.g===g).sort((a,b)=>a.y-b.y||a.x-b.x);
   if(!list.length)return '';
   return '<div class="av-set"><b>'+title+' · '+list.length+'</b>'+list.map(z=>'<div class="av-delta">'+point(z.left,z.max)+'<span aria-hidden="true">→</span>'+point(z.right,z.max)+'</div>').join('')+'</div>';
  }).join('');
  return '<div class="av-delta av-col-head"><b>'+labels[current]+' · основной</b><span>→</span><b>Этот вариант</b></div>'+items;
 }
 function source(row){
  const link=/^https:\/\/(www\.method\.gg|wow\.gg|www\.soulbound\.guru)\/guides\/[a-z0-9/-]+$/.test(row.url)?row.url:'';
  const label=row.source==='Soulbound'?'Soulbound · 17.12.26':row.source;
  return link?'<a target="_blank" rel="noopener noreferrer" href="'+esc(link)+'">'+esc(label)+'&nbsp;↗</a>':esc(label);
 }
 function card(d,row,j,current){
  const a=d.book[row.spell],hasIcon=/^[\w-]+$/.test(a.icon||'');
  return '<article class="av-card" data-av-index="'+j+'">'+
   '<div class="av-meta"><span>'+labels[row.mode]+'</span>'+source(row)+'</div>'+
   '<div class="av-feature">'+(hasIcon?'<img loading="lazy" decoding="async" alt="" width="44" height="44" src="assets/spells/'+a.icon+'.jpg">':'')+
    '<div><small>'+esc(row.hero)+'</small><h4>'+esc(row.title)+'</h4></div></div>'+
   '<p>'+esc(row.note)+'</p><div class="av-highlight">'+spell(d,row.spell,'','av-spell')+'</div>'+
   '<div class="av-bottom"><div class="av-actions">'+btn('copy',ico+'<span>Скопировать код</span>','aria-label="Скопировать код · '+esc(row.title)+'"')+btn('practice','Тренироваться','aria-label="Тренироваться · '+esc(row.title)+'"')+btn('show','Открыть в дереве' ,'aria-label="Открыть в дереве · '+esc(row.title)+'"')+'</div>'+
   '<div class="av-status" role="status"></div><details class="av-adjust"><summary>Отличия от '+(current==='r'?'рейда':'М+')+' · '+row.changes.length+'</summary><div class="av-diff"></div></details>'+
   '<details class="av-string"><summary>Строка импорта</summary><textarea readonly rows="3" spellcheck="false" aria-label="Код импорта · '+esc(row.title)+'">'+esc(row.code)+'</textarea></details></div></article>';
 }
 async function copy(root,btn,code){
  const label=btn.querySelector('span'),message=root.querySelector('.av-status');
  try{
   await navigator.clipboard.writeText(code);if(!root.isConnected)return;
   label.textContent='Скопировано';message.textContent='';btn.classList.add('av-done');clearTimeout(btn.avRestore);
   btn.avRestore=setTimeout(()=>{label.textContent='Скопировать код';btn.classList.remove('av-done')},2400);
  }catch{
   const raw=root.querySelector('.av-string');raw.open=true;
   const field=raw.querySelector('textarea');field.focus();field.select();
   message.textContent='Выделил строку для ручного копирования.';
  }
 }
 async function mount(st){
  const d=st.volume,m=st.mode,root=document.getElementById('variantsJump'),current=modeOf(st);
  if(!root||root.dataset.avKey!==d.key)return;
  const nonce={};root.avNonce=nonce;const live=()=>root.isConnected&&root.avNonce===nonce&&st.volume===d&&st.mode===m;
  let rows=[];
  try{
   const data=await load(d);
   if(!live())return;
   const code=window.AtlasLoadouts[d.key][m].code;
   for(const v of data){
    try{
     if(!d.book[v.spell]||!['r','k','b','d'].includes(v.mode))continue;
     const {changes,hero}=window.AtlasTree.compareTo(d,code,v.code);
     if(!changes.length||hero!==v.hero)continue;
     rows.push({...v,changes});
    }catch{ /* Skip a row that no longer matches the installed tree. */ }
   }
   if(!rows.length)throw Error();
   rows.sort((a,b)=>Number(inMode(b,current))-Number(inMode(a,current))||a.changes.length-b.changes.length);
  }catch{
   if(live()){
    root.innerHTML='<p role="alert">Дополнительные варианты недоступны. Проверь загрузку дерева талантов.</p>'+btn('retry','Повторить');
    root.onclick=e=>{if(e.target.closest('[data-av-action=retry]'))mount(st)};
   }
   return;
  }
  const filters=['all','r','k','d'].filter(m=>rows.some(x=>inMode(x,m)));
  const showFilter=filters.some(k=>k!=='all'&&rows.filter(x=>inMode(x,k)).length!==rows.length);
  root.innerHTML='<div class="av-top"><div><small>Таланты · 12.1.7</small><h3>Другие варианты <span>'+rows.length+'</span></h3></div>'+
    (showFilter?'<div role="group" aria-label="Фильтр вариантов" class="av-filter">'+filters.map(k=>btn('filter',labels[k],'data-av-mode="'+k+'" aria-pressed="'+(k==='all')+'"')).join('')+'</div>':'')+'</div>'+
    '<p class="av-caption">Сравнение с основным билдом для '+(current==='r'?'рейда':'ключей')+'. Нажми «Тренироваться», чтобы разобрать этот билд. В дереве можно сравнить его с основным.</p>'+
    '<div class="av-grid">'+rows.map((row,i)=>card(d,row,i,current)).join('')+'</div>'+
    '<p class="av-foot">В каждом коде 34 очка класса, 34 очка специализации и 13 очков героя.'+(rows.some(x=>x.source==='Soulbound')?' Вариант Soulbound основан на сводке журналов Archon по ключам от 17 декабря 2026 года.':'')+'</p>';
  const cards=[...root.querySelectorAll('.av-card')];
  for(const [j,box] of cards.entries()){
   box.querySelector('.av-adjust').ontoggle=e=>{
    const ds=e.currentTarget,zone=ds.querySelector('.av-diff');
    if(ds.open&&!zone.hasChildNodes())zone.innerHTML=changesHTML(d,rows[j].changes,current);
   };
   const img=box.querySelector('img');if(img)img.onerror=()=>img.hidden=true;
  }
  root.onclick=e=>{
   const b=e.target.closest('button[data-av-action]');if(!b||!root.contains(b))return;
   const act=b.dataset.avAction;
   if(act==='filter'){
    for(const picker of root.querySelectorAll('[data-av-mode]'))picker.setAttribute('aria-pressed',String(b===picker));
    cards.forEach((card,j)=>card.hidden=!inMode(rows[j],b.dataset.avMode));
    return;
   }
   const box=b.closest('.av-card');if(!box)return;
   const v=rows[Number(box.dataset.avIndex)],msg=box.querySelector('.av-status');msg.textContent='';
   if(act==='copy')copy(box,b,v.code);if(act==='practice'){window.AtlasPractice.pick(st,v);return}
   if(act==='show'){
    try{if(window.AtlasTree.preview(st,v.code,v.hero+' · '+v.title))return}catch{}
    msg.textContent='Скопируй код и вставь его в поле сравнения под деревом.';
   }
  };
 }
 return Object.freeze({render,mount,load});
})();
