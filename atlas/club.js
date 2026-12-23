window.atlasClub=async(key)=>{
const box=document.querySelector('#aw-club')
if(!box)return
const el=(tag,txt,parent=box)=>{const a=document.createElement(tag);a.textContent=txt;parent.append(a);return a}
const select=(title,opts,fn,parent=box)=>{const label=el('label',title,parent),s=el('select','',label);opts.forEach(o=>el('option',o,s));s.onchange=fn;return s}
function copy(txt,parent){const b=el('button','Скопировать',parent);b.className='btn secondary';b.onclick=async()=>{try{await navigator.clipboard.writeText(txt);b.textContent='Скопировано'}catch{const t=el('textarea',txt,parent);t.select()}}}
const back=()=>{el('a','Вернуться в блог Boosty ↗').href='https://boosty.to/atlaswow'}
let data,i
const api='https://monk-midnight-api.onrender.com/api/atlas/club/'
const store='aw-club-session',target='aw-club-level'
const path=x=>history.replaceState(null,'','#support/'+x)
const levels=['Путник','Искатель','Хранитель']
const link=(text,url)=>{const a=el('a',text);a.className='btn secondary';a.href=url;return a}
const logout=()=>{const btn=el('button','Выйти');btn.className='btn secondary';btn.onclick=()=>{const id=sessionStorage.getItem(store);sessionStorage.removeItem(store);call('logout',id).catch(()=>{});location.hash='#support'}}
async function call(op,id){
 const res=await fetch(api+op,{method:'POST',headers:{Authorization:'Bearer '+id},cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(60000)})
 if(!res.ok)throw res.status
 return res.json()
}
if(location.origin!=='https://atlaswow.ru'){box.replaceChildren();link('Открыть клуб на atlaswow.ru','https://atlaswow.ru/#support/club');return}
try{
 if(/^[a-f0-9]{48}$/.test(key)){
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('route:'+key))),n=>n.toString(16).padStart(2,'0')).join('')
  const level=["c0e8ab862584917eb4b485fcfe7974da7abe269486e93da11be77295f621a712","c20fe021391bb3457831bd6cd5d9669aecfb07787e5bec6bc8967b620c6cc952","2d752728afb2a957909a0a73b97cefb952c7ab309f312af8d8e5c8430850bca6"].indexOf(digest)+1
  key=level?String(level):'club';path(key)
 }
 if(key==='login'){
  const ticket=location.hash.split('/')[2]
  key=sessionStorage.getItem(target)||'club';path(key)
  if(!/^[\w-]{43}$/.test(ticket||''))throw 401
  sessionStorage.setItem(store,(await call('exchange',ticket)).session)
 }
 if(key==='denied'){path('club');throw 401}
 sessionStorage.setItem(target,key)
 const id=sessionStorage.getItem(store)
 if(!id)throw 401
 const op=/^[123]$/.test(key)?key:'status'
 const result=await call(op,id)
 box.replaceChildren()
 el('small','КЛУБ ATLASWOW · '+levels[result.tier-1])
 el('p','Роль подтверждена через Discord. При открытии каждого материала проверяем её заново.')
 ;['Голосование','Перед ключом','План боя'].slice(0,result.tier).forEach((label,j)=>link(label,'#support/'+(j+1)))
 logout()
 if(op==='status')return
 i=Number(op)-1;data=result.data
}catch(err){
 box.replaceChildren()
 el('h1','Клуб ATLASWOW')
 if(err===401||err===403){
  if(err===401)sessionStorage.removeItem(store)
  el('p',err===403?'Нужная роль не найдена. Проверь подписку, привязку Discord и участие в сервере ATLASWOW.':'Подключи Discord в настройках Boosty и вступи на сервер ATLASWOW через свой уровень подписки. Затем войди с тем же аккаунтом.')
  el('p','Запрашиваем сведения об участии в сервере ATLASWOW для проверки роли. Сессия действует до 30 минут в этой вкладке.')
  link('Настройки Boosty','https://boosty.to/app/settings/external-apps')
  link('Войти через Discord',api+'login').referrerPolicy='no-referrer'
  if(err===403){link('Мои материалы','#support/club');logout()}
 }else{el('p','Проверка временно недоступна. Попробуй обновить страницу через минуту.');link('К подпискам','#support')}
 return
}
el('small',['ПУТНИК · ГОЛОСОВАНИЕ','ИСКАТЕЛЬ · ПРАКТИКА','ХРАНИТЕЛЬ · РАННИЙ ДОСТУП'][i])
el('h1',['Что разобрать дальше?','Перед ключом','План боя'][i])
if(i===0){
el('p','Выбери тему и вставь голос в комментарий под закрытой записью «Что разобрать дальше?» на Boosty. Копирование само по себе голос не отправляет. Учитывается последний выбор каждого участника.')
for(let j=0;j<6;j+=2){const a=el('section','');el('h3',data[j],a);el('p',data[j+1],a);copy((j/2+1)+'. '+data[j],a)}
}else if(i===1){
const map=select('Подземелье',data.maps.map(x=>x.name),draw),spec=select('Специализация',window.SPECS.map(x=>x.className+' · '+x.name),draw),area=el('div','')
function draw(){
area.replaceChildren()
const s=window.SPECS[spec.selectedIndex],m=data.maps[map.selectedIndex],r=s.role==='tank'?0:s.role==='heal'?1:2,k=s.cls+'/'+s.id
el('h2',m.name,area);el('p',m.role[r],area)
const list=el('ol','',area)
for(const [mob,msg] of m.lines){const li=el('li','',list);el('strong',mob+' ',li);li.append(msg)}
el('a','Тактика Method ↗',area).href=m.source
el('h2',s.name+' · рейд и М+',area);el('p',s.advanced,area)
for(const [idx,mode] of ['raid','keys'].entries()){
const b=window.AtlasLoadouts[k]?.[mode],a=el('section','',area)
el('h3',(idx?'Ключи':'Рейд')+' · '+(b?.title||''),a)
el('p',data.notes[['tank','heal','dps'][r]][idx],a)
if(b?.code){el('small',b.source+' · '+b.version,a);copy(b.code,a)}
el('a','Приоритеты и ротация →',a).href='#spec/'+k+'/'+mode+'/'+(idx?'pack':'single')+'/fight'
}}
draw()
}else{
el('p','Проверь, успеет ли способность восстановиться. Введи время событий в секундах от начала боя. Одинаковое название означает одну способность с одним зарядом. Ускорение восстановления не учитывается.')
const people=window.AtlasArmory?.list?.()||[],hero=select('Герой',['Без персонажа',...people.map(({q})=>[q.name,q.realm,q.region].join(' · '))],draw),role=select('Роль',data.map(x=>x[0]),draw),area=el('div','')
function draw(){
area.replaceChildren()
const id='atlas.club.plan.'+role.selectedIndex+'.'+JSON.stringify(people[hero.selectedIndex-1]?.q||null)
let rows
try{rows=JSON.parse(localStorage.getItem(id))}catch{}
rows??=data[role.selectedIndex].slice(1).map((t,j)=>[t,j*20,role.selectedIndex===2?'Прерывание':'Защита',30])
const inputs=rows.map(row=>{const a=el('section','',area);return row.map((v,j)=>{const l=el('label',['Событие','Секунда боя','Способность','Восстановление, с'][j],a),inp=el('input','',l);inp.type=j%2?'number':'text';inp.min=0;inp.value=v;return inp})})
const out=el('div','',area);out.setAttribute('aria-live','polite')
function update(){
out.replaceChildren()
const ready=new Map(),lines=[],plan=inputs.map(row=>row.map(x=>x.value.trim()))
for(const [event,time,name,cd] of [...plan].sort((a,b)=>a[1]-b[1])){
if(!event||!name||!time||!cd||![time,cd].every(x=>Number.isFinite(+x)&&+x>=0)){el('p','Заполни все поля и проверь время.',out);return}
const k=name.toLowerCase(),diff=(ready.get(k)||0)-time
if(diff<=0)ready.set(k,+time + +cd)
const line=time+' с · '+event+' — '+name+' · '+(diff>0?'не хватает '+Math.ceil(diff)+' с':'готово')
el('p',line,out).style.color=diff>0?'#ffab98':'#90e3c2';lines.push(line)}
try{localStorage.setItem(id,JSON.stringify(plan));el('small','Сохранено в этом браузере',out)}catch{el('small','Сохранение недоступно',out)}
copy(lines.join('\n'),out)}
area.oninput=update;update()}
draw();el('p','Что улучшить? Оставь пример ситуации в комментариях к тесту на Boosty.')
}
back()
}
