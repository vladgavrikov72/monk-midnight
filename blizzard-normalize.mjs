/**
 * Public Retail character profile responses -> the small JSON schema consumed by
 * Journal.parse(). This function performs no I/O. Pass decoded response bodies,
 * not fetch Response objects. Never include request headers or OAuth credentials.
 */
const specs = new Map([[268,'brewmaster'], [269,'windwalker'], [270,'mistweaver']]);
const slots = new Map([
  ['HEAD','head'], ['NECK','neck'], ['SHOULDER','shoulder'], ['BACK','back'],
  ['CHEST','chest'], ['WRIST','wrist'], ['HANDS','hands'], ['WAIST','waist'],
  ['LEGS','legs'], ['FEET','feet'], ['FINGER_1','finger1'], ['FINGER_2','finger2'],
  ['TRINKET_1','trinket1'], ['TRINKET_2','trinket2'], ['MAIN_HAND','main_hand'],
  ['OFF_HAND','off_hand']
]);
const regions = new Set(['eu','us','tw','kr','cn']);
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const positive = (n, max=2147483647) => Number.isSafeInteger(n) && n>0 && n<=max ? n : null;
const text = s => typeof s === 'string' && s.length<=250
  ? s.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim() : '';
const label = v => object(v) ? text(v.ru_RU) || text(v.en_US) || text(v.en_GB) || text(Object.values(v).find(x=>typeof x==='string')) : text(v);

function fail(code) {
  const messages = {
    NOT_MONK:'Указан персонаж другого класса. Выбери монаха.',
    INCOMPLETE:'Blizzard вернула неполный профиль. Вставь экспорт /simc.',
    INVALID_RESPONSE:'Данные персонажа от Blizzard не согласуются. Повтори запрос или используй /simc.'
  };
  throw Object.assign(new Error(messages[code]), {code});
}
const invalid = () => fail('INVALID_RESPONSE');
const incomplete = () => fail('INCOMPLETE');

function agree(values) {
  const known = values.filter(x=>x!=null && x!=='');
  if(new Set(known).size>1) invalid();
  return known[0];
}

function identity(summary, equipment, specializations, region, realm, name) {
  const parts=[summary, equipment.character, specializations?.character].filter(x=>x!=null);
  if(parts.some(x=>!object(x))) invalid();
  for(const field of [x=>x.id, x=>x.realm?.id]) {
    const ids=parts.map(field).filter(x=>x!=null);
    if(ids.some(x=>!positive(x,Number.MAX_SAFE_INTEGER))) invalid();
    agree(ids);
  }
  const names=parts.map(x=>label(x.name)).concat(text(name)).filter(Boolean);
  agree(names.map(n=>n.toLowerCase()));
  const slug=agree(parts.map(x=>text(x.realm?.slug).toLowerCase()));
  const display=parts.map(x=>label(x.realm?.name)).find(Boolean);
  const requested=text(realm);
  // A localized realm display name can differ entirely from its API slug.
  if(requested && slug && requested.toLowerCase()!==slug && requested.toLowerCase()!==display?.toLowerCase()) invalid();
  const server=display || slug || requested;
  const reg=text(region).toLowerCase();
  if(reg && !regions.has(reg)) invalid();
  if(!names[0] || !server) incomplete();
  return {name:names[0],realm:server,region:reg};
}

function specialization(summary, document) {
  const ids=[summary.active_spec?.id,document?.active_specialization?.id];
  const id=agree(ids);
  if(id==null) incomplete();
  if(!specs.has(id)) invalid();
  const spec=specs.get(id);
  const rows=document?.specializations;
  // Blizzard may omit loadouts. Equip comparisons remain useful without a code.
  if(rows==null) return {spec,talents:''};
  if(!Array.isArray(rows) || rows.length>32 || rows.some(r=>!object(r))) invalid();
  const matching=rows.filter(x=>x.specialization?.id===id);
  if(matching.length>1 || (rows.length && !matching.length)) invalid();
  const list=matching[0]?.loadouts;
  if(list==null) return {spec,talents:''};
  if(!Array.isArray(list) || list.length>128 || list.some(x=>!object(x))) invalid();
  const active=list.filter(x=>x.is_active===true);
  if(active.length>1) invalid();
  const code=active[0]?.talent_loadout_code;
  if(code==null || code==='') return {spec,talents:''};
  if(typeof code!=='string' || code.length>2048 || code.length<26 || !/^[A-Za-z0-9+/]+={0,2}$/.test(code)) invalid();
  // Blizzard exports 6-bit chunks least significant bit first. Only the v2
  // header is recognized here. The browser validates the actual talent tree.
  let bits=0;
  for(let i=0;i<4;i++) bits|=alphabet.indexOf(code[i]) << (6*i);
  if((bits&255)!==2) return {spec,talents:''};
  if((bits>>>8)!==id) invalid();
  return {spec,talents:code};
}

function permanent(list) {
  if(!Array.isArray(list) || list.length>32) return null;
  let fixed=null, uncertain=false;
  for(const e of list) {
    const s=e?.enchantment_slot;
    if(!object(s)) {uncertain=true;continue;}
    const kind=text(s.type).toUpperCase();
    if(kind==='PERMANENT' || (!kind && s.id===0)) {
      if(fixed!==null || (s.id!=null && s.id!==0)) return null;
      fixed=positive(e.enchantment_id);
      if(fixed===null) return null;
    } else if(!positive(s.id) && !['TEMPORARY','SOCKET','SOCKET_1','SOCKET_2','SOCKET_3'].includes(kind)) {
      uncertain=true;
    }
  }
  return fixed ?? (uncertain ? null : 0);
}

function gems(sockets) {
  if(!Array.isArray(sockets) || sockets.length>16) return null;
  const ids=[];
  for(const socket of sockets) {
    if(!object(socket)) return null;
    if(socket.item==null && socket.socket_type?.type) continue;
    const id=positive(socket.item?.id);
    if(!id) return null;
    ids.push(id);
  }
  return ids;
}

function gear(document) {
  const list=document.equipped_items;
  if(list==null) incomplete();
  if(!Array.isArray(list) || list.length>64) invalid();
  const equipped=new Map();
  for(const row of list) {
    if(!object(row) || !text(row.slot?.type)) invalid();
    // inventory_type is shared by rings, trinkets and weapons. slot.type is not.
    const slot=slots.get(row.slot.type.toUpperCase());
    if(!slot) continue; // Shirt, tabard and slots outside the gearing guide.
    if(equipped.has(slot)) invalid();
    const id=positive(row.item?.id);
    if(!id) invalid();
    equipped.set(slot,{
      slot,id,ilvl:positive(row.level?.value,9999),
      name:label(row.name)||label(row.item.name),
      enchant:permanent(row.enchantments),gems:gems(row.sockets),
      // Neither bonus_list nor the character's required level gives an upgrade rank.
      upgrade:null,maxUpgrade:null
    });
  }
  if(!equipped.size) incomplete();
  return Array.from(slots.values(),slot=>equipped.get(slot)).filter(Boolean);
}

function modified(value) {
  if(typeof value!=='string' || value.length>100) return null;
  const date=value.trim();
  if(!/^(?:[A-Za-z]{3}, \d{2} [A-Za-z]{3} \d{4} \d\d:\d\d:\d\d GMT|\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d))$/.test(date)) return null;
  const time=Date.parse(date);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

export function normalize(input) {
  if(!object(input)) invalid();
  const {summary,equipment,specializations,region,realm,name,lastModified}=input;
  if(summary==null) incomplete();
  if(!object(summary)) invalid();
  const classId=summary.character_class?.id;
  if(classId==null) incomplete();
  if(!positive(classId)) invalid();
  if(classId!==10) fail('NOT_MONK');
  if(equipment==null) incomplete();
  if(!object(equipment) || (specializations!=null && !object(specializations))) invalid();
  if(summary.code!=null || equipment.code!=null || specializations?.code!=null) invalid();
  return {
    ...identity(summary,equipment,specializations,region,realm,name),
    level:positive(summary.level,999),
    ...specialization(summary,specializations),
    items:gear(equipment),
    updatedAt:modified(lastModified)
  };
}
