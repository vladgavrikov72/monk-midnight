'use strict';
/* Local, opt-in. The former single-profile key remains readable until the
   user chooses to save again. No raw imports or credentials are persisted. */
const Journal=(()=>{
 const ns='monk.s2.'+spec+'.journal.v1',season='midnight-2',cap=24;
 let active=null,view='',buffer=null;
 const stamp=t=>new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'medium'});
 const title=p=>[p.name||'Монах',p.realm,p.region?.toUpperCase()].filter(Boolean).join(' · ');
 const idOf=p=>[p.name,p.realm,p.region].map(s=>normalize(s).replaceAll(' ','')).join('/');
 function parse(raw){
  const txt=typeof raw==='string'?raw:JSON.stringify(raw);
  const p=readMonkProfile(txt);
  const data=typeof raw==='object'?raw:txt.trim().startsWith('{')?JSON.parse(txt):{};
  p.vault=MonkVault.extract(txt);
  p.week=MonkWeek.clean(data?.week);
  p.budget=MonkBudget.clean(data?.budget);
  if(p.spec&&p.spec!==spec){delete p.week;delete p.budget}
  return p
 }
 function valid(o){
  if(o?.season!==season||o?.spec!==spec||o?.format!=='Monk/1'||!Array.isArray(o.entries)||o.entries.length>cap)throw Error('Нужна резервная копия этой специализации за сезон 2.');
  return o.entries.map(x=>{
   if(!Number.isSafeInteger(x?.time)||x.time<1||x.time>8640000000000000||!x.p)throw Error('Проверь даты и профили в файле.');
   const p=parse(x.p);if(p.spec&&p.spec!==spec)throw Error('В файле есть другая специализация.');
   return {time:x.time,p}
  }).sort((a,b)=>b.time-a.time)
 }
 function list(){
  if(buffer)return buffer;
  try{
   const raw=localStorage.getItem(ns);
   if(raw)return buffer=valid(JSON.parse(raw));
   const previous=localStorage.getItem(profileKey);
   if(previous){const p=parse(previous);if(!p.spec||p.spec===spec)return buffer=[{time:1,p}]}
  }catch{}
  return []
 }
 const pack=entries=>({format:'Monk/1',season,spec,entries});
 function store(rows){
  if(rows.length>cap)throw Error('Лимит — 24 записи на специализацию. Экспортируй историю и удали старые записи.');
  const raw=JSON.stringify(pack(rows));
  if(new Blob([raw]).size>1950000)throw Error('История заняла почти 2 МБ. Экспортируй её и удали старые записи.');
  try{
   localStorage.setItem(ns,raw);localStorage.removeItem(profileKey);
   if(!rows.length)localStorage.removeItem(ns)
  }catch{throw Error('Браузер заблокировал сохранение или недостаточно места.')}
  buffer=rows;active=null;
  const host=$('#rankLocal');if(host&&!host.hidden)rankProfiles(host)
 }
 function latest(){return list()[0]?.p}
 const date=x=>x.time===1?'До обновления':stamp(x.time);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const saved=()=>!example&&list().some(x=>same(x.p,profile));
 function save(){
  if(!profile||example||liveRecord)return;
  try{
   if(saved()){notify('Такая запись уже есть');return}
   store([{time:Date.now(),p:parse(profile)},...list()]);
   renderPersonal();notify('Запись сохранена на этом устройстве')
  }catch(e){notify(e.message)}
 }
 function aligned(a,b){
  const m=Object.fromEntries(b.items.map(i=>[i.slot,i])),rows=Object.fromEntries(a.items.map(i=>[i.slot,i]));
  for(const name of ['finger','trinket']){
   const l=name+1,r=name+2;
   const hit=(k,t)=>Number(!!rows[k]&&rows[k].id===m[t]?.id);
   if(hit(l,r)+hit(r,l)>hit(l,l)+hit(r,r))[m[l],m[r]]=[m[r],m[l]]
  }
  return [rows,m]
 }
 function diff(a,b){
  const [before,after]=aligned(a,b),lines=[];
  const charm=x=>x==null?'нет данных':x===0?'без чар':'чары №'+x;
  const label=i=>!i?'Нет данных':equippedLink(i)+(i.upgrade!=null&&i.maxUpgrade?' · '+i.upgrade+'/'+i.maxUpgrade:'');
  for(const k of new Set([...Object.keys(before),...Object.keys(after)])){
   const x=before[k],y=after[k];
   if(x&&y&&x.id===y.id&&x.ilvl===y.ilvl&&x.enchant===y.enchant&&x.upgrade===y.upgrade&&x.maxUpgrade===y.maxUpgrade&&JSON.stringify(x.gems)===JSON.stringify(y.gems))continue;
   const part=z=>label(z)+(z?'<small>'+esc(charm(z.enchant))+(z.gems===null?' · камни неизвестны':z.gems.length?' · камни '+z.gems.map(id=>link('https://www.wowhead.com/ru/item='+id,'№'+id,false)).join(', '):' · без вставок')+'</small>':'');
   lines.push('<div class="jrRow"><b>'+slLabel(k)+'</b><div><small>Было</small>'+part(x)+'</div><div><small>Стало</small>'+part(y)+'</div></div>')
  }
  const tally=eq=>gear.tier.pieces.filter(t=>eq[slotsRU[t.slot]]?.id===t.id).length;
  const first=monkTree(a.talents),second=monkTree(b.talents);
  const ch=first&&second?[changes(first.selected,second.selected),changes(second.selected,first.selected)]:null;
  const bonus=v=>v>=4?'4 части':v>=2?'2 части':'меньше 2';
  const bonuses=eq=>tally(eq)+' из 5 · '+(gear.tier.pieces.some(t=>!eq[slotsRU[t.slot]])?'неполные данные':bonus(tally(eq)));
  return '<div class="jrDiff"><h4>Комплект · '+bonuses(before)+' → '+bonuses(after)+'</h4>'+
   (lines.join('')||'<p class="small">В надетых вещах изменений нет.</p>')+
   '<h4>Таланты</h4>'+(!ch?'<p class="small">Для сравнения нужны два совместимых кода талантов.</p>':!ch[0].length&&!ch[1].length?'<p>Распределение очков совпадает.</p>':'<div class="jrTal"><div><small>Снято</small>'+talentList(ch[0])+'</div><div><small>Добавлено</small>'+talentList(ch[1])+'</div></div>')+'</div>'
 }
 function history(host,ctx){
  const rows=list(),p=ctx?.p;
  const sameRole=rows.filter(x=>p&&!ctx.example&&idOf(x.p)===idOf(p)&&!same(x.p,p));
  if(!sameRole.includes(active))active=sameRole[0];
  const mark=x=>esc(date(x))+' · '+esc(title(x.p));
  host.innerHTML='<div class="journalBox"><div class="line jrLine"><h3>История · '+rows.length+' из '+cap+'</h3><div class="line">'+(rows.length?'<button type="button" class="btn secondary" data-jr="export">'+ic('clipboard')+'Резервная копия</button>':'')+'<input type="file" accept=".json" id="jrFile" hidden><button type="button" data-jr="restore" class="btn secondary">Восстановить</button></div></div>'+
  '<p class="small">Только этот браузер и адрес сайта. Сохранение по кнопке. В копию входят экипировка, таланты, награды, недельный план и бюджет. Храни файл у себя.</p><div class="err" role="alert" id="jrAlert"></div>'+
  (sameRole.length?'<label class="jrPick">Сравнить с текущим профилем <select id="jrSelect">'+sameRole.map((x,i)=>'<option value="'+i+'" '+(active===x?'selected':'')+'>'+mark(x)+'</option>').join('')+'</select></label><div id="jrResults">'+diff(active.p,p)+'</div>':'<p class="jrMsg">'+(ctx?.example?'Пример не попадает в историю.':'Для сравнения сохрани профиль, затем загрузи обновлённый экспорт того же монаха с тем же игровым миром и регионом.')+'</p>')+
  rows.map((x,i)=>'<div class="jrSaved"><div><b>'+esc(title(x.p))+'</b><small>'+esc(date(x))+' · '+x.p.items.length+' предм.</small></div><div class="line"><button type="button" data-jr="open" data-n="'+i+'" class="link">Открыть</button><button type="button" class="jrDelete" data-jr="delete" data-n="'+i+'">Удалить</button></div></div>').join('')+
  (rows.length?'<button type="button" data-jr="clear" class="jrDelete">Очистить историю этого спека</button>':'')+'</div>';
  const err=s=>host.querySelector('#jrAlert').textContent=s;
  if(sameRole.length)host.querySelector('#jrSelect').onchange=e=>{active=sameRole[Number(e.target.value)];host.querySelector('#jrResults').innerHTML=diff(active.p,p)};
  const file=host.querySelector('#jrFile');
  file.onchange=async()=>{
   try{
    const f=file.files[0];if(!f)return;
    if(f.size>2000000)throw Error('Файл превышает 2 МБ.');
    const extra=valid(JSON.parse(await f.text()));
    const merged=[...rows];
    for(const entry of extra)if(!merged.some(x=>x.time===entry.time&&same(x.p,entry.p)))merged.push(entry);
    if(merged.length===rows.length)throw Error('В этой копии нет новых записей.');
    store(merged.sort((a,b)=>b.time-a.time));
    if(!profile)setProfile(parse(merged[0].p),false);
    toolPage='history';renderPersonal();notify('История дополнена')
   }catch(e){err(e instanceof SyntaxError?'Не удалось разобрать файл JSON.':e.message)}
   finally{file.value=''}
  };
  host.querySelector('.journalBox').onclick=e=>{
   const b=e.target.closest('[data-jr]');if(!b)return;
   const k=b.dataset.jr,n=Number(b.dataset.n);
   try{
    if(k==='open'){setProfile(parse(rows[n].p),false);jump('character')}
    if(k==='export')downloadMonk('Monk-history-'+spec+'.json',JSON.stringify(pack(rows),null,0),'application/json');
    if(k==='restore')file.click();
    if(k==='clear'||k==='delete'){
     if(!b.dataset.again){b.dataset.again=1;b.textContent=k==='clear'?'Подтвердить очистку':'Точно удалить?';return}
     store(k==='clear'?[]:rows.filter((x,i)=>i!==n));
     if(profile)renderPersonal();else history(host,ctx);
     notify('История обновлена')
    }
   }catch(error){err(error.message)}
  }
 }
 const fold=v=>normalize(v).replaceAll(' ','');
 const worlds=new Map();
 function worldOf(p){
  if(!worlds.size&&typeof monkWorlds!=='undefined'){
   for(const [region,rows] of Object.entries(monkWorlds)){
    for(const world of rows){
     const terms=[world.name,world.slug,...world.aliases].map(fold);
     const info={name:world.name,terms};
     for(const term of terms)worlds.set(region+'/'+term,info)
    }
   }
  }
  return worlds.get(fold(p.region)+'/'+fold(p.realm))
 }
 function rankProfiles(host){
  if(!host.querySelector('.jrForm')){
   host.innerHTML='<p class="sub">Выбери персонажа из истории или снимка рейтинга М+ от 22 декабря 2026 года. Записи из истории видны только в этом браузере и не влияют на рейтинг.</p>'+
    '<div class="jrForm"><label>Регион<select id="findArea"><option value="">Все</option>'+['eu','us','kr','tw','cn'].map(k=>'<option>'+k.toUpperCase()+'</option>').join('')+'</select></label>'+
    '<label>Игровой мир<input type="search" autocomplete="off" id="findRealm" maxlength="70" placeholder="Например, Гордунни"></label>'+
    '<label>Имя<input type="search" autocomplete="off" id="findName" placeholder="Ник монаха" maxlength="35"></label></div>'+
    '<div id="findList" aria-live="polite"></div>'
  }
  const results=host.querySelector('#findList');
  function row(p,key,meta){
   const realm=esc([p.realmRu||worldOf(p)?.name||p.realm,p.region?.toUpperCase()].filter(Boolean).join(' · '));
   return '<button type="button" class="rankEntry" '+key+'><span class="rankIdentity">'+
    (p.rank?portrait(p):'<span class="rankHistory">'+ic('clock-3')+'</span>')+
    '<span><b>'+esc(p.name||'Монах')+'</b><small>'+realm+'</small></span></span>'+
    '<small>'+esc(meta)+'</small>'+ic('chevron-right')+'</button>'
  }
  function show(all=false){
   const val=k=>fold(host.querySelector('#find'+k).value);
   const area=val('Area'),realm=val('Realm'),name=val('Name');
   const match=p=>(!area||fold(p.region)===area)&&fold(p.name).includes(name)&&
    (!realm||fold(p.realm).includes(realm)||fold(p.realmRu).includes(realm)||worldOf(p)?.terms.some(t=>t.includes(realm)));
   const saved=list(),personal=saved.filter(x=>match(x.p)),sample=players.filter(match);
   const group=(title,rows,render)=>rows.length?'<div class="rankGroup"><h3>'+title+' · '+rows.length+'</h3>'+rows.slice(0,all?rows.length:5).map(render).join('')+'</div>':'';
   const more=personal.length>5||sample.length>5;
   results.innerHTML=group('Сохранено в браузере',personal,x=>row(x.p,'data-snapshot="'+saved.indexOf(x)+'"',date(x)))+
    group('Игроки М+',sample,p=>row(p,'data-action="previewrank:'+p.rank+'"',p.score+' М+ · '+p.ilvl+' ур. вещей'))+
    (more?'<button class="link rankMore" type="button" aria-expanded="'+all+'">'+(all?'Свернуть список':'Показать все профили · '+(personal.length+sample.length))+ic(all?'chevron-up':'chevron-down')+'</button>':'')||
    '<p class="small">Такого персонажа нет в этой выборке. Попробуй другую часть имени или сбрось фильтры.</p>'
  }
  host.querySelector('.jrForm').oninput=()=>show();
  results.onclick=e=>{
   const more=e.target.closest('.rankMore');
   if(more){
    const expand=more.getAttribute('aria-expanded')!=='true';
    show(expand);
    if(expand)results.querySelector('.rankEntry:nth-of-type(6)')?.focus();
    else{jump('players');host.querySelector('#findName').focus({preventScroll:true})}
    return
   }
   const b=e.target.closest('[data-snapshot]');if(!b)return;
   const entry=list()[Number(b.dataset.snapshot)];if(!entry)return;
   setProfile(parse(entry.p),false);jump('character');
   $('#workTabs [aria-pressed=true]')?.focus({preventScroll:true})
  };
  show()
 }
 return {parse,save,latest,list,saved,history,rankProfiles,diff,forget(){store(list().filter(x=>!same(x.p,profile)))}}
})();
