/* The only persistent data is the local selection and its checklist. */
window.AtlasCreate=(()=>{
  const {classes,races,refs,dh}=window.CreationData;
  const factions={alliance:'Альянс',horde:'Орда'};
  const goals={solo:'Прокачка',keys:'Ключи М+',raid:'Рейд',pvp:'PvP'};
  const picks={
    alliance:{solo:'draenei worgen night-elf dracthyr',keys:'dwarf night-elf dracthyr',raid:'worgen draenei night-elf dracthyr',pvp:'night-elf human gnome dwarf dracthyr'},
    horde:{solo:'tauren orc blood-elf dracthyr',keys:'blood-elf tauren troll dracthyr',raid:'troll orc blood-elf dracthyr',pvp:'undead tauren blood-elf dracthyr'}
  };
  const goalsText={
    solo:'Для заданий пригодятся лечение, передвижение или контроль дополнительного врага.',
    keys:'В подземельях особенно полезно снять опасный эффект или остановить группу противников.',
    raid:'В рейде цени возможность быстрее сменить позицию, пережить удар или усилить себя в нужный момент.',
    pvp:'В бою с игроками важны контроль, выход из него и возможность вовремя сменить позицию.'
  };
  const rolePractice={
    tank:'Собери небольшую группу врагов. Поверни их от союзников и включи защиту до сильного удара.',
    heal:'Выведи на экран здоровье группы и эффекты для рассеивания. Попробуй лечить по наведению, сохраняя врага в цели.',
    melee:'Потренируйся бить цель на ходу, обойти опасную область и вернуться в ближний бой.',
    ranged:'На манекене проверь, какие заклинания можно применять на ходу. Оставь одно для следующей перебежки.',
    support:'Проверь, кто из союзников получает твои усиления. Следи за расстоянием до них при смене позиции.'
  };
  const asset=k=>'assets/creation/'+k+'.webp';
  const picture=(k,f)=>asset('race-'+k+(races[k].faction==='both'?'-'+f:''));
  const external=(url,txt)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${txt} ↗</a>`;
  const modes=(obj,active)=>Object.entries(obj).map(([v,n])=>`<option value="${v}" ${active===v?'selected':''}>${n}</option>`).join('');
  const button=(field,id,chosen,body,more='')=>`<button type="button" data-cr="${field}" data-key="${id}" aria-pressed="${chosen}" ${more}>${body}</button>`;
  let state;
  function choose(args){
    const [cid,sid,side,rid,goal]=args;
    const c=classBy(cid)||classBy('monk'),d=classes[c.id],choices=specsFor(c.id);
    const starter=choices.find(v=>v.id===d.starter),s=choices.find(v=>v.id===sid)||starter;
    const f=side==='horde'?'horde':'alliance',g=Object.hasOwn(goals,goal)?goal:'solo';
    const list=Object.keys(races).filter(k=>races[k].classes.includes(c.id)&&['both',f].includes(races[k].faction));
    const rec=picks[f][g].split(' ').find(k=>list.includes(k))||list[0],r=list.includes(rid)?rid:rec;
    return {c,d,s,choices,starter,r,f,g,list,rec,selected:races[r],special:r==='void-elf'&&c.id==='demon-hunter'};
  }
  function parts(){const {c,s,f,r,g}=state;return [c.id,s.id,f,r,g]}
  function hero(){
    const {c,s,d}=state;
    return `<section class="hero detail ac-hero" style="--accent:${c.color}">${scene(c,s)}
      <div class="wrap ac-lead"><div class="ac-kicker">Создание героя <i class="cross-jewel"></i> Midnight</div>
      <h1>${c.name}</h1><p>${c.summary}</p><div class="ac-stats"><span>${s.name}</span><span>${roles[s.role]}</span><span>${d.armor}</span></div></div>
      <button type="button" class="art-toggle" aria-label="Приостановить анимацию" title="Приостановить анимацию"></button>
      <div class="a-divider" aria-hidden="true"><span><i></i></span></div></section>`
  }
  function grid(){
    const {c,s,choices,d,starter,r,rec,f,g,list}=state;
    return `<div class="ac-strip"><h2><i>01</i>Выбери класс</h2>
      <div class="ac-class-list">${CLASSES.map(k=>button('class',k.id,k===c,
      `<img alt="" width="58" height="58" src="${asset('class-'+k.id)}"><span>${k.name}</span>`,`style="--cc:${k.color}"`)).join('')}</div></div>
      <div class="ac-grid">
        <div class="ac-controls">
          <h2><i>02</i>Специализация</h2>
          <div class="ac-specs">${choices.map(v=>button('spec',v.id,s===v,icon(v)+`<span>${v.name}<small>${roles[v.role]}</small></span>`)).join('')}</div>
          <p class="ac-desc">${esc(d.specs[s.id])}</p>
          <div class="ac-advice"><b>Для прокачки в одиночку подойдёт «${starter.name}».</b> ${esc(d.why)}
          Специализацию можно сменить вне боя, когда откроется выбор в меню талантов.</div>
          <div class="ac-title"><h2><i>03</i>Раса и фракция</h2><label>Цель <select data-cr-goal>${modes(goals,g)}</select></label></div>
          <div class="ac-flags">${Object.entries(factions).map(([id,name])=>button('faction',id,id===f,`<img src="${asset(id)}" alt="" width="30" height="30">${name}`)).join('')}</div>
          <p class="ac-pick">${list.length===1?'Единственный вариант для этой фракции':goalsText[g]} <button type="button" data-cr="race" data-key="${rec}">${list.length===1?'Выбрать':'Советуем'} · ${races[rec].name}</button></p>
          <div class="ac-races">${list.map(k=>button('race',k,k===r,
             `<img src="${picture(k,f)}" alt="" width="84" height="96">${races[k].locked?'<small title="Требуется открытие" aria-label="Требуется открытие"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg></small>':''}<span>${races[k].name}</span>`)).join('')}</div>
          <p class="ac-hint">${list.some(k=>races[k].locked)?'Замок означает, что расу нужно открыть на учётной записи. ':''}Можно выбрать любую понравившуюся расу. В рекомендации мы учитываем пользу расового умения для выбранной цели.</p>
        </div>
        ${profile()}
      </div>
      ${checklist()}`
  }
  function profile(){
    const {c,s,r,f,selected:a,special,rec}=state;
    const unlock=special?a.unlock+' '+dh.slice(dh.indexOf('Персонажем')):a.unlock;
    const link=special?refs.dh:refs[r]||refs.allies;
    return `<aside class="ac-profile" tabindex="-1" aria-label="Выбранный герой" style="--flag:${f==='alliance'?'#477ec5':'#b23537'}">
      <div class="ac-face">
       <img class="ac-crest" src="${asset(f)}" alt="${factions[f]}">
       <img class="ac-portrait" src="${picture(r,f)}" alt="">
       <div><span class="ac-kicker">${c.name} · ${s.name}</span><h3>${a.name}</h3></div>
      </div>
      <div class="ac-notes"><h4>${a.skill}</h4><p>${esc(a.use)}</p>
      <h4>${a.locked?'Как открыть':'Доступность'}</h4><p>${esc(unlock)} ${a.locked?external(link,'Условия'):''}</p>
      <div class="ac-links"><a class="btn primary" href="#spec/${c.id}/${s.id}">Гайд по специализации</a>
      <button class="btn secondary" type="button" data-cr="share">Скопировать ссылку</button></div>
      <div hidden class="ac-address"><label>Ссылка на выбор <input type="text" readonly></label></div>
      <details><summary>Какие ещё классы доступны</summary><div class="ac-other">${a.classes.filter(key=>key!==c.id).map(key=>button('reverse',key,false,classBy(key).name)).join('')}</div></details>
      </div>
    </aside>`
  }
  function key(){return 'creation-v1-'+parts().slice(0,4).join('/')}
  function steps(){
    const {c,s,r,f,d,selected:a,special}=state;
    return [
      ['Регион и игровой мир','В приложении Battle.net выбери World of Warcraft и тот же регион, что у друзей. В игре проверь язык мира. Если начинаете вместе, для общих заданий проще взять одну фракцию и один мир.'],
      [factions[f]+' · '+a.name+' · '+c.name,'В списке персонажей нажми «Создать персонажа». Выбери класс и расу. '+(a.locked?(special?'Сначала открой эльфов Бездны и получи «Ярость рен’дорай». Условия есть в карточке расы.':a.unlock):a.faction==='both'?'Когда игра предложит выбрать сторону, укажи «'+factions[f]+'».':'Проверь выбранную фракцию перед подтверждением.')],
      ['Внешность и имя','Рассмотри персонажа вблизи и со спины. Проверь доступность имени в игре. Причёску и многие детали внешности потом можно изменить в парикмахерской. Выбранный класс останется с героем.'],
      ['Вводные задания',c.id==='death-knight'||c.id==='demon-hunter'||r==='dracthyr'||a.locked?'Пройди предложенное вступление и следуй за заданиями кампании. У твоего героя начало пути может отличаться от общего обучения.':'Если клиент предлагает Остров Изгнанников, для первого героя выбери это обучение. Пройди его до конца и возьми продолжение кампании в столице.'],
      ['Панели и управление',d.tip+' По мере изучения заклинаний назначай удобные клавиши для защиты, передвижения и контроля.'],
      ['Роль и таланты','Когда откроются специализации, выбери «'+s.name+'» и посмотри стартовый набор талантов. '+rolePractice[s.role]],
      ['Экипировка и ремёсла','Подходящие доспехи — '+d.armor.toLowerCase()+'. Сравни предметы с надетыми и проверь, подходит ли оружие выбранной специализации. На старте можно взять '+d.professions[0].toLowerCase()+d.professions.slice(1)+' Профессии можно отложить.'],
      ['Путь до 90-го уровня','Следуй за значками кампании в журнале. Один из маршрутов — Драконьи острова до 70-го уровня, затем The War Within. С 80-го уровня при наличии Midnight начни её кампанию. Если игра предлагает другой маршрут, ориентируйся на задание для своего уровня.']
    ]
  }
  function checklist(){
    const {c,s,d,r,f,selected:a}=state,items=steps();
    const saved=getStore(key(),[]),done=Array.isArray(saved)?saved:[];
    return `<section class="ac-steps"><div class="ac-title"><h2><i>04</i>Первые шаги</h2><span class="ac-meter" aria-live="polite"></span></div>
      <progress max="${items.length}" value="0" aria-label="Прогресс"></progress>
      <p class="ac-hint">Отметки сохраняются в этом браузере для выбранной комбинации класса, специализации, фракции и расы.</p>
      ${items.map(([t,txt],i)=>`<label class="ac-step"><input type="checkbox" data-cr-task="${i}" ${done.includes(i)?'checked':''}><span><b>${esc(t)}</b>${esc(txt)}</span></label>`).join('')}
      <div class="ac-bottom"><a class="btn primary" href="#spec/${c.id}/${s.id}">${s.name} · К гайду</a>
      <a class="btn secondary" href="#spec/${c.id}/${s.id}/raid/single/level/begin">Прокачка · 1–90</a><a href="#beginner/controls">Управление и первый бой →</a><a href="#start">Старт дополнения →</a><a href="#armory">Оружейная →</a></div>
      <div class="ac-sources"><b>Источники и иллюстрации</b>
      ${external(d.links.official,'Blizzard · '+c.name)} ${external(a.url.replace('-alliance','-'+f),'Blizzard · '+a.name)}
      ${external(refs.midnight,'Вводные задания')} ${external(refs.table,'Сочетания · 12.1.7.71586')} ${external(d.links.leveling,'Прокачка · Icy Veins')}
      <span>Портреты классов, рас и эмблемы фракций принадлежат Blizzard Entertainment. Советы по выбору героя подготовлены редакцией Atlas.</span></div>
      </section>`
  }
  function render(h){
    const args=h.split('/').slice(1),last=getStore('creation-select',[]);
    state=choose(args.length?args:Array.isArray(last)?last:[]);
    return `<div id="creation" class="localized-explicit" style="--accent:${state.c.color}">${hero()}<div class="wrap ac-main">${grid()}</div></div>`
  }
  function mount(){
    const root=document.querySelector('#creation');
    function remember(){setStore('creation-select',parts());document.documentElement.style.setProperty('--accent',state.c.color)}
    function measure(save){
      const checked=Array.from(root.querySelectorAll('[data-cr-task]:checked'),v=>+v.dataset.crTask);
      const bar=root.querySelector('progress');bar.value=checked.length;
      root.querySelector('.ac-meter').textContent=checked.length+' из '+bar.max;
      if(save)setStore(key(),checked)
    }
    function update(args,btn){
      const old=state,loc=btn.getBoundingClientRect().top,action=btn.dataset.cr;
      state=choose(args);
      const target='#create/'+parts().join('/');
      if(location.hash!==target)history.replaceState(null,'',target);
      remember();
      if(old.s!==state.s){
        root.style.setProperty('--accent',state.c.color);
        root.querySelector('.hero').outerHTML=hero();
        setHeader(root.querySelector('.hero'),state.s);
      }
      root.querySelector('.ac-main').innerHTML=grid();measure(false);
      const goToProfile=matchMedia('(max-width: 860px)').matches&&action==='race';
      let next=action==='reverse'?root.querySelector('[data-cr="class"][aria-pressed=true]'):goToProfile?root.querySelector('.ac-profile'):
        !action?root.querySelector('[data-cr-goal]'):root.querySelector(`[data-cr="${action}"][aria-pressed=true]`);
      if(next){
        next.focus({preventScroll:true});
        if(goToProfile||action==='reverse')next.scrollIntoView({block:goToProfile?'start':'center',behavior:'instant'});
        else if(action!=='race')window.scrollBy({top:next.getBoundingClientRect().top-loc,behavior:'instant'})
      }
    }
    root.addEventListener('change',e=>{
      if(e.target.matches('[data-cr-task]'))measure(true);
      if(e.target.matches('[data-cr-goal]'))update([state.c.id,state.s.id,state.f,null,e.target.value],e.target)
    });
    root.addEventListener('click',async e=>{
      const btn=e.target.closest('[data-cr]');if(!btn)return;
      const {cr,key:k}=btn.dataset,[c,s,f,r,g]=parts();
      if(cr==='share'){
        const url=new URL(location.href);url.hash='create/'+parts().join('/');
        try{await navigator.clipboard.writeText(url.href);toast('Ссылка на героя скопирована')}
        catch{const box=root.querySelector('.ac-address');box.hidden=false;box.querySelector('input').value=url.href;box.querySelector('input').select()}
        return
      }
      const actions={class:[k,null,f,null,g],spec:[c,k,f,r,g],faction:[c,s,k,null,g],race:[c,s,f,k,g],reverse:[k,null,f,r,g]};
      if(actions[cr])update(actions[cr],btn)
    });
    remember();measure(false)
  }
  return {render,mount,spec:()=>state.s}
})();
