/* Great Vault. All lookup data is local. The importer owns the equipped list. */
(function () {
  'use strict';
  const limit = 9;
  const labels = {
    head:'Голова', neck:'Шея', shoulder:'Плечи', back:'Спина', chest:'Грудь',
    wrist:'Запястья', hands:'Кисти рук', waist:'Пояс', legs:'Ноги', feet:'Ступни',
    finger:'Кольцо', trinket:'Аксессуар', two_hand:'Двуручное', one_hand:'Одноручное',
    off_hand:'Левая рука', main_hand:'Оружие · тип неизвестен'
  };
  const clean = s => typeof s === 'string' ? s.slice(0,150).replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,' ').trim() : '';
  const token = s => clean(s).toLowerCase().replace(/^invtype_/,'').replace(/[\s_-]/g,'');
  const aliases = new Map(Object.entries(labels).flatMap(([s,name]) => [[token(name),s],[token(s),s]]));
  for (const [s,keys] of Object.entries({
    finger:['ring','ring1','ring2','finger1','finger2','Кольцо 1','Кольцо 2'],
    trinket:['trinket1','trinket2','Аксессуар 1','Аксессуар 2'], chest:['robe'],
    wrist:['wrists','bracers'], back:['cloak'], hands:['gloves'], shoulder:['shoulders'],
    feet:['boots'], waist:['belt'], two_hand:['2h','2hweapon','twohanded','Посох'],
    one_hand:['1h','1hweapon','onehanded','weapon','weaponmainhand','Правая рука'],
    off_hand:['holdable','weaponoffhand']
  })) for (const k of keys) aliases.set(token(k),s);
  const slotFor = s => aliases.get(token(s?.type || s)) || '';
  const own = o => !!o && typeof o === 'object' && !Array.isArray(o);
  function number(raw, max = 2147483647, min = 1) {
    if(typeof raw === 'string' && /^\d{1,10}$/.test(raw.trim())) raw = Number(raw);
    return Number.isInteger(raw) && raw >= min && raw <= max ? raw : null;
  }
  function itemId(raw) {
    const id = number(raw);
    if(id) return id;
    if(typeof raw !== 'string' || raw.length>1500) return null;
    // Ignore all pasted URL parameters. Links always use the validated numeric ID.
    const m = raw.trim().match(/^(?:https?:\/\/)?(?:(?:www|ru|en|de|es|fr|pt|it|ko|cn|tw)\.)?wowhead\.com\/(?:[a-z]{2}\/)?item=(\d{1,10})(?:[/?#&]|$)/i);
    return number(m?.[1]);
  }
  function ranks(raw, maximum) {
    if(own(raw)) {
      maximum = raw.max ?? raw.maximum ?? raw.max_level ?? maximum;
      raw = raw.current ?? raw.rank ?? raw.level ?? raw.value ?? raw.display_string;
    }
    const match = typeof raw === 'string' && raw.slice(0,80).match(/(?:^|\s)(\d{1,2})\s*\/\s*(\d{1,2})$/);
    const upgrade = number(match ? match[1] : raw,99,0);
    const maxUpgrade = number(match ? match[2] : maximum,99);
    return upgrade!=null && maxUpgrade!=null && upgrade>maxUpgrade ? {upgrade:null,maxUpgrade:null} : {upgrade,maxUpgrade};
  }
  function normalize(value) {
    const x = own(value) ? value : {id:value};
    const id = itemId(x.id ?? x.item?.id ?? x.item_id ?? x.url);
    if(!id) return null;
    const name = x.name ?? x.item?.name;
    const slot = slotFor(x.inventory_type) || (x.twoHanded===true ? 'two_hand' : slotFor(x.slot));
    const ilvl = number(x.ilvl ?? x.ilevel ?? x.item_level?.value ?? x.item_level ?? x.itemLevel ?? x.level?.value ?? x.level,9999);
    const rank = ranks(x.upgrade ?? x.upgrade_level ?? x.upgrade_track,x.maxUpgrade ?? x.max_upgrade);
    return {id,slot,ilvl,name:clean(name?.ru_RU || name?.en_US || name),...rank,
      origin:['manual','simc','edited'].includes(x.origin) ? x.origin : 'json'};
  }
  function normalizeList(list) {
    const out=[];
    if(Array.isArray(list)) for(const item of list.slice(0,50)) {
      const row = normalize(item);
      if(row) out.push(row);
      if(out.length>=limit) break;
    }
    return out;
  }
  // Simulationcraft/core.lua emits a separate, commented section. Never scan
  // equipped, bag, merchant, linked or bank items for potential choices.
  function simc(text) {
    let inVault=false, caption=null;
    const rows=[];
    for(const raw of text.split(/\r\n?|\n/)) {
      const line=raw.trim();
      if(!inVault) {
        if(/^#+\s*Weekly Reward Choices\s*:?$/i.test(line)) inVault=true;
        continue;
      }
      if(!line || line==='#') {caption=null;continue;}
      if(!line.startsWith('#') || /^##/.test(line)) break;
      const body=line.slice(1).trim();
      if(/^(?:End of Weekly Reward Choices|Gear from (?:Bags?|Bank)|Additional Character Info|Linked Gear|Merchant items|Bag items|Bank items|Weekly Reward Choices|Gear Summary)\b/i.test(body)) break;
      if(body.length>8000) {caption=null;continue;}
      const header=body.match(/^(.{1,220}?)\s+\((?:ilvl\s*)?(\d{1,4})\)(?:\s*\[?(?:[^\d=]{0,40})?(\d{1,2}\s*\/\s*\d{1,2})\]?)?$/i);
      if(header) {caption={name:header[1],ilvl:header[2],upgrade:header[3]};continue;}
      const pair=body.match(/^([\w]+)\s*=\s*(.*)$/);
      if(pair && slotFor(pair[1])) {
        const opts=Object.create(null);
        for(const entry of pair[2].split(',')) {
          const key=entry.trim().match(/^(\w+)\s*=\s*([^=]+)$/);
          if(key) opts[key[1].toLowerCase()] = key[2].trim();
        }
        // bonus_id and upgrade=N do not encode a track rank by themselves.
        const row=normalize({id:opts.id,slot:pair[1],name:caption?.name,
          ilvl:opts.ilvl ?? opts.ilevel ?? opts.item_level ?? caption?.ilvl,
          upgrade:opts.upgrade_level ?? (opts.upgrade?.includes('/') || opts.max_upgrade ? opts.upgrade : caption?.upgrade),
          maxUpgrade:opts.max_upgrade, origin:'simc'});
        if(row) rows.push(row);
        if(rows.length>=limit) break;
      }
      caption=null;
    }
    return rows;
  }
  function extract(text) {
    if(Array.isArray(text)) return normalizeList(text);
    if(typeof text==='string') {
      if(text.length>2000000) return [];
      text=text.trim().replace(/^```[\w-]*\s*\n/,'').replace(/\n```$/,'').trim();
      if(!/^[\[{]/.test(text)) return simc(text);
      try { text=JSON.parse(text); } catch { return []; }
    }
    // A JSON root array is an equipped profile in readMonkProfile.
    return normalizeList(text?.vault ?? text?.equipment?.vault);
  }

  function context(ctx) {
    const guide=ctx.gear;
    const current=ctx.p;
    const eq=ctx.data?.eq || Object.fromEntries(current.items.map(i=>[i.slot,i]));
    const pieces=guide.tier.pieces;
    const bySlot=new Map(pieces.map(x=>[slotFor(x.slot),x.id]));
    const targets=ctx.data?.rows?.map(r=>r.g) || guide[ctx.mode] || [];
    const bis=new Set(targets.map(x=>x.id));
    const catalogue=new Map();
    for(const x of ['mythic','raid','dropMythic','dropRaid','overall','alternatives','craft'].flatMap(k=>guide[k]||[]).concat(targets,pieces)) {
      if(x && slotFor(x.slot)) catalogue.set(x.id,x);
    }
    const info=id=>catalogue.get(id) || (typeof itemIndex!=='undefined' ? itemIndex.get(id) : null);
    const role=current.spec || (typeof spec==='string' ? spec : 'mistweaver');
    const slots=[...bySlot.keys()];
    const count=slots.filter(k=>eq[k]?.id===bySlot.get(k)).length;
    const missing=slots.filter(k=>!eq[k]).length;
    return {eq,bySlot,bis,info,role,count,missing};
  }
  const rankText = x => x.upgrade==null && x.maxUpgrade==null ? '' : 'ранг '+(x.upgrade??'?')+'/'+(x.maxUpgrade??'?');
  const levelText = x => [x.ilvl ? 'ур. '+x.ilvl : 'уровень неизвестен',rankText(x)].filter(Boolean).join(' · ');
  function delta(x,y) {
    if(!x.ilvl || !y?.ilvl) return '';
    const n=x.ilvl-y.ilvl;
    return n===0 ? 'уровень тот же' : (n>0?'+':'−')+Math.abs(n)+' ур.';
  }
  function resolveSlot(x,c) {
    const known=slotFor(c.info(x.id)?.slot);
    return known || x.slot;
  }
  function setup(x,c) {
    const slot=resolveSlot(x,c), {eq,bySlot,count,missing,role}=c;
    const hands=slot==='two_hand' || slot==='one_hand' || slot==='main_hand' || slot==='off_hand';
    const paired=slot==='finger' || slot==='trinket';
    const active=hands ? [eq.main_hand,eq.off_hand] : paired ? [eq[slot+1],eq[slot+2]] : [eq[slot]];
    const worn=active.filter(Boolean);
    let against=worn[0], issue='', note='';
    if(!slot) issue='Укажи слот награды.';
    else if(hands) {
      const main=eq.main_hand, off=eq.off_hand;
      const mainType=main && (slotFor(c.info(main.id)?.slot) || (x.id===main.id ? slot : ''));
      if(slot==='main_hand') issue='Уточни, одноручное это оружие или двуручное.';
      else if(!main || (mainType==='two_hand' && off)) issue='Проверь данные об обеих руках в профиле.';
      else if(slot==='two_hand') {
        if(off) {
          against=null;
          note='Займёт обе руки. Сравни со всей надетой парой.';
        } else if(mainType!=='two_hand') issue='Неизвестна полная пара или тип надетого оружия.';
      } else if(!off) {
        issue=slot==='off_hand'?'Для левой руки нужен одноручный предмет в правой.':'Нужен предмет в левую руку. Сравни полную пару с текущим оружием.';
      } else if(slot==='off_hand') against=off;
      else if(role!=='mistweaver') {
        against=worn.find(i=>i.id===x.id) || weaker(worn,c.bis);
        note='Для одноручного оружия проверь обе руки и ограничения предмета.';
      } else note='Сравни вместе с предметом в левой руке.';
    } else if(paired) {
      const twin=worn.find(i=>i.id===x.id);
      if(twin) { against=twin; note='Сравнение с такой же вещью исключает дубликат.'; }
      else if(worn.length<2) issue='Для сравнения нужны оба надетых предмета.';
      else {
        against=weaker(worn,c.bis);
        note=c.bis.has(worn[0].id)!==c.bis.has(worn[1].id) ? 'В этой перестановке остаётся предмет из целевого набора.' :
          against ? 'Для ориентира выбрана вещь меньшего уровня. Проверь обе перестановки.' : 'Сравни обе перестановки.';
      }
    } else if(!against) issue='В профиле нет данных об этом слоте.';

    const oldSet=bySlot.has(slot) && eq[slot]?.id===bySlot.get(slot);
    const newSet=bySlot.get(slot)===x.id;
    const after=count+Number(newSet)-Number(oldSet);
    // Absent equipped slots are unknown, not guaranteed empty. Check every
    // possible set breakpoint before marking a direct swap as safe.
    const risks=oldSet && !newSet ? [2,4].filter(n=>count<=n && count+missing>=n) : [];
    const loss=risks.length>0;
    let gain=0;
    if(newSet && !oldSet && eq[slot] && !missing && [2,4].includes(after)) gain=after;
    const bonus=count>=4 ? 4 : count>=2 ? 2 : 0;
    let setText=bonus ? 'Бонус за '+bonus+' части сохранится.' : 'Бонуса за 2 части пока нет.';
    if(!slot) setText='Слот неизвестен. Проверь комплект.';
    else if(loss) setText=missing ? 'Часть слотов неизвестна. Возможна потеря бонуса за '+risks.join(' или ')+' части.' :
      'Останется '+after+' из 5. Прямая замена снимет бонус за '+count+' части.';
    else if(gain) setText='Станет '+after+' из 5. Откроется бонус за '+gain+' части.';
    else if(missing && count<4) setText='Комплект передан не полностью. Замена не снимает известные бонусы.';
    else if(oldSet && !newSet) setText=count+' → '+after+' из 5. '+setText;
    else if(newSet && !oldSet && !missing) setText='Будет '+after+' из 5. '+setText;
    if(loss && c.info(x.id)?.catalyst && c.info(x.id).tierId===bySlot.get(slot)) setText+=' Сначала проверь заряд и результат в катализаторе.';
    if(!issue && (!x.ilvl || worn.some(y=>!y.ilvl))) issue='Для разницы уровней нужны данные награды и надетых вещей.';
    const same=x.id===against?.id;
    const code=loss ? 'loss' : gain ? 'gain' : issue ? 'check' : same ? 'same' : 'compare';
    const status={
      loss:missing?'Риск для бонуса':'Потеря бонуса',
      check:'Нужны данные', gain:'Бонус за '+gain+' части',
      same: x.ilvl>against?.ilvl?'Выше по уровню':x.ilvl<against?.ilvl?'Ниже по уровню':'Тот же ID и уровень',
      compare: role==='mistweaver' ? 'Проверить в QE Live' : 'Сравнить в Raidbots'
    }[code];
    const canUpgrade=same && against.upgrade!=null && against.maxUpgrade!=null && against.upgrade<against.maxUpgrade;
    const checkRank=canUpgrade ? 'У надетой вещи есть запас рангов. Сверь доступный уровень у мастера улучшений.' :
      same && !issue && !note ? 'Сверь гнёзда и ветку улучшений.' : '';
    const reason=[setText,issue||note,checkRank].filter(Boolean).join(' ');
    return {slot,worn,against,code,status,reason,bis:c.bis.has(x.id)};
  }
  function weaker(pair,bis) {
    const [a,b]=pair;
    if(bis.has(a.id)!==bis.has(b.id)) return bis.has(a.id) ? b : a;
    return a.ilvl && b.ilvl && a.ilvl!==b.ilvl ? (a.ilvl<b.ilvl ? a : b) : null;
  }
  function analysis(ctx) {
    const c=context(ctx);
    const rows=normalizeList(ctx.p.vault).map((x,i)=>({x,i,...setup(x,c)}));
    return {c,rows};
  }
  function roleNote(role) {
    return role==='brewmaster' ? 'Raidbots оценивает урон. Отдельно проверь выживаемость и защитные эффекты.' :
      role==='mistweaver' ? 'QE Live поможет оценить лечение с учётом остальных вещей.' :
      'В Raidbots сравни урон в своём билде по одной или нескольким целям.';
  }
  const wornLabel = x => typeof slLabel==='function' ? slLabel(x.slot) : x.slot;
  function summary(ctx) {
    if(!ctx.p?.vault?.length) return '';
    const {c,rows}=analysis(ctx);
    if(!rows.length) return '';
    return ['Великое хранилище · варианты по отдельности, без симуляции',...rows.map(r=>{
      const reward=c.info(r.x.id)?.name || 'Предмет';
      const current=r.worn.map(y=>[wornLabel(y),'№'+y.id,levelText(y),difference(r,y)].filter(Boolean).join(' · ')).join(', ');
      return [reward+' №'+r.x.id,labels[r.slot]||'Уточни слот',levelText(r.x),r.bis?'В целевом наборе':'',r.status,r.reason,current?'Надето — '+current:'','https://www.wowhead.com/ru/item='+r.x.id].filter(Boolean).join(' · ');
    }),roleNote(c.role)].join('\n');
  }
  function difference(r,y) {
    if(r.code==='check' || !r.against || (r.against.id===r.x.id && r.against!==y)) return '';
    if(r.against===y || r.slot==='finger' || r.slot==='trinket') return delta(r.x,y);
    return '';
  }

  function render(host,ctx) {
    const {c,rows}=analysis(ctx);
    const name=x=>c.info(x.id)?.name || x.name || 'Предмет №'+x.id;
    const href=x=>link('https://www.wowhead.com/ru/item='+x.id,name(x),false);
    const image=x=>c.info(x.id)?.icon ? pic(c.info(x.id)) : '';
    const editorButton=r=>'<button type="button" class="vault-action" data-ve="'+r.i+'" aria-label="Изменить награду '+r.x.id+'">Изменить</button>'+
      '<button type="button" class="vault-action" data-vd="'+r.i+'" aria-label="Убрать награду '+r.x.id+'">Убрать</button>';
    const card=r=>{
      const x=r.x;
      const source={simc:'/simc',json:'JSON',manual:'Вручную',edited:'Уточнено вручную'}[x.origin];
      const current=r.worn.map(y=>'<div class="vault-worn"><small>'+esc(wornLabel(y))+
        (r.worn.length>1 && r.against===y && r.code!=='check'?' · для замены':'')+'</small>'+href(y)+
        '<small>'+esc(levelText(y))+(difference(r,y)?' · <b>'+difference(r,y)+'</b>':'')+'</small></div>').join('');
      return '<li class="vault-row" data-result="'+r.code+'"><div class="vault-choice">'+image(x)+'<div>'+
        '<small>'+esc(labels[r.slot] || 'Уточни слот')+' · '+source+'</small>'+href(x)+'<small>'+levelText(x)+'</small>'+
        (r.bis?'<small class="vault-target">В целевом наборе</small>':'')+'<div class="vault-actions">'+editorButton(r)+'</div></div></div>'+
        '<div>'+ (current||'<small>Надетая вещь неизвестна</small>') +'</div>'+
        '<div><strong class="vault-status">'+esc(r.status)+'</strong><p>'+esc(r.reason)+'</p></div></li>';
    };
    const first=rows.filter(r=>r.code==='gain');
    const alert=rows.filter(r=>r.code==='loss').length;
    const sub=rows.length ? 'Каждая награда сравнивается отдельно. '+(first.length?'Бонус комплекта откроет '+first.map(r=>name(r.x)).join(' или ')+'. ':'')+
      (alert?'Обрати внимание на риск потери бонуса комплекта.':'') :
      'В профиле нет списка наград. Вставь ID или ссылку на вещь из своего хранилища. Можно также обновить профиль через /simc, пока награды доступны.';
    host.innerHTML='<div class="monk-vault panel"><div class="vault-head"><h3>Великое хранилище</h3>'+
      (rows.length?'<small>Вариантов · '+rows.length+'</small>':'')+'</div><p>'+esc(sub)+'</p>'+
      (rows.length?'<div class="vault-columns" aria-hidden="true"><span>Награда</span><span>Сейчас надето</span><span>Что учесть</span></div><ul>'+rows.map(card).join('')+'</ul>'+
      '<p class="small vault-note">Сравнение по ID и текущему уровню без симуляции. Ранги разных веток несопоставимы. '+roleNote(c.role)+' '+
      link(ctx.gear.sources.qe,c.role==='mistweaver'?'Открыть QE Live':'Открыть Raidbots')+'</p>':'')+
      '<form class="vault-form" novalidate><label>ID или ссылка Wowhead<input name="item" type="text" placeholder="Например, 271519" maxlength="1500" autocomplete="off" spellcheck="false" autocapitalize="off"></label>'+
      '<label>Слот награды<select name="slot"><option value="">Выбери слот</option>'+Object.entries(labels).filter(([k])=>k!=='main_hand').map(([k,s])=>'<option value="'+k+'">'+s+'</option>').join('')+'</select></label>'+
      '<label>Уровень вещи<input name="ilvl" type="text" inputmode="numeric" placeholder="Уточнить позже" maxlength="4" autocomplete="off"></label>'+
      '<label>Ранг, если известен<input name="rank" type="text" placeholder="3/6" autocomplete="off" maxlength="9"></label>'+
      '<div class="vault-buttons"><button class="btn primary" type="submit">Добавить</button><button type="button" class="vault-action" data-cancel hidden>Отмена</button></div>'+
      '<div class="small vault-preview" role="status"></div><div class="err" role="alert"></div></form>'+
      '<div class="small vault-message" role="status"></div></div>';
    const root=host.firstElementChild, form=root.querySelector('form');
    const find=s=>root.querySelector(s);
    const field=k=>form.elements.namedItem(k);
    const item=field('item'), slot=field('slot'), level=field('ilvl'), rank=field('rank');
    const submit=find('[type=submit]'),cancel=find('[data-cancel]'),preview=find('.vault-preview'),error=find('.err');
    let edit=-1,remove=-1;
    const closeDelete=()=>{
      if(remove<0) return;
      const button=find('[data-vd="'+remove+'"]');
      button.textContent='Убрать';
      button.setAttribute('aria-label','Убрать награду '+rows[remove].x.id);
      remove=-1;
    };
    const reset=()=>{
      closeDelete();
      edit=-1;
      form.reset();
      item.readOnly=false;
      slot.disabled=false;
      cancel.hidden=true;
      submit.textContent='Добавить';
      form.hidden=rows.length>=limit;
      error.textContent=preview.textContent='';
    };
    const showPreview=()=>{
      const id=itemId(item.value), candidate=id && c.info(id);
      const automatic=slotFor(candidate?.slot);
      const fixed=automatic && automatic!=='main_hand';
      if(fixed || slot.disabled) slot.value=fixed?automatic:'';
      slot.disabled=!!fixed;
      preview.innerHTML=id?href({id,name:rows[edit]?.x.name})+' · '+(fixed?'Слот определён по ID.':'Проверь слот и тип вещи в игре.'):'';
      error.textContent='';
    };
    const apply=(values,msg)=>{
      ctx.p.vault=normalizeList(values);
      render(host,ctx);
      const next=host.querySelector('.vault-message');
      next.textContent=msg;
      const focus=host.querySelector('.vault-form:not([hidden]) input') || host.querySelector('[data-ve]');
      focus?.focus({preventScroll:true});
      if(typeof ctx.details==='function') ctx.details();
    };
    root.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(!button) return;
      if(button.hasAttribute('data-vd')) {
        const index=Number(button.dataset.vd);
        if(remove===index) {
          apply(rows.filter(r=>r.i!==index).map(r=>r.x),'Награда убрана из сравнения.');
        } else {
          closeDelete();
          remove=index;
          button.textContent='Подтвердить удаление';
          button.removeAttribute('aria-label');
        }
        return;
      }
      closeDelete();
      if(button===cancel) {reset();(form.hidden?find('[data-ve]'):item).focus();return;}
      if(!button.hasAttribute('data-ve')) return;
      edit=Number(button.dataset.ve);
      const {x,slot:k}=rows[edit];
      form.hidden=false;
      item.value=x.id;
      item.readOnly=true;
      showPreview();
      slot.value=k==='main_hand'?'':k;
      level.value=x.ilvl??'';
      rank.value=x.upgrade==null && x.maxUpgrade==null ? '' : (x.upgrade??'?')+'/'+(x.maxUpgrade??'?');
      cancel.hidden=false;
      submit.textContent='Применить';
      (slot.disabled ? level : slot).focus();
    });
    root.addEventListener('keydown',e=>{ if(e.key==='Escape') { if(remove>=0)closeDelete(); else if(edit>=0)cancel.click(); } });
    item.addEventListener('input',showPreview);
    form.addEventListener('submit',e=>{
      e.preventDefault();
      const invalid=(el,msg)=>{error.textContent=msg;el.focus();};
      const id=itemId(item.value),ilvl=number(level.value,9999);
      if(!id) return invalid(item,'Введи числовой ID или ссылку вида https://www.wowhead.com/ru/item=271519.');
      if(!slot.value) return invalid(slot,'Укажи слот награды. Для оружия выбери его тип.');
      if(level.value.trim() && !ilvl) return invalid(level,'Уровень должен быть целым числом от 1 до 9999.');
      const rankText=rank.value.trim(), match=rankText.match(/^(\d{1,2}|\?)\s*\/\s*(\d{1,2}|\?)$/);
      const range=ranks(match?.[1],match?.[2]);
      if(rankText && (!match || Number(match[2])===0 || (range.upgrade==null && range.maxUpgrade==null))) return invalid(rank,'Укажи ранг в виде 3/6 или оставь поле пустым.');
      const updated=normalize({id,slot:slot.value,ilvl,...range,origin:edit<0?'manual':'edited',name:rows[edit]?.x.name});
      const next=rows.map(r=>r.x);
      if(rows.some(r=>r.i!==edit && r.x.id===id && r.x.ilvl===ilvl && r.x.upgrade===updated.upgrade && r.x.maxUpgrade===updated.maxUpgrade))
        return invalid(item,'Вещь с таким ID, уровнем и рангом уже есть в списке.');
      if(edit>=0) next[edit]=updated;
      else if(next.length<limit) next.push(updated);
      else return invalid(item,'Список заполнен. Сначала убери один из вариантов.');
      apply(next,edit>=0?'Награда обновлена.':'Награда добавлена к сравнению.');
    });
    reset();
  }
  window.MonkVault=Object.freeze({extract,render,summary});
})();
