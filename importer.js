/* Parsing only. No requests, script evaluation, or persistent state. */
(function () {
  'use strict';
  const slots = 'head neck shoulder back chest wrist hands waist legs feet finger1 finger2 trinket1 trinket2 main_hand off_hand'.split(' ');
  const aliases = new Map(slots.map(s => [s.replace('_', ''), s]));
  for (const [k,v] of Object.entries({shoulders:'shoulder',wrists:'wrist',cloak:'back',ring1:'finger1',ring2:'finger2',bracers:'wrist',gloves:'hands',boots:'feet',belt:'waist',weaponmainhand:'main_hand',weaponoffhand:'off_hand'})) aliases.set(k,v);
  const classes = new Set('deathknight demonhunter druid evoker hunter mage paladin priest rogue shaman warlock warrior'.split(' '));
  const specs = new Map([
    ['268','brewmaster'],['269','windwalker'],['270','mistweaver'],
    ['brewmaster','brewmaster'],['windwalker','windwalker'],['mistweaver','mistweaver'],
    ['хмелевар','brewmaster'],['танцующийсветром','windwalker'],['ткачтуманов','mistweaver']
  ]);
  const fail = s => { throw new Error(s); };
  const clean = s => typeof s === 'string' ? s.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,250) : '';
  const label = s => typeof s === 'object' && s ? clean(s.ru_RU || s.en_US || s.en_GB || Object.values(s).find(t=>typeof t==='string')) : clean(s);
  const key = s => clean(s).toLowerCase().replace(/[-_\s]/g,'');
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  function number(n, zero=false) {
    if (typeof n === 'string' && /^\d+$/.test(n.trim())) n = Number(n);
    return Number.isSafeInteger(n) && n >= (zero?0:1) && n <= 2147483647 ? n : null;
  }
  function gameClass(c) {
    if (c==null || c==='') return;
    if (obj(c)) c=c.id ?? c.slug ?? label(c.name);
    if (c!=null && c!=='' && !['10','monk','монах'].includes(key(String(c)))) fail('Этот персонаж другого класса. Экспортируй профиль монаха.');
  }
  function specName(s) {
    if (obj(s)) s=s.id ?? s.slug ?? label(s.name);
    const k=key(String(s??''));
    if (!k || ['0','none','unknown','initial','monk','монах'].includes(k)) return '';
    return specs.get(k) || fail('Специализация не относится к монаху. Проверь класс и профиль.');
  }
  function talentCode(value) {
    if (typeof value !== 'string' || value.length>2048) return '';
    const str=value.trim();
    return /^[a-zA-Z0-9+/]+={0,2}$/.test(str) ? str : '';
  }
  function finish(p) {
    if (!p.items.length) fail('Нет надетых вещей с ID. Вставь полный текст /simc или JSON с массивом equipped_items либо items.');
    // Retail class talent export header: 8-bit version, 16-bit specialization.
    if (p.talents.length>=26) {
      const alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      const bits=[...p.talents.slice(0,4)].reduce((acc,c,i)=>acc+(alpha.indexOf(c)<<(i*6)),0);
      if ((bits&255)===2) {
        const talentSpec=specName(bits>>>8);
        if (p.spec && talentSpec && p.spec!==talentSpec) fail('Код талантов и специализация не совпадают. Скопируй активный профиль одного персонажа.');
        p.spec=p.spec || talentSpec;
      }
    }
    const seen=new Set();
    for (const i of p.items) {
      if (seen.has(i.slot)) fail('Несколько надетых вещей в одном слоте. Вставь один профиль без альтернативных комплектов.');
      seen.add(i.slot);
    }
    p.items.sort((a,b)=>slots.indexOf(a.slot)-slots.indexOf(b.slot));
    return p;
  }
  function upgradeInfo(v, maximum) {
    if (obj(v)) {
      maximum=v.max ?? v.maximum ?? v.max_level ?? v.maxUpgrade ?? maximum;
      v=v.current ?? v.level ?? v.value ?? v.rank ?? label(v.display_string);
    }
    const pair=typeof v==='string' && v.match(/(?:^|\D)(\d{1,3})\s*\/\s*(\d{1,3})(?:\D|$)/);
    const upgrade=number(pair?pair[1]:v,true), maxUpgrade=number(pair?pair[2]:maximum);
    if (upgrade!=null && maxUpgrade!=null && upgrade>maxUpgrade) return {upgrade:null,maxUpgrade:null};
    return {upgrade,maxUpgrade};
  }
  function gemsFrom(values) {
    if (typeof values==='string') values=values.trim().split('/');
    if (!Array.isArray(values)) return null;
    const ids=[];
    for (const g of values) {
      const v=obj(g)?(g.item?.id ?? g.id ?? g.gem_id):g;
      const n=number(v,true);
      if (n===null) return null;
      if (n) ids.push(n);
    }
    return ids;
  }
  function enchantFrom(v) {
    if (Array.isArray(v.enchantments)) {
      const fixed=v.enchantments.find(e=>e && (key(e.enchantment_slot?.type)==='permanent' || (!e.enchantment_slot?.type && e.enchantment_slot?.id===0)));
      if (fixed) return number(fixed.enchantment_id,true);
      if (v.enchantments.length===1 && !v.enchantments[0]?.enchantment_slot) return number(v.enchantments[0]?.enchantment_id,true);
      if (v.enchantments.some(e=>!e?.enchantment_slot)) return null;
      return 0;
    }
    return number(v.enchant?.enchantment_id ?? v.enchant?.id ?? v.enchant ?? v.enchant_id ?? v.enchantment_id,true);
  }
  function itemJSON(v) {
    if (!obj(v)) return null;
    const slot=aliases.get(key(v.slot?.type ?? v.slot));
    if (!slot) return null;
    const id=number(v.item?.id ?? v.item_id ?? v.id);
    if (!id) fail('У надетой вещи нет корректного ID. Проверь поле item.id или id.');
    let gems;
    if (Array.isArray(v.sockets)) {
      // Sockets without an item are empty. Do not confuse a socket type ID with a gem ID.
      gems=gemsFrom(v.sockets.map(s=>s?.item==null?0:s.item.id));
    } else gems=gemsFrom(v.gems ?? v.gem_id ?? v.gem_ids);
    const ilvl=number(v.ilvl ?? v.ilevel ?? v.item_level?.value ?? v.item_level ?? v.itemLevel ?? v.level?.value ?? v.level);
    const name=label(v.name) || label(v.item?.name);
    const rank=upgradeInfo(v.upgrade ?? v.upgrade_level ?? v.upgradeLevel ?? v.upgrade_track, v.maxUpgrade ?? v.max_upgrade ?? v.max_upgrade_level);
    return {slot,id,ilvl,name,enchant:enchantFrom(v),gems,...rank};
  }
  function jsonProfile(data) {
    if (Array.isArray(data)) data={items:data};
    if (!obj(data)) fail('Ожидается объект JSON с надетыми предметами.');
    const eq=data.equipment ?? data;
    const ch=data.character ?? eq.character ?? {};
    for(const src of [data,ch,eq]) gameClass(src.character_class ?? src.playable_class ?? src.class ?? src.classId ?? src.class_id);
    const items=eq.equipped_items ?? eq.items ?? (Array.isArray(eq)?eq:null);
    if (!Array.isArray(items)) fail('В JSON нет массива equipped_items или items с надетыми вещами.');
    const realm=data.realm ?? ch.realm;
    const spec=data.spec ?? data.active_spec ?? data.specialization ?? data.specId ?? ch.spec ?? ch.active_spec ?? ch.specialization;
    const rawRegion=data.region ?? ch.region;
    const url=clean(eq._links?.self?.href ?? ch.key?.href);
    const region=(clean(rawRegion?.slug ?? rawRegion) || url.match(/^https:\/\/(eu|us|kr|tw|cn)\.api\.blizzard\.com\//i)?.[1] || '').toLowerCase();
    return finish({
      name:label(data.name) || label(ch.name),
      realm:label(realm?.name ?? realm) || clean(realm?.slug),
      region,spec:specName(spec),level:number(data.level ?? ch.level),
      talents:talentCode(data.talents ?? data.talentCode ?? data.talent_loadout?.loadout_text ?? data.loadout_text),
      items:items.map(itemJSON).filter(Boolean)
    });
  }
  const unquote=s=>s.trim().replace(/^(["'])(.*)\1$/,'$2');
  function textItem(slot,str,caption) {
    const parts=str.split(',');
    const namePart=parts[0]?.includes('=')?'':unquote(parts.shift());
    const opts=Object.create(null);
    for(const part of parts) {
      const kv=part.match(/^\s*([\w]+)\s*=\s*(.*?)\s*$/);
      if (kv) opts[kv[1].toLowerCase()]=unquote(kv[2]);
    }
    if (!str || /^(none|empty|0)$/i.test(str) || opts.id==='0') return null;
    const id=number(opts.id);
    if (!id) fail('Не удалось прочитать ID надетого предмета. Нужна полная строка вида head=,id=271875.');
    const isAddon=/^,\s*id\s*=/i.test(str);
    const ilvl=number(opts.ilevel ?? opts.ilvl ?? opts.item_level) ?? caption?.ilvl ?? null;
    const name=caption?.name || clean(namePart.replace(/_/g,' '));
    const enchant=opts.enchant_id!=null?number(opts.enchant_id,true):isAddon && !opts.enchant?0:null;
    const gems=opts.gem_id!=null?gemsFrom(opts.gem_id):isAddon && !opts.gems?[]:null;
    // The SimC option upgrade=N and bonus_id are not the current upgrade track.
    const rank=upgradeInfo(opts.upgrade_level ?? (opts.upgrade?.includes('/') || opts.max_upgrade?opts.upgrade:null) ?? caption?.rank, opts.max_upgrade);
    return {slot,id,ilvl,name,enchant,gems,...rank};
  }
  function simcProfile(text) {
    const p={name:'',realm:'',region:'',spec:'',level:null,talents:'',items:[]};
    let hasMonk=false, extras=false, caption=null;
    for(const raw of text.split(/\r\n?|\n/)) {
      const line=raw.trim();
      if (!line) {caption=null;continue;}
      if (line.startsWith('#')) {
        const content=line.replace(/^#+\s*/,'');
        if (/^(?:(?:gear|items) from (?:bags?|bank)|bags?(?: gear)?|weekly reward choices|great vault|linked gear|additional character info|gear summary|gear from inventory|merchant items|bag items|bank items)\b/i.test(content)) {extras=true;caption=null;continue;}
        if (extras || /^upgrade_levels\s*=/i.test(content)) continue;
        const m=content.match(/^(.{1,250}?)\s+\((?:ilvl\s*)?(\d{1,5})\)(?:\s*\[?[^=()]*?(\d{1,3}\s*\/\s*\d{1,3})\]?)?$/i);
        caption=m?{name:clean(m[1]),ilvl:number(m[2]),rank:m[3]}:null;
        continue;
      }
      const m=line.match(/^([a-zA-Z_0-9]+)\s*=\s*([^#]*)/);
      if (!m) {caption=null;continue;}
      const k=key(m[1]), v=unquote(m[2]);
      if (classes.has(k)) fail('В профиле указан другой класс. Экспортируй персонажа-монаха.');
      if (k==='monk') {
        if (hasMonk || extras || p.items.length) fail('Вставь один профиль монаха за раз.');
        hasMonk=true;p.name=clean(v);
      } else if (extras) continue;
      else if(k==='class') {gameClass(v);hasMonk=true;}
      else if(k==='spec') p.spec=specName(v);
      else if(k==='level') p.level=number(v);
      else if(k==='region') p.region=clean(v).toLowerCase();
      else if(k==='server'||k==='realm') p.realm=clean(v);
      else if(k==='talents') p.talents=talentCode(v);
      else if(aliases.has(k)) {
        const item=textItem(aliases.get(k),v,caption);
        if(item) p.items.push(item);
      }
      caption=null;
    }
    if (!hasMonk && !p.spec) fail('Не найден профиль монаха. В игре введи /simc и скопируй весь текст, включая строку monk=.');
    return finish(p);
  }
  window.readMonkProfile=function readMonkProfile(text) {
    if (typeof text!=='string' || !text.trim()) fail('Вставь текст /simc или выбери файл профиля.');
    if (text.length>2_000_000) fail('Профиль слишком большой. Экспортируй одного персонажа командой /simc nobags.');
    const value=text.trim().replace(/^```[\w-]*\s*\n/,'').replace(/\n```$/,'').trim();
    if (/^[\[{]/.test(value)) {
      let data;
      try {data=JSON.parse(value);} catch {fail('Повреждён JSON. Проверь кавычки, запятые и полноту файла.');}
      return jsonProfile(data);
    }
    return simcProfile(value);
  };
})();
