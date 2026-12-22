/* Weekly objectives for Midnight S2. All imported data stays in memory. */
(function () {
  'use strict';
  const season = 'midnight-2';
  const modes = {both: 'Ключи и рейд', mythic: 'Только М+', raid: 'Только рейд'};
  const levels = {normal: 'Обычная', heroic: 'Героическая', mythic: 'Эпохальная'};
  const tables = {mythic: 'BiS для М+', raid: 'BiS для рейда', dropMythic: 'Добыча в М+', dropRaid: 'Добыча в рейде'};
  const empty = () => ({season, minutes: 180, run: 45, boss: 30, mode: 'both', difficulty: 'heroic', pin: '', done: [], extra: Array(8).fill(0)});
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const number = (v,lo,hi,base) => Number.isSafeInteger(v) && v >= lo && v <= hi ? v : base;
  const pick = (o,k,base) => typeof k === 'string' && own(o,k) ? k : base;
  const checkId = id => typeof id === 'string' && /^(?:d[0-7]|r[0-9]-(?:normal|heroic|mythic))$/.test(id);

  // Only short, known keys pass through backup restoration. No raw text or markup.
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !own(raw,'season') || raw.season !== season) return;
    const w = empty();
    for (const [k,min,max] of [['minutes',0,10080],['run',1,600],['boss',1,600]]) {
      if (own(raw,k)) w[k] = number(raw[k],min,max,w[k]);
    }
    if (own(raw,'mode')) w.mode = pick(modes,raw.mode,w.mode);
    if (own(raw,'difficulty')) w.difficulty = pick(levels,raw.difficulty,w.difficulty);
    if (own(raw,'done') && Array.isArray(raw.done)) w.done = [...new Set(raw.done.slice(0,64).filter(checkId))];
    if (own(raw,'extra') && Array.isArray(raw.extra)) {
      w.extra = w.extra.map((_,i)=>w.done.includes('d'+i) ? number(raw.extra[i],0,999,0) : 0);
    }
    if (own(raw,'pin') && typeof raw.pin === 'string' && /^(?:d[0-7]|r[0-9])$/.test(raw.pin)) w.pin = raw.pin;
    if ((w.pin.startsWith('r') && w.mode === 'mythic') || (w.pin.startsWith('d') && w.mode === 'raid')) w.pin = '';
    if (w.pin.startsWith('r') && w.done.includes(w.pin+'-'+w.difficulty)) w.pin = '';
    return w;
  }

  const fmt = n => [n >= 60 ? Math.floor(n/60) + ' ч' : '', n%60 || !n ? n%60 + ' мин' : ''].filter(Boolean).join(' ');
  const keyOf = s => String(s).replace(/[’'‘]/g,'').replace(/ё/g,'е').toLowerCase();
  const external = (url,text) => /^https:\/\/(?:wago\.io|www\.method\.gg|www\.wowhead\.com)\//.test(url || '') ? link(url,text) : esc(text);
  const repeats = w => w.extra.reduce((sum,n)=>sum+n,0);
  const groupName = r => r.kind === 'mythic' ? 'М+' : r.tip.zone || 'Рейд';
  const byBenefit = (a,b) => b.items.length-a.items.length || b.weight-a.weight || a.cost-b.cost || a.index-b.index;

  // Each expedition covers unique slots, because matchGear already assigns interchangeable pairs.
  // Maximise the number of targets under budget, then favour higher-priority slots and shorter trips.
  function schedule(options,minutes) {
    const best = new Map([[0,{hits:0,weight:0,cost:0,list:[]}]]);
    const better = (a,b) => !b || a.hits > b.hits || (a.hits === b.hits && (a.weight > b.weight || (a.weight === b.weight && a.cost < b.cost)));
    for (const opt of options.sort(byBenefit)) {
      for (const prev of [...best.values()]) {
        const cost = prev.cost + opt.cost;
        if (cost > minutes) continue;
        const next = {cost,hits:prev.hits+opt.items.length,weight:prev.weight+opt.weight,list:[...prev.list,opt]};
        if (better(next,best.get(cost))) best.set(cost,next);
      }
    }
    return [...best.values()].reduce((a,b)=>better(a,b)?a:b).list;
  }

  function calculate(ctx) {
    const w = clean(ctx.p?.week) || empty();
    const source = pick(tables,ctx.source,ctx.mode === 'raid' ? 'raid' : 'mythic');
    const spent = w.done.reduce((n,k)=>n+(k[0]==='d'?w.run:w.boss),repeats(w)*w.run);
    const under = Number.isFinite(ctx.p?.level) && ctx.p.level > 0 && ctx.p.level < 90;
    const pending = Math.max(0,w.minutes-spent);
    const rows = ['mythic','raid'].flatMap(kind=>tips[kind].map((tip,index)=>{
      const isRaid = kind === 'raid';
      const id = (isRaid ? 'r' : 'd')+index;
      const key = isRaid ? id+'-'+w.difficulty : id;
      const route = isRaid ? null : LIBRARY.routes.find(r=>keyOf(r.name)===keyOf(tip.name));
      return {id,key,kind,index,tip,route,done:w.done.includes(key),cost:isRaid?w.boss:w.run,items:[],weight:0};
    }));
    const catalogue = ctx.gear?.[source] || [];
    const seen = new Set();
    for (const row of ctx.data?.farm || []) {
      if (!row.cur || row.match || row.protectedSet || !row.g) continue;
      const g = catalogue.find(i=>i.id===row.g.id && i.slot===row.g.slot);
      if (!g || seen.has(g.slot) || (row.tierAction && (!g.catalyst || !g.tierId))) continue;
      const dest = rows.find(r=>r.kind===g.kind && keyOf(r.tip.name)===keyOf(g.source));
      if (!dest) continue;
      seen.add(g.slot);
      dest.items.push(g);
      dest.weight += 6 - number(row.priority,0,5,5) + Number(ctx.mode===dest.kind);
    }
    const available = rows.filter(r=>(!r.done || r.kind==='mythic') && (w.mode==='both' || r.kind===w.mode));
    const pin = available.find(r=>r.id===w.pin);
    const forced = pin && pin.cost<=pending ? [pin] : [];
    const targets = available.filter(r=>!r.done && r.items.length && r!==pin);
    const list = [...forced,...schedule(targets,pending-(forced[0]?.cost||0))];
    const planned = list.reduce((n,r)=>n+r.cost,0);
    const count = list.reduce((n,r)=>n+r.items.length,0);
    const reserve = available.filter(r=>!r.done && r.items.length && !list.includes(r)).sort(byBenefit);
    const warning = pin && !forced.length ? 'На приоритет «'+pin.tip.name+'» нужно '+fmt(pin.cost)+'. Пока он не входит в бюджет.' : '';
    return {w,rows,list,available,source,spent,pending,planned,count,reserve,warning,under};
  }

  // Recommendations use the guide's tactical text and spell IDs, never a character's free-text fields.
  const checks = [
    [/улучшенн\S* детоксикаци/i,388874], [/детоксикаци/i,218164], [/уязвимые точки/i,450432],
    [/распыление магии/i,1243287], [/тигриным рвением/i,116841], [/паралич/i,115078], [/рук\S*-копь/i,116705],
    [/быстрый прием/i,450622], [/круг\S* мира/i,116844], [/юй-лун/i,322118],
    [/небесный проводник/i,443028], [/трансцендентност/i,101643], [/дар\S* шей-луна/i,399491], [/зенит/i,1249625]
  ];
  function preparation(ctx,r) {
    const chosen = trees.builds[ctx.build?.id]?.selected;
    const actual = ctx.decoded?.selected;
    const learned = (map,id) => Object.values(map || {}).some(v=>v?.spellId===id);
    const hero = spec === 'mistweaver';
    const guard = hero
      ? [[116849,'прикрой союзника перед сильным ударом'],[388917,'сохрани для опасного урона по себе']]
      : spec === 'brewmaster'
        ? [[388917,'включи до тяжёлой серии ударов'],[119582,'сними часть накопленного урона от «Пошатывания»']]
        : [[122470,'выбери противника перед неизбежным уроном'],[388917,'оставь на следующий пик урона']];
    const skills = [...new Set([...checks.filter(([pattern,id])=>spells[id] && pattern.test(r.tip.tip)).map(([,id])=>id),...guard.map(([id])=>id).filter(id=>id!==122470)])];
    const missing = (map) => map ? skills.filter(id=>!learned(map,id)) : null;
    return {guard,current:missing(actual),proposed:missing(chosen)};
  }
  const ability = id => external(spells[id].url,spells[id].name);
  function advice(ctx,r) {
    const a = preparation(ctx,r);
    const status = (label,ids) => '<div>'+label+' · '+(ids === null ? 'нет данных о талантах' : ids.length ? 'не выбрано — '+ids.map(ability).join(', ') : 'указанные таланты выбраны')+'</div>';
    return '<div class="wk-advice"><div class="wk-links">'+external(r.tip.spell,r.tip.mechanic||'Механика')+external(r.tip.url,'Тактика Method')+
      (r.route?external(r.route.url,'Маршрут MDT'):'')+external(r.tip.source,'Советы Wowhead')+'</div>'+
      '<p>'+esc(r.tip.tip)+'</p><p><strong>Защита</strong> · '+a.guard.map(([id,why])=>ability(id)+' — '+why).join('. ')+'.</p>'+
      '<div class="wk-status">'+status('В профиле',a.current)+status('В выбранном билде',a.proposed)+'</div></div>';
  }

  const stage = r => groupName(r)+(r.done?' · повтор':'')+' · '+fmt(r.cost);
  const slots = r => r.items.length ? r.items.map(g=>g.slot.toLowerCase()+(g.catalyst?'¹':'')).join(', ') : 'выбрано вручную';
  const nTargets = (n) => n + (n===1?' цель':n<5 && n>0?' цели':' целей');
  function destinations(ctx,a) {
    const {w,list,reserve,pending,warning,under} = a;
    let message = '';
    if (under) message='Этот план рассчитан на 90-й уровень. Пока можно изучить механику и подготовить таланты.';
    if (!list.length) {
      const why = !pending ? 'Время на эту неделю закончилось.' : reserve.length ? 'На следующую цель нужно хотя бы '+fmt(Math.min(...reserve.map(r=>r.cost)))+'.' : 'В этом режиме нет доступных целей по известным слотам. Проверь фильтр экипировки или выбери цель вручную.';
      message += (message?' ':'') + why;
    }
    const notes = [];
    if (list.some(r=>r.items.some(g=>g.catalyst))) notes.push('¹ Это основа для катализатора. Проверь заряд и доступность превращения в игре.');
    if (list.some(r=>r.items.some(g=>/рука|двуручное/i.test(g.slot)))) notes.push('Сравни оружие вместе с левой рукой.');
    if (list.some(r=>r.kind==='raid')) notes.push('Боссы указаны по приоритету добычи. Уточни доступ к ним и порядок боя у группы.'+(w.difficulty==='mythic'?' В эпохальном рейде проверь ID сохранения.':''));
    return (message?'<p class="wk-message">'+esc(message)+'</p>':'')+(warning?'<p class="wk-message">'+esc(warning)+'</p>':'')+
      list.map((r,i)=>'<div class="wk-row"><span class="wk-index" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><details data-fold="'+r.id+'"'+(i===0?' open':'')+'><summary><span><small>'+esc(stage(r))+'</small><strong>'+esc(r.tip.name)+'</strong><span class="wk-slots">'+esc(slots(r))+'</span></span>'+ic('chevron-down')+'</summary>'+
        (r.items.length?'<div class="wk-loot">'+r.items.map(g=>'<div>'+esc(g.slot)+' · '+external(g.url,g.name)+(g.catalyst && g.tierUrl?' → '+external(g.tierUrl,g.tierName):'')+'</div>').join('')+'</div>':'')+
        advice(ctx,r)+'</details><button type="button" class="wk-mark" data-complete="'+r.key+'" aria-label="Пройдено · '+esc(r.tip.name)+'">'+ic('check')+'Пройдено</button></div>').join('')+
      (reserve.length?'<p class="wk-muted"><b>Если останется время</b> · '+reserve.map(r=>esc(r.tip.name)+' ('+fmt(r.cost)+')').join(', ')+'.</p>':'')+
      (notes.length?'<p class="wk-muted">'+notes.map(esc).join(' ')+'</p>':'');
  }
  function summary(ctx) {
    if (!ctx?.p) return '';
    const a=calculate(ctx), {w,list,rows,spent,planned,source} = a;
    const report = ['План на неделю'+(ctx.example?' · пример':'')+' · '+tables[source]+' · '+modes[w.mode],
      'Время на неделю — '+fmt(w.minutes)+'. По отметкам — '+fmt(spent)+'. По плану — '+fmt(planned)+'.',
      'Ключ — '+fmt(w.run)+', босс — '+fmt(w.boss)+'. Сложность рейда — '+levels[w.difficulty].toLowerCase()+'.'];
    if (a.under) report.push('План рассчитан на 90-й уровень.');
    report.push('Ручные отметки — '+(w.done.map(id=>{
      const r=rows.find(x=>x.id===id.split('-')[0]);
      return r && r.tip.name+(id[0]==='r'?' ('+levels[id.split('-')[1]]+')':' × '+(1+w.extra[r.index]));
    }).filter(Boolean).join(', ')||'нет отметок')+'.');
    if (a.warning) report.push(a.warning);
    if (!list.length) report.push('В выбранный бюджет не попало доступных целей. Проверь время, фильтр экипировки и отметки.');
    for (const r of list) {
      const prep=preparation(ctx,r);
      report.push(r.tip.name+' · '+stage(r)+' · '+slots(r).replaceAll('¹',''));
      for (const g of r.items) report.push('  '+g.name+' '+g.url+(g.catalyst?' → проверь катализатор и заряд':''));
      report.push('  '+r.tip.tip, '  Защита · '+prep.guard.map(([id,note])=>spells[id].name+' — '+note).join('. ')+'.');
      if (prep.current?.length) report.push('  В профиле не выбрано — '+prep.current.map(id=>spells[id].name).join(', ')+'.');
      if (r.tip.url) report.push('  Тактика · '+r.tip.url);
      if (r.route?.url) report.push('  MDT · '+r.route.url);
    }
    report.push('Время примерное. Сверь доступ к боссам, таланты и бонусы комплекта в игре. Добыча зависит от удачи.');
    return report.join('\n');
  }

  function render(host,ctx) {
    if (!host) return;
    if (!ctx?.p) { host.replaceChildren(); return; }
    let a=calculate(ctx);
    const select = (name,label,values)=>'<label>'+label+'<select data-field="'+name+'">'+Object.entries(values).map(([v,t])=>'<option value="'+v+'">'+esc(t)+'</option>').join('')+'</select></label>';
    const input = (name,label,min,max)=>'<label>'+label+'<input type="number" inputmode="numeric" min="'+min+'" max="'+max+'" step="1" data-field="'+name+'"></label>';
    host.innerHTML='<div class="monk-week">'+
      '<div class="wk-head"><h3>План на неделю</h3><span>'+esc(tables[a.source])+(ctx.example?' · пример':'')+'</span></div>'+
      '<div class="wk-fields">'+input('minutes','На неделю, мин',0,10080)+select('mode','Куда идти',modes)+select('difficulty','Сложность рейда',levels)+select('pin','Первая цель',{})+'</div>'+
      '<details class="wk-manual"><summary><span data-week-manual></span>'+ic('chevron-down')+'</summary><div class="wk-manualbody">'+
        '<p class="wk-muted">Отметь пройденное за неделю. Для каждой сложности рейда отметки отдельные. Для повторного ключа выбери пройденное подземелье в поле «Первая цель».</p>'+
        '<div class="wk-grid" data-week-checks></div>'+
        '<div class="wk-fields wk-time">'+input('run','Один ключ, мин',1,600)+input('boss','Один босс, мин',1,600)+
        '<button type="button" class="wk-reset" data-reset>Снять все отметки</button><span data-confirm hidden><button type="button" data-yes>Снять на всех сложностях</button> <button type="button" data-no>Отмена</button></span></div>'+
        '<p class="wk-muted">Учитывай сбор группы, дорогу и попытки. Расчёт времени общий для всех режимов. После еженедельного сброса сними старые отметки вручную.</p></div></details>'+
      '<div class="wk-meter" role="status" aria-live="polite" aria-atomic="true"></div>'+
      '<div class="wk-plan"></div>'+
      '<p class="wk-muted wk-foot">По надетым вещам ищем максимум целей за доступное время. При равенстве учитываем приоритет слотов. Прохождения отмечаешь ты. Добыча случайна. Перед заменой сохрани бонусы комплекта.</p></div>';
    const root=host.firstElementChild, q=s=>root.querySelector(s);
    function refresh() {
      const {w,rows,available,pending,spent,planned,count} = a;
      const pin = q('[data-field=pin]');
      pin.innerHTML='<option value="">По экипировке</option>'+available.slice().sort(byBenefit).map(r=>'<option value="'+r.id+'">'+esc(r.tip.name+(r.done?' · повтор':'')+(r.items.length?' · '+nTargets(r.items.length):' · вручную'))+'</option>').join('');
      for (const el of root.querySelectorAll('[data-field]')) el.value=w[el.dataset.field];
      q('[data-week-manual]').textContent='Отметки и время походов · пройдено '+(w.done.length+repeats(w));
      const groups = [...new Set(rows.map(groupName))];
      const stepper = r => !r.done || r.kind!=='mythic' ? '' :
        '<span class="wk-repeat"><button type="button" data-less="'+r.id+'" aria-label="Убрать прохождение · '+esc(r.tip.name)+'">−</button><span>× '+(1+w.extra[r.index])+'</span><button type="button" data-more="'+r.id+'" aria-label="Добавить прохождение · '+esc(r.tip.name)+'">+</button></span>';
      q('[data-week-checks]').innerHTML=groups.map(group=>'<fieldset><legend>'+esc(group)+(group==='М+'?'':' · '+levels[w.difficulty])+'</legend>'+
        rows.filter(r=>groupName(r)===group).map(r=>'<div class="wk-check"><label><input type="checkbox" data-mark="'+r.key+'"'+(r.done?' checked':'')+'><span>'+esc(r.tip.name)+'</span></label>'+stepper(r)+'</div>').join('')+'</fieldset>').join('');
      q('[data-reset]').disabled=!w.done.length;
      q('[data-confirm]').hidden=true;
      q('[data-reset]').hidden=false;
      const pc = val=>Math.min(100,val*100/(w.minutes||1))+'%';
      const balance = spent>w.minutes?'Сверх плана '+fmt(spent-w.minutes):'Свободно '+fmt(pending-planned);
      q('.wk-meter').innerHTML='<div><b>'+nTargets(count)+' · '+fmt(planned)+'</b><span>Пройдено '+fmt(spent)+'</span><span>'+balance+'</span></div><div class="wk-track" aria-hidden="true"><i style="width:'+pc(spent)+'"></i><b style="width:'+pc(planned)+'"></b></div>';
      const plan=q('.wk-plan'), folds=new Map([...plan.querySelectorAll('details')].map(el=>[el.dataset.fold,el.open]));
      plan.innerHTML=destinations(ctx,a);
      for (const el of plan.querySelectorAll('details')) if (folds.has(el.dataset.fold)) el.open=folds.get(el.dataset.fold);
    }
    function commit(w,focus) {
      ctx.p.week=clean(w);
      a=calculate(ctx);
      refresh();
      if (focus) (q(focus)||q('.wk-manual summary')).focus({preventScroll:true});
      if (typeof ctx.details==='function') ctx.details();
    }
    root.addEventListener('change',ev=>{
      const el=ev.target, {field,mark}=el.dataset, w=a.w;
      if (mark && checkId(mark)) {
        w.done=el.checked?[...w.done,mark]:w.done.filter(k=>k!==mark);
        if (el.checked && mark===w.pin) w.pin='';
        commit(w,'[data-mark="'+mark+'"]');
      } else if (field && own(w,field) && !['season','done','extra'].includes(field)) {
        if (el.type==='number' && (!el.value || !el.validity.valid)) {
          el.value=w[field];
          q('.wk-meter p')?.remove();
          q('.wk-meter').insertAdjacentHTML('beforeend','<p>Введи целое число от '+Number(el.min)+' до '+Number(el.max)+'. Осталось прежнее значение.</p>');
          return;
        }
        w[field]=el.type==='number'?el.valueAsNumber:el.value;
        commit(w);
      }
    });
    root.addEventListener('click',ev=>{
      const el=ev.target.closest('button');
      if (!el || !root.contains(el)) return;
      const key=el.dataset.complete;
      const changeId=el.dataset.less || el.dataset.more;
      if (checkId(key) && a.list.some(r=>r.key===key)) {
        if (key[0]==='d' && a.w.done.includes(key)) {
          const i=Number(key[1]);
          a.w.extra[i]=Math.min(999,a.w.extra[i]+1);
        } else a.w.done.push(key);
        if (key===a.w.pin) a.w.pin='';
        commit(a.w,'.wk-mark');
      } else if (checkId(changeId) && changeId[0]==='d' && a.w.done.includes(changeId)) {
        const i=Number(changeId[1]), next=a.w.extra[i]+(el.dataset.less?-1:1);
        if (next<0) a.w.done=a.w.done.filter(id=>id!==changeId);
        else a.w.extra[i]=Math.min(999,next);
        commit(a.w,'[data-'+(next<0?'mark':el.dataset.less?'less':'more')+'="'+changeId+'"]');
      } else if (el.hasAttribute('data-reset')) {
        el.hidden=true; q('[data-confirm]').hidden=false; q('[data-yes]').focus();
      } else if (el.hasAttribute('data-no')) {
        q('[data-confirm]').hidden=true; q('[data-reset]').hidden=false; q('[data-reset]').focus();
      } else if (el.hasAttribute('data-yes')) {
        a.w.done=[]; commit(a.w,'.wk-manual summary');
      }
    });
    refresh();
  }
  window.MonkWeek=Object.freeze({render,summary,clean});
})();
