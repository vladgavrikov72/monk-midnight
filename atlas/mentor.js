/* Local intent classification and passage retrieval. No questions leave this tab. */
window.AtlasMentor=(()=>{
 'use strict';
 const lessons={
 farm:['какие вещи собрать что фармить где выбить добыча улучшить экипировку поменять шмот какая броня одеть бис','как поднять уровень предметов слабый слот заменить триню аксессуар оружие комплект что крафтить','камни зачарование чары сокет гнездо купить характеристики статы приоритет скорость крит мастерство ilvl'],
 level:['быстрая прокачка прокачаться с нуля 10 70 80 90 уровни где качаться квесты сюжет','маршрут опыт новичку впервые драконьи острова первый герой обучение прокачивать'],
 proc:['какие проки прок срабатывания сработало загорелась кнопка что нажимать бафф стаки','усиление потратить эффект потерять баф расходовать заряды бесплатное умение'],
 fight:['ротация порядок действий приоритеты начало боя что нажимать как играть что жать открытие старт','одна цель пачка пак пул несколько противников три цели аое аоe урон дпс бурст окно пауза движение','как хилить лечить исцеление хпс умираю не могу выхилить группу танчить защита сейвы кнопки'],
 talent:['таланты герой дерево билд сборка рейд ключи скопировать строка импорта поменять ветку перераспределить очки','варианты выбора талантов импортировать код героические билды'],
 boss:['тактика босса механика что сбить каст как пережить босса фаза куда встать босс подземелье первый второй механики','где стоять избежать урона танк хил босс адды прерывание щит убивает вайп'],
 review:['логи лог разбор отчета анализ боя причину смерти ошибки прошлой попытки журнал Warcraft logs','почему умер от чего погиб входящий урон простаиваю промах потерял ресурсы'],
 resource:['не хватает маны энергия ярость ресурс регенерация как копить как расходовать переполнение руны','комбо очки расход набрать заряды мана быстро кончается сила'],
 daily:['недельные дела на сегодня что делать дальше после максимального уровня хранилище неделя сброс сезон календарь еженедельные задачи','мой план развитие следующая цель куда идти дальше ключи на неделе']
 };
 const normalize=s=>String(s||'').toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]+/g,' ').trim();
 const tokens=s=>normalize(s).split(' ').filter(k=>k.length>2&&!['какие','какая','как','что','мне','меня','или','могу','для','мой','хочу','этот','помоги','куда','тут','почему','какой','какую','про','при','кого'].includes(k)).map(w=>w.replace(/(иями|ами|ыми|его|ого|ение|ения|ать|ить|ого|ому|ые|ий|ый|ой|ам|ая|ия|ов|ей|ом|ям|ях|ах|ую|ые|ю|ы|и|а|у|е)$/,'')).filter(x=>x.length>1);
 const feats=s=>tokens(s).flatMap(t=>['@'+t,'^'+t.slice(0,5),...Array.from({length:Math.max(0,t.length-2)},(_,i)=>t.slice(i,i+3))]);
 // Multinomial naive Bayes trained on Russian questions, with additive smoothing.
 const vocab=new Set(),counts=Object.entries(lessons).map(([k,examples])=>{const words=examples.flatMap(feats),freq=new Map();for(const t of words){vocab.add(t);freq.set(t,(freq.get(t)||0)+1)}return {k,n:words.length,freq}});
 function classify(s){
  const ask=normalize(s);
  if(/прокач|качаться/.test(ask))return 'level';
  if(/прок|срабатыва|загорел/.test(ask))return 'proc';
  if(/логах|лог боя|разбор боя|причин[ау] смерти|погиб/.test(ask))return 'review';
  if(/ротац|при движ|на ходу|в движ|на бегу|какие кнопки|что (?:наж|жат)|как играть на|сколько целей/.test(ask))return 'fight';
  const words=[...new Set(feats(s).filter(t=>vocab.has(t)))];
  if(!words.length)return null;
  const a=counts.map(({k,n,freq})=>[k,words.reduce((p,t)=>p+(t[0]==='@'?3:t[0]==='^'?2:1)*Math.log(((freq.get(t)||0)+.35)/(n+.35*vocab.size)),0)]).sort((a,b)=>b[1]-a[1]);
  return a[0][1]-a[1][1]>.6?a[0][0]:null
 }
 function relevant(query,items,field){
  const q=new Set(tokens(query));
  return items.map(x=>[x,[...new Set(tokens(field(x)))].reduce((n,k)=>n+Number(q.has(k)),0)]).sort((x,y)=>y[1]-x[1]).filter(x=>x[1]).map(x=>x[0])
 }
 const number=s=>{const m=normalize(s).match(/(?:^| )(перв|втор|трет|четверт|пят|шест|седьм|восьм|девят|[1-9])(?:[а-я]*| го| й)? босс/);return m?Number(m[1])||['','перв','втор','трет','четверт','пят','шест','седьм','восьм','девят'].indexOf(m[1]):0};
 function reply(q,c,arena,bossIndex=-1){
  const {s,k,m,guide,book,level,hero}=c,b=book.guide,g=AtlasPlanner.detect(c),log=window.AtlasReview?.summary(k);
  const a=normalize(q),spells=Object.values(book.book),text=[],links=[],cards=[],ref=(href,name)=>links.push([href,name]);
  let title='',topic=classify(q);
  const who=arena.find(x=>a.includes(normalize(x.name))||a.includes(normalize(x.en)));
  const num=number(q),isBoss=who||num||/босс|тактик|механик/.test(a);
  let boss=who||arena[bossIndex];
  if(num&&!who&&boss)boss=arena.filter(x=>x.room===boss.room)[num-1];
  const specific=spells.filter(x=>x.name?.length>4&&a.includes(normalize(x.name))).sort((a,b)=>b.name.length-a.name.length)[0];
  const heal=s.role==='heal',tank=s.role==='tank';
  if(/макрос|macro/.test(a))topic='macro';
  else if(isBoss||boss&&['fight','boss'].includes(topic)&&!/прокач/.test(a))topic='boss';
  else if(/прок|срабатыван/.test(a))topic='proc';
  else if(specific&&(!topic||/описан|что дела|работает/.test(a)))topic='spell';
  else if(/прокача|качаться|прокачк/.test(a))topic='level';
  if(topic!=='macro'&&/прокач/.test(a)&&!isBoss)topic='level';
  if(!topic||topic==='spell'){
   const found=specific||relevant(q,spells,x=>x.name)[0];
   if(found){title=found.name;text.push(found.desc||found.scope);if(found.cd)text.push('Базовое восстановление · '+found.cd+' с.');ref(guide('skills'),'Книга способностей')}
   else{title='Уточни вопрос';text.push('Укажи название способности, ситуацию в бою или цель. Например, «Какой ресурс беречь на большой группе?» или «Что купить для экипировки?»');ref('#beginner/dictionary','Игровые термины')}
  }else if(topic==='macro'){
   const rows=AtlasMacros.records(book);
   const fit=specific?rows.filter(x=>x.spell.id===specific.id):/фокус|сбив|прерв/.test(a)?rows.filter(x=>['focushelp','focus','interrupt'].includes(x.t)):/курсор|мыш/.test(a)?rows.filter(x=>['ally','allyself','enemy','ground','dead'].includes(x.t)):rows.filter(x=>x.m===m||x.m==='both');
   title='Макросы · '+s.name;
   text.push(fit.length?'Выбери макрос в гайде, сверь свой билд и скопируй обе строки в отдельную кнопку через /macro.':'Для этой задачи готовой кнопки нет. Используй генератор и проверь тип цели в книге заклинаний.');
   fit.slice(0,3).forEach(x=>cards.push([x.spell.name+' · '+x.aim,x.use]));
   ref(guide('macros'),'Макросы и проверка талантов');ref('#studio/'+k,'Собрать свой')
  }else if(topic==='boss'){
   if(!boss){title='Уточни место боя';text.push('Выбери босса в поле над вопросом и задай вопрос ещё раз. В разных подземельях порядок боссов отличается.');ref('#arena','Все боссы')}
   else{
    title=boss.name+' · '+boss.room;text.push(boss.role[tank?0:heal?1:2]);
    const options=boss.waves.filter(w=>w[3]===(tank?'guard':heal?'heal':'focus'));
    const wave=relevant(q,boss.waves,x=>x[0])[0]||options[0]||boss.waves[0];
    if(wave)cards.push([wave[0],wave[1]]);
    cards.push([s.name+' · перед опасным моментом',b.cases.danger||level.panic]);
    if(heal)text.push('Если группа погибает одновременно, проверь время первого массового лечения и пропущенные прерывания. Уровень предметов сам по себе причину не показывает.');
    if(log)text.push('В последнем разборе этой специализации отмечено смертей — '+log.deaths+', пауз — '+log.gaps+'. Проверь, что это тот же бой.');
    ref('#arena/boss/'+arena.indexOf(boss),'Отработать механику');ref('#review/'+k,'Разобрать бой')
   }
  }else if(topic==='farm'){
   title=hero?'Приоритеты для '+hero.who:'Цели · '+s.name;
   text.push('Характеристики · '+g.stats+'.');
   if(hero){
    if(g.purchases.length)g.purchases.slice(0,4).forEach(x=>cards.push([x.label+' · '+x.kind,g.from(x.id)+' × '+x.count]));
    if(g.low.length)text.push('Самый низкий известный уровень · '+g.low[0].label+', '+g.low[0].lv+'. Перед заменой проверь бонусы комплекта.');
    if(g.checks.length)text.push('Нужна сверка с игрой · '+g.checks.slice(0,4).join(', ')+'.')
   }else text.push('Загрузи профиль выше для разбора надетых вещей. Сейчас показаны общие цели.');
   if(/чар|камн|сокет|гнезд/.test(a))cards.push(['Камни по гайду',c.gear.gems.map(g.from).join(' или ')||'Проверь гнёзда в игре.']);
   g.goals.slice(0,3).forEach(({row})=>cards.push([g.from(row.id),Forge.label(row.slot)+' · '+row.src]));
   ref('#farm/'+k,'Сравнить и купить');ref(guide('gear'),'Чары и альтернативы')
  }else if(topic==='proc'){
   title='Как реагировать на срабатывания';
   const list=b.procs.filter(x=>!x[4]||x[4]===m),candidates=relevant(q,b.procs,x=>x[0]+' '+x[2]);
   (candidates.length?candidates:list.length?list:b.procs).slice(0,3).forEach(([name,trigger,act,note])=>cards.push([name+' → '+act,trigger+' '+note]));
   ref(guide('proc'),'Все срабатывания');ref(guide('train'),'Отработать реакцию')
  }else if(topic==='talent'){
   const build=AtlasLoadouts[k][m];title=build.title;text.push('Ветка героя · '+build.hero+'. '+b[m].plan);
   if(g.diff)text.push(g.diff.length?'Различий с твоим деревом · '+g.diff.length+'. '+g.diff.slice(0,3).join(', '):'Распределение совпадает с основным билдом.');
   ref(guide('talent'),'Сравнить и скопировать')
  }else if(topic==='level'){
   title='Прокачка · '+s.name;text.push(/сюжет|медлен/.test(a)?level.story:level.fast);
   const v=+(a.match(/\b([1-9]\d?)\b/)||[])[1];cards.push(['Сейчас',v>=80?level.end:v>=70?level.late:v>=20?level.mid:level.early],['Оружие',level.weapon]);ref(guide('level'),'Маршрут по уровням')
  }else if(topic==='daily'){
   title='Цели на неделю';text.push('Сверь прогресс с Великим хранилищем, затем выбери одно улучшение и одну тренировку. '+b.drill);ref('#week/'+k,'Открыть календарь');ref('#plan/'+k,'План развития')
  }else if(topic==='review'){
   title='Проверка боя';text.push(log?`В последней выборке ${log.n} действий, длинных пауз — ${log.gaps}, событий смерти — ${log.deaths}, возможных пропусков проков — ${log.lost}.`:'Пока нет загруженных событий этой специализации. Причину конкретной смерти можно проверить по событиям урона и защитным эффектам за последние секунды.');text.push(level.panic);ref('#review/'+k,'Загрузить бой');ref(guide('train'),'Тренировка')
  }else{
   const scenario=/опас|хил|умир|сейв|танк|леч/.test(a)?'danger':/движ|бег|на ходу/.test(a)?'move':/волн/.test(a)?'wave':/приоритетн|фокус/.test(a)?'focus':/две|двух|2 цел/.test(a)?'two':/три цел|трех цел|3 цел/.test(a)?'three':/пач|пак|аое|aoe|групп|много/.test(a)?'pack':'single';
   title=topic==='resource'?'Управление ресурсом':s.name+' · '+(m==='keys'?'ключи':'рейд');
   if(specific)cards.push([specific.name,specific.desc]);
   text.push(b.resource,b.cases[scenario]);if(scenario==='danger')cards.push(['Если мало здоровья',level.panic]);
   else cards.push(['Пример начала боя',b[m].open.join(' → ')]);
   cards.push(['Попробуй в тренировке',b.drill]);ref('#spec/'+k+'/'+m+'/'+scenario+'/fight/begin','Ротация');ref(guide('train'),'Тренажёр')
  }
  return {title,text:text.filter(Boolean),cards,links,topic}
 }
 function render(path){
  const c=AtlasDesk.current(path);return `<section class="de localized-explicit" id="mn">${AtlasDesk.head('Личный кабинет','Наставник','Выбери специализацию и задай вопрос о бое, талантах или экипировке.',c.s)}<div class="wrap de-body">${AtlasDesk.picker(c)}
   <div class="de-cols de-block"><section>
    <form id="mn-form"><label>Босс для разбора<select id="mn-boss"><option value="-1">Общий вопрос</option></select></label>
    <label>Твой вопрос<textarea id="mn-text" rows="3" maxlength="800" required placeholder="Как пережить массовый урон на втором боссе?"></textarea></label>
    <div class="de-row"><button type="submit" class="de-main" disabled>Спросить</button><button type="button" id="mn-reset">Очистить</button></div></form>
    <p role="status" id="mn-load">Подбираю гайд…</p><div id="mn-answers" aria-live="polite"></div></section>
    <aside class="de-box"><div class="de-eye">${c.s.className} · ${c.s.name}</div><h3>С чего начать</h3>
     ${['Какие проки нельзя пропускать?','Что фармить в первую очередь?','Какой билд выбрать?','Какие макросы пригодятся?','Что нажимать на большой группе?','Какие ошибки видно в логах?','Как быстро прокачаться?'].map(t=>`<button class="mn-chip" disabled>${t}</button>`).join('')}
     <p class="de-note">Локальная модель распознаёт тему вопроса и подбирает ответы из гайда, плана экипировки и последнего разбора боя. История видна до смены страницы. Свободной генерации текста и отправки вопроса на сервер нет.</p></aside></div></div></section>`
 }
 async function mount(path){
  const c=AtlasDesk.current(path),root=document.querySelector('#mn'),q=s=>root.querySelector(s),field=q('#mn-text'),boss=q('#mn-boss'),list=q('#mn-answers');
  AtlasDesk.bind(root,c,k=>{if(location.hash==='#mentor/'+k)paint(true);else location.hash='mentor/'+k});
  const data=await AtlasDesk.data(c).catch(()=>null),arena=await fetch('assets/arena/atlas.json').then(x=>x.json()).then(x=>x.bosses).catch(()=>[]);
  if(!root.isConnected)return;
  if(!data){q('#mn-load').textContent='Не удалось открыть гайд. Проверь подключение и выбери специализацию заново.';return}
  q('#mn-load').textContent=arena.length?'':'Карты боссов недоступны. Остальные вопросы работают.';
  boss.insertAdjacentHTML('beforeend',arena.map((x,i)=>`<option value="${i}">${esc(x.room)} · ${esc(x.name)}</option>`).join(''));
  q('#mn-form [type=submit]').disabled=false;
  q('#mn-reset').onclick=()=>{list.innerHTML='';field.value='';boss.value='-1';field.focus()};
  q('#mn-form').onsubmit=e=>{
   e.preventDefault();const query=field.value.trim();if(!query)return;
   const ans=reply(query,data,arena,+boss.value);
   list.insertAdjacentHTML('afterbegin',`<article class="de-box"><small>${esc(query)}</small><h3>${esc(ans.title)}</h3>${ans.text.map(x=>`<p>${esc(x)}</p>`).join('')}${ans.cards.map(([name,t])=>`<p><strong>${esc(name)}</strong><br>${esc(t)}</p>`).join('')}<div class="de-row">${ans.links.map(([u,t])=>`<a href="${u}">${t} →</a>`).join('')}</div></article>`);
   while(list.children.length>8)list.lastChild.remove();field.value='';list.firstElementChild.scrollIntoView({block:'nearest',behavior:'instant'})
  };
  root.querySelectorAll('.mn-chip').forEach(b=>{b.disabled=false;b.onclick=()=>{field.value=b.textContent;q('#mn-form').requestSubmit()}})
 }
 return {render,mount,reply,classify}
})();
