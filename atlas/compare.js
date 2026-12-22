/* Transient comparison of two equipped sets. Raw exports never leave the page. */
window.AtlasCompare=(()=>{
 'use strict';
 const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const specs=()=>window.SPECS,slug=s=>s.cls+'/'+s.id,lookup=k=>specs().find(s=>slug(s)===k);
 const num=x=>Number.isSafeInteger(x)&&x>0&&x<10000000?x:0;
 const norm=t=>String(t||'').trim().normalize('NFC').toLowerCase().replace(/ё/g,'е').replace(/[-_’' .]/g,'');
 const fail=msg=>{throw Error(msg)};
 const list=(obj,current)=>Object.entries(obj).map(([v,n])=>'<option value="'+esc(v)+'"'+(v===current?' selected':'')+'>'+esc(n)+'</option>').join('');
 const worlds=()=>typeof monkWorlds==='object'?monkWorlds:window.ATLAS_REALMS||{};
 const slots={mainhand:'Правая рука',offhand:'Левая рука',head:'Голова',neck:'Шея',shoulder:'Плечи',back:'Спина',chest:'Грудь',wrist:'Запястья',hands:'Кисти рук',waist:'Пояс',legs:'Ноги',feet:'Ступни',finger:'Кольца',trinket:'Аксессуары'};
 const slot=k=>String(k).replace(/[12]$/,'').replace(/_/g,'');
 const regions={eu:'Европа',us:'Америка и Океания',tw:'Тайвань',kr:'Корея'};
 const modes={input:'Вставить /aatlas или /simc',rio:'Запросить у Raider.IO',saved:'Сохранённая Оружейная',local:'Текущий импорт в ATLAS'};
 let root=null,last=null,controller=null,ticket=0,cleanup=()=>{};
 function source(i){
  const n=i?'Б':'А';
  return '<fieldset class="de-box" data-pair="'+i+'"><legend>Герой '+n+'</legend>'+
   '<label>Источник<select data-pc="source">'+list(modes,'input')+'</select></label>'+
   '<div data-kind="input"><label>Надетые вещи<textarea rows="5" spellcheck="false" autocomplete="off" placeholder="Текст из игры для героя '+n+'" data-pc="text"></textarea></label><small>До 120 000 символов. Сумки пропускаются.</small></div>'+
   '<div data-kind="rio" hidden><label>Регион<select data-pc="region">'+list(regions,'eu')+'</select></label><label>Игровой мир<input data-pc="realm" list="pc-realms-'+i+'" autocomplete="off" placeholder="Название или адрес мира" maxlength="70"></label><datalist id="pc-realms-'+i+'"></datalist><label>Ник<input data-pc="name" autocomplete="off" maxlength="24"></label><small>По кнопке сравнения ник, мир и регион отправятся в <a href="https://raider.io/" target="_blank" rel="noopener noreferrer">Raider.IO ↗</a>.</small></div>'+
   '<div data-kind="saved" hidden><p>Используем локальную копию из <a href="#armory">Оружейной</a>.</p></div>'+
   '<div data-kind="local" hidden><p>Последняя выгрузка из раздела «Мой герой» или гайда в этой вкладке.</p></div>'+
   '<details><summary>Добавить таланты</summary><label>Код из игры<input data-pc="talents" maxlength="610" autocomplete="off" spellcheck="false"></label><small>По желанию. Этот код заменит таланты из выгрузки. В /aatlas их нет.</small></details></fieldset>';
 }
 function comparison(path){
  const s=lookup(path)||lookup(last?.k)||AtlasDesk.current().s;
  return '<section id="pc-page" class="de localized-explicit">'+AtlasDesk.head('Все разделы','Сравнение героев','Сопоставь надетые вещи и таланты двух героев одной специализации или два набора одного персонажа.',s)+
   '<div class="wrap de-body"><div class="pc-top"><label>Специализация обоих героев<select id="pc-spec">'+list(Object.fromEntries(specs().map(x=>[slug(x),x.className+' · '+x.name])),slug(s))+'</select></label><a href="#app">Скачать /aatlas ↗</a><a href="#model">3D-примеры ↗</a></div>'+
   '<form id="pc-form"><div class="pc-pair">'+source(0)+source(1)+'</div><div class="de-row"><button type="submit" class="de-main">Сравнить героев</button><button type="button" class="de-btn" data-pc-swap>Поменять местами</button><button type="button" class="de-btn" data-pc-clear>Очистить</button></div></form>'+
   '<p class="de-note">Текст выгрузок обрабатывается в этой вкладке. Для названий подгружаются части русского справочника ATLAS. Сравнение очищается при выходе из этих двух разделов.</p>'+
   '<p id="pc-status" role="status"></p><div id="pc-results" tabindex="-1"></div></div></section>';
 }
 async function remote(x,s,signal){
  const name=x.name.trim().normalize('NFC'),region=x.region;
  if(!Object.hasOwn(regions,region)||!/^\p{L}[\p{L}\p{M}]{1,23}$/u.test(name))fail('Проверь ник и регион.');
  const world=(worlds()[region]||[]).find(w=>[w.name,w.slug,...(w.aliases||[])].some(n=>norm(n)===norm(x.realm)));
  if(!world)fail('Выбери игровой мир из списка нужного региона.');
  const q={region,realm:world.slug,name};
  let r;
  for(const fields of ['gear,talents','gear']){
   try{
    r=await fetch('https://raider.io/api/v1/characters/profile?'+new URLSearchParams({...q,fields}),{credentials:'omit',cache:'no-store',signal,referrerPolicy:'no-referrer',redirect:'error'});
   }catch{fail('Нет ответа Raider.IO. Проверь связь или вставь выгрузку вручную.')}
   if(r.status!==400)break;
  }
  if(!r.ok)fail(r.status===429?'Лимит запросов Raider.IO исчерпан. Попробуй позже.':r.status===404?'Герой не найден. Проверь мир и видимость профиля.':'Raider.IO не вернул данные профиля.');
  const d=await r.json(),p=AtlasArmory.project(d,q);
  if(!p||!p.spec||slug(p.spec)!==slug(s))fail('Профиль не подтверждает выбранную специализацию. Сверь её в Оружейной.');
  const items=Object.fromEntries(Forge.wornSlots.filter(k=>num(p.items?.[k]?.item_id)).map(k=>[k,p.items[k]]));
  if(!Object.keys(items).length)fail('В профиле нет экипировки.');
  return {who:p.char,realm:world.name,source:'Raider.IO',at:d.last_crawled_at,items,talents:d.talent_loadout?.loadout_text||d.talent_loadout?.code||'',url:p.rio};
 }
 async function profile(x,s,signal,i){
  try{
   let p;
   if(x.source==='rio')p=await remote(x,s,signal);
   if(x.source==='input')p=Forge.parse(x.text,s);
   if(x.source==='saved')p=Forge.saved(s);
   if(x.source==='local')p=Forge.current(s);
   if(!p)fail('Для выбранной специализации нет импорта.');
   const code=x.talents.trim().replace(/^talents\s*=\s*/i,'')||p.talents||'';
   return {...p,talents:code,source:x.source==='input'?'Ручная выгрузка':p.source};
  }catch(e){fail('Герой '+(i?'Б':'А')+' · '+(e.message||'Проверь данные профиля.'))}
 }
 async function local(path,signal){
  try{const r=await fetch('assets/'+path+'.json',{signal,credentials:'omit',referrerPolicy:'no-referrer'});return r.ok?await r.json():null}catch{return null}
 }
 const extra=(w,t)=>AtlasItemRU.extras(w,t);
 async function dictionaries(pair,s,signal){
  const parts=new Set(),id=AtlasLoadouts[slug(s)].raid.specID;
  for(const p of pair)for(const w of Object.values(p.items))for(const e of [{id:w.item_id,type:'i'},...extra(w,'enchants'),...extra(w,'gems')]){
   if(num(e.id)&&e.id<(e.type==='i'?300000:10240))parts.add(e.type+(e.id>>>11));
  }
  const dict={};
  const [book,gear]=await Promise.all([local('books/'+id,signal),local('gear/'+id,signal),...Array.from(parts).slice(0,48).map(async p=>dict[p]=await local('ru-71586/'+p,signal))]);
  const name=(id,obj,type='i')=>esc((type==='i'&&gear?.names?.[id])||dict[type+(id>>>11)]?.[id]||AtlasItemRU.name(id,obj,type));
  return {name,book:book?.key===slug(s)?book:null};
 }
 function analyse(w){
  if(!w)return null;
  const gems=extra(w,'gems'),ench=extra(w,'enchants');
  const count=Number.isInteger(w.socket_count)&&w.socket_count>=0&&w.socket_count<=9?w.socket_count:null;
  const occupied=gems.reduce((sum,g)=>sum+(g.count||1),0);
  const known=Array.isArray(w.gems)||Array.isArray(w.gems_detail);
  const empty=count!==null&&known&&occupied<=count?count-occupied:null;
  const noEnchant=w.enchant===0||Array.isArray(w.enchants)&&!w.enchants.length;
  const enc=ench.length?ench.map(x=>x.type+x.id).sort().join():(noEnchant?'none':'');
  const stones=known?gems.map(x=>x.id+'*'+(x.count||1)).sort().join()||'none':'';
  return {w,gems,ench,count,occupied,empty,noEnchant,enc,stones,level:num(w.item_level),id:num(w.item_id)};
 }
 function cell(item,name,side){
  if(!item)return '<div class="pc-value"><small>'+side+'</small><span>Нет данных о слоте</span></div>';
  const {w,gems,ench,count,empty,noEnchant,id,level}=item;
  const labels=xs=>xs.map(e=>name(e.id,e.obj,e.type)+(e.count>1?' ×'+e.count:'')).join(', ');
  return '<div class="pc-value"><small>'+side+' · '+(level?'Ур. '+level:'Уровень неизвестен')+'</small><strong>'+name(id,w)+'</strong><small>№ '+id+'</small>'+
   '<span>Чары · '+(labels(ench)||(noEnchant?'не указаны на вещи':'нет данных'))+'</span>'+
   '<span>Камни · '+(labels(gems)||(count===0?'без гнёзд':empty?'нет установленных':'нет данных'))+'</span>'+
   (empty?'<b class="de-alert">Свободных гнёзд · '+empty+'</b>':'')+'</div>';
 }
 function talents(a,b,d){
  if(!a.talents||!b.talents)return '<p>Нет кода талантов для '+(!a.talents&&!b.talents?'обоих героев':!a.talents?'героя А':'героя Б')+'. Вставь недостающий код в поле «Добавить таланты».</p>';
  if(!d)return '<p>Не удалось загрузить локальную книгу талантов.</p>';
  try{
   const {changes}=AtlasTree.compareTo(d,a.talents,b.talents);
   const names={class:'Класс',hero:'Герой',spec:'Специализация'};
   const point=(p,max)=>p?esc(d.book[p.id].name)+(max>1?' · '+p.rank+'/'+max:''):'—';
   if(!changes.length)return '<p>Выбранные таланты и ранги совпадают.</p>';
   return '<div class="pc-talents"><h3>Отличается узлов · '+changes.length+'</h3>'+Object.entries(names).map(([k,label])=>{
    const arr=changes.filter(t=>t.g===k);
    if(!arr.length)return '';
    return '<details open><summary>'+label+' · '+arr.length+'</summary>'+arr.map(z=>'<div class="pc-duo"><div><small>А</small>'+point(z.left,z.max)+'</div><div><small>Б</small>'+point(z.right,z.max)+'</div></div>').join('')+'</details>';
   }).join('')+'</div>';
  }catch{return '<p class="de-alert">Один из кодов неполный или относится к другой версии дерева. Проверь оба кода в гайде. Вещи сопоставлены отдельно.</p>'}
 }
 function report(pair,db,s){
  const [a,b]=pair,rows=[],holes=[0,0];let direct=0,meaningful=0,difference=0;
  for(const sl of Forge.wornSlots){
   const x=analyse(a.items[sl]),y=analyse(b.items[sl]);if(!x&&!y)continue;
   holes[0]+=x?.empty||0;holes[1]+=y?.empty||0;
   const matched=x?.level&&y?.level;
   const delta=matched?y.level-x.level:null;
   if(matched){direct++;difference+=delta}
   const diff=[];
   if(!x||!y)diff.push('Один профиль');
   else{
    if(x.id!==y.id)diff.push('Предмет');
    if(delta)diff.push('Уровень');
    if(x.enc&&y.enc&&x.enc!==y.enc)diff.push('Чары');
    if(x.stones&&y.stones&&x.stones!==y.stones)diff.push('Камни');
    if(x.count!==null&&y.count!==null&&x.count!==y.count)diff.push('Гнёзда');
   }
   if(x&&y&&diff.length)meaningful++;
   rows.push('<article class="pc-row" data-pc-diff="'+(!!diff.length)+'"><div class="pc-slot"><a href="#model/'+slot(sl)+'">'+esc(Forge.label(sl))+' · 3D ↗</a><b class="'+(delta>0?'de-ok':delta<0?'de-alert':'')+'">'+(delta===null?'Нет пары уровней':delta?'Б '+(delta>0?'+':'')+delta+' ур.':'Уровни равны')+'</b><small>'+(diff.join(' · ')||'Различия не подтверждены')+'</small></div>'+cell(x,db.name,'А')+cell(y,db.name,'Б')+'</article>');
  }
  const avg=direct?difference/direct:0;
  return '<h2>Сверка экипировки</h2><div class="pc-pair">'+pair.map((p,j)=>'<div class="de-box"><small>'+(j?'Б':'А')+' · '+esc(p.source)+'</small><h3>'+esc(p.who)+(p.realm?' · '+esc(p.realm):'')+'</h3><span>Надето по выгрузке · '+Object.keys(p.items).length+'</span><small>Подтверждённых свободных гнёзд · '+holes[j]+'</small>'+(p.url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(p.url)+'">Raider.IO ↗</a>':'')+'</div>').join('')+'</div>'+
   '<p><b>Слотов с подтверждёнными отличиями · '+meaningful+'</b>'+(direct?' · Средняя разница Б к А по '+direct+' парным слотам — '+(avg>0?'+':'')+avg.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ур.':'')+'</p>'+
   '<small>Сравнение идёт по одинаковым слотам. Переставленные кольца и аксессуары могут дать две разницы. Средняя разница не учитывает вес оружия и не оценивает урон. Указаны только известные пустые гнёзда. У /aatlas нет данных о пустых гнёздах после последнего камня.</small>'+
   '<div class="pc-top"><label class="pc-filter"><input type="checkbox" data-pc-filter> Скрыть слоты без различий</label><a href="#spec/'+slug(s)+'/raid/single/gear/begin">Экипировка в гайде ↗</a></div><div data-pc-slots>'+rows.join('')+'</div><p data-pc-nodiff hidden>В доступных данных различий нет.</p>'+
   '<h2>Таланты</h2>'+talents(a,b,db.book)+'<a href="#spec/'+slug(s)+'/raid/single/talent/begin">Открыть дерево специализации ↗</a>';
 }
 function bindCompare(){
  const el=root,form=el.querySelector('#pc-form'),spec=el.querySelector('#pc-spec'),status=el.querySelector('#pc-status'),res=el.querySelector('#pc-results'),boxes=[...el.querySelectorAll('[data-pair]')];
  const fields=b=>Array.from(b.querySelectorAll('[data-pc]'));
  const read=()=>boxes.map(b=>Object.fromEntries(fields(b).map(n=>[n.dataset.pc,n.value])));
  const refresh=b=>{
   const src=b.querySelector('[data-pc=source]').value,region=b.querySelector('[data-pc=region]').value;
   for(const div of b.querySelectorAll('[data-kind]'))div.hidden=src!==div.dataset.kind;
   b.querySelector('datalist').innerHTML=(worlds()[region]||[]).map(w=>'<option value="'+esc(w.name)+'">'+esc(w.slug)+'</option>').join('');
  };
  const write=rows=>boxes.forEach((b,j)=>{for(const node of fields(b))node.value=rows[j][node.dataset.pc];refresh(b)});
  const stop=()=>{ticket++;controller?.abort();form.querySelector('[type=submit]').disabled=false;res.innerHTML='';status.textContent='';last=null};
  if(last?.k===spec.value){write(last.values);res.innerHTML=last.html}
  form.oninput=stop;spec.onchange=stop;
  form.onchange=e=>{if(e.target.dataset.pc==='source'||e.target.dataset.pc==='region'){stop();refresh(e.target.closest('[data-pair]'))}};
  form.querySelector('[data-pc-clear]').onclick=()=>{stop();form.reset();boxes.forEach(refresh)};
  form.querySelector('[data-pc-swap]').onclick=()=>{const values=read();stop();write(values.reverse())};
  form.onsubmit=async e=>{
   e.preventDefault();stop();
   const s=lookup(spec.value),values=read(),now=ticket;
   controller=new AbortController();const ctl=controller,timer=setTimeout(()=>ctl.abort(),16000);
   form.querySelector('[type=submit]').disabled=true;
   status.textContent='Сверяем экипировку и коды талантов…';
   try{
    const pair=await Promise.all(values.map((x,i)=>profile(x,s,ctl.signal,i)));
    if(ticket!==now)return;
    const db=await dictionaries(pair,s,ctl.signal);
    if(ticket!==now||!el.isConnected)return;
    const html=report(pair,db,s);
    last={html,k:spec.value,values};
    status.textContent='';res.innerHTML=html;res.focus({preventScroll:true});res.scrollIntoView({block:'start'});
   }catch(err){ctl.abort();if(ticket===now)status.textContent=err.message||'Не удалось сопоставить профили.'}
   finally{clearTimeout(timer);if(ticket===now)form.querySelector('[type=submit]').disabled=false}
  };
  res.onchange=e=>{
   if(!e.target.matches('[data-pc-filter]'))return;
   const hide=e.target.checked;
   for(const row of res.querySelectorAll('[data-pc-diff=false]'))row.hidden=hide;
   res.querySelector('[data-pc-nodiff]').hidden=!hide||!!res.querySelector('[data-pc-diff=true]');
  };
 }
 // A small original mesh builder. Coordinates are in local studio units,
 // Y is up and +Z faces the viewer. Geometry has thickness on all axes.
 const names={mainhand:'Шпага рассвета',offhand:'Щит прилива',head:'Шлем дозорного',neck:'Подвеска капли',shoulder:'Наплечники',back:'Плащ со складками',chest:'Латный нагрудник',wrist:'Наруч',hands:'Латная перчатка',waist:'Пояс с застёжкой',legs:'Поножи',feet:'Сапог с накладками',finger:'Перстень',trinket:'Карманный компас'};
 const palettes=[
  ['Воронёная сталь','#52678a','#d7a457','#203149','#4c2b30','#34e5da','#c0d8eb'],
  ['Лунное серебро','#9aaac7','#eef4ff','#282b56','#402e61','#ff70b4','#a485f0'],
  ['Медь и нефрит','#aa644a','#ffca74','#183937','#373023','#7cf695','#bcb7a3']
 ];
 const pi=Math.PI,sin=Math.sin,cos=Math.cos,sub=(a,b)=>a.map((x,j)=>x-b[j]);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const unit=a=>{const h=Math.hypot(...a)||1;return a.map(x=>x/h)};
 const shift=(o,dir,k)=>o.map((q,i)=>q+dir[i]*k);
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function mesh(id){
  const faces=[],tri=(a,b,c,m)=>faces.push([a,b,c,m]);
  function strip(a,b,m){
   for(let j=0;j<a.length;j++){
    const l=(j+1)%a.length;
    tri(a[j],a[l],b[l],m);tri(a[j],b[l],b[j],m);
   }
  }
  function disk(v,m){
   const center=[0,1,2].map(j=>v.reduce((r,p)=>r+p[j],0)/v.length);
   for(let j=0;j<v.length;j++)tri(v[j],center,v[(j+1)%v.length],m);
  }
  function lathe(rows,m=0,n=28,closed=true){
   const rings=rows.map(([y,w,d=w,x=0,z=0])=>Array.from({length:n},(_,i)=>[x+w*sin(2*pi*i/n),y,z+d*cos(2*pi*i/n)]));
   for(let j=1;j<rings.length;j++)strip(rings[j-1],rings[j],m);
   if(closed){disk(rings[0],m);disk(rings.at(-1),m)}
  }
  function tube(a,b,r,m=1,n=10,r2=r){
   const u=unit(sub(b,a)),v=unit(cross(u,Math.abs(u[1])>.9?[1,0,0]:[0,1,0])),z=cross(v,u);
   const ring=(p,d)=>Array.from({length:n},(_,j)=>shift(shift(p,z,sin(2*pi*j/n)*d),v,cos(2*pi*j/n)*d));
   const one=ring(a,r),two=ring(b,r2);strip(one,two,m);disk(one,m);disk(two,m);
  }
  function chain(ps,r,m=1){for(let j=1;j<ps.length;j++)tube(ps[j-1],ps[j],r,m,8)}
  function oval(x,y,z,rx,ry,r,m=1,n=40){
   const line=Array.from({length:n+1},(_,i)=>[x+rx*cos(i*2*pi/n),y+ry*sin(i*2*pi/n),z]);
   chain(line,r,m);
  }
  function plate(points,z,d,m=0,inset=.9){
   const center=[0,1].map(j=>points.reduce((s,p)=>s+p[j],0)/points.length);
   const face=(depth,k)=>points.map(([x,y])=>[center[0]+(x-center[0])*k,center[1]+(y-center[1])*k,z+depth*d]);
   const a=face(-.5,inset),b=face(-.18,1),c=face(.18,1),e=face(.5,inset);
   strip(a,b,m);strip(b,c,m);strip(c,e,m);disk(a,m);disk(e,m);
  }
  function crystal(x,y,z,r,stretch=1,m=4){
   const ring=(k,h)=>Array.from({length:8},(_,j)=>[x+r*k*sin(pi*j/4),y+r*k*stretch*cos(pi*j/4),z+r*h]);
   const a=ring(1.19,-.18),b=ring(1.18,.19),c=ring(.98,.34),e=ring(.55,.83);
   strip(a,b,1);disk(a,1);strip(b,c,1);strip(c,e,m);disk(e,m);
  }
  function rim(y,w,d,x=0,z=0,h=.07,m=1){
   lathe([[y-h,w*.97,d*.97,x,z],[y-h*.6,w,d,x,z],[y+h*.6,w,d,x,z],[y+h,w*.97,d*.97,x,z]],m,28,false);
  }
  const both=fn=>{fn(-1);fn(1)};
  const crest=(x,y,z,r)=>{
   both(i=>{chain([[x+i*r*.12,y-r*.66,z],[x+i*r*.75,y+r*.24,z-.025],[x+i*r*.38,y+r*.07,z+.008]],r*.055)});
   crystal(x,y,z+.04,r*.27,1.3);
  };
  if(id==='mainhand'){
   // Double bevel down both sides, a tapered spine and a split crossguard.
   const rows=[[-.42,.235,.09],[-.2,.274,.098],[.02,.205,.103],[1.82,.14,.071],[2.43,.006,.003]];
   const crossSection=([y,w,h])=>[[-w,y,0],[-w*.63,y,h*.66],[0,y,h],[w*.63,y,h*.66],[w,y,0],[w*.63,y,-h*.66],[0,y,-h],[-w*.63,y,-h*.66]];
   for(let j=1;j<rows.length;j++){
    const a=crossSection(rows[j-1]),b=crossSection(rows[j]);
    for(let i=0;i<8;i++){const n=(i+1)%8,m=[1,2,5,6].includes(i)?0:5;tri(a[i],a[n],b[i],m);tri(a[n],b[i],b[n],m)}
   }
   for(const i of [-1,1])tube([0,-.32,i*.103],[0,1.84,i*.073],.013,1,6,.005);
   lathe([[-1.93,.105],[-1.7,.12],[-1.24,.104],[-.73,.14],[-.43,.115]],3,16);
   for(let i=0;i<10;i++)rim(-1.72+i*.104,.122,.122,0,0,.016,i%3===0?1:2);
   rim(-1.8,.164,.164);rim(-.66,.19,.19);
   lathe([[-2.25,.04],[-2.04,.216],[-1.9,.215],[-1.82,.123]],1,8);
   crystal(0,-2.015,.19,.101);crystal(0,-2.015,-.19,.1);
   both(i=>{
    plate([[0,-.65],[i*.55,-.56],[i*.82,-.24],[i*.72,-.09],[i*.45,-.32],[0,-.36]],0,.19,1);
    plate([[i*.22,-.48],[i*.51,-.47],[i*.7,-.22],[i*.48,-.38]],.099,.044,2);
    tube([i*.66,-.315,0],[i*.84,.098,0],.088,1,8,.006);
   });
   plate([[0,-.94],[.306,-.48],[0,.006],[-.306,-.48]],0,.28,2,.81);
   crest(0,-.42,.16,.51);
  }else if(id==='offhand'){
   const shape=[[0,1.94],[1.25,1.36],[1.38,.33],[1.07,-.92],[0,-2],[-1.07,-.92],[-1.38,.33],[-1.25,1.36]];
   const layer=(k,z,d,m)=>plate(shape.map(([x,y])=>[x*k,y*k]),z,d,m,.96);
   layer(1,0,.32,1);layer(.90,.15,.18,2);layer(.834,.24,.14,0);
   both(i=>{chain([[0,-1.62,.34],[i*.68,-.54,.34],[i*.87,.9,.34],[0,1.53,.34]],.036);tube([i*.41,-.5,-.32],[i*.41,.5,-.32],.087,3)});
   for(const [x,y] of shape)crystal(x*.944,y*.944,.16,.048,1,5);
   oval(0,.19,.35,.635,.635,.058);crest(0,.23,.38,.84);crystal(0,-.93,.35,.092,1.42);
  }else if(id==='head'){
   lathe([[-1.01,.92,.78],[-.39,1,.92],[.3,1.06,1],[.71,.96,.93],[1,.77,.71],[1.29,.34,.4],[1.34,.08,.08]],0,32);
   rim(.36,1.078,1.015);rim(-.98,.96,.82);
   plate([[-.95,.22],[.95,.22],[.8,-.25],[0,-.4],[-.8,-.25]],.949,.153,2);
   both(i=>{
    plate([[0,.37],[i*.98,.28],[i*.87,.125],[i*.15,.025]],1.03,.168,1);
    plate([[i*.87,-.019],[i*.17,-.23],[i*.16,-.87],[i*.72,-1.24],[i*.93,-.62]],.98,.23,0);
    chain([[i*.81,-.19,1.105],[i*.61,-.77,1.105],[i*.295,-.59,1.105]],.038);
    for(let j=0;j<3;j++)tube([i*(.31+j*.102),-.32,1.105],[i*(.33+j*.104),-.47-j*.035,1.105],.024,2);
    tube([i*.957,.1,.07],[i*1.17,.1,.07],.283,1,20,.185);
   });
   plate([[0,.45],[.145,.145],[.095,-.55],[0,-.7],[-.095,-.55],[-.145,.145]],1.103,.23,1);
   crystal(0,.343,1.17,.141,1.25);
   chain([[0,.35,1],[0,.82,.862],[0,1.355,.35],[0,1.449,-.25],[0,.86,-.87]],.091,1);
  }else if(id==='neck'){
   for(let j=0;j<24;j++){
    const t=j*2*pi/24,x=1.24*sin(t),y=.523+1.12*cos(t);
    if(j%2)oval(x,y,0,.162,.183,.034,1,12);
    else tube([x-.132*cos(t),y+.132*sin(t),0],[x+.132*cos(t),y-.132*sin(t),0],.077,0,10);
   }
   plate([[0,-.465],[.61,-1.09],[0,-1.84],[-.61,-1.09]],0,.17,1);
   crystal(0,-1.135,.1,.393,1.28);
  }else if(id==='finger'){
   const ring=Array.from({length:57},(_,j)=>[1.16*sin(pi*j/28),1.16*cos(pi*j/28),0]);
   chain(ring,.17,1);chain(ring.map(([x,y])=>[x,y,.15]),.092,5);
   lathe([[.83,.303],[1.069,.52],[1.34,.63],[1.46,.6]],1,10);
   crystal(0,1.16,.52,.352,.84);
   both(i=>crystal(i*.779,.855,.16,.12));
  }else if(id==='trinket'){
   tube([0,0,-.18],[0,0,.09],1.34,1,44);
   tube([0,0,.09],[0,0,.151],1.2,2,44);
   oval(0,0,.19,1.13,1.13,.052);
   for(let i=0;i<16;i++){
    const a=pi*i/8,r=i%2?.84:.99;
    tube([sin(a)*r,cos(a)*r,.17],[sin(a)*1.084,cos(a)*1.084,.17],.026,5,6);
   }
   plate([[0,-.132],[.16,.12],[.36,.95],[.022,.19]],.217,.1,1);
   plate([[0,.132],[-.16,-.12],[-.36,-.95],[-.022,-.19]],.217,.1,5);
   crystal(0,0,.34,.21);oval(0,1.475,0,.174,.236,.062);
  }else if(id==='chest'){
   lathe([[-1.44,.853,.54],[-.86,.94,.658],[-.29,1.174,.728],[.543,1.358,.885],[1.16,1.16,.64],[1.465,.58,.464]],0,24);
   for(let j=0;j<3;j++){
    const y=-1.38+j*.295,w=.95+j*.071,d=.655+j*.054;
    lathe([[y,w,d],[y+.21,w-.025,d-.04],[y+.33,w+.06,d+.022]],2,24);rim(y,w+.03,d+.02,0,0,.041);
   }
   rim(1.415,.68,.513);lathe([[1.414,.6,.454],[1.53,.513,.396]],2);
   both(i=>{
    plate([[0,.91],[i*.73,1.282],[i*1.288,.702],[i*1.054,.225],[i*.17,-.253]],.77,.25,0);
    chain([[0,.028,.91],[i*.98,.421,.91],[i*1.12,.789,.91],[i*.71,1.099,.91]],.046,1);
    tube([i*.7,1.22,.69],[i*.773,1.3,-.54],.161,3);
   });
   crest(0,.51,.938,.75);
  }else if(id==='shoulder'){
   both(i=>{
    const x=i*.95;
    for(let j=0;j<3;j++){
     const y=-.82+j*.48,w=.866-j*.035;
     lathe([[y,w,.79,x],[y+.41,w-.104,.679,x],[y+.71,w*.46,.43,x]],j===1?2:0,24);
     rim(y,w+.02,.823,x);
    }
    crystal(x,.429,.734,.22,1.34);
    chain([[x-.55,.276,.596],[x,1.021,.18],[x+.56,.276,.596]],.045);
   });
  }else if(id==='back'){
   const rows=Array.from({length:16},(_,j)=>Array.from({length:35},(_,i)=>{
    const v=j/15,u=i/17-1;
    return [u*(.65+.74*v),1.66-v*3.35+v*v*.245*u*u,.28*sin(u*3*pi)*(.3+v)+.42*u*u-.22*v];
   }));
   for(let j=1;j<rows.length;j++)for(let i=1;i<35;i++){
    const a=rows[j-1],b=rows[j],m=(i===2||i===33||j===14)?1:3;
    tri(a[i-1],b[i-1],a[i],m);tri(b[i-1],b[i],a[i],m);
   }
   for(const j of [0,34])chain(rows.map(r=>r[j]),.041);
   chain(rows[0],.074);chain(rows.at(-1),.047);
   lathe([[1.221,.761,.37],[1.62,.678,.56],[1.839,.55,.42]],2,22);
   crest(0,1.385,.612,.41);
  }else if(id==='waist'||id==='wrist'){
   const wide=id==='waist',w=wide?1.76:1,h=wide?.55:1.28;
   lathe([[-h,w,.92],[0,w*.94,.81],[h,w,.93]],wide?3:0,32);
   for(const j of [-1,1])rim(j*h,w+.041,.965);
   plate([[0,.59],[.602,.36],[.602,-.36],[0,-.59],[-.602,-.36],[-.602,.36]],.935,.178,1,.88);
   crystal(0,0,1.031,.361);
   for(const i of [-1,1])for(const j of [-1,1])crystal(i*.671,j*h*.635,.823,.076,1,5);
  }else if(id==='legs'){
   both(i=>{
    const x=.49*i;
    lathe([[-1.71,.403,.384,x],[-.57,.356,.41,x],[.232,.451,.549,x],[1.387,.53,.66,x]],0,20);
    for(const j of [-1.64,-.773,.164,1.08])rim(j,j<0?.429:.52,j<0?.45:.64,x);
    plate([[x,.25],[x+.406,-.12],[x+.283,-.638],[x,-.876],[x-.294,-.619],[x-.417,-.12]],.548,.165,2);
    crest(x,-.167,.653,.41);
   });
   rim(1.33,1.105,.778,0,0,.178);
  }else if(id==='hands'){
   lathe([[-1.45,.891,.465],[-.676,.621,.391],[.48,.806,.308],[.681,.685,.273]],0,24);
   rim(-1.392,.937,.509);rim(-.638,.72,.441);
   for(let j=0;j<4;j++){
    const x=(j-1.5)*.371,l=[1.43,1.704,1.547,1.352][j];
    tube([x,.531,0],[x,l,-.072],.166,2,8,.145);
    for(let n=0;n<3;n++)tube([x,.6+(l-.6)*n/3,-.014],[x,.551+(l-.6)*(n+1)/3,-.045],.179,n===0?1:0,10,.158);
   }
   tube([-.626,-.257,0],[-1.107,.488,-.056],.242,0,9,.163);
   crest(0,-.051,.419,.652);
  }else{
   lathe([[-1.54,.663,1.145,0,.355],[-1.377,.748,1.24,0,.37],[-1.084,.736,1.191,0,.342],[-.77,.604,.742],[.242,.653,.632],[1.384,.789,.654]],3,28);
   rim(-1.39,.794,1.273,0,.37,.11,2);rim(1.338,.844,.701,0,0,.115);
   lathe([[-1.31,.768,.584,0,1.064],[-1.14,.734,.57,0,1.077],[-.969,.59,.489,0,1.017]],0,24);
   plate([[0,1.49],[.608,1.024],[.483,-.454],[0,-.842],[-.496,-.454],[-.608,1.024]],.621,.19,0);
   crest(0,.601,.728,.647);rim(-.827,.69,.761);
  }
  const points=[...new Set(faces.flatMap(f=>f.slice(0,3)))];
  const center=[0,1,2].map(i=>{const xs=points.map(p=>p[i]);return (Math.min(...xs)+Math.max(...xs))*.5});
  const radius=Math.max(...points.map(p=>Math.hypot(...sub(p,center))));
  points.forEach((p,i)=>{p.idx=i;for(let j=0;j<3;j++)p[j]=(p[j]-center[j])/radius});
  return {points,faces:faces.map(([a,b,c,m])=>[a.idx,b.idx,c.idx,m])};
 }
 // Perspective projection and per-pixel depth test. An orthogonal basis per
 // facet keeps the facets distinct while the object turns under three lights.
 function renderMesh(ctx,data,orientation,palette,interactive){
  const canvas=ctx.canvas,w=canvas.width,h=canvas.height;
  if(!w||!h)return;
  const image=ctx.createImageData(w,h),pixels=image.data,depth=new Float32Array(w*h);
  const sx=sin(orientation.x),cx=cos(orientation.x),sy=sin(orientation.y),cy=cos(orientation.y);
  const vertices=data.points.map(([x,y,z])=>{
   const dx=x*cy+z*sy,z0=z*cy-x*sy,dy=y*cx-z0*sx,dz=z0*cx+y*sx;
   const f=4/(4-dz),q=.421*Math.min(w,h)*orientation.zoom*f;
   return [dx,dy,dz,w*.5+dx*q,h*.5-dy*q,f];
  });
  const colors=palettes[palette].slice(1).map(hex=>[1,3,5].map(j=>parseInt(hex.slice(j,j+2),16)));
  for(const [ia,ib,ic,m] of data.faces){
   const a=vertices[ia],b=vertices[ib],c=vertices[ic];
   const u=b[3]-a[3],v=b[4]-a[4],r=c[3]-a[3],s=c[4]-a[4],area=u*s-v*r;
   if(Math.abs(area)<.01)continue;
   const x0=Math.max(0,Math.floor(Math.min(a[3],b[3],c[3]))),x1=Math.min(w-1,Math.ceil(Math.max(a[3],b[3],c[3])));
   const y0=Math.max(0,Math.floor(Math.min(a[4],b[4],c[4]))),y1=Math.min(h-1,Math.ceil(Math.max(a[4],b[4],c[4])));
   if(x1<x0||y1<y0)continue;
   let [nx,ny,nz]=unit(cross(sub(b,a),sub(c,a)));
   if(area>0){nx=-nx;ny=-ny;nz=-nz}
   const side=Math.max(0,nx*.845+ny*.439+nz*.313);
   const main=Math.max(0,-nx*.54+ny*.681+nz*.485);
   const metal=m!==3;
   const gloss=Math.pow(Math.max(0,-nx*.338+ny*.397+nz*.852),metal?21:8);
   const light=.375+main*.85+side*.39-.11*Math.abs(ny)+.073*(a[1]+b[1]+c[1]);
   const spec=gloss*(metal?142:18)+(metal?46:10)*Math.pow(side,9);
   const rim=Math.pow(1-Math.min(1,Math.abs(nz)),3)*(metal?76:31);
   const shine=m===4?1.13:light;
   const [red,green,blue]=colors[m];
   const rr=red*shine+spec+rim*.59,gg=green*shine+spec+rim*.84,bb=blue*shine+spec+rim;
   const ab=b[5]-a[5],ac=c[5]-a[5],sx1=s/area,sx2=-v/area,sy1=-r/area,sy2=u/area;
   for(let j=y0;j<=y1;j++){
    const dy=j+.5-a[4],dx=x0+.5-a[3];
    let alpha=sx1*dx+sy1*dy,beta=sx2*dx+sy2*dy,p=j*w+x0;
    for(let i=x0;i<=x1;i++,alpha+=sx1,beta+=sx2,p++){
     if(alpha<-.00001||beta<-.00001||alpha+beta>1.00001)continue;
     const z=a[5]+ab*alpha+ac*beta;
     if(z<=depth[p])continue;
     depth[p]=z;
     const grain=interactive?0:((Math.imul(i+Math.imul(j,12967),74653)>>>5)&7)-3;
     const q=p*4;pixels[q]=rr+grain;pixels[q+1]=gg+grain;pixels[q+2]=bb+grain;pixels[q+3]=255;
    }
   }
  }
  ctx.putImageData(image,0,0);
 }
 function model(path){
  const id=Object.hasOwn(slots,slot(path))?slot(path):'mainhand';
  return '<section class="de localized-explicit" id="pc-page" data-shape="'+id+'">'+AtlasDesk.head('Все разделы','Формы экипировки','Условные 3D-примеры по слотам. Каждая форма создана для ATLAS. Внешность конкретных предметов в игре может отличаться.')+
   '<div class="wrap de-body"><div class="pc-top"><label>Слот<select id="pc-slot">'+list(slots,id)+'</select></label><a href="#compare">Сравнение героев ↗</a></div>'+
   '<div class="pc-atelier"><section class="pc-studio"><div class="pc-mask"><small>3D · Учебная форма</small><h2>'+names[id]+'</h2></div>'+
   '<canvas width="600" height="500" tabindex="0" aria-label="Объёмная модель · '+names[id]+'. Вращение стрелками, плюс и минус для масштаба, Home для сброса."></canvas>'+
   '<div class="pc-floor"></div><span class="pc-hint">Перетащи, чтобы повернуть</span></section>'+
   '<div class="pc-settings de-box"><h3>Осмотр</h3>'+
   '<label>Поворот <output data-pc-y></output><input type="range" min="-180" max="180" value="0" data-pc-rotate="y"></label>'+
   '<label>Наклон <output data-pc-x></output><input type="range" min="-85" max="85" value="0" data-pc-rotate="x"></label>'+
   '<label>Масштаб <output data-pc-zoom></output><input type="range" min="55" max="230" value="100" data-pc-rotate="zoom"></label>'+
   '<label>Материалы<select id="pc-palette">'+palettes.map((p,j)=>'<option value="'+j+'">'+p[0]+'</option>').join('')+'</select></label>'+
   '<div class="de-row"><button type="button" class="de-btn" id="pc-spin" aria-pressed="false">Автоповорот</button><button type="button" class="de-btn" id="pc-reset">Сбросить</button></div>'+
   '<small data-pc-tip>На телефоне можно менять масштаб двумя пальцами. С клавиатуры используй стрелки, + и −. Home возвращает исходный вид.</small>'+
   '<small>Силуэт, металл и камни показаны для примера. На параметры персонажа они не влияют.</small></div></div>'+
   '<nav class="pc-gallery" aria-label="Слоты экипировки">'+Object.keys(slots).map(k=>'<a class="de-btn" href="#model/'+k+'" '+(k===id?'aria-current="page"':'')+'>'+slots[k]+'</a>').join('')+'</nav></div></section>';
 }
 function bindModel(){
  const el=root,q=s=>el.querySelector(s),cnv=q('canvas'),ctx=cnv.getContext('2d',{alpha:true}),id=el.dataset.shape;
  const data=mesh(id),deg=pi/180,start={x:.145,y:id==='mainhand'?-.5:.47,zoom:1};
  const angle={...start},keys=new Map(),spin=q('#pc-spin'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,timer=0,auto=false,prior=0,palette=0,torn=false;
  const lock=()=>reduced.matches||document.documentElement.hasAttribute('data-as-static');
  const stop=()=>{auto=false;spin.setAttribute('aria-pressed','false');spin.textContent='Автоповорот'};
  function adjust(){
   angle.y=((angle.y+pi*3)%(pi*2))-pi;angle.x=clamp(angle.x,-85*deg,85*deg);angle.zoom=clamp(angle.zoom,.55,2.3);
   for(const axis of ['x','y','zoom']){
    const n=Math.round(axis==='zoom'?angle.zoom*100:angle[axis]/deg);
    q('[data-pc-'+axis+']').textContent=n+(axis==='zoom'?'%':'°');
    q('[data-pc-rotate='+axis+']').value=n;
   }
  }
  function draw(time){
   raf=0;
   if(!el.isConnected||torn)return;
   if(auto&&lock())stop();
   if(auto){angle.y+=Math.min(.065,(time-prior)*.001)*.65;prior=time}
   adjust();
   const moving=auto||keys.size>0;
   const size=cnv.getBoundingClientRect();
   const ratio=Math.min(moving?1.02:1.75,Math.max(1.48,devicePixelRatio||1),1080/Math.max(1,size.width));
   const width=Math.round(size.width*ratio),height=Math.round(size.height*ratio);
   if(cnv.width!==width||cnv.height!==height){cnv.width=width;cnv.height=height}
   renderMesh(ctx,data,angle,palette,moving);
   if(auto&&!document.hidden)raf=requestAnimationFrame(draw);
  }
  const queue=()=>{if(!raf&&!torn)raf=requestAnimationFrame(draw)};
  const reset=()=>{stop();Object.assign(angle,start);queue()};
  const pair=()=>{const [a,b]=Array.from(keys.values());return b?Math.hypot(a.x-b.x,a.y-b.y):0};
  cnv.onpointerdown=e=>{
   if(e.button!==0||keys.size>1)return;
   stop();cnv.setPointerCapture(e.pointerId);keys.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  cnv.onpointermove=e=>{
   if(!keys.has(e.pointerId))return;
   const p=keys.get(e.pointerId),d=pair();keys.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(d>0)angle.zoom=clamp(angle.zoom*pair()/d,.55,2.3);
   else{angle.y+=(e.clientX-p.x)*.012;angle.x+=(e.clientY-p.y)*.012}
   queue();
  };
  cnv.onpointerup=cnv.onpointercancel=cnv.onlostpointercapture=e=>{keys.delete(e.pointerId);queue()};
  cnv.onkeydown=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   const map={ArrowLeft:()=>angle.y-=.14,ArrowRight:()=>angle.y+=.14,ArrowDown:()=>angle.x+=.12,ArrowUp:()=>angle.x-=.12,'=':()=>angle.zoom+=.1,'+':()=>angle.zoom+=.1,'-':()=>angle.zoom-=.1,Home:reset};
   if(!Object.hasOwn(map,e.key))return;e.preventDefault();stop();map[e.key]();queue();
  };
  cnv.onwheel=e=>{if(document.activeElement!==cnv||e.ctrlKey||e.metaKey)return;e.preventDefault();angle.zoom*=e.deltaY<0?1.085:.922;queue()};
  q('#pc-palette').onchange=e=>{palette=Number(e.target.value)||0;queue()};
  q('#pc-slot').onchange=e=>{location.hash='model/'+e.target.value};
  for(const item of el.querySelectorAll('[data-pc-rotate]'))item.oninput=()=>{
   stop();angle[item.dataset.pcRotate]=item.dataset.pcRotate==='zoom'?Number(item.value)/100:Number(item.value)*deg;queue();
  };
  const limit=()=>{
   spin.disabled=lock();
   if(lock()){stop();spin.textContent='Автоповорот отключён'}else if(!auto)stop();
   queue();
  };
  const visible=()=>{if(document.hidden)stop();else queue()};
  const ro=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(queue,32)});ro.observe(cnv);
  spin.onclick=()=>{if(auto)stop();else if(!lock()){auto=true;prior=performance.now();spin.setAttribute('aria-pressed','true');spin.textContent='Остановить'}queue()};
  q('#pc-reset').onclick=reset;
  reduced.addEventListener('change',limit);document.addEventListener('visibilitychange',visible);
  cleanup=()=>{torn=true;clearTimeout(timer);cancelAnimationFrame(raf);ro.disconnect();document.removeEventListener('visibilitychange',visible);reduced.removeEventListener('change',limit)};
  limit();
 }
 function render(path,type){return type==='model'?model(path):comparison(path)}
 function mount(path,type){root=document.getElementById('pc-page');if(!root)return;if(type==='model')bindModel();else bindCompare()}
 function destroy(){
  ticket++;controller?.abort();controller=null;cleanup();cleanup=()=>{};root=null;
  if(!/^#(?:compare|model)(?:\/|$)/.test(location.hash))last=null;
 }
 return Object.freeze({render,mount,destroy});
})();
