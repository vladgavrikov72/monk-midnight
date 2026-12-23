/* One live guide per specialization. No player data or notes in the URL. */
window.CodexGuide=(()=>{
 'use strict';
 const situations={single:'Одна цель',two:'Две цели',three:'Три цели',pack:'Большая группа',focus:'Важная цель',wave:'Новая волна',move:'Движение',danger:'Угроза группе'};
 const cuts={raid:'Рейд',keys:'Ключи М+'},experience={begin:'Новичок',advanced:'Опытный'};
 const labels={fight:'Ротация',level:'Прокачка',proc:'Проки',talent:'Билды',train:'Тренажёр',macros:'Макросы',skills:'Способности',gear:'Экипировка',battle:'Тактика',routes:'Маршруты М+',video:'Видео',info:'Источники'};
 const tabFor={loadoutJump:'talent',tankRoutesJump:'routes',trainerJump:'train',forgeJump:'gear',rotationJump:'fight',passiveJump:'skills',videoJump:'video',battleJump:'battle',consumablesJump:'gear'};
 const badge=FieldBook.badge,cache=new Map();
 let active,sequence=0,tip,trigger,pinned=false,hide;
 window.addEventListener('resize',()=>{document.querySelector('.cx-nav')?.style.setProperty('--cx-top',document.querySelector('.top').offsetHeight+'px')});

 const slug=s=>s.cls+'/'+s.id;
 const norm=k=>String(k||'').toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]/g,'');
 const ext=(url,title)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`;
 function options(s,h){
  const [, , ,context,scene,tab,depth]=h.split('/'),stored=getStore('field-'+slug(s),{})||{};
  const mode=Object.hasOwn(cuts,context)?context:Object.hasOwn(cuts,stored.mode)?stored.mode:content;
  return {s,mode,scenario:Object.hasOwn(situations,scene)?scene:Object.hasOwn(situations,stored[mode])?stored[mode]:mode==='keys'?'pack':'single',
    section:Object.hasOwn(labels,tab)&&(tab!=='routes'||s.role==='tank')?tab:'fight',
    depth:Object.hasOwn(experience,depth)?depth:stored.depth==='advanced'?'advanced':'begin',deep:Boolean(tab),personal:null}
 }
 function shell(c,s,h){
  const st=options(s,h),b=AtlasLoadouts[slug(s)][st.mode];
  return `<section class="hero detail spec-hero cx-hero localized-explicit" style="--accent:${c.color}">${scene(c,s)}<div>${crumb(c,s)}</div>
   <div class="hero-content wrap"><div class="hero-copy"><div class="eyebrow">${icon(s)}${c.name} · ${roles[s.role]}</div>
    <h1>${s.name}</h1>
    <div class="cx-version"><span>Midnight 12.1.7</span><span>2-й сезон</span><a class="cx-leaders" href="#meta/keys/${slug(s)}">Топ-5 игроков М+</a></div>
    <p id="cx-tagline">${esc(s.begin)}</p>
    <div class="btns"><a class="btn primary" href="#guide">Открыть гайд</a><button type="button" class="btn secondary" data-cx-tab="level">Прокачка 1–90</button>${Loadouts.feature(s,st.mode)}<button type="button" class="btn secondary cx-play" data-cx-tab="train">${badge('play')} Тренировка</button></div>
    ${choices(c,s)}</div></div>
   <button type="button" class="art-toggle" aria-label="Приостановить анимацию" title="Приостановить анимацию"></button><div class="a-divider" aria-hidden="true"><span><i></i></span></div>
   </section>
   <section id="guide" class="cx-guide wrap anchor localized-explicit" style="--accent:${c.color}">
   <div id="cx-controls">${controls(st)}</div>
   <div id="cx-section" tabindex="-1"><p role="status">Открываем гайд…</p></div>
   <div class="cx-notes"><details><summary>Мои заметки · ${s.name}</summary><label>Сохраняются в этом браузере для выбранной специализации<textarea id="cx-memo" maxlength="4000" rows="4" placeholder="Например, кому отдать защиту перед второй волной">${esc(getStore('note-'+slug(s),''))}</textarea></label></details>
    <div><a href="#plan/${slug(s)}">План развития →</a><button type="button" class="cx-text" data-cx-tab="macros">Макросы →</button><a href="#mentor/${slug(s)}">Спросить наставника →</a><a href="#arena">Карты и боссы →</a><a href="#beginner">Начало пути ↗</a><a href="#create/${slug(s)}">Раса и первые шаги ↗</a><a href="#start">Сезон 3 ↗</a><a href="#armory">Оружейная ↗</a><a href="#addons">Аддоны ↗</a></div>
   </div></section>`
 }
 function opts(obj,k){return Object.entries(obj).map(([v,n])=>`<option value="${v}" ${v===k?'selected':''}>${n}</option>`).join('')}
 function segment(group,field,v){
  return `<div class="cx-options" role="group" aria-label="${field==='mode'?'Формат боя':'Уровень игры'}">${Object.entries(group).map(([key,title])=>`<button type="button" data-cx-${field}="${key}" aria-pressed="${v===key}">${title}</button>`).join('')}</div>`
 }
 function controls(st){
  const {s,mode,scenario,section,depth}=st,fav=saved.includes(slug(s)),b=AtlasLoadouts[slug(s)][mode];
  const visible=Object.keys(labels).filter(t=>t!=='routes'||s.role==='tank');
  return `<div class="cx-meta"><div class="cx-loc">${icon(s)}<div><div class="cx-minor">${s.className} · ${s.name}</div>
    <strong>${section==='level'?'Прокачка · уровни 1–90':esc(b.title)}</strong></div></div>
    <div class="cx-misc"><button type="button" data-cx-share>${badge('share')}<span>Ссылка</span></button><button type="button" class="favorite" data-favorite="${slug(s)}" aria-pressed="${fav}">${fav?'★ В избранном':'☆ В избранное'}</button></div></div>
    <div class="cx-tuning" ${section==='level'?'hidden':''}>${segment(cuts,'mode',mode)}<label><span>Ситуация</span><select aria-label="Ситуация боя" data-cx-situation>${opts(situations,scenario)}</select></label>${segment(experience,'depth',depth)}</div>
    <nav class="cx-nav" aria-label="Разделы гайда">${visible.map(t=>`<button type="button" data-cx-tab="${t}" ${t===section?'aria-current="page"':''}>${t==='train'?badge('play'):''}${labels[t]}</button>`).join('')}</nav>`
 }
 function dispose(){
  sequence++;closeTip();window.AtlasPractice?.destroy?.();active=null;
 }
 function prepare(st,book){
  st.volume=book;st.data=book.guide;
  const byName=new Map(),values=Object.values(book.book);
  const score=s=>(s.modes?.includes(st.mode)?8:0)+(s.featured?10:0)+(s.passive?0:4);
  for(const a of values.sort((a,b)=>score(a)-score(b)))byName.set(norm(a.name),a);
  for(const [name,id] of Object.entries(book.aliases))byName.set(name,book.book[id]);
  st.spells=name=>byName.get(norm(name));
  st.ability=name=>ability(name,false);
  st.rules=rulesFor(st,st.scenario);
  st.procs=st.data.procs.filter(p=>!p[4]||p[4]===st.mode);
  st.get=name=>typeof name==='number'?book.book[name]:st.spells(name);
 }
 function rulesFor(st,scenario){
  const raw=st.data[st.mode].rules,patch=st.volume.changes?.[st.mode]?.[scenario]||{},res=[];
  for(let i=0;i<=raw.length;i++){
    for(const [pos,...line] of patch.add||[])if(pos===i)res.push(line);
    if(raw[i]&&!patch.skip?.includes(i))res.push(raw[i]);
  }
  return res
 }
 const art=(a,dim=36)=>a?.icon?`<img class="cx-icon" src="assets/spells/${a.icon}.jpg" width="${dim}" height="${dim}" alt="" decoding="async">`:'';
 function ability(name,button=true){
   const b=active?.spells?.(name),tag=button&&b?'button':'span';
   return `<${tag} class="cx-ability" ${tag==='button'?'type="button" data-cx-info="'+b.id+'" aria-expanded="false"':''}>${art(b)}<span>${esc(name)}</span></${tag}>`
 }
 function words(text){
   return esc(text).replace(/«([^«»\n]{2,72})»/g,(all,n)=>{
    const b=active.spells(n);return b?`<button type="button" class="cx-term" data-cx-info="${b.id}" aria-expanded="false">${n}</button>`:all
   })
 }
 function detail(a){
   const f=n=>String(n).replace('.',',');
   const known=a.modes?.includes(active.mode);
   const fields=a.passive?[]:[
    ['Стоимость',a.cost],['Дальность',a.range?f(a.range)+' м':null],
    ['Применение',a.cast===0?'Мгновенно':a.cast?f(a.cast)+' с':null],
    ['Восстановление',a.cd?f(a.cd)+' с':null],['Заряды',a.charges>1?a.charges:null],
    ['Общая задержка',a.gcd===0?'Вне общей задержки':a.gcd?f(a.gcd)+' с':null]];
   const use=active.rules.find(row=>norm(row[1])===norm(a.name));
   return `<div class="cx-tip-head">${art(a,42)}<div><small>${esc(a.scope)} · ID ${a.id}</small><strong>${esc(a.name)}</strong></div></div>
    ${a.modes?`<div class="cx-known">${known?'В билде гайда':a.modes.length?'В другой сборке':'Альтернативный талант'}</div>`:''}
    <p>${esc(a.desc||'Подробное описание пока не подтверждено.')}</p>
    ${a.passive?'':`<dl>${fields.filter(r=>r[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><small>Базовые значения до модификаторов. Неподтверждённые параметры скрыты.</small>`}
    ${use?`<p><b>${esc(use[0])}.</b> ${esc(use[2])}</p>`:''}`
 }
 function place(){
  if(!trigger||!tip)return;
  if(!trigger.isConnected)return closeTip();
  let rect=trigger.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight,ceiling=document.querySelector('.top').getBoundingClientRect().bottom+6,bottom=(document.querySelector('.phone-nav')?.getBoundingClientRect().top||innerHeight)-8;
  const left=Math.max(8,Math.min(innerWidth-width-8,rect.left+rect.width/2-width/2));
  tip.style.left=left+'px';tip.style.top=Math.max(ceiling,Math.min(bottom-height,rect.bottom+8+height>bottom?rect.top-height-8:rect.bottom+8))+'px'
 }
 function closeTip(focus=false){
  clearTimeout(hide);const b=trigger;trigger=null;pinned=false;
  tip?.remove();tip=null;b?.setAttribute('aria-expanded','false');
  if(focus&&b?.isConnected){b.dataset.back='1';b.focus({preventScroll:true});delete b.dataset.back}
 }
 function showTip(b,lock){
  if(!active?.volume||!b||b.dataset.back||(!lock&&pinned))return;
  clearTimeout(hide);if(lock&&trigger===b&&pinned)return closeTip();
  const a=active.volume.book[b.dataset.cxInfo];if(!a)return;
  closeTip();trigger=b;pinned=lock;
  tip=document.createElement('aside');tip.className='cx-pop localized-explicit';tip.setAttribute('role','dialog');tip.setAttribute('aria-label',a.name);tip.id='cx-spell-info';
  tip.innerHTML=`<button type="button" class="cx-tip-close" aria-label="Закрыть подсказку">×</button>${detail(a)}`;
  b.setAttribute('aria-expanded','true');b.setAttribute('aria-controls',tip.id);
  document.body.append(tip);place();
  tip.onpointerenter=()=>clearTimeout(hide);tip.onpointerleave=leave;
  tip.querySelector('button').onclick=()=>closeTip(true);
  if(lock)tip.querySelector('button').focus({preventScroll:true})
 }
 function leave(){if(!pinned){clearTimeout(hide);hide=setTimeout(()=>closeTip(),155)}}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&trigger){e.preventDefault();closeTip(true)}});
 document.addEventListener('focusin',e=>{if(!active)return;const b=e.target.closest('[data-cx-info]');if(b){if(b.matches(':focus-visible')&&!b.dataset.back)requestAnimationFrame(()=>{if(b.isConnected&&b===document.activeElement&&!pinned)showTip(b,false)})}else if(!tip?.contains(e.target))closeTip()});
 document.addEventListener('pointerover',e=>{if(!active||e.pointerType!=='mouse')return;const b=e.target.closest('[data-cx-info]');if(b&&!b.contains(e.relatedTarget))showTip(b,false)});
 document.addEventListener('pointerout',e=>{const b=e.target.closest('[data-cx-info]');if(b&&!b.contains(e.relatedTarget))leave()});
 window.addEventListener('scroll',()=>{if(trigger)(pinned||trigger.matches(':focus-visible'))?place():closeTip()},{passive:true});window.addEventListener('resize',place);
 function compare(st,scenario){
   const one=rulesFor(st,scenario),two=rulesFor(st,st.scenario);
   const col=(key,rows,other)=>`<div><h4>${situations[key]}</h4><p>${words(st.data.cases[key])}</p><ol>${rows.map(r=>`<li class="${other.some(a=>a[0]===r[0]&&a[1]===r[1])?'':'cx-different'}"><span>${esc(r[0])}</span> <b>${esc(r[1])}</b></li>`).join('')}</ol></div>`;
   return `<div class="cx-pair">${col(st.scenario,two,one)}${col(scenario,one,two)}</div><small>Цветом отмечены условия, которых нет во второй колонке. При совпадении кнопок меняй цель, время или позицию по подсказке.</small>`
 }
 function sectionTitle(label,title){return `<div class="cx-section-title"><div class="cx-minor">${label}</div><h2>${title}</h2></div>`}
 function practiceGo(label='В тренажёр'){return `<button type="button" class="cx-gold" data-cx-tab="train">${badge('play')}${label}</button>`}
 function fight(st){
   const {data:d,mode,scenario,depth,rules}=st,b=d[mode],other=scenario==='single'?'pack':'single',pro=depth==='advanced';
   return `<div id="rotationJump" class="cx-fight">
   <div class="cx-duo"><div>
    ${sectionTitle(cuts[mode]+' · '+roles[st.s.role],'Начало боя')}
    <p class="cx-prep">${words(d.prep)}</p>
    </div><aside class="cx-now"><div class="cx-minor">${situations[scenario]}</div><p>${words(d.cases[scenario])}</p>
     <button type="button" data-cx-compare aria-expanded="false" class="cx-text">Сравнить ситуации ⇄</button></aside></div>
    <section class="cx-comparison" hidden><label>Вторая ситуация <select data-cx-other>${opts(Object.fromEntries(Object.entries(situations).filter(([k])=>k!==scenario)),other)}</select></label><div id="cx-match"></div></section>
    <div class="cx-sequence" style="--casts:${b.open.length}" aria-label="Пример последовательности на старте">${b.open.map((a,i)=>`<div class="cx-cast"><b>${i+1}</b>${ability(a)}</div>`).join('')}</div>
    <p class="cx-plan">${words(b.plan)}</p>
    <div class="cx-stages"><details class="cx-phase" ${pro?'open':''}><summary>Разобрать старт по шагам</summary>
    <div>${b.open.map((name,i)=>{
       const a=st.spells(name),r=rules.find(r=>r[1]===name);
       return `<article><div><span class="cx-minor">${i?'После шага '+i:'Вход в бой'}</span>${ability(name)}${facts(a)}</div><div>${a?.desc?`<p>${esc(a.desc)}</p>`:''}${r?`<small>${words(r[0])} · ${words(r[2])}</small>`:''}</div></article>`
    }).join('')}</div>
    <p>Если условия изменились, прерви пример и проверь приоритеты ниже. Отмеченные действия вне общей задержки можно совместить с основной кнопкой, если они доступны. Время применения указано до поправки на скорость.</p>
    <button class="cx-text" type="button" data-cx-drill="open">Потренировать старт →</button></details>
    <details class="cx-solo"><summary>Прокачка и одиночная игра</summary>
    <p>${words(CreationData.classes[st.s.cls].specs[st.s.id])} ${d.weapons?'Оружие · '+esc(d.weapons):''}</p>
    <p>${words(CreationData.classes[st.s.cls].tip)}</p>
    <p>${words(d.cases.single)} Если часть способностей ещё не изучена, пропускай их и переходи к следующей доступной строке. Перед группой врагов проверь, чем отступить и восстановить здоровье.</p>
    <button class="cx-text" type="button" data-cx-tab="level">Пройти прокачку по этапам →</button></details></div>
    <div class="cx-rails">
    <article><h3>Управление ресурсом</h3><p>${words(d.resource)}</p></article>
    <article><h3>Что отслеживать</h3><p>${words(d.watch)}</p>
    <button type="button" class="cx-text" data-cx-tab="proc">${esc(st.procs.map(p=>p[0]).join(' · '))} →</button></article>
    </div>
    <div class="cx-line">${sectionTitle('После старта · '+situations[scenario],'Приоритет действий')}${practiceGo()}</div>
    <p>Проверяй условия сверху вниз. Выполни первое доступное действие и вернись к началу. ${pro?'Следи за восстановлением, запасом ресурса и временем до смены фазы.':'Нажми на название способности, чтобы увидеть её эффект.'}</p>
    <div class="cx-list">${rules.map(([signal,name,reason],i)=>`<article class="cx-rule" id="cx-rule-${i+1}"><b class="cx-no">${String(i+1).padStart(2,'0')}</b><div class="cx-condition">${words(signal)}</div>${ability(name)}<div class="cx-reason">${words(reason)}${pro?facts(st.spells(name)):''}</div></article>`).join('')}</div>
    <div class="cx-alert"><b>Как исправить ошибку</b>${words(d.error)}</div>
    <div class="cx-line">${sectionTitle('Решения в бою','Три ситуации для разбора')}<button type="button" class="cx-text" data-cx-tab="proc">Срабатывания →</button></div>
    <div class="cx-questions">${d.qa.map((answer,i)=>`<details ${pro||!i?'open':''}><summary>${esc(d.questions[i])}</summary><p>${words(answer)}</p></details>`).join('')}</div>
    <aside class="cx-drill"><div><h3>Попробуй в игре</h3><p>${words(d.drill)}</p></div>${practiceGo('Начать тренировку')}</aside></div>`
 }
 function facts(b){
   if(!b)return '';
   const meta=[b.cost,b.cd?('Восст. '+b.cd+' с'):'',b.charges>1?b.charges+' зар.':'',b.cast?b.cast+' с':b.cast===0?'Мгновенно':'',b.gcd===0?'Вне ГКД':''];
   return `<small>${esc(meta.filter(Boolean).join(' · '))}</small>`
 }
 function proc(st){
   return `<div id="cx-procs"><div class="cx-line">${sectionTitle(cuts[st.mode]+' · '+situations[st.scenario],'Проки и усиления')}${practiceGo('Отработать проки')}</div>
   <p>Прок — это срабатывание эффекта. У части усилений есть точное условие. Следи за значком, зарядами и оставшимся временем.</p>
   <div class="cx-now"><p>${words(st.data.cases[st.scenario])}</p></div>
   ${st.procs.map(([key,trigger,act,why],i)=>{
     const effect=st.spells(key),b=st.spells(act),rule=st.rules.findIndex(q=>q[1]===act);
     return `<article class="cx-proc" id="cx-proc-${i}"><div class="cx-pname"><span class="cx-no">0${i+1}</span>${effect?art(effect,42):''}<h3>${effect?`<button type="button" class="cx-term" data-cx-info="${effect.id}" aria-expanded="false">${esc(key)}</button>`:esc(key)}</h3></div>
       <div class="cx-signal"><div><b>Условие</b><p>${words(trigger)}</p></div><div><b>Что нажать</b>${ability(act)}${facts(b)}</div><div><b>Что проверить дальше</b><p>${words(why)}</p></div></div>
       <div class="cx-proc-links"><button class="cx-text" type="button" data-cx-drill="proc" data-cx-index="${i}">Тренировать этот эффект →</button>${rule<0?'':`<button type="button" data-cx-rule="${rule+1}" class="cx-text">Приоритет № ${rule+1} · ${esc(st.rules[rule][0])} →</button>`}</div></article>`
   }).join('')}
   <div class="cx-alert"><b>Если окно упущено</b>${words(st.data.error)}</div></div>`
 }

 function skills(st){
   return `<section id="cx-passives">${sectionTitle('Справочник · '+cuts[st.mode],'Способности и таланты')}
    <div class="cx-search"><input type="search" data-cx-search placeholder="Название, эффект или ID" aria-label="Поиск способности"><select aria-label="Тип способности" data-cx-kind>${opts({all:'Все способности',main:'В разборе боя',picked:'Таланты билда',passive:'Пассивные',active:'Активные',extra:'Другие таланты'},'all')}</select><span id="cx-count" role="status"></span></div>
    <div class="cx-branches"><button type="button" aria-pressed="true" data-cx-branch="">Все ветки</button>${Object.entries(st.volume.heroes).map(([id,title])=>`<button type="button" aria-pressed="false" data-cx-branch="${id}">${esc(title)}</button>`).join('')}</div>
    <div id="cx-library"></div></section>`
 }
 function listSkills(st){
   const q=norm(document.querySelector('[data-cx-search]').value),kind=document.querySelector('[data-cx-kind]').value;
   const includes=a=>a.modes?.includes(st.mode);
   const filter={all:()=>true,main:a=>a.featured,picked:includes,passive:a=>a.passive,active:a=>!a.passive,extra:a=>a.modes&&!includes(a)};
   const tree=document.querySelector('[data-cx-branch][aria-pressed=true]')?.dataset.cxBranch;
   const entries=Object.values(st.volume.book).filter(a=>(!tree||st.volume.nodes[a.node]?.[6]===Number(tree))&&filter[kind](a)&&(!q||norm(a.name+' '+a.desc+' '+a.id).includes(q)));
   const score=a=>a.featured?0:includes(a)?1:a.modes?3:2;
   entries.sort((a,b)=>score(a)-score(b)||a.name.localeCompare(b.name,'ru'));
   document.querySelector('#cx-count').textContent='Найдено — '+entries.length;
   document.querySelector('#cx-library').innerHTML=entries.map(a=>`<article><button type="button" class="cx-ability" data-cx-info="${a.id}" aria-expanded="false">${art(a)}<span>${esc(a.name)}</span></button><div class="cx-scope">${esc(a.scope)} · ${a.passive?'Пассивная':'Активная'}${a.modes?includes(a)?' · В билде':' · Вне билда':''}</div><p>${esc(a.desc||'Нет подтверждённого описания.')}</p>${a.passive?'':facts(a)}</article>`).join('')||'<p>Совпадений нет. Измени запрос или выбери все способности.</p>';
 }
 function info(st){
   const b=AtlasLoadouts[slug(st.s)],d=st.data;
   return `<section class="cx-info">${sectionTitle('Редакция · 22 декабря 2026','Версия и источники')}
    <p>${esc(d.note)}. Гайд относится к 12.1.7, второй сезон Midnight. Изменения 12.2 на тестовом сервере в эти советы не входят. <a href="#start/prep">Подготовка к сезону 3 →</a></p>
    <div class="cx-now" id="cx-status" role="status">Загружаем состояние источников…</div>
    <h3>Откуда взяты данные</h3>
    <ul>${[...new Set(d.refs)].map(url=>`<li>${ext(url,new URL(url).hostname.replace(/^www\./,'')+' · '+(url.includes('talent')?'таланты':url.includes('rotation')?'ротация':'руководство'))}</li>`).join('')}
     ${['raid','keys'].map(k=>`<li>${ext(b[k].url,b[k].source+' · '+cuts[k]+' · '+b[k].title)}</li>`).join('')}
     <li>Клиент 12.1.7.71586 · русские названия и параметры способностей · ${ext('https://wago.tools/db2','База Wago')} · ${ext('https://www.raidbots.com/static/data/live/talents.json','Деревья Raidbots')}</li></ul>
    <p>Приоритеты и упражнения составлены для основных рейдовой и М+ сборок. Дополнительные варианты талантов доступны во вкладке «Билды». Учитывай доступность цели, скорость, экипировку и назначения группы. Тайминги тренажёра учебные. Изменения билдов требуют повторной сверки.</p>
    <p>Сравнение с твоими талантами и заметки работают в этом браузере. В ссылке на гайд передаются только специализация, режим, ситуация, раздел и уровень.</p></section>`
 }
 let report;
 async function status(st){
   const box=document.querySelector('#cx-status');
   if(!report){
    const paths=['assets/watch.json'];
    if((location.hostname.endsWith('.chatgpt.site')||location.hostname==='atlaswow.ru'))paths.unshift('https://vladgavrikov72.github.io/monk-midnight/atlas/assets/watch.json');
    for(const url of paths){
     try{const r=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(4500)});if(r.ok){const j=await r.json();if(j?.specs?.[slug(st.s)]){report=j;break}}}catch{}
    }
   }
   if(!box?.isConnected)return;
   const entry=report?.specs?.[slug(st.s)];
   if(!entry){box.textContent='Не удалось получить журнал сверки. Доступна редакция от 22.12.2026.';return}
   const names={rotation:'Ротация',talents:'Таланты',gear:'Экипировка'},ok={ok:'без изменений',changed:'обнаружены изменения, нужна сверка',unavailable:'источник не ответил'};
   const date=t=>t?new Date(t).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'}):'—';
   box.innerHTML=`<b>Method · ${report.mode==='snapshot'?'исходная сверка':'проверка'} ${date(report.checkedAt)}</b>${Object.entries(entry.pages).map(([k,p])=>`<p>${names[k]} · ${ok[p.status]||'нет сведений'}${p.status==='unavailable'?' · последняя сверка '+date(p.lastOkAt):''}</p>`).join('')}<small>Сверка отслеживает публикации Method. Билды из других источников проверяются отдельно.</small>`
 }
 function url(st){return '#spec/'+[slug(st.s),st.mode,st.scenario,st.section,st.depth].join('/')}
 function save(st){
   const k='field-'+slug(st.s);
   setStore(k,{...getStore(k,{}),mode:st.mode,depth:st.depth,[st.mode]:st.scenario});
   if(location.hash!==url(st))history.replaceState(null,'',url(st));
 }
 function scrollGuide(where='guide'){
   const elem=document.getElementById(where);if(!elem)return;
   const gap=(document.querySelector('.top')?.offsetHeight||0)+12+(where.startsWith('cx-')?document.querySelector('.cx-nav').offsetHeight:0);
   if(where.startsWith('cx-')){
     elem.classList.add('cx-marked');
     elem.setAttribute('tabindex','-1');elem.focus({preventScroll:true});
     setTimeout(()=>elem.classList.remove('cx-marked'),3500)
   }
   window.scrollTo({top:window.scrollY+elem.getBoundingClientRect().top-gap,behavior:'instant'})
 }
 function render(st,scroll){
   const {s,mode,section}=st;
   closeTip();window.AtlasPractice.destroy();prepare(st,st.volume);
   const container=document.getElementById('cx-section');
   document.getElementById('cx-controls').innerHTML=controls(st);
   document.querySelector('.cx-hero .ld-manual')?.remove();const fast=document.querySelector('.cx-hero .ld-fast');if(fast)fast.outerHTML=Loadouts.feature(s,mode);
   const text=document.getElementById('cx-tagline');text.textContent=st.data.watch;
   const n=document.querySelector('.cx-nav'),b=n.querySelector('[aria-current]');
   n.style.setProperty('--cx-top',document.querySelector('.top').offsetHeight+'px');
   n.scrollLeft=Math.max(0,b.offsetLeft-(n.clientWidth-b.offsetWidth)/2);
   container.innerHTML=({fight,proc,level:()=>AtlasClimb.render(st),talent:()=>Loadouts.section(s,mode)+AtlasVariants.render(st)+window.AtlasTree.render(st),train:()=>'<div id="trainerJump"></div>',skills,macros:()=>AtlasMacros.render(st),gear:()=>Forge.render(s,mode),battle:()=>AtlasBattle.render(s,mode,st.data),routes:()=>TankRoutes.render(s,mode,st.depth),video:()=>videoSection(s),info})[section](st);
   if(section==='train'){AtlasPractice.mount(container.firstElementChild,st);delete st.lesson;delete st.which}
   if(section==='skills')listSkills(st);
   if(section==='macros')AtlasMacros.mount(st);
   if(section==='gear')Forge.mount(s,mode);
   if(section==='battle')AtlasBattle.mount(s,mode,st.data);
   if(section==='talent'){AtlasTree.mount(st);AtlasVariants.mount(st)}
   if(section==='level')AtlasClimb.mount(st,words,ability);
   if(section==='routes'){const r=container.querySelector('details');if(r)r.open=true}
   if(section==='info')status(st);
   if(scroll)scrollGuide(scroll===true?'guide':scroll)
 }
 function change(st,patch,scroll=true){
   const m=patch.mode;
   if(m&&m!==st.mode&&!patch.scenario){
    patch.which=-1;
    const choice=getStore('field-'+slug(st.s),{})?.[m];
    patch.scenario=Object.hasOwn(situations,choice)?choice:(m==='keys'?'pack':'single')
   }
   Object.assign(st,patch);save(st);
   if(st.volume)render(st,scroll);else st.deep=true
 }
 async function mount(s,h){
   const id=++sequence,st=active=options(s,h),key=slug(s);
   try{
    if(!cache.has(key)){
      const r=await fetch('assets/books/'+AtlasLoadouts[key].raid.specID+'.json?v=10');
      if(!r.ok)throw Error('HTTP '+r.status);
      const volume=await r.json();if(volume.key!==key)throw Error('Специализация не совпадает');
      cache.set(key,volume)
    }
   }catch(e){
    if(id===sequence)document.querySelector('#cx-section').innerHTML='<p role="alert">Гайд не загрузился. Проверь соединение и повтори попытку.</p><button class="cx-gold" data-cx-retry>Загрузить ещё раз</button>'+Loadouts.section(s,st.mode);
    return
   }
   if(id!==sequence||active!==st)return;
   st.volume=cache.get(key);render(st,false);
   if(st.deep)requestAnimationFrame(()=>{if(active===st)scrollGuide()})
 }
 function jump(target){
   if(!active||!Object.hasOwn(tabFor,target))return false;
   const section=tabFor[target];
   if(section==='routes'&&active.s.role!=='tank')return false;
   change(active,{section});return true
 }
 async function share(st){
   const address=new URL(url(st),location.href).href;
   try{await navigator.clipboard.writeText(address);toast('Ссылка на этот разбор скопирована')}
   catch{window.prompt('Скопируй ссылку на разбор',address)}
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('button'),dt=b?.dataset,st=active;
   if(dt?.lesson&&dt.lessonKey){
    const key=dt.lessonKey,m=dt.lesson;
    document.querySelector('.ld-dialog[open]')?.close();
    if(st&&slug(st.s)===key)change(st,{mode:m,section:'train',lesson:'full'});
    else {
     const old=getStore('field-'+key,{});
     location.hash='spec/'+key+'/'+m+'/'+(old?.[m]||(m==='keys'?'pack':'single'))+'/train/'+(old?.depth||'begin')
    }
    return
   }
   if(!st)return;
   if(dt?.cxInfo){showTip(b,true);return}
   if(!tip?.contains(e.target))closeTip();
   if(!dt)return;
   if('cxRetry' in dt)return mount(st.s,location.hash.slice(1));
   if('cxShare' in dt)return share(st);
   if(dt.cxDrill){change(st,{section:'train',lesson:dt.cxDrill,which:dt.cxIndex==null?-1:Number(dt.cxIndex)});return}
   if(dt.cxEffect){change(st,{section:'proc'},'cx-proc-'+dt.cxEffect);return}
   if(dt.cxTab){
    const section=dt.cxTab;
    const lesson=section==='train'&&st.section==='proc'&&!b.closest('.cx-nav,.cx-hero')?'proc':'full';
    change(st,{section,lesson,which:-1});
    const nav=document.querySelector('.cx-nav [aria-current]');nav?.focus({preventScroll:true});return
   }
   if(dt.cxMode||dt.cxDepth){
    const k=dt.cxMode?'mode':'depth',v=dt.cxMode||dt.cxDepth;
    if(v!==st[k])change(st,{[k]:v});
    document.querySelector('[data-cx-'+k+'="'+v+'"]')?.focus({preventScroll:true});return
   }
   if(dt.cxRule){change(st,{section:'fight'},'cx-rule-'+dt.cxRule);return}
   if('cxBranch' in dt){document.querySelectorAll('[data-cx-branch]').forEach(x=>x.setAttribute('aria-pressed',x===b));listSkills(st);return}
   if('cxCompare' in dt){
    const el=document.querySelector('.cx-comparison');
    el.hidden=!el.hidden;b.setAttribute('aria-expanded',!el.hidden);
    if(!el.hidden)document.querySelector('#cx-match').innerHTML=compare(st,el.querySelector('select').value)
   }
 });
 document.addEventListener('change',e=>{
   if(!active)return;
   const el=e.target;
   if(el.matches('[data-cx-situation]')){
     change(active,{scenario:el.value});document.querySelector('[data-cx-situation]')?.focus({preventScroll:true})
   }else if(el.matches('[data-cx-other]'))document.querySelector('#cx-match').innerHTML=compare(active,el.value);
   else if(el.matches('[data-cx-kind]'))listSkills(active)
 });
 document.addEventListener('input',e=>{
   if(!active)return;
   if(e.target.matches('[data-cx-search]'))listSkills(active);
   if(e.target.id==='cx-memo')setStore('note-'+slug(active.s),e.target.value)
 });
 return {mount,shell,dispose,jump}
})();
