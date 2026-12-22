'use strict';
window.MonkDojo=(()=>{
 const box=$('#dojo'),q=s=>box.querySelector(s);
 const catalog=MonkPriorities[spec],lessons=MonkLessons[spec];
 const available=()=>builds.filter(b=>modeOf(b)===mode);
 const book=[...catalog.mythic,...catalog.raid];
 const keyset='12345QERFZXCVTGHBN67890YUJIKLOPMWASD'.split('');
 function actionSlot(id){
  if(mw&&id===399491)return 116670;
  if((mw&&id===467307)||(!mw&&!tank&&id===1250566))return 107428;
  return id
 }
 const ids=[...new Set(book.flatMap(r=>r.steps.map(t=>actionSlot(t.id))))];
 function visibleBar(){
  if(mw||tank||!hotbar.includes(1250566)||!hotbar.includes(107428))return hotbar;
  return hotbar.filter(id=>id!==(deck[turn]?.id===1250566?107428:1250566))
 }
 const defaults=Object.fromEntries(ids.map((id,i)=>[id,keyset[i]]));
 const keyName='monk.dojo.keys.1.'+spec;
 const scores='monk.dojo.scores.1.'+spec;
 function read(k){try{const m=JSON.parse(localStorage.getItem(k));return m&&typeof m==='object'&&!Array.isArray(m)?m:{}}catch{return {}}}
 function save(k,obj){try{localStorage.setItem(k,JSON.stringify(obj));return true}catch{return false}}
 const validKey=s=>typeof s==='string'&&/^(Shift\+)?[A-Z0-9]$/.test(s);
 function keymap(){
  const m=read(keyName);
  return ids.every(i=>validKey(m[i]))&&new Set(ids.map(i=>m[i])).size===ids.length?m:{...defaults}
 }
 let keys=keymap(),source,origin,custom,scene,proc,test,subset,deck,hotbar,turn,misses,log,assisted,subview='',selectedKey=0,caller;
 const name=id=>spells[id].name;
 const icon=(id,cl='djImage')=>pic(spells[id],cl);
 const key=id=>'<kbd>'+esc(keys[actionSlot(id)])+'</kbd>';
 const option=(value,title,current)=>'<option value="'+esc(value)+'"'+(String(value)===String(current)?' selected':'')+'>'+esc(title)+'</option>';
 const action=(act,text,symbol='',cl='djBtn')=>'<button type="button" class="'+cl+'" data-dojo="'+act+'">'+(symbol?ic(symbol):'')+text+'</button>';
 function syncSource(){
  if(origin==='profile')return DojoBuild.profile();
  if(origin==='custom')return DojoBuild.parse(custom);
  return available().find(b=>b.id===origin)||current()
 }
 function open(where='trainer'){
  if(dialog.open)dialog.close();
  closePop();$('#hover').hidden=true;
  caller=document.activeElement;
  proc=where==='procs';test=false;scene=MonkRotation.index();
  origin=where==='profile'?'profile':current().id;
  let m=syncSource(),msg='';
  if(!m||m.error){
   msg=(m?.error||'Таланты не найдены.')+' Выбран рекомендованный билд.';
   m=profile?selectRecommended().best:current();origin=m.id
  }
  source=m;start(false,msg);
  if(!box.open)box.showModal();
  box.scrollTop=0;focusStage()
 }
 function close(){
  if(!box.open)return;
  box.close();subview='';selectedKey=0;
  if(['#trainer','#procs'].includes(location.hash))history.replaceState(null,'','#rotation');
  if(caller?.isConnected&&caller!==document.body&&caller.offsetWidth)caller.focus({preventScroll:true});
  else if($('#dojoOpen')){$('#rotation').scrollIntoView({block:'start',behavior:'instant'});$('#dojoOpen').focus({preventScroll:true})}
  box.replaceChildren()
 }
 function focusStage(){q('#djBoard')?.focus({preventScroll:true})}
 const asTitle=b=>b?.title||'Мой персонаж';
 function toolbar(){
  const own=DojoBuild.profile();
  const options=available().map(b=>option(b.id,b.title,origin)).join('')+
   (own&&!own.error?option('profile','Персонаж · '+asTitle(own),origin):'')+
   (custom?option('custom','Мой код талантов',origin):'')+option('import','Вставить свой код…',origin);
  return `<header class="djHead">
   <div class="djName"><img src="assets/${spec}.jpg" width="44" height="44" alt=""><div><span>${esc(guideTitles[spec])} · 12.1.7</span><h2 id="dojoTitle">Тренажёр ротации</h2></div></div>
   <div class="djTools">${action('keys','<span>Клавиши</span>','settings-2','djKeys')}<button type="button" class="djClose" data-dojo="close" aria-label="Закрыть тренажёр">${ic('x')}</button></div></header>
   <div class="djSetup">
    <label class="djMode">Режим<select id="dojoMode">${option('mythic','Ключи М+',mode)+option('raid','Рейд',mode)}</select></label>
    <label class="djBuild">Билд<select id="dojoBuild">${options}</select></label>
    <label class="djScene">Ситуация<select id="dojoScene">${catalog[mode].map((s,i)=>option(i,s.name,scene)).join('')}</select></label>
    ${action('import','Свой код','code-xml','djImport')}
   </div>
   <div class="djNav"><div class="djTabs" role="group" aria-label="Вид упражнения">
    <button data-dojo="normal" aria-pressed="${!proc}">${ic('swords')}Ротация</button><button data-dojo="procs" aria-pressed="${proc}">${ic('zap')}Проки</button></div>
    <button role="switch" aria-checked="${test}" data-dojo="test" class="djSwitch"><i></i>Экзамен</button></div>`
 }
 function exercises(){
  if(proc)return MonkProcs(source,scene);
  const a=catalog[mode][scene],extra=lessons[mode][scene];
  return DojoBuild.match(a,source).map(t=>({...t,cue:extra.cues[a.steps.indexOf(t)]}))
 }
 function buildBar(){
  const buttons=new Set(deck.map(t=>t.id)),pool=book.flatMap(row=>DojoBuild.match(row,source).map(x=>x.id));
  for(const id of pool){if(new Set([...buttons].map(actionSlot)).size>=6)break;buttons.add(id)}
  return [...buttons].sort((a,b)=>ids.indexOf(actionSlot(a))-ids.indexOf(actionSlot(b)))
 }
 function start(review=false,msg=''){
  subset=review;turn=0;assisted=false;misses=[];log=[];selectedKey=0;subview='';
  const known=new Set(Object.values((source.tree||trees.builds[source.id]).selected).map(t=>t.spellId));
  const incompatible=!proc&&scene===1&&((mw&&mode==='raid'&&!known.has(322118))||(tank&&!known.has(132578)));
  deck=incompatible?[]:(review?review.slice():exercises());
  if(test)for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  hotbar=buildBar();
  const info=[msg,source.reference&&!source.exact?'Условия взяты из билда «'+source.reference.title+'». Кнопки отобраны по твоим талантам.':'',
   source.changedAt||source.reference?.changedAt?'Таланты менялись. Условия сверены для 12.1.7.':''].filter(Boolean).map(x=>'<p class="djAlert">'+esc(x)+'</p>').join('');
  box.innerHTML=toolbar()+info+'<div id="djBoard" tabindex="-1" aria-label="Упражнение"></div>';
  if(deck.length&&hotbar.length>=2)paint();
  else q('#djBoard').innerHTML='<div class="djMessage"><h3>Выбери другую ситуацию</h3><p>'+esc(incompatible?'Для этой ситуации нужен призыв '+(tank?'Нюцзао.':'Юй-лун.'):'В этом дереве не хватает изученных способностей для упражнения.')+'</p>'+action('next','Следующая ситуация','chevron-right','btn primary')+'</div>';
  box.scrollTop=0
 }
 const progress=()=>'<div class="djTrack" aria-hidden="true">'+deck.map((_,i)=>'<i class="'+(i===turn?'current':i>turn?'':log[i]?.wrong.length||log[i]?.help?'redo':'hit')+'"></i>').join('')+'</div>';
 function renderBar(next){
  return '<div class="djBar" style="--count:'+visibleBar().length+'" role="group" aria-label="Панель способностей">'+visibleBar().map(id=>{
   const active=id===next,bad=misses.at(-1)===id;
   return `<button type="button" class="djAbility${active?' isNext':''}${bad?' isWrong':''}" data-cast="${id}" aria-label="${esc(name(id)+' · '+keys[actionSlot(id)]+(active?' · нажми сейчас':''))}">
    <span class="djTile">${icon(id)}${key(id)}${active?'<i></i>':''}</span><span class="djCaption">${esc(name(id))}</span></button>`
  }).join('')+'</div>'
 }
 const teaching=t=>`<p>${esc(t.text)}</p><div class="djSources">${t.effect?spellLink(t.effect):''}${t.effect===t.id?'':spellLink(t.id)}${link(refs.rotation,'Гайд Method')}</div>`;
 function paint(focus){
  const step=deck[turn],hint=!test||assisted,id=step.id,wrong=misses.at(-1);
  const preview=deck.slice(turn+1,turn+4);
  const next=hint&&preview.length?'<div class="djFuture" aria-label="Дальше в упражнении"><span>Далее</span>'+preview.map(t=>'<span class="djMini" title="'+esc(name(t.id))+'">'+icon(t.id)+'<small>'+esc(keys[actionSlot(t.id)])+'</small></span>').join('')+'</div>':'';
  const trigger=proc?`<div class="djEffect">${icon(step.effect)}<div><span>${esc(step.kind)} · <b>${esc(name(step.effect))}</b></span><p>${esc(step.trigger)}</p></div></div>`:'';
  const prev=log.at(-1);
  const status=wrong?'Попробуй ещё раз. '+name(wrong)+' здесь не подходит.':prev?'Верно! '+name(prev.id)+'.':test?'Подсветка выключена. При необходимости открой подсказку.':'Выбери иконку или нажми указанную клавишу.';
  const prompt=hint?`<span class="djSeal">${icon(id)}</span><div><span class="djEyebrow">Нажми сейчас</span><h3>${esc(name(id))} ${key(id)}</h3></div>`:
    `<span class="djSeal unknown">${ic('circle-help')}</span><div><span class="djEyebrow">Экзамен</span><h3>Что нажмёшь?</h3></div>`;
  const board=q('#djBoard');
  board.innerHTML=`<div class="djStage">
    <div class="djPhase"><span>${esc(source.hero)}<i> · </i>${subset?'Работа над ошибками':proc?(step.kind==='В бою'?'В выбранной ситуации':'Разбор эффектов'):'Выбор способности'}</span><b>${turn+1} / ${deck.length}</b></div>${progress()}
    <div class="djChallenge" aria-live="polite" aria-atomic="true">${trigger}<p class="djCue">${esc(step.cue)}</p><div class="djGoal"><div class="djCall">${prompt}</div>${next}</div></div></div>
   <div class="djControls"><div class="djFeed"><span role="status" class="${wrong?'miss':prev?'ok':''}">${ic(wrong?'x':prev?'circle-check':'mouse-pointer-2')}${esc(status)}</span>${action('retry','Сначала','refresh-cw','djTextBtn')}</div>
    ${renderBar(hint?id:null)}
    ${hint?`<details class="djWhy" ${proc||wrong?'open':''}><summary>${ic('info')}Почему этот приём?${ic('chevron-down')}</summary>${teaching(step)}</details>`:action('hint','Показать подсказку','eye','djHint')}
    <div class="djNote">${proc?'Прок — срабатывание эффекта. Проверь угрозу, условие и срок действия. Каждый эпизод независим. Здесь есть и гарантированные усиления.':'Каждый шаг — отдельный боевой эпизод. Смотри на условие, запас ресурсов и готовность кнопок.'} ${test?'В зачёт идёт первый ответ без подсказки.':'В экзамене подсветка отключается.'}</div>
   </div>`;
  if(focus)q('[data-cast="'+focus+'"]')?.focus({preventScroll:true});
  else focusStage()
 }
 function cast(id,fromButton=false){
  if(subview||!deck[turn]||!visibleBar().includes(id))return;
  const step=deck[turn];
  if(id!==step.id){misses.push(id);paint(fromButton?id:0);return}
  log.push({...step,wrong:[...misses],help:assisted});
  turn++;misses=[];assisted=false;
  if(turn===deck.length)finish();else paint(fromButton?id:0)
 }
 function finish(){
  const good=log.filter(t=>!t.wrong.length&&!t.help).length,accuracy=Math.round(100*good/log.length),errors=log.reduce((n,t)=>n+t.wrong.length,0);
  const memo=read(scores),id=[mode,source.id,scene,proc?'p':'r',test?'e':'l'].join('.');
  // Only keep comparable results for fixed guide builds. Personal trees stay in this tab.
  let record='';
  if(!source.reference&&!subset){
   const best=Math.max(accuracy,Number.isInteger(memo[id])&&memo[id]<=100?memo[id]:0);
   memo[id]=best;if(save(scores,memo))record='Лучший результат · '+best+'%';
  }
  q('#djBoard').innerHTML=`<div class="dojoResult">
   <div class="djScore"><div class="djMeter" style="--pct:${accuracy}%"><b>${accuracy}%</b></div><div><span class="djEyebrow">${subset?'Повторение':test?'Экзамен':'Тренировка'} · ${proc?'Проки':'Ротация'}</span>
   <h3>${good===log.length?'Всё с первой попытки':'Разбор тренировки'}</h3>
   <p>С первого раза ${good} из ${log.length} · Ошибок ${errors}${test?' · С подсказкой '+log.filter(t=>t.help).length:''}</p>${record?'<small>'+esc(record)+'</small>':''}</div></div>
   <div class="djAfter">${action('retry','Ещё раз','refresh-cw','btn primary')}${good<log.length?action('errors','Повторить ошибки','list','btn secondary'):!test?action('test','На экзамен','award','btn secondary'):''}
   ${action(proc?'normal':'next',proc?'К ротации':'Другая ситуация','chevron-right','djTextBtn')}</div>
   <div class="djReview">${log.map(t=>`<details ${t.wrong.length||t.help?'open':''}><summary>${icon(t.id)}<span>${esc(name(t.id))}<small>${t.wrong.length?'Ошибочный выбор — '+esc([...new Set(t.wrong.map(name))].join(', ')):t.help?'С подсказкой':'С первого раза'}</small></span>${ic('chevron-down')}</summary><p class="djCase">${esc((t.trigger||'')+' '+t.cue)}</p>${teaching(t)}</details>`).join('')}</div>
  </div>`;
  box.scrollTop=0;q('[data-dojo=retry]').focus({preventScroll:true})
 }

 function edit(kind){
  subview=kind;selectedKey=0;
  q('.djSetup').hidden=true;q('.djNav').hidden=true;
  const board=q('#djBoard');board.hidden=true;
  const panel=document.createElement('div');panel.className='djEditor';box.append(panel);box.scrollTop=0;
  if(kind==='keys'){
   panel.innerHTML=`<h3>Твои клавиши</h3><p>Выбери способность, затем нажми букву или цифру. Можно добавить Shift. Занятые сочетания поменяются местами. Замена заклинания сохраняет его клавишу. Раскладка запоминается для этого спека.</p><div id="djKeyRows"></div>
   <div class="djKeyStatus" role="status">Работают и русская, и английская раскладки.</div>
   <div class="djAfter">${action('back','Готово','check','btn primary')}${action('restore','Сбросить клавиши','refresh-cw')}</div>`;
   drawKeys();q('[data-bind]')?.focus({preventScroll:true})
  }else{
   const p=DojoBuild.profile();
   panel.innerHTML=`<h3>Таланты из игры</h3><p>Открой таланты в WoW, скопируй строку экспорта для спека «${guideTitles[spec]}» и вставь её сюда. Код останется в этой вкладке.</p>
    <form id="djForm"><label for="djCode">Строка талантов</label>
    <textarea id="djCode" maxlength="2048" placeholder="Вставь код из игры" spellcheck="false" autocomplete="off">${esc(custom||'')}</textarea>
    <p id="djCodeMsg" role="alert"></p>
    <div class="djAfter"><button class="btn primary" type="submit">Применить билд</button>${action('back','Отмена')}</div></form>
    <div class="djUseProfile">${p&&!p.error?action('use','Взять таланты · '+esc(asTitle(p)),'user-round'):action('character','Открыть личный кабинет','user-round')}
    ${p?.error?'<p>'+esc(p.error)+'</p>':''}</div>`;
   q('#djForm').onsubmit=e=>{
    e.preventDefault();const m=DojoBuild.parse(q('#djCode').value);
    if(m.error){q('#djCodeMsg').textContent=m.error;return}
    custom=m.code;origin='custom';source=m;start();focusStage()
   };
   q('#djCode').focus()
  }
 }
 function resume(){
  subview='';selectedKey=0;
  q('.djEditor')?.remove();q('.djSetup').hidden=false;q('.djNav').hidden=false;q('#djBoard').hidden=false;
  if(q('.djBar'))paint();
  box.scrollTop=0;focusStage()
 }
 function drawKeys(){
  q('#djKeyRows').innerHTML=visibleBar().map(id=>`<button type="button" data-bind="${id}" aria-pressed="${selectedKey===id}">${icon(id)}<span>${esc(name(id))}</span>${key(id)}</button>`).join('')
 }
 function bind(keycode){
  const other=ids.find(i=>keys[i]===keycode);
  if(other)keys[other]=keys[actionSlot(selectedKey)];
  keys[actionSlot(selectedKey)]=keycode;
  const prev=selectedKey;selectedKey=0;
  q('.djKeyStatus').textContent=save(keyName,keys)?name(prev)+' · '+keycode+(other&&other!==actionSlot(prev)?'  /  '+name(other)+' · '+keys[other]:''):'Хранилище недоступно. Клавиши действуют до перезагрузки.';
  drawKeys();q('[data-bind="'+prev+'"]')?.focus({preventScroll:true})
 }
 function setOrigin(next){
  const prev=origin;origin=next;
  const m=syncSource();
  if(!m||m.error){origin=prev;start(false,m?.error||'Профиль больше не доступен.');return}
  source=m;start();focusStage()
 }
 function run(act){
  if(act==='close'){close();return}
  if(act==='keys'){if(subview)resume();else edit('keys');return}
  if(act==='back'){resume();return}
  if(act==='character'){close();jump('character');return}
  if(act==='restore'){keys={...defaults};selectedKey=0;drawKeys();q('.djKeyStatus').textContent=save(keyName,keys)?'Стандартные клавиши восстановлены.':'Клавиши сброшены до перезагрузки.';return}
  if(act==='use'){setOrigin('profile');return}
  if(act==='import'){edit('import');return}
  if(act==='hint'){assisted=true;paint();return}
  if(act==='normal'||act==='procs'){if(proc===(act==='procs'))return;proc=act==='procs'}
  else if(act==='test')test=!test;
  else if(act==='next')scene=(scene+1)%catalog[mode].length;
  const again=act==='errors'?log.filter(x=>x.wrong.length||x.help):act==='retry'&&subset?subset:false;
  start(again);focusStage()
 }
 box.addEventListener('change',e=>{
  const field=e.target,v=field.value;
  if(field.id==='dojoMode'){
   const personal=['profile','custom'].includes(origin);
   switchMode(v);
   if(!personal)origin=current().id;
   const m=syncSource();
   if(!m||m.error){origin=current().id;source=current();start(false,m?.error||'Профиль недоступен.')}
   else{source=m;start()}
  }else if(field.id==='dojoBuild'){
   if(v==='import'){field.value=origin;edit('import');return}
   setOrigin(v)
  }else if(field.id==='dojoScene'){scene=+v;start()}
  else return;
  focusStage()
 });
 box.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.bind){selectedKey=+b.dataset.bind;drawKeys();q('[data-bind="'+selectedKey+'"]').focus({preventScroll:true});q('.djKeyStatus').textContent='Нажми новую клавишу для «'+name(selectedKey)+'».'}
  else if(b.dataset.dojo)run(b.dataset.dojo);
  else if(b.dataset.cast)cast(+b.dataset.cast,e.detail===0)
 });
 box.addEventListener('cancel',e=>{e.preventDefault();if(subview)resume();else close()});
 box.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.defaultPrevented)return;
  const m=e.code.match(/^(?:Key|Digit|Numpad)([0-9A-Z])$/);
  if(!m)return;
  const k=(e.shiftKey?'Shift+':'')+m[1];
  if(e.repeat){e.preventDefault();return}
  if(subview==='keys'&&selectedKey){e.preventDefault();bind(k);return}
  if(subview||!deck[turn]||!q('.djBar'))return;
  const id=visibleBar().find(id=>keys[actionSlot(id)]===k);
  if(id){e.preventDefault();cast(id)}
 });
 document.addEventListener('click',e=>{
  const target=e.target.closest('#dojoOpen,.djProcOpen,a[href="#trainer"],a[href="#procs"]');
  if(!target)return;
  e.preventDefault();open(target.matches('.djProcOpen,[href="#procs"]')?'procs':'trainer')
 });
 function route(e){
  if(location.hash==='#trainer'||location.hash==='#procs'){
   if(!box.open){$('#rotation').scrollIntoView({block:'start',behavior:'instant'});open(location.hash.slice(1))}
   }else if(box.open&&e?.oldURL&&['#trainer','#procs'].includes(new URL(e.oldURL).hash))close()
 }
 window.addEventListener('hashchange',route);
 window.addEventListener('load',route);
 return {open,close}
})();
