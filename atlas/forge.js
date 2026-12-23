window.Forge=(()=>{
 'use strict';
 const slots={head:'Голова',neck:'Шея',shoulder:'Плечи',back:'Спина',chest:'Грудь',wrist:'Запястья',hands:'Кисти рук',waist:'Пояс',legs:'Ноги',feet:'Ступни',finger:'Кольца',trinket:'Аксессуары',mainhand:'Правая рука',offhand:'Левая рука'};
 const modes={raid:'Рейд',keys:'Ключи М+',all:'Общий список',token:'Комплект',backup:'Запасной вариант',order:'Заказ мастеру'};
 const arr=x=>Array.isArray(x)?x:[],num=x=>Number.isSafeInteger(+x)&&+x>0&&+x<10000000?+x:0;
 const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=x=>String(x??'').normalize('NFC').toLowerCase().replace(/ё/g,'е').replace(/[\s'’._-]/g,'');
 const key=s=>s.cls+'/'+s.id;
 const link=(url,txt)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(txt)+'&nbsp;↗</a>';
 const idLink=(n,txt,spell=false)=>link('https://www.wowhead.com/ru/'+(spell?'spell':'item')+'='+n,txt);
 const button=(act,txt,cls='')=>'<button type="button" class="fgBtn '+cls+'" data-fg="'+act+'">'+txt+'</button>';
 const modeAt=m=>m==='keys'?'keys':'raid',bag=new Map(),session=new Map();
 const pair=sl=>sl==='finger'||sl==='trinket'?[sl+'1',sl+'2']:[sl];
 const wornSlots=Object.keys(slots).flatMap(pair), base=sl=>sl.replace(/[12]$/,'');
 const label=sl=>slots[base(sl)]+(/[12]$/.test(sl)?' '+sl.slice(-1):'');
 const validSlot=sl=>wornSlots.includes(sl);
 const matches=(a,b,c)=>norm(a)===norm(b)||norm(a)===norm(c);
 const fail=x=>{throw Error(x)};
 const same=(s,c,id)=>matches(c,s.cls,s.className)&&matches(id,s.id,s.name);
 const date=x=>{const d=new Date(x||'');return +d?d.toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'время неизвестно'};
 function profileCode(d,s){
  const t=d.talentLoadout||d.talent_loadout;
  const code=t?.loadout_text||t?.code;
  const spec=window.AtlasLoadouts?.[key(s)]?.raid?.specID;
  if(t?.loadout_spec_id&&spec&&+t.loadout_spec_id!==+spec)return '';
  return typeof code==='string'&&/^[A-Za-z0-9+/]{26,600}$/.test(code)?code:''
 }
 // Only explicit imports live in this tab. The Armory is always read fresh.
 const owner=(record=window.AtlasArmory?.stored())=>record?.q?AtlasArmory.identity(record.q):'';
 const current=s=>session.get(key(s))?.hero;
 function imported(s,record){
  const k=key(s),entry=session.get(k);
  return entry&&entry.owner===owner(record)&&getStore('use-import-'+k,true)?entry.hero:null
 }
 function connect(s,hero){
  const k=key(s);
  session.set(k,{hero,owner:owner()});
  setStore('use-import-'+k,true)
 }
 function saved(s,record=window.AtlasArmory?.stored()){
  if(!record)fail('Сначала сохрани героя в Оружейной либо вставь выгрузку SimulationCraft.');
  const {q,data:d,at,compared}=record;
  if(!q||!d||!d.name||!q.realm||!q.region||norm(d.name)!==norm(q.name)||d.region!==q.region||!num(Math.floor(at/1e6))||at>Date.now()+60000)fail('Обнови профиль в Оружейной, его данные неполны.');
  const server=arr((typeof monkWorlds==='object'?monkWorlds:window.ATLAS_REALMS)?.[q.region]).find(x=>x.slug===q.realm);
  let canon=false;
  try{const u=new URL(d.profile_url);canon=['raider.io','raiderio.com','www.raider.io'].includes(u.hostname)&&decodeURIComponent(u.pathname).toLowerCase().replace(/\/$/,'')===('/characters/'+[q.region,q.realm,q.name].join('/')).toLowerCase()}catch{}
  if(!canon&&![q.realm,server?.name,...arr(server?.aliases)].filter(Boolean).some(x=>norm(x)===norm(d.realm)))fail('Мир героя отличается от сохранённого. Снова открой Оружейную.');
  if(!same(s,d.class,d.active_spec_name))fail('Для героя «'+d.name+'» класс или специализация не совпадает с гайдом либо не указана. Открой подходящую специализацию или загрузи её через SimC.');
  const items={};
  let checked=0;
  const fresh=compared?.at>=at&&compared.at<=Date.now()&&Date.now()-at<86400000;
  for(const k of wornSlots){
   const w=d.gear?.items?.[k];if(!num(w?.item_id))continue;
   items[k]={...w};
   const e=fresh&&compared.extra?.[k];
   if(e&&e.item_id===w.item_id&&e.item_level===w.item_level){
    for(const f of ['gems','gems_detail','enchant','enchants','enchants_detail','socket_count'])if(e[f]!=null)items[k][f]=e[f];
    checked++;
   }
  }
  if(!Object.keys(items).length)fail('Нет сведений об экипировке. Обнови профиль или выбери SimC.');
  return {who:d.name,realm:q.realm,region:q.region,items,source:d.officialOnly?'Blizzard':checked?'Raider.IO и Blizzard':'Raider.IO',at:d.last_crawled_at||new Date(at).toISOString(),talents:profileCode(d,s)};
 }
 function parse(src,s){
  if(!src.trim()||src.length>120000)fail('Нужна выгрузка одного героя, до 120 000 символов.');
  const lines=src.replace(/^\uFEFF/,'').split(/\r?\n/);if(lines.length>1800)fail('Слишком много строк. Вставь один профиль, до 1800 строк.');
  let who='',realm='',region='',spec='',cls='',talents='',items={},ilvl=0;
  for(let l of lines){
   l=l.trim();if(!l)continue;
   if(l.length>4096)fail('Строка длиннее 4096 символов. Проверь формат выгрузки.');
   if(l.startsWith('#')){ilvl=num(l.match(/\((\d{1,4})\)\s*$/)?.[1]);continue}
   const m=/^([\w-]{2,30})\s*=\s*(.*)$/.exec(l);if(!m){ilvl=0;continue}
   const k=norm(m[1]),v=m[2].trim().replace(/^"|"$/g,'');
   if(['deathknight','demonhunter','paladin','warrior','monk','druid','rogue','shaman','hunter','warlock','mage','priest','evoker'].includes(k)){
    if(cls)fail('Вставь только одного героя.');cls=k;who=v.slice(0,40);
   }else if(k==='region')region=v.slice(0,8);
   else if(k==='server'||k==='realm')realm=v.slice(0,60);
   else if(k==='spec')spec=v.slice(0,44);
   else if(k==='talents'){if(v.length>600)fail('Слишком длинная строка талантов.');talents=v}
   else if(validSlot(k)){
    if(items[k])fail('Слот повторяется. Оставь только надетые предметы.');
    const xs=Object.create(null);
    for(const f of v.split(',')){const [name,val]=f.trim().split('=');if(['id','ilevel','ilvl','enchant_id','gem_id','socket_count'].includes(name))xs[name]=val}
    if(!/^\d{1,7}$/.test(xs.id)||!num(xs.id)){if(v&&v!=='none')fail('Нет корректного ID предмета для слота «'+label(k)+'».');continue}
    const x={item_id:num(xs.id),item_level:num(xs.ilevel||xs.ilvl)||ilvl};
    if(xs.enchant_id!==undefined){if(!/^\d{1,5}$/.test(xs.enchant_id))fail('Некорректный ID чар.');x.enchant=num(xs.enchant_id)}
    if(xs.gem_id!==undefined){if(!/^\d{1,7}(?:\/\d{1,7}){0,6}$/.test(xs.gem_id))fail('Проверь список камней.');const gems=xs.gem_id.split('/').map(num);x.gems=gems.filter(Boolean);x.socket_count=gems.length}
    if(/^\d$/.test(xs.socket_count))x.socket_count=+xs.socket_count;
    items[k]=x;
   }
   ilvl=0;
  }
  if(!who||!cls||!spec||!Object.keys(items).length)fail('Нужны имя с классом, spec и хотя бы один слот с id. Закомментированные вещи из сумок пропускаются.');
  if(!same(s,cls,spec))fail('Класс или специализация в SimC отличаются от открытого гайда.');
  return {who,realm,region,items,source:'SimC · импорт',at:new Date().toISOString(),talents};
 }
 function nodes(code,d){
  if(typeof code!=='string'||!/^[a-zA-Z0-9+/]{26,600}$/.test(code))return null;
  let p=0;const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function read(k=1){let r=0;for(let i=0;i<k;i++,p++){if(p>=code.length*6)throw Error();r|=((alphabet.indexOf(code[p/6|0])>>(p%6))&1)<<i}return r}
  try{
   if(read(8)!==2||read(16)!==d.id)return null;
   let hash='';for(let j=0;j<16;j++)hash+=read(8).toString(16).padStart(2,'0');
   if(!/^0+$/.test(hash)&&hash!==d.hash)return null;
   let out={};
   for(const [i,n] of d.tree.entries()){
    if(!read()||!read())continue;
    if(!n)return null;
    const rank=read()?read(6):n[0],option=read()?read(2):0;
    if(!rank||rank>n[0]||!n[1][option])return null;
    out[i]=[option,rank,n[1][option]+(n[0]>1?' · '+rank:'')];
   }
   if(code.length*6-p>=6||read(code.length*6-p)!==0||Object.keys(out).length<2)return null;
   return out;
  }catch{return null}
 }
 function change(a,b){
  const list=[];
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
   if(a[k]?.[0]===b[k]?.[0]&&a[k]?.[1]===b[k]?.[1])continue;
   list.push((a[k]?.[2]||'—')+' → '+(b[k]?.[2]||'—'));
  }
  return list;
 }
 function render(s,m){
  return '<section class="localized-explicit fgBook" id="forgeJump" data-guide="'+esc(key(s))+'" aria-label="Экипировка и улучшения"><div class="fgTop"><div><small>Сезон 2 · 12.1.7</small><h3>Экипировка и улучшения</h3></div><b>'+modes[modeAt(m)]+'</b></div><div class="fgContent"><p role="status">Загружаем источники предметов…</p></div></section>';
 }
 async function mount(s,mode){
  const root=document.getElementById('forgeJump'),k=key(s),m=modeAt(mode);
  if(!root||root.dataset.guide!==k)return;
  const panel=root.querySelector('.fgContent'),b=window.AtlasLoadouts?.[k]?.[m],id=num(b?.specID);
  const nonce={};root._forge=nonce;
  let d;
  try{
   if(!id)throw Error();
   d=bag.get(id);
   if(!d){const resp=await fetch('assets/gear/'+id+'.json',{credentials:'omit',referrerPolicy:'no-referrer'});if(!resp.ok)throw Error();d=await resp.json();if(d.key!==k||d.id!==id)throw Error();bag.set(id,d)}
  }catch{
   if(root._forge===nonce){panel.innerHTML='<p>Таблица не загрузилась.</p>'+button('reload','Повторить');panel.onclick=()=>mount(s,m)}
   return;
  }
  if(!root.isConnected||root._forge!==nonce)return;
  const active=window.AtlasArmory?.stored();
  let hero=imported(s,active),prev=null;if(!hero){try{hero=saved(s,active)}catch{}}
  const groups={},dict=window.AtlasItemRU;
  const grouped=Object.keys(slots).filter(sl=>d.rows.some(r=>r.slot===sl));
  const order=[m,'all',m==='raid'?'keys':'raid','token','order','backup'];
  for(const sl of grouped){
   const ranked=d.rows.filter(r=>r.slot===sl).sort((a,b)=>order.indexOf(a.table)-order.indexOf(b.table));
   const seen=new Set();groups[sl]=ranked.filter(x=>!seen.has(x.id)&&seen.add(x.id));
  }
  const names=n=>d.names[n]||dict?.name(+n,null)||'Предмет №'+n;
  const item=n=>idLink(n,names(n));
  const items=ns=>ns.map(item).join(' · ');
  const ench=sl=>sl==='mainhand'&&Object.keys(d.runes).length?Object.keys(d.runes).map(n=>idLink(n,d.runes[n],true)).join(' · '):items(d.enchants[sl]||[]);
  const modeExists=d.rows.some(x=>x.table===m);
  const why=s.role==='tank'?'Сначала проверь броню, запас здоровья и выживание в тяжёлой серии. При близкой защите сравни урон.':s.role==='heal'?'Сравни остаток маны и спасённых игроков на одинаковых волнах. Лишнее исцеление по полным целям не решает задачу.':s.role==='support'?'Сравнивай вклад на одном составе группы и одинаковых таймерах усилений.': 'В Raidbots сравни два комплекта на одном билде с одинаковой длительностью, числом целей и усилениями.';
  const stat=d.stats[m==='keys'?1:0]||d.stats[0];
  const msg=d.index===9?'В раздельных списках Method остались боссы прошлого сезона. Здесь использованы общий список и сезонная добыча.':!modeExists?'Автор не дал отдельного списка для этого режима. Ниже общие рекомендации и доступные замены.':'Первым указан вариант из таблицы выбранного режима, если он есть. Внутри слота — замены и источники.';
  const roleLink=s.role==='heal'?link('https://questionablyepic.com/live/','QE Live'):link('https://www.raidbots.com/simbot/topgear','Raidbots');
  const first=(sl)=>groups[sl]?.[0];
  const badge=x=>x.tier?' · Комплект':x.cat?' · Катализатор':x.two?' · Двуручное':'';
  const from=x=>x.src+badge(x);
  const effectNames=(x,field)=>dict?.extras(x,field)||[];
  function defects(sl,x){
   if(!x)return {};
   const es=effectNames(x,'enchants'),gs=effectNames(x,'gems');
   const allowed=Object.hasOwn(d.enchants,base(sl))||sl==='mainhand'&&Object.keys(d.runes).length||sl==='offhand'&&d.rows.some(r=>r.weapon&&r.id===x.item_id);
   const clear=Number.isInteger(x.enchant)&&x.enchant===0||Array.isArray(x.enchants)&&!x.enchants.length;
   const cnt=Number.isInteger(x.socket_count)&&x.socket_count>=0?x.socket_count:null;
   const gems=gs.reduce((t,y)=>t+(y.count||1),0);
   const min=d.sockets.includes(x.item_id)?1:0;
   const open=cnt!==null?Math.max(cnt-gems,0):Array.isArray(x.gems)?Math.max(min-gems,0):0;
   const describe=xs=>xs.map(e=>dict.name(e.id,e.obj,e.type)+(e.count>1?' ×'+e.count:'')).join(', ');
   const status=es.length?describe(es):allowed?(clear?'Чары отсутствуют':'Нет данных о чарах'):['neck','trinket','waist','hands','back','wrist'].includes(base(sl))?'Чары не применяются':'Нет данных о применимости чар';
   const stones=cnt===0&&!gems?'Без гнёзд':(describe(gs)||(!open?'Нет данных о камнях':''))+(open?' · Свободных гнёзд — '+open:cnt===null?' · Число гнёзд неизвестно':'');
   return {status,stones,missing:allowed&&clear&&!es.length,open};
  }
  function equipped(sl){
   if(!hero)return '';
   return pair(sl).map(slot=>{
    const cur=hero.items[slot],dif=defects(slot,cur);
    if(!cur)return '<p>'+label(slot)+' · Нет данных о слоте'+(sl==='offhand'?' или используется двуручное оружие':'')+'</p>';
    const n=cur.item_id,lv=num(cur.item_level);
    return '<div class="fgOwn"><small>Надето · '+label(slot)+(lv?' · ур. '+lv:' · уровень неизвестен')+'</small><b>'+idLink(n,d.names[n]||dict?.name(n,cur)||'Предмет №'+n)+'</b><span>'+esc(dif.status)+'</span><span>'+esc(dif.stones)+'</span></div>';
   }).join('');
  }
  function slot(sl){
   const rows=groups[sl],lead=rows[0],wear=hero?pair(sl).map(k=>hero.items[k]?.item_id).filter(Boolean):[];
   const match=wear.find(n=>rows.some(x=>x.id===n)||n===d.sets[sl]);
   const defectsHere=hero&&pair(sl).some(k=>{const f=defects(k,hero.items[k]);return f.missing||f.open});
   const state=defectsHere?'Проверить':match?'В списке':wear.length?'Сравнить':hero?'Нет данных':'';
   const mark=lead.art?'<img loading="lazy" alt="" width="42" height="42" src="assets/encounter-icons/'+lead.art+'.jpg">':'<span aria-hidden="true" class="fgGem">◇</span>';
   const view=rows.map(x=>{
    const tag=x.table==='token'?'Жетон':x.table==='backup'?'Добыча':modes[x.table];
    const tooltip=[x.src,x.boss&&!x.src.includes(x.boss)?x.boss:'',x.two?'Двуручное оружие':'',x.cost?'Искры приливов по рецепту — '+x.cost:'',x.stats?.join(' / ')].filter(Boolean).join(' · ');
    return '<div class="fgChoice"><div><strong>'+item(x.id)+'</strong><span>'+esc(tooltip)+'</span>'+(x.cat?'<span>Основа для катализатора → '+item(d.sets[sl])+'</span>':'')+(x.emb?'<span>Украшение · '+items(x.emb)+'</span>':'')+'</div><small>'+esc(wear.includes(x.id)?'Надето':tag)+'</small></div>';
   }).join('');
   const rec=ench(sl==='offhand'&&rows.some(x=>x.weapon)?'mainhand':sl);
   return '<details class="fgSlot" data-slot="'+sl+'"><summary>'+mark+'<span><small>'+slots[sl]+(state?' <i '+(defectsHere?'data-bad':'')+'>· '+state+'</i>':'')+'</small><strong>'+esc(names(lead.id))+'</strong><span>'+esc(from(lead))+'</span></span><b aria-hidden="true">+</b></summary><div class="fgInside">'+equipped(sl)+view+(rec?'<p><b>'+(sl==='offhand'?'Только для второго оружия':'Чары и улучшения')+'</b><br>'+rec+'</p>':'')+(pair(sl).length>1?'<p>Сравни оба слота вместе. Уникальный предмет можно надеть только один раз.</p>':'')+'</div></details>';
  }
  function plan(){
   if(!hero)return '';
   const w=hero.items,lines=[],owned=Object.keys(w);
   const sets=Object.keys(d.sets).filter(sl=>w[sl]?.item_id===d.sets[sl]);
   const want=Object.keys(d.sets).filter(sl=>!sets.includes(sl)).sort((a,b)=>Number(!!first(b)?.cat||!!first(b)?.tier)-Number(!!first(a)?.cat||!!first(a)?.tier));
   const fixes=[],low=[],buy=[],craft=[],drop=[];
   const missing=owned.filter(sl=>{const y=defects(sl,w[sl]);return y.missing||y.open});
   for(const sl of missing){
    const y=defects(sl,w[sl]);
    if(y.missing){fixes.push(label(sl)+' · отсутствуют чары');buy.push(ench(sl==='offhand'?'mainhand':base(sl)))}
    if(y.open){fixes.push(label(sl)+' · пустых гнёзд '+y.open);buy.push(items(d.gems))}
   }
   const equipped=owned.map(sl=>w[sl].item_id);
   for(const sl of ['mainhand','offhand','trinket',...want,...grouped.filter(x=>!['mainhand','offhand','trinket',...Object.keys(d.sets)].includes(x))]){
    if(!groups[sl]||!pair(sl).some(q=>w[q]))continue;
    const picks=groups[sl].filter(r=>r.table===m||r.table==='all');
    if(sets.includes(sl)||pair(sl).every(q=>picks.some(r=>r.id===w[q]?.item_id)))continue;
    const goal=groups[sl].find(x=>x.type===m&&!equipped.includes(x.id)&&x.table!=='token');
    if(goal&&drop.length<5)drop.push(sl);
    const y=groups[sl].find(x=>x.type==='craft'&&!equipped.includes(x.id));
    if(y)craft.push(sl);
   }
   const add=(a,x)=>lines.push('<div><strong>'+a+'</strong><div>'+x+'</div></div>');
   const path=(sl,x)=>button('goto-'+sl,slots[sl])+' '+item(x.id)+' · '+esc(from(x));
   add('Исправить сейчас',fixes.length?fixes.join('<br>'):'Источник не подтвердил пустых гнёзд или отсутствующих чар. Проверь слоты без данных внутри списка.');
   const needed=sets.length>=4?0:(sets.length>=2?4:2)-sets.length;
   const targets=want.filter(sl=>w[sl]).slice(0,needed);
   const extra=drop.filter(sl=>!targets.includes(sl));
   const tier=needed?'До следующего бонуса ещё '+needed+'. '+targets.map(sl=>path(sl,groups[sl].find(x=>x.id===d.sets[sl]))).join('<br>'):'Бонус четырёх предметов подтверждён.';
   add('Получить в подземелье или рейде','По ID подтверждено частей комплекта — '+sets.length+'. '+tier+(extra.length?'<hr>'+extra.slice(0,3).map(sl=>path(sl,groups[sl].find(x=>x.type===m&&!equipped.includes(x.id)&&x.table!=='token'))).join('<br>'):''));
   const min=owned.filter(sl=>num(w[sl].item_level)).sort((a,b)=>w[a].item_level-w[b].item_level).slice(0,3);
   add('Улучшить',(min.length?'Самые низкие известные уровни · '+min.map(sl=>label(sl)+' '+w[sl].item_level).join(', ')+'. ':'Уровни недоступны. ')+'Сначала оцени оружие и вещи, которые сохранят бонус четырёх частей. Стоимость в маревых гербах зависит от ранга и скидки. Проверь её у мастера улучшений.');
   add('Изготовить',craft.length?craft.slice(0,2).map(sl=>path(sl,groups[sl].find(x=>x.type==='craft'&&!equipped.includes(x.id)))).join('<br>')+'<br>Сначала сверь действующие украшения и комплект.':'Среди известных слотов нет нового ремесленного кандидата из таблицы.');
   add('Купить',buy.length?[...new Set(buy)].join('<br>')+'<br>Сверь цену нужного качества на аукционе своего региона. Для рун используй кузню рун.':'Подтверждённых покупок нет. Неизвестные гнёзда сверь в игре до покупки камней.');
   const a=nodes(hero.talents,d),z=nodes(b.code,d);
   const diff=a&&z?change(a,z):null;
   const talents=diff?diff.length?'<details><summary>Таланты · различаются узлы ('+diff.length+')</summary>Твои → рекомендуемые<br>'+diff.map(esc).join('<br>')+'</details>':'Выбранные таланты совпадают с билдом.':'Для сравнения талантов нужна совместимая строка talents в выгрузке SimC.';
   add('Проверить после замены',esc(why)+' '+roleLink+'<br>'+talents);
   let delta='';
   if(prev){
    const changes=wornSlots.filter(sl=>JSON.stringify(prev.items[sl])!==JSON.stringify(w[sl]));
    const lines=changes.map(sl=>label(sl)+' · '+[prev.items[sl],w[sl]].map(x=>x?esc(d.names[x.item_id]||dict?.name(x.item_id,x)||names(x.item_id))+(num(x.item_level)?' ('+x.item_level+')':'')+' · '+esc(defects(sl,x).status)+' · '+esc(defects(sl,x).stones):'нет данных').join(' → '));
    if(prev.talents!==hero.talents)lines.push('Изменились сведения о талантах.');
    delta='<details><summary>Изменения после повторной сверки · '+lines.length+'</summary>'+(lines.join('<br>')||'Совпадение по доступным данным.')+'</details>';
   }
   return '<div class="fgProfile"><div class="fgTop"><div><small>'+esc([hero.source,date(hero.at),hero.region,hero.realm].filter(Boolean).join(' · '))+'</small><h4>'+esc(hero.who)+' · '+owned.length+' слотов</h4></div>'+button('clear','Снять сравнение')+'</div>'+delta+'<div class="fgSteps">'+lines.join('')+'</div><p>Это сверка по ID, слоту и доступным улучшениям. Совпадение ID не гарантирует одинаковый уровень, бонусы или подходящие характеристики. Профиль и игровой персонаж не изменяются.</p></div>';
  }
  const prep=()=>{
   const en=['head','shoulder','chest','legs','feet','finger','mainhand'].map(sl=>'<div class="fgChoice"><b>'+slots[sl]+'</b><div>'+(ench(sl)||'Автор не указал вариант')+'</div></div>').join('');
   const kinds={'Еда':[],'Настой':[],'Зелья':[],'Оружие':[],'Руна':[]};
   for(const id of d.food){const x=names(id);kinds[/настой/i.test(x)?'Настой':/руна/i.test(x)?'Руна':/масло|грузило|точильн/i.test(x)?'Оружие':/зелье|блаженство|потенциал/i.test(x)?'Зелья':'Еда'].push(id)}
   return '<details class="fgExtra"><summary>Чары, камни и расходники</summary>'+en+'<h4>Камни</h4><p>'+items(d.gems)+'</p><p>Выбери один уникальный алмаз. Остальные гнёзда заполняй по своим характеристикам. Для подходящих шлема, запястий и пояса проверь '+idLink(275707,'Зловонную ювелирную проволоку')+'.</p><h4>Перед боем</h4>'+Object.entries(kinds).filter(([,v])=>v.length).map(([z,v])=>'<div class="fgChoice"><b>'+z+'</b><div>'+items(v)+'</div></div>').join('')+'<p>В каждой категории приведены варианты. Проверь в игре ограничения на эффекты для оружия и общий таймер зелий. Лечебное оставь на просадку, боевое совмести с усилением.</p></details>';
  };
  function show(){
   const opened=new Set([...panel.querySelectorAll('details[open]')].map(e=>e.dataset.slot||e.id).filter(Boolean));
   const crafts=grouped.filter(sl=>groups[sl].some(x=>x.type==='craft'));
   panel.innerHTML='<div class="fgStats"><small>Характеристики · '+esc(b.hero)+'</small><strong>'+esc(stat)+'</strong><p>'+esc(d.note||why)+'</p></div>'+
    '<div class="fgActions">'+button('apply','Применить к моему персонажу','fgPrimary')+button('import','Импорт SimC')+'<a href="#armory">Оружейная →</a></div>'+
    '<div class="fgForm" hidden><label>Выгрузка SimulationCraft<textarea aria-label="Выгрузка SimulationCraft" rows="6" spellcheck="false" autocomplete="off" placeholder="Вставь текст команды /simc"></textarea></label><p>Один персонаж, до 120 000 символов. Список из сумок пропускается. Сравнение остаётся в памяти вкладки, профиль Оружейной сохраняется отдельно.</p>'+button('parse','Сравнить с билдом','fgPrimary')+'</div><div class="fgMsg" role="status"></div>'+
    plan()+'<p>'+msg+' Раскрой слот, чтобы сравнить предметы. Название открывает карточку в Wowhead.</p><div class="fgGrid">'+grouped.map(slot).join('')+'</div>'+
    '<details class="fgExtra" id="fgTier"><summary>Комплект, катализатор и изготовление</summary><p>Сначала собери две, затем четыре части одного сезонного комплекта. Пятый слот оставь под лучшую отдельную вещь. До траты заряда проверь в окне катализатора, какой предмет получится и сохранится ли нужное улучшение. Предмет с отметкой «Катализатор» показан до превращения.</p>'+
    Object.entries(d.sets).map(([sl,n])=>'<div class="fgChoice"><b>'+item(n)+'</b><span>'+esc(groups[sl].find(x=>x.id===n)?.src)+'</span></div>').join('')+
    '<h4>Заказы мастерам</h4>'+(d.craft?'<p>'+esc(d.craft)+'</p>':'')+'<p>'+(crafts.length?crafts.map(sl=>{const x=groups[sl].find(x=>x.type==='craft');return item(x.id)+' · '+esc(x.src)+(x.cost?' · искр '+x.cost:'')}).join('<br>'):'Автор не указал отдельный ремесленный слот.')+'</p><p>Максимум два активных украшения. Перед заказом сверяй доступные слоты в рецепте, качество, число '+idLink(274476,'искр приливов')+' и маревых гербов. Пересоздание и новый заказ могут отличаться по стоимости.</p><p>'+items(d.emb)+'</p><p>Для обычных вещей проверь ранг улучшения в Луносвете. До расхода гербов сравни срок замены оружия, комплекта и аксессуаров. '+link('https://warcraft.wiki.gg/wiki/Midnight_Season_2','Системы сезона')+'</p></details>'+
    prep()+'<div class="fgLinks">'+link(d.url+'/gearing','Method · добыча')+link(d.url+'/stats-races-and-consumables','Method · характеристики')+roleLink+'</div>';
   panel.querySelectorAll('details').forEach(e=>{if(opened.has(e.dataset.slot||e.id))e.open=true});
  }
  let sequence=0;
  async function use(next,manual=false){
   const ticket=++sequence,prior=hero,chosen=owner();
   panel.querySelector('.fgMsg').textContent='Сверяем предметы и таланты…';
   const candidates=Object.values(next.items);
   const parts=new Set();
   for(const w of candidates)for(const e of [{id:w.item_id,type:'i'},...effectNames(w,'enchants'),...effectNames(w,'gems')]){
    if(num(e.id)&&e.id<(e.type==='i'?300000:10240))parts.add(e.type+(e.id>>>11));
   }
   const data={};await Promise.all([...parts].slice(0,32).map(async p=>{
    try{const res=await fetch('assets/ru-71586/'+p+'.json',{credentials:'omit',referrerPolicy:'no-referrer'});if(res.ok)data[p]=await res.json()}catch{}
   }));
   if(!root.isConnected||root._forge!==nonce||sequence!==ticket)return;
   if(chosen!==owner())return mount(s,m);
   for(const w of candidates){
    w.name_ru=data['i'+(w.item_id>>>11)]?.[w.item_id]||w.name_ru;
    for(const f of ['enchants','gems']){let xs=effectNames(w,f);if(xs.length)w[f+'_detail']=xs.map(e=>({...(e.type==='i'?{id:e.id}:{enchantment_id:e.id}),count:e.count||1,name:data[e.type+(e.id>>>11)]?.[e.id]||e.obj?.name}))}
   }
   const identity=x=>[x?.region,x?.realm,x?.who].map(norm).join('/');
   prev=prior&&prior.realm&&prior.region&&identity(prior)===identity(next)?prior:null;
   hero=next;
   if(manual)connect(s,next);else setStore('use-import-'+k,false);
   show();
   const h=panel.querySelector('.fgProfile h4');h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:'nearest'});
  }
  panel.onclick=async ev=>{
   const a=ev.target.closest('[data-fg]')?.dataset.fg;if(!a)return;
   const form=panel.querySelector('.fgForm'),message=panel.querySelector('.fgMsg');
   try{
    message.textContent='';
    if(a==='clear'){sequence++;hero=null;prev=null;session.delete(k);setStore('use-import-'+k,false);show()}
    if(a==='import'){form.hidden=!form.hidden;if(!form.hidden)form.querySelector('textarea').focus()}
    if(a==='parse')await use(parse(form.querySelector('textarea').value,s),true);
    if(a==='apply')await use(saved(s));
    if(a.startsWith('goto-')){const el=[...panel.querySelectorAll('.fgSlot')].find(x=>x.dataset.slot===a.slice(5));if(el){el.open=true;el.querySelector('summary').focus({preventScroll:true});el.scrollIntoView({block:'center'})}}
   }catch(e){message.textContent=e instanceof SyntaxError?'Профиль повреждён. Сохрани героя в Оружейной заново.':e.message||'Не удалось проверить профиль.'}
  };
  show();
 }
 return Object.freeze({profileCode,render,mount,parse,saved,nodes,change,label,wornSlots,current,imported,connect});
})();
