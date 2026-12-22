/* Azeroth Atlas · Retail talent export, schema 2. Compare in memory only. */
window.AtlasTree=(()=>{
 'use strict';
 const groups=['class','hero','spec'],labels={class:'Класс',spec:'Специализация',hero:'Герой'},cap={class:34,spec:34,hero:13};
 const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', saved=new Map();
 const safe=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=x=>String(x??'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
 const fail=msg=>{throw new Error(msg||'Не удалось разобрать код. Скопируй строку экспорта целиком из дерева талантов.')};
 const modeName=m=>m==='raid'?'Рейд':'Ключи М+';
 function extract(text){
  if(typeof text!=='string'||text.length>120000)fail('Вставь код или один профиль SimC длиной до 120 000 символов.');
  const raw=text.trim();
  if(!raw)fail('Поле пусто. Вставь строку талантов из игры или SimC.');
  if(/^[a-zA-Z0-9+/]+$/.test(raw))return raw;
  const lines=raw.split(/\r?\n/);
  if(lines.length>1800||lines.some(x=>x.length>4096))fail('Слишком большая выгрузка. Оставь только строку talents.');
  const hits=lines.filter(x=>/^\s*talents\s*=/i.test(x));
  if(!hits.length)fail('Нужен код из игры или строка talents из SimulationCraft.');
  if(hits.length!==1)fail('Найдено несколько строк talents. Сравнивай по одному набору за раз.');
  return hits[0].split(/=(.*)/s)[1].trim().replace(/^"([^"]+)"$/,'$1');
 }
 function decode(d,code){
  if(typeof code!=='string'||!/^[a-zA-Z0-9+/]{25,600}$/.test(code))fail();
  let bit=0;
  function read(n=1){
   if(bit+n>6*code.length)fail('Строка обрывается. Скопируй код до конца.');
   let x=0;
   for(let j=0;j<n;j++,bit++)x|=((abc.indexOf(code[Math.floor(bit/6)])>>(bit%6))&1)<<j;
   return x;
  }
  if(read(8)!==2)fail('Неподдерживаемая версия экспорта. Нужен код талантов для версии 12.1.7.');
  if(read(16)!==+d.id)fail('Строка относится к другой специализации. Открой её гайд и повтори сравнение.');
  let hash='';
  for(let j=0;j<16;j++)hash+=read(8).toString(16).padStart(2,'0');
  if(!/^0+$/.test(hash)&&hash!==d.hash)fail('Версия дерева в коде отличается от версии гайда. Обнови экспорт в игре.');
  const all=new Map(),paid={class:0,hero:0,spec:0};
  let hero=0;
  for(const id of d.order){
   if(!read())continue;
   const node=d.nodes[id],bought=read();
   if(!bought)continue;
   if(!node)fail();
   const [group,,,choices,max,,,,free]=node;
   const rank=read()?read(6):max,idx=read()?read(2):0;
   if(!choices[idx]||!rank||rank>max||(max>1&&idx>0))fail('В коде недопустимый ранг или вариант таланта.');
   if(group==='subTree'){hero=-choices[idx];if(!d.heroes[hero])fail();continue}
   if(!free)paid[group]+=rank;
   all.set(+id,{id:choices[idx],rank,group});
  }
  const left=code.length*6-bit;
  if(left>=6||read(left)!==0||(!paid.class&&!paid.spec))fail();
  for(const [id,n] of Object.entries(d.nodes)){
   if(n[0]==='subTree')continue;
   if(n[0]==='hero'&&n[6]!==hero){
    if(all.has(+id))fail('В коде смешаны таланты разных героев.');
    continue;
   }
   if(n[8]&&n[3][0]&&!all.has(+id))all.set(+id,{id:n[3][0],rank:n[4],group:n[0]});
  }
  if(groups.some(g=>paid[g]>cap[g]))fail('Слишком много очков в одной из веток. Проверь версию дерева.');
  const gates={};
  for(const [id,p] of all){
   const n=d.nodes[id];
   if(n[7]&&!n[8]){
    const gate=n[0]+'-'+n[7];
    if(gates[gate]===undefined)gates[gate]=[...all].reduce((sum,[other,t])=>{
     const prior=d.nodes[other];
     return sum+(prior[0]===n[0]&&!prior[8]&&prior[7]<n[7]?t.rank:0);
    },0);
    if(gates[gate]<n[7])fail('В предыдущих рядах недостаточно очков для открытия выбранного таланта.');
   }
   if(!n[8]&&n[5].length&&!n[5].some(pr=>all.get(+pr)?.rank===d.nodes[pr]?.[4]))fail('У выбранного таланта нет доступной связи с предыдущим рядом.');
   if(!d.book[p.id])fail('Этого таланта нет в локальной книге. Проверь версию дерева.');
  }
  return {all,paid,hero};
 }
 const sortTree=(a,b)=>a.y-b.y||a.x-b.x;
 function rows(d,g,hero){
  return Object.entries(d.nodes).filter(([,n])=>n[0]===g&&n[6]===(g==='hero'?hero:0)&&n[3].some(id=>id>0&&d.book[id]))
   .map(([id,[,x,y,options,max,prev,,req,free]])=>({id:+id,x,y,options:(max>1?options.slice(0,1):options).filter(i=>i>0&&d.book[i]),max,prev,req,free})).sort(sortTree);
 }
 function delta(d,a,b){
  const out=[];
  for(const g of ['class','spec','hero']){
   for(const id of new Set([...a.all.keys(),...b.all.keys()])){
    const row=d.nodes[id];if(row[0]!==g)continue;
    const left=a.all.get(id),right=b.all.get(id);
    if(left?.id===right?.id&&left?.rank===right?.rank)continue;
    out.push({id,g,left,right,y:row[2],x:row[1],max:row[4]});
   }
  }
  return out;
 }
 const mark=(a)=>'<span class="att-pic"><span aria-hidden="true">'+safe(a.name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase())+'</span>'+
  (/^[\w-]+$/.test(a.icon||'')?'<img loading="lazy" decoding="async" width="48" height="48" alt="" src="assets/spells/'+a.icon+'.jpg">':'')+'</span>';
 function tool(a,inside,cls,attrs=''){
  return '<button type="button" class="'+cls+'" data-cx-info="'+a.id+'" aria-expanded="false" '+attrs+'>'+inside+'</button>';
 }
 const btn=(act,str,picked)=>'<button type="button" class="att-action" data-att="'+act+'"'+(picked==null?'':' aria-pressed="'+picked+'"')+'>'+str+'</button>';
 const heroName=(d,b)=>d.heroes[b.hero]||'Ветка не выбрана';
 function draw(d,b,changed,g,s){
  const list=rows(d,g,b.hero),sub=g==='hero'?heroName(d,b):g==='class'?(s.className||d.guide.className||'Таланты класса'):s.name;
  let html='<div class="att-branch" data-att-graph="'+g+'"><div class="att-h"><div><small>'+labels[g]+'</small><strong>'+safe(sub)+'</strong></div><b>'+b.paid[g]+'<span> / '+cap[g]+'</span></b></div>';
  if(!list.length)return html+'<p>В этом коде ветка ещё не выбрана.</p></div>';
  const xs=list.map(e=>e.x),ys=list.map(e=>e.y),xmin=Math.min(...xs),ymin=Math.min(...ys);
  const w=(Math.max(...xs)-xmin)/600+1.24,h=(Math.max(...ys)-ymin)/600+1.33;
  const nodes=new Map();
  for(const e of list){e.x=(e.x-xmin)/600+.62;e.y=(e.y-ymin)/600+.65;nodes.set(e.id,e)}
  const each=(e)=>b.all.get(e.id);
  let on='',off='',tiles='';
  for(const e of list){
   const p=each(e),a=d.book[p?.id||e.options[0]],choice=e.options.length>1;
   for(const key of e.prev){
    const from=nodes.get(key);if(!from)continue;
    const path='M'+from.x.toFixed(3)+' '+from.y.toFixed(3)+'L'+e.x.toFixed(3)+' '+e.y.toFixed(3);
    if(p&&each(from))on+=path;else off+=path;
   }
   const rank=e.free?'Встроенный талант':(p?'Ранг '+p.rank+' из '+e.max:'Не выбран');
   const title=a.name+'. '+rank+(choice?'. Узел выбора':'')+(changed.has(e.id)?'. Отличается':'');
   const classes=['att-node',p?'att-on':'att-off',a.passive?'att-passive':'att-active',choice?'att-choice':'',changed.has(e.id)?'att-diff':''].join(' ');
   const badge=(choice?'<i aria-hidden="true" class="att-split">◆</i>':'')+(e.max>1?'<b aria-hidden="true">'+(p?.rank||0)+'/'+e.max+'</b>':'')+(e.free?'<i class="att-auto" aria-hidden="true">✦</i>':'');
   const data='aria-label="'+safe(title)+'" data-att-id="'+e.id+'" data-att-rank="'+(p?.rank||0)+'" data-att-text="'+safe(norm(e.options.map(id=>d.book[id].name).join(' ')))+'" style="left:'+(100*e.x/w)+'%;top:'+(100*e.y/h)+'%"';
   tiles+=tool(a,mark(a)+badge,classes,data);
  }
  html+='<div class="att-plane" style="--att-unit:'+(.695*100/w)+'%;aspect-ratio:'+w+'/'+h+'"><svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true" preserveAspectRatio="none"><path d="'+off+'"/><path class="att-lit" d="'+on+'"/></svg>'+tiles+'</div>';
  return html+'</div>';
 }
 function entry(d,p,max,cl=''){
  if(!p)return '<span class="att-no">Не выбран</span>';
  const a=d.book[p.id],rank=max>1?' · '+p.rank+'/'+max:'';
  return tool(a,mark(a)+'<span>'+safe(a.name)+rank+'</span>','att-line '+cl);
 }
 function compare(d,base,candidate,changes){
  const {name,build}=candidate;
  const body=['class','spec','hero'].map(g=>{
   const list=changes.filter(t=>t.g===g).sort(sortTree);
   if(!list.length)return '';
   const nameChange=g==='hero'&&base.hero!==build.hero?' · '+safe(heroName(d,build))+' → '+safe(heroName(d,base)):'';
   return '<div class="att-block"><b>'+labels[g]+nameChange+'</b>'+list.map(e=>'<div class="att-pair">'+entry(d,e.right,e.max)+'<span aria-hidden="true">→</span>'+entry(d,e.left,e.max)+'</div>').join('')+'</div>';
  }).join('');
  return '<div class="att-result"><div class="att-strip"><b>'+(changes.length?'Различающихся узлов · '+changes.length:'Выбор и ранги совпадают')+'</b>'+btn('clear','Снять сравнение')+'</div>'+
   (body?'<details><summary>Посмотреть замены · '+safe(name)+' → гайд</summary><div class="att-pair att-pair-head"><b>'+safe(name)+'</b><span>→</span><b>Гайд</b></div>'+body+'</details>':'')+'</div>';
 }
 function render(st){
  const d=st.volume;
  return '<section class="atlas-trees localized-explicit" id="treeJump" data-att-key="'+safe(d.key)+'" aria-label="Дерево талантов">'+
  '<div class="att-strip att-head"><div><small>'+modeName(st.mode)+' · 12.1.7</small><h3>Дерево талантов</h3></div><div class="att-actions">'+
  btn('other','Сравнить с '+(st.mode==='raid'?'М+':'рейдом'))+'<button type="button" data-att="import" aria-expanded="false" aria-controls="att-form" class="att-action att-gold">Сравнить с моим билдом</button></div></div>'+
  '<div id="att-form" class="att-import" hidden><label for="att-code">Код талантов или выгрузка SimulationCraft</label><p>Сравнение выполняется в браузере. Вставь одну строку из игры или один профиль с полем talents. Лимит 120 000 символов.</p>'+
  '<textarea id="att-code" rows="3" maxlength="120001" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="talents=…"></textarea><div class="att-actions">'+btn('apply','Сравнить')+btn('cancel','Отмена')+'</div></div>'+
  '<p class="att-warning" role="alert" hidden></p><div class="att-feedback" aria-live="polite"></div><div class="att-bar"><div class="att-view"></div><label class="att-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg><input type="search" aria-label="Найти талант" maxlength="70" placeholder="Найти талант" autocomplete="off"></label></div>'+
  '<div class="att-found" hidden></div><div class="att-content"><p>Загружаем дерево…</p></div></section>';
 }
 function mount(st){
  const root=document.getElementById('treeJump'),d=st.volume,m=st.mode;
  if(!root||root.dataset.attKey!==d.key)return;
  const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const form=$('#att-form'),raw=$('#att-code'),search=$('input[type="search"]'),found=$('.att-found'),warning=$('.att-warning'),content=$('.att-content');
  const current=window.AtlasLoadouts?.[d.key],other=m==='raid'?'keys':'raid';
  let base=null,view=null,variant=saved.get(d.key)||null,tab='spec',alt=false,catalog=[];
  const message=(text='')=>{warning.textContent=text;warning.hidden=!text};
  if(!root.attInit){
   root.addEventListener('error',e=>{if(e.target.matches?.('.att-pic img'))e.target.hidden=true},true);
   root.attInit=true;
  }
  try{base=decode(d,current?.[m]?.code)}
  catch(e){content.innerHTML='';message(e.message);return}
  function showForm(on){
   form.hidden=!on;$('[data-att=import]').setAttribute('aria-expanded',String(on));
   if(on)raw.focus({preventScroll:true});else raw.value='';
  }
  function select(kind){
   tab=kind;content.dataset.attTab=kind;
   for(const el of all('[data-att^="tab-"]'))el.setAttribute('aria-pressed',String(el.dataset.att==='tab-'+kind));
  }
  function find(){
   const query=norm(search.value),list=query?catalog.filter(t=>norm(t.name).includes(query)):[];
   found.hidden=!query;
   if(!query){found.innerHTML=''}
   else{
    found.innerHTML='<small role="status">Найдено · '+list.length+'</small>'+list.slice(0,20).map(t=>entry(d,t,t.max,t.rank?'att-in':'att-out')).join('')+(list.length>20?'<p>Уточни запрос, чтобы увидеть остальные таланты.</p>':'');
    if(list.length&&!list.some(t=>t.g===tab))select(list[0].g);
   }
   for(const tile of all('[data-att-id]')){
    tile.classList.toggle('att-match',!!query&&tile.dataset.attText.includes(query));
   }
  }
  function paint(){
   const changes=variant?delta(d,base,variant.build):[],marked=new Set(changes.map(r=>r.id));
   view=alt&&variant?variant.build:base;
   $('.att-feedback').innerHTML=variant?compare(d,base,variant,changes):'';
   $('.att-view').innerHTML=variant?btn('base','Гайд',!alt)+btn('alt',safe(variant.name),alt):'<span class="att-hint">Нажми на талант, чтобы открыть его описание.</span>';
   const legends='<div class="att-legend"><span><i class="att-swatch"></i>Выбран</span><span><i class="att-swatch att-grey"></i>Не выбран</span><span><i>◆</i>Есть выбор</span><span><i>✦</i>Дан сразу</span>'+(changes.length?'<span><i class="att-swatch att-mint"></i>Отличается</span>':'')+'</div>';
   const slabs=groups.map(g=>draw(d,view,marked,g,st.s)).join('');
   const mobile=['class','spec','hero'].map(g=>btn('tab-'+g,labels[g]+'<small>'+view.paid[g]+' / '+cap[g]+'</small>',tab===g)).join('');
   catalog=[];
   const index=['class','spec','hero'].map(g=>{
    const tiles=rows(d,g,view.hero).flatMap(e=>{
     const picked=view.all.get(e.id);
     return e.options.map(id=>{
      const v={id,name:d.book[id].name,rank:picked?.id===id?picked.rank:0,max:e.max,g,choice:e.options.length>1,free:e.free};
      catalog.push(v);
      return '<div class="att-row" data-picked="'+!!v.rank+'">'+entry(d,v,e.max,v.rank?'att-in':'att-out')+'<span>'+(v.free?'Дан сразу':v.rank?(e.max===1?'1/1':'Выбран'):v.choice?'Вариант':'Не выбран')+'</span></div>';
     });
    });
    if(!tiles.length)return '';
    return '<details><summary>'+labels[g]+' · '+(g==='hero'?safe(heroName(d,view)):view.paid[g]+' очк.')+'</summary><div class="att-list">'+tiles.join('')+'</div></details>';
   }).join('');
   content.innerHTML='<div class="att-mobile">'+mobile+'</div><div class="att-sky" style="--att-bg:url(&quot;assets/spec-art/'+safe(d.key.replace('/','-'))+'.webp&quot;)">'+slabs+'</div>'+legends+
    '<details class="att-index"><summary>Названия и ранги всех талантов</summary><p>Здесь видны и альтернативы узлов выбора. Бесплатные таланты не расходуют очки.</p>'+index+'</details>';
   select(tab);find();
  }
  function apply(code,name,mine){
   const b=decode(d,code);
   variant={name,build:b};
   if(mine)saved.set(d.key,variant);else saved.delete(d.key);
   alt=false;search.value='';showForm(false);paint();
   $('[data-att=base]').focus({preventScroll:true});
  }
  root.attVariant=(code,name)=>{
   const build=fullBuild(d,code);
   message();alt=true;variant={name,build};search.value='';showForm(false);paint();
   $('[data-att=alt]').focus({preventScroll:true});
  };
  search.oninput=find;
  root.onclick=e=>{
   const button=e.target.closest('button[data-att]');if(!button||!root.contains(button))return;
   const act=button.dataset.att;
   message();
   try{
    if(act==='import')showForm(form.hidden);
    if(act==='cancel'){showForm(false);$('[data-att=import]').focus({preventScroll:true})}
    if(act==='other')apply(current[other]?.code,modeName(other),false);
    if(act==='apply')apply(extract(raw.value),'Мой билд',true);
    if(act==='clear'){variant=null;alt=false;saved.delete(d.key);showForm(false);paint();$('[data-att=import]').focus({preventScroll:true})}
    if(act==='base'||act==='alt'){alt=act==='alt';paint();$('[data-att='+act+']').focus({preventScroll:true})}
    if(act.startsWith('tab-'))select(act.slice(4));
   }catch(err){message(err.message+(variant?' Сохраняется предыдущее сравнение.':''))}
  };
  paint();
 }
 function fullBuild(d,code){
  const b=decode(d,code);
  if(!b.hero||groups.some(g=>b.paid[g]!==cap[g]))fail('Нужны все очки дерева талантов.');
  return b;
 }
 function preview(st,code,name){
  const root=document.getElementById('treeJump');
  if(!root?.attVariant||root.dataset.attKey!==st.volume.key)return false;
  root.attVariant(code,name);root.scrollIntoView({block:'start'});return true;
 }
 function compareTo(d,reference,code){
  const candidate=fullBuild(d,code);
  return {hero:heroName(d,candidate),changes:delta(d,fullBuild(d,reference),candidate)};
 }
 return Object.freeze({render,mount,compareTo,preview,fullBuild});
})();
