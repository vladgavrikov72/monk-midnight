/* Atlas V16 · separate Mythic+ observations and raid editorial rankings. */
window.AtlasMeta=(()=>{
'use strict';
const h=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=s=>s.cls+'/'+s.id, specs=()=>window.SPECS||[], by=k=>specs().find(s=>key(s)===k);
const role=s=>s.role==='heal'?'healer':s.role==='tank'?'tank':'dps';
const base=(s,m)=>'#spec/'+key(s)+'/'+m+'/'+(m==='keys'?'pack':'single');
const raid={dps:[[0,27,14,18,22,7,9,26,37,11,23,34,36,32,15,33,20,21,16,39,5,6,1,28,10,19,8],'AAAAAAAABBBBBBBBBBBBBCCCCCC','Dratnos','02.12.2026'],healer:[[38,13,30,12,17,3,25],'SAAAABB','Voulk','03.11.2026'],tank:[[31,4,29,35,24,2],'SAABBB','Dratnos','02.12.2026']};
const names={all:'Все роли',tank:'Танки',healer:'Лекари',dps:'Все бойцы',melee:'Ближний бой',ranged:'Дальний бой',support:'Поддержка'};
const region={all:'Все регионы',EU:'Европа',US:'Америка',KR:'Корея',TW:'Тайвань'};
const metric={median:'Медиана рейтинга',max:'Лучший рейтинг',level:'Медиана ур. предметов',damage:'Средний DPS',healing:'Средний HPS',dungeon:'Высший ключ'};
const title=s=>s.className+' · '+s.name;
const date=t=>t?t.slice(0,10).split('-').reverse().join('.'):'—';
const day=t=>t?date(new Date(Date.parse(t)+10800000).toISOString()):'—';
const fmt=(x,k='')=>x==null?'—':(k==='dungeon'?'+':'')+x.toLocaleString('ru-RU',{maximumFractionDigits:1});
const norm=s=>s.toLocaleLowerCase().replaceAll('ё','е');
const link=(url,caption)=>'<a target="_blank" rel="noopener noreferrer" href="'+h(url)+'">'+h(caption)+' ↗</a>';
const select=(field,label,opts,val)=>'<label>'+label+'<select data-mx-filter="'+field+'">'+Object.entries(opts).map(([v,n])=>'<option value="'+h(v)+'" '+(v===val?'selected':'')+'>'+h(n)+'</option>').join('')+'</select></label>';
const mark=s=>{const icon=window.SPEC_ICON_SLUGS?.[key(s)];return icon?'<img class="mx-icon" alt="" width="42" height="42" src="assets/spec-icons/'+h(icon)+'.jpg">':''};
const color=s=>typeof classBy==='function'?classBy(s.cls)?.color||'#e3c383':'#e3c383';
const label=s=>'<div class="mx-id" style="--mc:'+color(s)+'">'+mark(s)+'<div><b>'+h(s.name)+'</b><small>'+h(s.className)+' · '+names[s.role==='heal'?'healer':s.role]+'</small></div></div>';
const median=a=>{let b=[...a].sort((a,b)=>a-b),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:null};
let cache=null,ac=null,chosen=[],roleFilter='all',reg='all',order='median',query='',page=0;
try{chosen=JSON.parse(localStorage.getItem('atlas-meta-compare')||'[]');if(!Array.isArray(chosen))chosen=[]}catch{}
const groups=s=>{const [arr,tiers,who,when]=raid[role(s)],n=arr.indexOf(specs().indexOf(s));return {tier:tiers[n],rank:n+1,who,when,url:'https://www.wowhead.com/guide/classes/tier-lists/'+role(s)+'-rankings-raids'}};
function inspect(s){
 const k=key(s),raw=cache?.murlok?.[k],g=cache?.gg?.[role(s)],gg=g?.records?.[k];
 const players=(raw?.players||[]).filter(p=>reg==='all'||p[2]===reg);
 return {s,k,...groups(s),raw,g,players,count:players.length,median:median(players.map(x=>x[3])),max:players[0]?.[3],level:median(players.map(x=>x[4])),damage:gg?.[0],healing:gg?.[1],dungeon:gg?.[2]};
}
const toggle=x=>'<button type="button" class="mx-add" aria-label="Сравнить · '+h(title(x.s))+'" aria-pressed="'+chosen.includes(x.k)+'" data-mx-toggle="'+x.k+'">'+(chosen.includes(x.k)?'✓':'＋')+'</button>';
const build=(s,m)=>window.AtlasLoadouts?.[key(s)]?.[m];
function buildCard(s,m){
 const b=build(s,m),path=base(s,m);
 return '<div class="mx-build"><small>Билд Атласа · '+(m==='keys'?'М+':'рейд')+'</small><b>'+h(b?.title||s.name)+'</b><p>'+(b?h(b.source+' · '+b.version):'См. дерево талантов')+'</p><div class="mx-links"><a href="'+path+'/talent/begin">Таланты →</a><a href="'+path+'/fight/begin">Ротация →</a>'+(b?.code?'<button type="button" data-mx-copy="'+key(s)+'">Код билда</button>':'')+'</div></div>';
}
const rating=x=>'<span class="mx-grade mx-'+x.tier+'">'+h(x.tier)+'</span>';
function compare(m){
 const rows=chosen.map(by).filter(Boolean).map(inspect);
 if(!rows.length)return '<p class="mx-hint">Нажми «＋» рядом со специализацией, чтобы сравнить до трёх вариантов.</p>';
 return '<section class="mx-compare"><div class="mx-top"><h2>Сравнение · '+rows.length+'/3</h2><button type="button" data-mx-clear>Очистить</button></div><div class="mx-grid">'+rows.map(x=>'<article><div class="mx-top"><a href="#meta/'+m+'/'+x.k+'">'+label(x.s)+'</a>'+toggle(x)+'</div><dl>'+
 (m==='keys'?[['Медиана',fmt(x.median)],['Лидер',fmt(x.max)],['Уровень вещей',fmt(x.level)],['Игроков',x.count],['DPS · мир',fmt(x.damage)],['HPS · мир',fmt(x.healing)],['Ключ · мир',fmt(x.dungeon,'dungeon')]]:[['Категория',rating(x)],['Роль',names[role(x.s)]],['Автор',x.who],['Оценка от',x.when]]).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+buildCard(x.s,m)+'</article>').join('')+'</div></section>';
}
function filters(m){
 const opts=m==='keys'?'<div class="mx-controls">'+select('role','Роль',names,roleFilter)+select('region','Игроки Murlok',region,reg)+select('metric','Сравнить по',metric,order)+'</div>':select('role','Роль',names,roleFilter);
 return '<div class="mx-filters">'+opts+'<label>Поиск<input data-mx-q type="search" value="'+h(query)+'" placeholder="Класс или специализация"></label></div>';
}
function rows(m){
 const keys=m==='keys',globalMetric=['damage','healing','dungeon'].includes(order),all=specs().map(inspect);
 const audience=x=>(roleFilter==='all'||role(x.s)===roleFilter||x.s.role===roleFilter)&&(!keys||order!=='healing'||role(x.s)==='healer');
 let arr=all.filter(audience);
 const best=Math.max(1,...arr.map(x=>x[order]||0));
 const position=keys?arr.sort((a,b)=>(b[order]??-1)-(a[order]??-1)||b.count-a.count):arr.sort((a,b)=>['tank','healer','dps'].indexOf(role(a.s))-['tank','healer','dps'].indexOf(role(b.s))||a.rank-b.rank);
 const top=position.filter(x=>norm(title(x.s)+' '+x.k).includes(norm(query.trim())));
 const match=top.length?top.map((x,i)=>{
  const rank=keys?position.findIndex(y=>y[order]===x[order])+1:x.rank;
  const desc=keys?(globalMetric?'Мир · WoW.GG':x.count+' проф. · '+region[reg]):'№ '+rank+' · '+names[role(x.s)];
  const n=keys?(x[order]==null?'—':rank):x.rank;
  return (!keys&&role(top[i-1]?.s||x.s)!==role(x.s)||(!i&&!keys)?'<h3 class="mx-section">'+names[role(x.s)]+'</h3>':'')+'<div class="mx-row"><a href="#meta/'+m+'/'+x.k+'"><span class="mx-rank">'+n+'</span>'+label(x.s)+
  '<div class="mx-bar">'+(keys?'<div style="width:'+Math.max(0,100*(x[order]||0)/best)+'%;background:'+color(x.s)+'"></div>':'<small>'+x.who+' · '+x.when+'</small>')+'</div>'+
  '<div class="mx-score">'+(keys?'<strong>'+fmt(x[order],order)+'</strong>':rating(x))+'<small>'+desc+'</small></div></a>'+toggle(x)+'</div>';
 }).join(''):'<p class="mx-note">Нет совпадений. Измени роль, показатель или поиск.</p>';
 return '<div class="mx-top"><h2>'+(keys?metric[order]:'Оценки по ролям')+'</h2><small>'+top.length+' из '+all.length+'</small></div>'+match;
}
function sources(m){
 return '<details class="mx-sources"><summary>Как читать рейтинг и откуда цифры</summary>'+(m==='keys'?'<p>У Murlok берём до 50 показанных персонажей каждой специализации из Европы, Америки, Кореи и Тайваня. Сортируем по рейтингу. Медиана делит эту выборку пополам. При равных значениях место общее. Регион отбирает персонажей внутри мировой выборки и может оставить лишь одного игрока. Это сильнейшие профили из доступных источнику, без оценки среднего игрока или вероятности закрытия ключа.</p><p>Средний урон и лечение в секунду, а также наибольший ключ берём отдельно из WoW.GG для всех подземелий и уровней ключей. Источник описывает отбор до 100 лучших игроков по рейтингу. Размер группы для каждого показателя отдельно не опубликован. Эти цифры мировые и не меняются при выборе региона. Урон танка не измеряет выживаемость, а объём лечения зависит от полученного группой урона.</p>'+Object.entries(cache?.gg||{}).map(([r,v])=>'<p>'+link(v.url,'WoW.GG · '+names[r])+' · '+date(v.date)+(v.week?' · неделя '+v.week:'')+(v.ok?'':' · обновить не удалось')+'</p>').join(''):'<p>Для рейда «Отравленная бездна» использованы экспертные оценки Wowhead в порядке авторов. Они учитывают пользу для группы, эффективность и выживаемость. S, A, B и C — категории внутри каждой роли. Итоги конкретного боя зависят от состава и механик. Эти оценки не являются процентилями журналов боя.</p>'+Object.entries(raid).map(([r,v])=>'<p>'+link('https://www.wowhead.com/guide/classes/tier-lists/'+r+'-rankings-raids',v[2]+' · '+names[r])+' · '+v[3]+'</p>').join(''))+'<p>Код для импорта принадлежит выбранной сборке Атласа. Таланты конкретного персонажа проверяй в его профиле.</p></details>';
}
function people(x){
 let start=page*10;const group=x.players.slice(start,start+10);
 const heroes={};for(const p of x.players)heroes[p[5]]=(heroes[p[5]]||0)+1;
 const bar=Object.entries(heroes).sort((a,b)=>b[1]-a[1]).map(([t,n])=>'<span>'+h(t)+' · '+n+' из '+x.count+'</span>').join('');
 return '<div class="mx-top"><h2>Игроки Murlok</h2>'+select('region','Регион',region,reg)+'</div><div class="mx-mix">'+bar+'</div><div class="mx-people">'+group.map(([name,realm,region,rating,ilvl,hero,path],i)=>'<div><span class="mx-rank">'+(start+i+1)+'</span><div>'+link('https://murlok.io'+path,name)+'<small>'+h(region+' · '+realm)+'</small></div><div>'+h(hero)+'<small>Ур. предметов · '+ilvl+'</small></div><strong>'+fmt(rating)+'</strong></div>').join('')+'</div>'+
 (x.count?'<div class="mx-pages"><button type="button" data-mx-page="-1" '+(start?'':'disabled')+'>← Назад</button><span>'+(start+1)+'–'+(start+group.length)+' из '+x.count+'</span><button type="button" data-mx-page="1" '+(x.count<=start+10?'disabled':'')+'>Дальше →</button></div>':'<p class="mx-note">В этой части мировой выборки нет персонажей. Попробуй все регионы.</p>');
}
function detail(s,m){
 const x=inspect(s),keys=m==='keys';
 const stats=keys?[['Медиана',fmt(x.median)],['Лидер',fmt(x.max)],['Уровень вещей',fmt(x.level)],['Средний DPS · мир',fmt(x.damage)],['Средний HPS · мир',fmt(x.healing)],['Макс. ключ · мир',fmt(x.dungeon,'dungeon')]]:[['Категория',rating(x)],['Место в роли',x.rank+' / '+raid[role(s)][0].length],['Источник',link(x.url,x.who)]];
 return '<a class="mx-back" href="#meta/'+m+'">← К рейтингу</a><section class="mx-panel"><div class="mx-top">'+label(s)+toggle(x)+'</div><dl>'+stats.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>'+buildCard(s,m)+'<p class="mx-hint">'+(keys?(x.raw?link(x.raw.url,'Murlok')+' · '+day(x.raw.at)+(x.raw.ok?'':' · свежих данных нет'):'Данные недоступны')+' · '+(x.g?link(x.g.url,'WoW.GG')+' · '+date(x.g.date):''):'Wowhead · '+x.when+' · оценка автора')+'</p></section>'+
 (keys?people(x):'<p class="mx-note">Для рейда доступна экспертная оценка. Открытые профили лидеров этой специализации относятся к ключам.</p><div class="mx-links"><a href="#meta/keys/'+x.k+'">Лидеры М+ →</a>'+link('https://www.warcraftlogs.com/zone/rankings/latest','Журналы рейдов')+'</div>');
}
let state;
function draw(root){
 let {m,s}=state;
 root.querySelector('[data-mx-body]').innerHTML=(m==='keys'&&cache?.issues?'<p class="mx-note">Часть источников не ответила. Для них оставлены последние доступные результаты с датой проверки.</p>':'')+
 (s?detail(s,m):filters(m))+'<div data-mx-compare>'+compare(m)+'</div>'+(!s?'<div data-mx-rows>'+rows(m)+'</div>':'')+sources(m);
 const info=root.querySelector('[data-mx-date]');
 if(info)info.textContent=m==='keys'?(cache?.players?fmt(cache.players)+' профилей · проверка '+day(cache.checkedAt)+' мск':'Данные недоступны'):'Рейдовые оценки · сезон 2';
}
function render(path=''){
 const [part,...slug]=path.split('/'),m=part==='raid'?'raid':'keys',s=by(slug.join('/'));
 return '<section class="wrap mx localized-explicit" id="atlas-meta"><div class="mx-banner"><div class="mx-over">Midnight · сезон 2</div><h1>Рейтинг специализаций</h1><p>'+(m==='keys'?'Сравни рейтинг сильнейших игроков в М+, урон и лечение. Открой специализацию, чтобы увидеть лидеров и взять билд.':'Отравленная бездна · оценки авторов Wowhead для освоения эпохального рейда.')+'</p><small data-mx-date>Проверяем данные…</small></div><nav class="mx-tabs" aria-label="Тип рейтинга">'+Object.entries({keys:'Ключи М+',raid:'Рейд'}).map(([k,v])=>'<a '+(k===m?'aria-current="page"':'')+' href="#meta/'+k+(s?'/'+key(s):'')+'">'+v+'</a>').join('')+'</nav><div role="status" data-mx-status></div><div data-mx-body></div></section>';
}
function destroy(){ac?.abort();ac=null}
function mount(path=''){
 destroy();const root=document.getElementById('atlas-meta');if(!root)return;
 const [part,...slug]=path.split('/');state={m:part==='raid'?'raid':'keys',s:by(slug.join('/'))};page=0;
 chosen=chosen.filter(k=>by(k)).slice(0,3);
 const control=ac=new AbortController(),status=root.querySelector('[data-mx-status]');
 const handle=(event,listener)=>root.addEventListener(event,listener,{signal:control.signal});
 handle('input',e=>{if(e.target.hasAttribute('data-mx-q')){query=e.target.value;root.querySelector('[data-mx-rows]').innerHTML=rows(state.m)}});
 handle('change',e=>{
  const field=e.target.dataset.mxFilter,v=e.target.value;if(!field)return;
  if(field==='metric'){order=v;if(order==='healing')roleFilter='healer'}
  if(field==='region')reg=v;
  if(field==='role'){roleFilter=v;if(order==='healing'&&v!=='healer')order='median'}
  page=0;draw(root);root.querySelector('[data-mx-filter="'+field+'"]')?.focus({preventScroll:true});
 });
 handle('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;status.textContent='';
  if(d.mxCopy){
   const code=build(by(d.mxCopy),state.m)?.code;if(!code)return;
   try{await navigator.clipboard.writeText(code);b.textContent='Скопировано'}catch{const area=document.createElement('textarea');area.value=code;area.readOnly=true;area.setAttribute('aria-label','Строка импорта');b.after(area);area.select()}
  }else if(d.mxPage){page+=Number(d.mxPage);draw(root);root.querySelector('.mx-people')?.scrollIntoView({block:'start'})}
  else if('mxClear'in d||d.mxToggle){
   if('mxClear'in d)chosen=[];
   else if(chosen.includes(d.mxToggle))chosen=chosen.filter(k=>k!==d.mxToggle);
   else if(chosen.length<3)chosen.push(d.mxToggle);
   else{b.textContent='Лимит 3';b.classList.add('mx-full');return}
   try{localStorage.setItem('atlas-meta-compare',JSON.stringify(chosen))}catch{}
   const offset=b.getBoundingClientRect().top;draw(root);
   if(d.mxToggle){const match=root.querySelector('[data-mx-rows] [data-mx-toggle="'+d.mxToggle+'"]');if(match){window.scrollBy({top:match.getBoundingClientRect().top-offset,behavior:'instant'});match.focus({preventScroll:true})}}
  }
 });
 if(state.m==='raid'||cache)draw(root);
 if(state.m==='raid'||cache)return;
 const source='assets/meta/rankings.json';
 const urls=[source];
 if((location.hostname.endsWith('.chatgpt.site')||location.hostname==='atlaswow.ru'))urls.push('https://vladgavrikov72.github.io/monk-midnight/atlas/'+source);
 const update=async url=>{
  const r=await fetch(url,{signal:AbortSignal.any([control.signal,AbortSignal.timeout(9000)]),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'});
  if(!r.ok)throw Error();
  const data=await r.json();
  if(control.signal.aborted||!root.isConnected)return;
  if(data.season!=='Midnight Season 2'||!Number.isFinite(Date.parse(data.checkedAt))||!data.murlok||!data.gg||!data.players)throw Error();
  if(cache&&Date.parse(cache.checkedAt)>=Date.parse(data.checkedAt))return;
  cache=data;draw(root)
 };
 Promise.allSettled(urls.map(update)).then(()=>{if(!cache&&!control.signal.aborted){draw(root);status.textContent='Снимок М+ не загрузился. Перейди в рейды или обнови страницу.'}});
}
return {render,mount,destroy};
})();
