/* Self-contained, Russian help for rotations and specializations. */
window.AtlasBook=(()=>{
 'use strict';
 const {byId,byTerm,books}=window.AtlasLexicon;
 const norm=s=>String(s||'').replaceAll('ё','е').replaceAll('’',"'").toLowerCase().trim();
 const groupLabel={base:'Базовые',class:'Класс',spec:'Специализация',apex:'Вершина'};
 const cache=new Map(),info=new WeakMap();
 const make=(tag,cls,label)=>{
  const el=document.createElement(tag);el.className=cls;
  if(label!=null)el.textContent=label;
  return el
 };
 const button=(cls,label)=>{let b=make('button',cls,label);b.type='button';return b};
 const view=()=>document.querySelector('#passiveJump');
 let active=null,pinned=false,focusBack=false,hideTimer;
 const tip=make('aside','skill-popup localized-explicit');
 tip.id='atlasSkillHelp';tip.hidden=true;tip.setAttribute('role','dialog');
 tip.setAttribute('aria-label','Справка об умении');
 document.body.append(tip);
 function close(restore=false){
  clearTimeout(hideTimer);const a=active;
  active=null;pinned=false;tip.hidden=true;tip.replaceChildren();
  if(!a)return;
  a.setAttribute('aria-expanded','false');
  if(restore&&a.isConnected){focusBack=true;a.focus({preventScroll:true});focusBack=false}
 }
 function position(){
  if(!active)return;
  if(!active.isConnected)return close();
  const r=active.getBoundingClientRect(),h=tip.offsetHeight,w=tip.offsetWidth;
  const top=(document.querySelector('.top')?.getBoundingClientRect().bottom||0)+7;
  const bottom=Math.min(innerHeight,document.querySelector('.phone-nav')?.getBoundingClientRect().top||innerHeight)-8;
  const below=r.bottom+8,above=r.top-8-h;
  let y=above>top?above:below;
  if(y+h>bottom)y=Math.max(top,bottom-h);
  tip.style.top=Math.round(y)+'px';
  tip.style.left=Math.max(9,Math.min(innerWidth-w-9,r.left+r.width*.5-w*.5))+'px'
 }
 function show(el,lock){
  if(!el||focusBack||(pinned&&!lock))return;
  clearTimeout(hideTimer);
  if(el===active&&lock&&pinned){close();return}
  if(active!==el)close();
  const item=info.get(el);if(!item)return;
  active=el;pinned=lock;
  el.setAttribute('aria-expanded','true');
  const end=button('skill-x','×');end.setAttribute('aria-label','Закрыть подсказку');end.onclick=()=>close(true);
  tip.replaceChildren(end,make('span','skill-type',item.kind),make('h3','',item.name),make('p','',item.text));
  const box=view();
  if(box){
   const hero=books[box.dataset.key].heroes.find(h=>norm(h)===norm(item.name));
   const row=box.rows?.find(x=>x[3]===item.id||norm(x[1])===norm(item.name));
   if(hero||row){
    const go=button('skill-go',hero?'Пассивки ветки «'+hero+'» ↓':'Найти в пассивках ↓');
    go.onclick=()=>{
     close();box.querySelector('input').value=hero?'':row[1];
     box.group=hero||'all';box.limit=hero?999:6;draw(box);
     box.scrollIntoView({block:'start'});box.querySelector('input').focus({preventScroll:true})
    };
    tip.append(go)
   }
  }
  tip.hidden=false;position();
  if(lock)end.focus({preventScroll:true})
 }
 function leave(){clearTimeout(hideTimer);if(!pinned)hideTimer=setTimeout(()=>close(),145)}
 const term=e=>e.target.closest?.('button.skill-term');
 document.addEventListener('pointerover',e=>{const el=term(e);if(el&&e.pointerType==='mouse'&&!el.contains(e.relatedTarget))show(el,false)});
 document.addEventListener('pointerout',e=>{const el=term(e);if(el&&!el.contains(e.relatedTarget))leave()});
 tip.addEventListener('pointerenter',()=>clearTimeout(hideTimer));
 tip.addEventListener('pointerleave',leave);
 document.addEventListener('focusin',e=>{if(term(e))show(term(e),false);else if(!tip.contains(e.target))close()});
 document.addEventListener('focusout',e=>{if(term(e)&&!tip.contains(e.relatedTarget))leave()});
 document.addEventListener('click',e=>{const t=term(e);if(t){e.preventDefault();show(t,true)}else if(!tip.contains(e.target))close()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();close(true)}});
 window.addEventListener('scroll',()=>{if(!active)return;if(pinned||active.matches(':hover,:focus-visible'))position();else close()},{passive:true});
 window.addEventListener('resize',position,{passive:true});window.addEventListener('hashchange',()=>close());
 function decorate(entry){
  const item=byTerm[norm(entry.term)]||byId[entry.id];
  if(!item)return;
  const alias=entry.name.startsWith('«');
  const el=button('wow-link skill-term',alias?entry.name:item.name);
  info.set(el,item);el.setAttribute('aria-expanded','false');el.setAttribute('aria-controls',tip.id);
  el.setAttribute('aria-haspopup','dialog');el.dataset.kind=item.kind;el.dataset.name=item.name;
  return el
 }
 function section(s){
  const key=s.cls+'/'+s.id;
  return '<article id="passiveJump" data-key="'+key+'" class="skillbook panel anchor localized-explicit"><div class="skill-top"><div><div class="section-tag">Книга заклинаний · 12.1.7</div><h2>Пассивные умения</h2></div><label class="skill-search"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" placeholder="Название или эффект" aria-label="Поиск по пассивным умениям"></label></div><div class="skill-filters" role="group" aria-label="Ветки талантов"></div><div class="skill-count" role="status">Загружаем книгу…</div><div class="skill-grid"></div><div class="skill-bottom"></div><p class="skill-foot">Здесь собраны все варианты для специализации. В бою действуют изученные таланты выбранной ветки. Значения приведены для базового ранга и могут меняться с билдом и экипировкой.</p></article>'
 }
 function draw(box){
  if(!box?.rows)return;
  const q=norm(box.querySelector('input').value);
  const rows=box.rows.filter(([g,name,txt,id,en])=>(box.group==='all'||g===box.group)&&(!q||norm([g,groupLabel[g],name,txt,en,id].join(' ')).includes(q)));
  const list=box.querySelector('.skill-grid'),bottom=box.querySelector('.skill-bottom');
  const count=box.querySelector('.skill-count');
  for(const b of box.querySelectorAll('[data-branch]'))b.setAttribute('aria-pressed',String(box.group===b.dataset.branch));
  count.textContent=rows.length?'Показано '+Math.min(box.limit,rows.length)+' из '+rows.length:'Совпадений нет. Измени запрос или выбери другую ветку.';
  list.replaceChildren();bottom.replaceChildren();
  for(const [g,name,txt,id,en,note] of rows.slice(0,box.limit)){
   const card=make('section','skill-card'),meta=make('div','skill-meta');
   meta.append(make('span','',groupLabel[g]||g));if(note)meta.append(make('span','',note));
   card.append(meta,make('h3','',name),make('p','',txt));card.dataset.spell=id;
   list.append(card)
  }
  if(rows.length>box.limit||box.limit>6){
   const fold=box.limit>6;
   const more=button('pill',fold?'Свернуть список ↑':'Показать все ('+rows.length+')');
   more.onclick=()=>{box.limit=fold?6:999;draw(box);if(fold)box.scrollIntoView({block:'start'})};
   bottom.append(more)
  }
  if(q||!rows.length||box.group!=='all'){
   const reset=button('pill','Сбросить фильтры');
   reset.onclick=()=>{box.querySelector('input').value='';box.group='all';box.limit=6;draw(box)};
   bottom.append(reset)
  }
 }
 async function mount(){
  if(active&&!active.isConnected)close();
  const box=view();if(!box||box.ready)return;
  box.ready=true;const key=box.dataset.key,meta=books[key];
  try{
   if(!cache.has(key)){
    const r=await fetch('assets/passives/'+meta.id+'.json?v=8',{credentials:'omit'});
    if(!r.ok)throw Error('missing');
    const data=await r.json();if(data.length!==meta.n)throw Error('invalid');
    cache.set(key,data)
   }
   if(!box.isConnected)return;
   const featured=[...document.querySelectorAll('.rotation-panel .skill-term')].map(e=>info.get(e)).filter(Boolean);
   const priority=row=>featured.some(item=>norm(item.name)===norm(row[1])||item.id===row[3])?0:featured.some(item=>norm(item.name)===norm(row[0]))?1:row[1].startsWith('Искусность')?2:row[0]==='base'?3:4;
   box.rows=cache.get(key).slice().sort((a,b)=>priority(a)-priority(b));
   box.group='all';box.limit=6;
   const filter=box.querySelector('.skill-filters');filter.replaceChildren();
   for(const g of ['all','base','class','spec',...meta.heroes,'apex']){
    if(g!=='all'&&!box.rows.some(x=>x[0]===g))continue;
    const b=button('pill',g==='all'?'Все':groupLabel[g]||g);
    b.dataset.branch=g;b.onclick=()=>{box.group=g;box.limit=6;draw(box)};filter.append(b)
   }
   box.querySelector('input').oninput=()=>{box.limit=6;draw(box)};
   draw(box)
  }catch{
   const status=box.querySelector('.skill-count'),retry=button('pill','Повторить');
   status.textContent='Не удалось загрузить список. ';status.append(retry);
   retry.onclick=()=>{box.ready=false;mount()}
  }
 }
 return{section,decorate,mount}
})();
