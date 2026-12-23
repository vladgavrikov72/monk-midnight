window.atlasClub=async(key)=>{
const box=document.querySelector('#aw-club')
if(!box)return
const el=(tag,txt,parent=box)=>{const a=document.createElement(tag);a.textContent=txt;parent.append(a);return a}
const select=(title,opts,fn,parent=box)=>{const label=el('label',title,parent),s=el('select','',label);opts.forEach(o=>el('option',o,s));s.onchange=fn;return s}
function copy(txt,parent){const b=el('button','Скопировать',parent);b.className='btn secondary';b.onclick=async()=>{try{await navigator.clipboard.writeText(txt);b.textContent='Скопировано'}catch{const t=el('textarea',txt,parent);t.select()}}}
const back=()=>{el('a','Вернуться в блог Boosty ↗').href='https://boosty.to/atlaswow'}
let data,i
if(/^[a-f0-9]{48}$/.test(key))try{
const aes=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)),'AES-GCM',false,['decrypt'])
for(i=0;i<3;i++){const buf=Uint8Array.from(atob(window.clubData[i]),c=>c.charCodeAt(0))
try{data=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},aes,buf.slice(12))));break}catch{}}
}catch{}
box.replaceChildren()
if(!data){el('p','Ссылка неполная или устарела. Открой запись на Boosty в обычном браузере через HTTPS.');back();return}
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
