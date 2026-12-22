/* Atlas · local group, second display, class quiz, layout planner and collection */
window.AtlasStudio=(()=>{
'use strict';
const h=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=s=>s.cls+'/'+s.id,by=k=>SPECS.find(s=>key(s)===k),title=s=>s.className+' · '+s.name;
const role=s=>s.role==='tank'||s.role==='heal'?s.role:'dps',roles={tank:'Танк',heal:'Лекарь',dps:'Боец'};
const names={team:['Состав группы','Подбери пятёрку для М+ и проверь, кто закроет опасные механики.'],quiz:['Какой класс выбрать','Шесть вопросов о твоём стиле игры. В конце увидишь три специализации и причины выбора.'],screen:['Второй экран','Короткая памятка по билду и боссу. Этап боя можно переключать стрелками.'],studio:['Интерфейс и макросы','Расставь панели, собери набор аддонов и подготовь макросы для своей специализации.'],collection:['Коллекции','Запланируй поездки за маунтами и обликами. Отметки хранятся на этом устройстве.']};
const link=(url,caption)=>'<a target="_blank" rel="noopener noreferrer" href="'+h(url)+'">'+h(caption)+' ↗</a>';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const get=(k,f)=>read('atlas.studio.1.'+k,f);
const set=(k,v)=>{try{localStorage.setItem('atlas.studio.1.'+k,JSON.stringify(v));return true}catch{return false}};
const button=(k,label,cls='de-btn',extra='')=>'<button type="button" class="'+cls+'" data-su-act="'+h(k)+'" '+extra+'>'+h(label)+'</button>';
const tabs=(name,opts,value)=>'<div class="de-seg su-tabs">'+Object.entries(opts).map(([v,s])=>button(name+':'+v,s,'','aria-pressed="'+(value===v)+'"')).join('')+'</div>';
const sel=(n,label,opts,v)=>'<label>'+h(label)+'<select data-su-field="'+n+'">'+opts.map(([k,a])=>'<option value="'+h(k)+'" '+(String(k)===String(v)?'selected':'')+'>'+h(a)+'</option>').join('')+'</select></label>';
const heading=(label,more='')=>'<div class="su-head"><h2>'+h(label)+'</h2>'+more+'</div>';
const note=s=>'<p class="de-note">'+h(s)+'</p>';
const icon=s=>{const slug=window.SPEC_ICON_SLUGS?.[key(s)];return slug?'<img class="su-icon" width="42" height="42" alt="" src="assets/spec-icons/'+h(slug)+'.jpg">':''};
const memory=new Map();
let ac,state,data;
const root=()=>document.getElementById('atlas-studio');
const slot=()=>root()?.querySelector('[data-su-content]');
const put=s=>{const r=root()?.querySelector('[data-su-status]');if(r)r.textContent=s};
const copy=async(t,b)=>{
 try{await navigator.clipboard.writeText(t);if(b?.isConnected){b.textContent='Скопировано';setTimeout(()=>{if(b.isConnected)b.textContent=b.dataset.initial||'Скопировано'},2200)}}
 catch{const a=document.createElement('textarea');a.readOnly=true;a.setAttribute('aria-label','Текст для копирования');a.value=t;b.after(a);a.select()}
};
const profile=(ctx,t)=>'<div class="su-switch">'+sel('hero','Специализация',SPECS.map(s=>[key(s),title(s)]),ctx.k)+(t?tabs('mode',{keys:'Ключи М+',raid:'Рейд'},ctx.m):'')+'</div>';
const guide=(s,t='fight',m='keys',scene='')=>'#spec/'+key(s)+'/'+m+'/'+(scene||(m==='keys'?'pack':'single'))+'/'+t+'/begin';
const getBoss=i=>window.ATLAS_ENCOUNTER_EXTRA?.[i];
const bossName=i=>{const b=getBoss(i);return b?.bossRu||window.ATLAS_LOCAL?.enc?.find(r=>r[0].replaceAll('’',"'")===b?.boss?.replaceAll('’',"'"))?.[1]||b?.boss||'Босс '+(i+1)};
const bossArea=i=>i<8?'Отравленная бездна':i===8?'Освобождение Кит’икса':window.encounterKeys?.find(a=>data.groups[a[2]]?.includes(i))?.[0]||'Подземелье';
const jobs=['tank','heal','dps','dps','dps'];
const effects={lust:'Ускорение группы',rez:'Воскрешение в бою',kick:'Прерывание',magic:'Магия на союзнике',curse:'Проклятие',poison:'Яд',disease:'Болезнь',bleed:'Кровотечение',purge:'Магия на враге',rage:'Исступление врага'};
const buffs={warrior:'Боевой крик',mage:'Чародейский интеллект',priest:'Слово силы: Стойкость',druid:'Знак дикой природы',monk:'Таинственное прикосновение','demon-hunter':'Печать хаоса',hunter:'Метка охотника',shaman:'Небесная ярость'};
function teamSeed(ctx,path){
 const importIds=/^\d{1,4}(-\d{1,4}){4}$/.test(path)?path.split('-').map(x=>SPECS.find(s=>AtlasLoadouts[key(s)]?.keys.specID===+x)).map(x=>x?key(x):''):null;
 const chosen=importIds||get('party',null),result=jobs.map((j,i)=>{const s=by(chosen?.[i]);return s&&role(s)===j?key(s):''});
 if(!chosen)result[jobs.indexOf(role(ctx.s))]=ctx.k;
 return result;
}
const teamURL=()=>location.href.split('#')[0]+'#team/'+state.team.map(x=>AtlasLoadouts[x]?.keys.specID||0).join('-');
const covered=(arr,kind)=>arr.map((k,i)=>[i,data.tools[k]?.[kind]]).filter(x=>x[1]);
function teamPanel(){
 const team=state.team,done=team.filter(Boolean).length;
 const pack=team.map((k,i)=>{const s=by(k);return '<div class="su-member">'+(s?icon(s):'<span class="su-icon">'+(i+1)+'</span>')+sel('slot-'+i,roles[jobs[i]]+(i>=2?' '+(i-1):''),[['','Свободно'],...SPECS.filter(s=>role(s)===jobs[i]).map(s=>[key(s),title(s)])],k)+(s?'<a href="'+guide(s,'talent')+'">Билд →</a>':'')+'</div>'}).join('');
 const gaps=Object.keys(effects).filter(t=>!covered(team,t).length);
 const missing=[gaps.includes('lust')?'ускорение группы':'',gaps.includes('rez')?'воскрешение в бою':''].filter(Boolean);
 const offBuild=team.filter(Boolean).flatMap(k=>k==='monk/mistweaver'?['Ткач туманов может снимать яд и болезнь с талантом «Улучшенная детоксикация».']:['priest/holy','priest/discipline'].includes(k)?['У лекаря-жреца «Улучшенное очищение» добавляет снятие болезней.']:k==='mage/arcane'?['Магу «Тайной магии» доступен талант «Снятие проклятия».']:k==='hunter/marksmanship'?['Для снятия исступления охотнику «Стрельбы» нужен талант «Усмиряющий выстрел».']:[]);
 const next=team.findIndex(k=>!k),hint=next<0?'':SPECS.filter(s=>role(s)===jobs[next]).map(s=>{
 const t=data.tools[key(s)],gain=gaps.filter(k=>t[k]);
 return {s,gain,score:gain.reduce((p,k)=>p+(['lust','rez','kick'].includes(k)?4:1),0)+(team.some(k=>by(k)?.cls===s.cls)?0:.5)}
 }).sort((a,b)=>b.score-a.score).slice(0,3).map(({s,gain})=>'<div>'+button('pick:'+next+':'+key(s),title(s))+'<small>'+h(gain.map(k=>effects[k]).join(' · ')||'Заполнит место')+'</small></div>').join('');
 const cards=Object.entries(effects).map(([k,n])=>{
 const hit=covered(team,k);
 return '<article class="su-effect '+(hit.length?'su-pass':'')+'"><b>'+(hit.length?'✓ ':'— ')+n+'</b>'+hit.map(([i,spell])=>'<small>'+(i+1)+' · '+h(by(team[i]).name)+' · '+h(spell)+'</small>').join('')+(!hit.length?'<small>'+Array.from(new Set(SPECS.filter(s=>data.tools[key(s)]?.[k]).map(s=>s.className))).slice(0,4).join(' · ')+'</small>':'')+'</article>';
 }).join('');
 const buffsShown=Array.from(new Set(team.filter(Boolean).map(k=>buffs[by(k).cls]).filter(Boolean)));
 return '<section class="de-cols"><article class="de-box">'+heading('Пятёрка · '+done+'/5',button('clear','Очистить'))+pack+'<div class="de-row">'+button('share','Скопировать ссылку','de-main')+button('saveParty','Сохранить группу')+'</div>'+note('Изменения выбора запоминаются автоматически. В ссылке только специализации по порядку.')+'</article><section>'+heading('Что умеет группа','<span>'+String(10-gaps.length)+' из 10</span>')+
 '<p>'+(done===5?'Все роли заняты. ':'Свободных мест — '+(5-done)+'. ')+(missing.length?'Проверь, кто обеспечит '+missing.join(' и ')+'. ':'Ускорение и воскрешение в бою есть. ')+'Могут прервать заклинание — '+covered(team,'kick').length+'.</p><div class="su-effects">'+cards+'</div>'+(buffsShown.length?'<p><b>Классовые эффекты</b> · '+h(buffsShown.join(' · '))+'</p>':'')+(offBuild.length?'<details><summary>Что можно добавить талантами</summary>'+[...new Set(offBuild)].map(note).join('')+'</details>':'')+note('Учтены основные М+ билды Атласа. Знак «—» означает, что в списке нет подтверждённого источника. Уточни таланты, питомцев и доступность у участников. Разные снятия могут использовать одно общее восстановление.')+'</section></section>'+
 (hint?heading('На свободное место · '+roles[jobs[next]])+'<div class="su-cards">'+hint+'</div>'+note('Выбор по недостающим эффектам. Ускорение, воскрешение в бою и первое прерывание получают больший вес.'):'')+
 heading('Перед стартом')+'<div class="de-box"><b>Порядок прерываний</b><p>'+h(covered(team,'kick').map(([i,n])=>(i+1)+'. '+by(team[i]).name+' · '+n).join(' → ')||'Прерывания пока не выбраны.')+'</p><div class="de-row">'+button('copyParty','Копировать план')+'<a href="#meta/keys">Рейтинг М+ →</a><a href="#screen">Второй экран →</a></div></div>';
}
const quiz=[
 ['Чем хочешь заниматься?',[['tank','Вести группу и держать удар'],['heal','Спасать союзников'],['melee','Бить в ближнем бою'],['ranged','Атаковать издалека'],['support','Усиливать группу и наносить урон'],['all','Пока не решил']]],
 ['Какой ритм тебе ближе?',[['quick','Часто нажимать и двигаться'],['plan','Продумывать следующие несколько действий'],['steady','Держать ровный темп']]],
 ['Как хочется вести бой?',[['pet','С питомцем или призванными существами'],['magic','Использовать заклинания'],['weapon','Полагаться на оружие']]],
 ['Что нравится в сложном бою?',[['save','Выручать группу'],['burst','Поймать момент для мощной серии'],['move','Быстро менять позицию']]],
 ['Хочется менять роли?',[['flex','Да, важна гибкость класса'],['focus','Предпочитаю одну роль']]],
 ['С чего начать?',[['easy','С понятной базовой механики'],['deep','Хочу освоить сложные взаимодействия']]]
];
const traits={
 warrior:'weapon burst steady',paladin:'weapon save steady',hunter:'weapon move steady',rogue:'weapon move quick deep',priest:'magic plan save',shaman:'magic save',mage:'magic burst',warlock:'magic pet plan','demon-hunter':'move quick burst',druid:'move save',monk:'quick move weapon','death-knight':'weapon plan',evoker:'magic move save'
};
const tags=['steady','quick easy','save','plan deep','save','easy burst','pet easy','burst','pet quick','plan','quick','burst','deep','steady easy','deep','plan','weapon quick','steady','plan deep','quick','steady easy','steady','pet','burst','plan deep','magic','burst','magic plan','weapon quick deep','weapon steady easy','magic plan deep','save deep','burst','pet','weapon easy','weapon save','magic','burst easy','plan deep','plan deep'];
function quizPanel(){
 const answers=state.answers,n=answers.length;
 if(n<quiz.length){
 const [q,a]=quiz[n];return '<article class="de-box su-quiz"><div class="su-head"><b>Вопрос '+(n+1)+' из 6</b><span>'+n+' / 6</span></div><progress max="6" value="'+n+'"></progress><h2>'+q+'</h2><div class="su-choices">'+a.map(([v,t])=>button('answer:'+v,t)).join('')+'</div>'+(n?button('back','← Назад',''):'')+'</article>';
 }
 let results=SPECS.map((s,i)=>{
  const attrs=new Set((traits[s.cls]+' '+tags[i]).split(' '));
  attrs.add(new Set(SPECS.filter(x=>x.cls===s.cls).map(role)).size>1?'flex':'focus');
  const fit=answers.slice(1).map((a,j)=>attrs.has(a)?quiz[j+1][1].find(([k])=>k===a)?.[1]:'').filter(Boolean);
  return {s,fit,score:fit.length+(s.role===answers[0]?10:0)};
 }).filter(x=>answers[0]==='all'||x.s.role===answers[0]||answers[0]==='support'&&['heal','ranged'].includes(x.s.role)).sort((a,b)=>b.score-a.score);
 return heading('Три варианта для старта',button('restart','Пройти заново'))+'<div class="su-cards">'+results.slice(0,3).map(({s,fit},i)=>'<article class="de-box">'+icon(s)+'<small>'+(i===0?'Первый выбор':answers[0]==='support'?'Смежная роль':'Альтернатива')+'</small><h3>'+title(s)+'</h3><p>'+h(s.begin)+'</p><b>Совпадения</b><ul><li>'+h(roles[role(s)])+'</li>'+fit.map(x=>'<li>'+h(x)+'</li>').join('')+'</ul><div class="de-row"><a href="'+guide(s)+'">Гайд →</a><a href="'+guide(s,'train')+'">Попробовать</a>'+button('adopt:'+key(s),'Выбрать героя')+'</div></article>').join('')+'</div>'+note('Главный критерий — выбранная роль. Затем учитывается число совпадений по ответам. Учитывается стиль игры. Текущую силу класса можно сравнить в разделе рейтингов.')+button('back','Изменить последний ответ');
}
const compact=n=>String(n||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
const scenarios={single:'Одна цель',two:'Две цели',three:'Три цели',pack:'Пачка',focus:'Приоритетная цель',wave:'Волна врагов',move:'Движение',danger:'Опасный момент'};
function rotation(st){
 const {d,ctx:{m},scene}=st,ref=d.guide[m],all=Object.values(d.book),map=new Map(),v=st.builds[st.build],patch=d.changes?.[m]?.[scene]||{};
 let picked;
 try{picked=new Set([...AtlasTree.fullBuild(d,v.code).all.values()].map(x=>x.id))}catch{picked=new Set(all.filter(x=>x.modes?.includes(m)).map(x=>x.id))}
 const available=a=>!a.node||picked.has(a.id),score=a=>100*available(a)+20*!a.passive+8*!!a.featured+4*!!a.modes?.includes(m)+2*picked.has(a.id);
 for(const a of all.slice().sort((x,y)=>score(x)-score(y)))map.set(compact(a.name),a);
 for(const [name,id]of Object.entries(d.aliases||{}))if(d.book[id]&&available(d.book[id]))map.set(name,d.book[id]);
 const valid=n=>{const a=map.get(compact(n));return !a||available(a)&&!a.passive};
 let rules=[];
 for(let i=0;i<=ref.rules.length;i++){
  for(const [pos,...line]of patch.add||[])if(pos===i&&valid(line[1]))rules.push(line);
  if(ref.rules[i]&&!patch.skip?.includes(i)&&valid(ref.rules[i][1]))rules.push(ref.rules[i]);
 }
 if(!rules.length)rules=ref.rules.filter(t=>valid(t[1]));
 const open=ref.open.filter(valid),procs=d.guide.procs.filter(t=>(!t[4]||t[4]===m)&&valid(t[2]));
 return {open,rules,procs,spells:all.filter(a=>available(a)&&!a.passive&&a.name).sort((a,b)=>a.name.localeCompare(b.name,'ru'))};
}
function screen(){
 const st=state,{d,ctx,scene,boss,build}=st,m=ctx.m,keys=m==='keys',g=d.guide,v=st.builds[build],r=rotation(st);
 const waves=data.waves[boss],which=st.step%waves.length,[idx,trigger]=waves[which],spell=getBoss(boss).spells[idx];
 const saved=read('atlas.s2.plan.1.'+ctx.k+'.'+m+'.'+boss+'.'+role(ctx.s),{})?.[which];
 const suffix=st.build?' · вариант':' · основа';
 const bossList=data.waves.map((x,i)=>[i,bossArea(i)+' · '+bossName(i)]).filter(([i])=>keys?i>8:i<=8);
 const procs=r.procs.slice(0,4).map(([name,n,a,c])=>'<p><b>'+h(name)+' → '+h(a)+'</b><small>'+h(c||n)+'</small></p>').join('');
 const rows=r.rules.map(([cond,a,desc])=>'<li><b>'+h(a)+'</b><small>'+h(cond)+'</small>'+(desc?'<span class="su-why">'+h(desc)+'</span>':'')+'</li>').join('');
 const brief='<div class="de-box su-alert"><small>'+h(bossArea(boss))+' · '+(which+1)+' / '+waves.length+'</small><h2>'+h(bossName(boss))+'</h2><p>'+h(trigger)+'</p><strong>'+h(spell.name)+'</strong><p>'+h(spell.desc)+'</p>'+(saved?.name||saved?.note?'<p class="su-own">Моё назначение · '+h([saved.name,saved.note].filter(Boolean).join(' · '))+'</p>':'')+
 '<div class="de-row">'+button('prev','← Назад')+button('next','Дальше →','de-main')+'</div><small>Стрелки ← → переключают этап. Бой не отслеживается автоматически.</small></div>';
 return '<section class="su-board '+(st.compact?'su-compact':'')+' '+(st.full?'su-full':'')+'"><div class="su-toolbar"><b>'+h(title(ctx.s))+' · '+(keys?'М+':'Рейд')+'</b><div class="de-row">'+button('compact',st.compact?'Подробно':'Компактно')+button('full',st.full?'Вернуться · Esc':'На весь экран','de-main')+'</div></div>'+
 '<div class="su-setup">'+profile(ctx,true)+'<div class="su-switch">'+sel('build','Билд',st.builds.map((b,i)=>[i,(i?'':'Основной · ')+b.title]),build)+sel('scene','Ситуация',Object.entries(scenarios),scene)+sel('boss','Босс',bossList,boss)+'</div><div class="de-row"><a href="'+guide(ctx.s,'talent',m,scene)+'">Таланты</a><a href="'+guide(ctx.s,'train',m,scene)+'">Отработка</a><a href="#logs">Журнал боёв</a>'+button('buildcode','Код билда')+link('#screen/'+ctx.k,'Открыть в другой вкладке')+'</div></div>'+
 '<div class="su-battle"><article class="de-box"><small>'+h(v.title+suffix)+'</small><h2>'+h(scenarios[scene])+'</h2><p>'+h(g.cases[scene])+'</p><b>Старт боя</b><p>'+h(r.open.join(' → ')||v.note||g[m].plan)+'</p><h3>Приоритеты</h3><ol>'+rows+'</ol></article><aside>'+brief+'<article class="de-box"><h3>Что отслеживать</h3><p>'+h(v.note||g.watch)+'</p>'+procs+'<p class="su-why">'+h(g.resource)+'</p></article></aside></div></section>';
}
const blocks=['Персонаж','Цель','Группа','Действия','Чат','Таймеры','Мини-карта'];
const defaults=[[20,52],[80,52],[12,26],[50,88],[14,86],[78,27],[89,10]];
const presets={
 base:['Универсальный',defaults,['bartender4','bigwigs','littlewigs']],
 heal:['Лекарь',[[22,43],[74,43],[49,67],[50,90],[14,86],[79,21],[89,10]],['danders-frames','bigwigs','littlewigs']],
 keys:['Ключи М+',[[31,65],[68,65],[12,28],[50,88],[14,86],[63,24],[89,10]],['mythic-dungeon-tools','plater-nameplates','deadly-boss-mods','deadly-boss-mods-dbm-dungeons']],
 raid:['Рейд',[[30,63],[68,63],[13,38],[50,90],[14,86],[46,27],[89,10]],['method-raid-tools','bigwigs','details']]
};
const macroModes={direct:'По текущей цели',mouse:'По союзнику под курсором',focus:'По враждебному фокусу',enemy:'По врагу под курсором',ground:'На землю под курсором',self:'На себя'};
function macro(){
 const {macroKind:k,spell:n}=state;
 const condition={direct:'',mouse:'[@mouseover,help,nodead][] ',focus:'[@focus,harm,nodead][] ',enemy:'[@mouseover,harm,nodead][] ',ground:'[@cursor] ',self:'[@player] '}[k];
 return '#showtooltip '+n+'\n/cast '+condition+n;
}
const currentAddons=()=>{const v=read('atlas.addons.v1',[]);return Array.isArray(v)?v.filter(k=>Object.hasOwn(data.addons,k)):[]};
function planner(){
 const st=state,[x,y]=st.positions[st.block],preview=blocks.map((n,i)=>'<button type="button" class="su-block su-b'+i+'" data-su-block="'+i+'" style="left:'+st.positions[i][0]+'%;top:'+st.positions[i][1]+'%" aria-pressed="'+(st.block===i)+'">'+n+'</button>').join('');
 const checklist=Object.entries(data.addons).map(([k,[t,ic]])=>'<label class="de-check"><input type="checkbox" data-su-addon="'+h(k)+'" '+(st.addons.includes(k)?'checked':'')+'><img src="assets/addons/'+h(ic)+'" width="28" height="28" alt="">'+h(t)+'</label>').join('');
 const code=macro(),examples=Object.entries(presets).map(([k,[n]])=>button('preset:'+k,n)).join('');
 return profile(st.ctx,true)+heading('Макет игрового экрана')+'<div class="de-row">'+examples+'</div>'+note('Перетащи панели или выбери элемент и задай координаты. Макет служит ориентиром для режима редактирования WoW. Файл Атласа открывается в этой мастерской.')+
 '<div class="su-map">'+preview+'</div><div class="su-switch">'+sel('block','Панель',blocks.map((z,i)=>[i,z]),st.block)+[['x','По горизонтали',x],['y','По вертикали',y]].map(([k,label,n])=>'<label>'+label+' · <output data-su-out="'+k+'">'+n+'%</output><input type="range" min="'+(k==='x'?10:8)+'" max="'+(k==='x'?90:92)+'" value="'+n+'" data-su-axis="'+k+'"></label>').join('')+'</div>'+
 '<div class="de-grid"><article class="de-box"><h2>Генератор макросов</h2><p><a href="'+st.ctx.guide('macros')+'">Готовые макросы · '+h(st.ctx.s.name)+' →</a></p>'+sel('spell','Способность в выбранном билде',st.spells.map(n=>[n,n]),st.spell)+sel('macro','Условие',Object.entries(macroModes),st.macroKind)+'<textarea aria-label="Готовый макрос" rows="4" readonly>'+h(code)+'</textarea><div class="de-row">'+button('macro','Копировать макрос','de-main')+'<small>'+code.length+' / 255</small></div><p>'+h({mouse:'При отсутствии дружественной цели под курсором сработает обычный выбор цели.',focus:'При отсутствии живого врага в фокусе сработает обычный выбор цели. Подходит для прерывания.',enemy:'При отсутствии противника под курсором сработает обычный выбор цели.',ground:'Выбери способность с кругом наведения на землю. Она сразу сработает в точке курсора.',self:'Выбери заклинание, которое можно применить на себя.',direct:'Используются стандартные правила выбора цели.'}[st.macroKind])+'</p>'+note('Открой /macro в игре, создай новый макрос и вставь текст. Проверь тип цели на манекене или союзнике. Команда не выбирает ротацию автоматически.')+link('https://warcraft.wiki.gg/wiki/Macro_conditionals','Условия макросов')+'</article>'+
 '<article class="de-box"><h2>Библиотека профилей</h2><label>Название<input data-su-title type="text" maxlength="50" value="'+h(st.label)+'"></label><div class="de-row">'+button('save','Сохранить','de-main')+button('export','Скачать JSON')+'</div><label>Загрузить профиль Атласа<input type="file" accept=".json,application/json" data-su-upload></label>'+st.saved.map((p,i)=>'<div class="su-profile"><b>'+h(p.label)+'</b><small>'+h(title(by(p.k)))+' · '+(p.m==='raid'?'Рейд':'М+')+'</small><div class="de-row">'+button('load:'+i,'Открыть')+button('delete:'+i,'Удалить','')+'</div></div>').join('')+note('Сохраняются специализация, режим, макет, набор аддонов и настройки макроса. Можно хранить до 24 версий. Более ранние профили сохрани в файл.')+'</article></div>'+
 heading('Набор аддонов','<a href="#addons">Каталог и загрузка →</a>')+'<div class="de-box"><div class="de-row">'+button('sync','Добавить в «Мой набор»','de-main')+button('take','Взять из каталога')+'</div><p data-su-sync role="status">'+st.addons.length+' выбрано · Проверь, что разные аддоны не дублируют один и тот же элемент.</p><div class="su-addons">'+checklist+'</div></div>';
}
const layoutValid=p=>p&&p.v===1&&typeof p.label==='string'&&p.label.length<=50&&by(p.k)&&['keys','raid'].includes(p.m)&&Array.isArray(p.positions)&&p.positions.length===blocks.length&&p.positions.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100))&&Object.hasOwn(macroModes,p.kind)&&typeof p.spell==='string'&&p.spell.length<=120&&Array.isArray(p.addons)&&p.addons.every(k=>Object.hasOwn(data.addons,k));
const asProfile=()=>({v:1,label:state.label.trim()||title(state.ctx.s),k:state.ctx.k,m:state.ctx.m,positions:structuredClone(state.positions),addons:state.addons.slice(),kind:state.macroKind,spell:state.spell});
function updateLayout(i,x,y){
 const st=state;
 st.block=i;st.positions[i]=[Math.min(90,Math.max(10,Math.round(x))),Math.min(92,Math.max(8,Math.round(y)))];
 const r=root();r.querySelector('[data-su-field=block]').value=i;
 for(const b of r.querySelectorAll('[data-su-block]')){
  const j=Number(b.dataset.suBlock);
  b.style.left=st.positions[j][0]+'%';b.style.top=st.positions[j][1]+'%';b.setAttribute('aria-pressed',j===i);
 }
 for(const [n,k] of ['x','y'].entries()){const v=st.positions[i][n];r.querySelector('[data-su-axis='+k+']').value=v;r.querySelector('[data-su-out='+k+']').textContent=v+'%'}
}
function syncAddons(){
 const joined=new Set([...currentAddons(),...state.addons]),warn=[];
 for(const [child,dep]of Object.entries({'deadly-boss-mods-dbm-dungeons':'deadly-boss-mods','dbm-pvp':'deadly-boss-mods',littlewigs:'bigwigs',baganator:'syndicator'}))if(joined.has(child))joined.add(dep);
 for(const [a,b]of [['deadly-boss-mods','bigwigs'],['baganator','bagnon'],['plater-nameplates','platynator'],['clique','danders-frames']])if(joined.has(a)&&joined.has(b))warn.push(data.addons[a][0]+' и '+data.addons[b][0]);
 const status=root().querySelector('[data-su-sync]');
 try{localStorage.setItem('atlas.addons.v1',JSON.stringify([...joined]));status.textContent='В наборе каталога — '+joined.size+'. '+(warn.length?'Проверь дублирование функций. '+warn.join(' · '):'Ссылки на файлы есть в каталоге.')}catch{status.textContent='Браузер заблокировал сохранение.'}
}
const mounts=[
 [1261322,'Багровый крылобег из Луносвета','Midnight','Леса Вечной Песни. Достигни 17-го уровня известности у двора Луносвета и обратись к Caeris Fairdawn.','mounts/crimsonsilvermoonhawkstrider.php'],
 [1261323,'Лазурный крылобег','Midnight','Обходи редких противников в Лесах Вечной Песни. Маунт может выпасть с разных редких существ.','mount.php?mountid=2098'],
 [1243593,'Свирепая мракорысь','Midnight','Харандар. Подними известность у хара’ти до 16 и проверь ассортимент Naynar.','mounts/fiercegrimlynx.php'],
 [72286,'Непобедимый','Рейд','Цитадель Ледяной Короны. Победи Короля-лича на героической сложности для 25 игроков.','mounts/invincible.php'],
 [40192,'Пепел Ал’ара','Рейд','Око в Крепости Бурь. Последняя цель — Кель’тас Солнечный Скиталец.','mount.php?blizzardid=183'],
 [69395,'Дракон Ониксии','Рейд','Логово Ониксии в Пылевых топях. Добыча с Ониксии.','mounts/onyxiandrake.php'],
 [97493,'Чистокровный огнеястреб','Рейд','Огненные Просторы. Проверь тайник после победы над Рагнаросом.','mount.php?mountid=315'],
 [41252,'Повелитель воронов','Подземелье','Сетеккские залы на героической сложности. Победи Анзу.'],
 [17481,'Конь смерти Ривендера','Подземелье','Стратхольм. Отправляйся в квартал Плети к лорду Аурию Ривендеру.'],
 [46628,'Стремительный белый крылобег','Подземелье','Терраса Магистров эпохи The Burning Crusade. Победи Кель’таса на героической сложности.'],
 [59996,'Синий протодракон','Подземелье','Вершина Утгард на героической сложности. Цель — Скади Безжалостный.','mounts/blueprotodrake.php'],
 [88746,'Камнешкурый дракон','Подземелье','Каменные Недра. Победи Камнешкура.']
];
function collectibles(){
 const list=mounts.map(([id,n,kind,desc,url])=>({id:'m'+id,n,kind,desc,url:'https://www.warcraftmounts.com/'+(url||'loot.php'),type:'mount'})),seen=new Set();
 for(const [i,b]of (window.ATLAS_ENCOUNTER_EXTRA||[]).entries())for(const item of b.loot){
  if(seen.has(item.id)||/кольцо|амулет|шея|жетон|аксессуар/i.test(item.slot))continue;
  seen.add(item.id);list.push({id:'a'+item.id,n:item.name,kind:item.slot,desc:bossArea(i)+' · '+bossName(i),url:'https://www.wowhead.com/ru/item='+Number(item.id),type:'looks',icon:item.localIcon&&/^[\w-]+$/.test(item.icon)?item.icon:'',classes:item.classes,source:i>8?'keys':'raid'});
 }
 return list;
}
const isGoal=v=>v==='want'||v==='have';
function collectionRows(){
 const st=state,q=compact(st.query),found=st.items.filter(x=>x.type===st.tab&&(st.show==='all'||(st.flags[x.id]||'open')===st.show)&&(st.place==='all'||st.place===x.source||st.place===x.kind)&&(st.wear!=='mine'||x.type!=='looks'||x.classes?.includes(st.ctx.s.cls))&&compact([x.n,x.kind,x.desc].join(' ')).includes(q));
 const total=st.items.filter(x=>x.type===st.tab).length,owned=st.items.filter(x=>x.type===st.tab&&st.flags[x.id]==='have').length;
 const cards=found.slice(0,st.limit).map(x=>'<article class="de-box su-object"><div>'+(x.icon?'<img loading="lazy" src="assets/encounter-icons/'+x.icon+'.jpg" alt="" width="44" height="44">':'')+'<small>'+h(x.kind)+'</small><h3>'+h(x.n)+'</h3></div><p>'+h(x.desc)+'</p>'+link(x.url,x.type==='mount'?'Warcraft Mounts':'Wowhead')+'<div class="de-row">'+['want','have'].map((a,i)=>button('mark:'+x.id+':'+a,(st.flags[x.id]===a?'✓ ':'')+(i?'Есть':'Хочу'),'de-btn','aria-pressed="'+(st.flags[x.id]===a)+'"')).join('')+'</div></article>').join('');
 return '<div class="su-head"><b>Собрано '+owned+' из '+total+'</b><span>Найдено '+found.length+'</span></div><div class="su-cards">'+(cards||'<p>Совпадений нет. Измени фильтры или поисковый запрос.</p>')+'</div>'+(found.length>st.limit?button('more','Показать ещё'):'');
}
function progressPanel(){
 const st=state,all=window.AtlasPractice?.history?.()||[],complete=all.filter(a=>a.complete&&a.total>0&&by(a.key)),perfect=complete.filter(a=>a.errors===0&&a.ok===a.total);
 const chars=new Set(complete.map(a=>a.key)),owned=st.items.filter(x=>st.flags[x.id]==='have').length;
 const medals=[['Первый бой','Заверши одну тренировку',complete.length,1],['Без промаха','Все ответы верны и ни одной ошибки',perfect.length,1],['Разносторонний','Заверши тренировки трёх специализаций',chars.size,3],['Два фронта','Пройди и рейдовую, и М+ тренировку',new Set(complete.filter(x=>['raid','keys'].includes(x.mode)).map(x=>x.mode)).size,2],['Коллекционер','Отметь пять собранных предметов или маунтов',owned,5],['Упорство','Закончи десять тренировок',complete.length,10]];
 const skill=[...chars].map(k=>{
  const rows=complete.filter(a=>a.key===k),ok=rows.reduce((n,r)=>n+r.ok,0),total=rows.reduce((n,r)=>n+r.total,0),errors=rows.reduce((n,r)=>n+r.errors,0);
  return '<article class="de-box">'+icon(by(k))+'<h3>'+h(title(by(k)))+'</h3><b>'+Math.round(100*ok/total)+'% · '+ok+' из '+total+'</b><p>Завершено '+rows.length+' · ошибок '+errors+'</p><a href="'+guide(by(k),'train')+'">Тренироваться →</a></article>';
 }).join('');
 return heading('Личные достижения')+note('Это достижения Атласа на этом устройстве. Статистика пересчитывается по последним 80 попыткам тренажёра и текущим отметкам коллекции.')+
 '<div class="su-cards">'+medals.map(([n,d,v,t])=>'<article class="de-box '+(v>=t?'su-pass':'')+'"><h3>'+(v>=t?'✓ ':'')+n+'</h3><p>'+d+'</p><progress value="'+Math.min(v,t)+'" max="'+t+'"></progress><small>'+Math.min(v,t)+' / '+t+'</small></article>').join('')+'</div>'+
 heading('Мастерство','<a href="'+guide(st.ctx.s,'train',st.ctx.m)+'">К тренировке →</a>')+note('Доля верных действий за завершённые попытки, без прерванных тренировок.')+'<div class="su-cards">'+(skill||'<p>Пока нет завершённых тренировок. После первой попытки появится статистика по специализациям.</p>')+'</div>';
}
const collectionTabs={mount:'Маунты',looks:'Облики',mastery:'Мастерство'};
function collection(){
 const st=state,looks=st.tab==='looks';
 return tabs('tab',collectionTabs,st.tab)+(st.tab==='mastery'?progressPanel():note(looks?'Список предметов для поиска обликов из журнала сезона. Совпадающие модели могут встречаться в разных предметах. Отметки ставятся вручную.':'Подборка для начала коллекции. Добыча с боссов и редких существ не гарантирована. Нажми повторно, чтобы убрать отметку.')+
 '<div class="su-switch"><label>Поиск<input data-su-find type="search" placeholder="Название или место" value="'+h(st.query)+'"></label>'+sel('show','Состояние',Object.entries({all:'Все',want:'Хочу',have:'Есть',open:'Без отметки'}),st.show)+
 sel('place','Где получить',Object.entries(looks?{all:'Любая добыча',raid:'Рейд',keys:'Подземелья'}:{all:'Все источники',Midnight:'Midnight','Подземелье':'Подземелья','Рейд':'Рейды'}),st.place)+(looks?sel('wear','Экипировка',[['all','Все классы'],['mine',st.ctx.s.className]],st.wear):'')+'</div><div data-su-objects>'+collectionRows()+'</div>');
}
function draw(){
 if(!slot()||!state||!data)return;
 const st=state,scroll=st.type==='screen'&&st.full?root().querySelector('.su-board')?.scrollTop||0:0;
 slot().innerHTML=({quiz:quizPanel,team:teamPanel,collection,studio:planner,screen})[st.type]();
 if(st.full)root().querySelector('.su-board').scrollTop=scroll;
}
const stepBy=d=>{const st=state;st.step=(st.step+d+data.waves[st.boss].length)%data.waves[st.boss].length;draw()};
const storeQuiz=()=>set('answers',state.answers);
function render(path='',type='studio'){
 const ctx=AtlasDesk.current(path),[heading,sub]=names[type];
 return '<section class="de localized-explicit" id="atlas-studio" data-su-page="'+type+'">'+AtlasDesk.head('Все разделы',heading,sub,ctx.s)+'<div class="wrap de-body"><div role="status" data-su-status></div><div data-su-content>Загружаем раздел…</div></div></section>';
}
function destroy(){ac?.abort();ac=null;state=null;document.documentElement.classList.remove('su-open')}
const fields=()=>root().querySelector('[data-su-objects]');
async function prepare(st,signal,restore){
 const {ctx,type}=st;
 if(!data){
  const res=await fetch('assets/studio/kit.json',{signal});
  if(!res.ok)throw Error('Данные раздела не загрузились.');
  data=await res.json();
 }
 if(signal.aborted)return;
 if(type==='team')st.team=teamSeed(ctx,st.path);
 if(type==='quiz'){
  const a=get('answers',[]);
  st.answers=Array.isArray(a)&&a.length<=6&&a.every((v,i)=>quiz[i]?.[1].some(x=>x[0]===v))?a:[];
 }
 if(type==='collection'){
  const values=get('owned',{}),items=collectibles();
  Object.assign(st,{items,tab:Object.hasOwn(collectionTabs,st.path)?st.path:'mount',flags:Object.fromEntries(items.filter(x=>isGoal(values?.[x.id])).map(x=>[x.id,values[x.id]])),show:'all',place:'all',wear:'all',query:'',limit:18});
 }
 if(type==='screen'||type==='studio'){
  const {m,id,k}=ctx;
  let d=memory.get(id);
  if(!d){
   const res=await fetch('assets/books/'+id+'.json?v=20',{signal});if(!res.ok)throw Error('Справочник специализации не загрузился.');
   d=await res.json();if(d.key!==k)throw Error('Проверь выбранную специализацию.');memory.set(id,d)
  }
  if(signal.aborted)return;
  const variants=type==='screen'&&window.AtlasVariants?await AtlasVariants.load(d).catch(()=>[]):[];
  if(signal.aborted)return;
  const list=[AtlasLoadouts[k][m],...variants.filter(x=>x.mode==='b'||x.mode===m[0])];
  const builds=list.filter((v,i,a)=>a.findIndex(z=>z.code===v.code)===i);
  Object.assign(st,{d,builds,build:0,scene:m==='keys'?'pack':'single'});
  if(type==='screen'){
   const cfg=get('screen-'+k+'-'+m,{}),saved=read('atlas.s2.plan.1.'+k+'.'+m,{}),boss=cfg?.boss??saved?.boss;
   Object.assign(st,{boss:Number.isInteger(boss)&&getBoss(boss)&&((boss>8)===(m==='keys'))?boss:m==='keys'?16:0,step:0,full:false,compact:cfg?.compact!==false,build:builds.findIndex(v=>v.code===cfg?.code)>0?builds.findIndex(v=>v.code===cfg.code):0,scene:Object.hasOwn(scenarios,cfg?.scene)?cfg.scene:st.scene});
  }else{
   const saved=get('profiles',[]),spells=[...new Set(rotation(st).spells.map(a=>a.name))],initial=d.guide[m].open.find(n=>spells.includes(n))||spells[0];
   Object.assign(st,{spells,spell:spells.includes(restore?.spell)?restore.spell:initial,macroKind:restore?.kind||'direct',label:restore?.label||title(ctx.s)+' · '+(m==='keys'?'М+':'Рейд'),positions:structuredClone(restore?.positions||defaults),addons:restore?.addons.slice()||currentAddons(),saved:Array.isArray(saved)?saved.filter(layoutValid).slice(0,24):[],block:0});
  }
 }
 if(!signal.aborted)draw();
}
function mount(path='',type='studio',restore){
 destroy();
 const r=root();if(!r)return;
 const st=state={ctx:AtlasDesk.current(path),type,path},controller=ac=new AbortController(),signal=controller.signal;
 const listen=(event,fn,target=r)=>target.addEventListener(event,fn,{signal});
 const saveParty=()=>set('party',st.team);
 const saveScreen=()=>set('screen-'+st.ctx.k+'-'+st.ctx.m,{boss:st.boss,code:st.builds[st.build].code,scene:st.scene,compact:st.compact});
 const reloadProfile=(k,m,p)=>{
  if(!by(k))return;
  setStore('desk-spec',k);setStore('desk-mode',m);
  const target=type+'/'+k;
  history.replaceState(null,'','#'+target);
  r.outerHTML=render(k,type);mount(k,type,p);
 };
 const objects=()=>{fields().innerHTML=collectionRows()};
 const toggleFull=()=>{
  st.full=!st.full;document.documentElement.classList.toggle('su-open',st.full);
  draw();r.querySelector('[data-su-act=full]')?.focus({preventScroll:true});
 };
 listen('change',async e=>{
  const a=e.target,v=a.value,id=a.dataset.suField;
  if(a.matches('[data-su-upload]')){
   const file=a.files?.[0];if(!file)return;
   try{if(file.size>65000)throw Error();const p=JSON.parse(await file.text());if(!layoutValid(p))throw Error();if(!signal.aborted)reloadProfile(p.k,p.m,p)}
   catch{a.value='';put('Нужен корректный профиль JSON, сохранённый в мастерской Атласа.')}return;
  }
  if(a.hasAttribute('data-su-addon')){
   st.addons=[...r.querySelectorAll('[data-su-addon]:checked')].map(x=>x.dataset.suAddon);
   r.querySelector('[data-su-sync]').textContent='Выбрано аддонов — '+st.addons.length;return
  }
  if(!id)return;
  if(id==='hero'){reloadProfile(v,st.ctx.m);return}
  if(id.startsWith('slot-')){st.team[Number(id.slice(5))]=v;saveParty()}
  if(type==='screen'){
   if(id==='boss'){st.boss=+v;st.step=0}
   if(id==='scene')st.scene=v;
   if(id==='build')st.build=+v;
   saveScreen()
  }
  if(type==='collection'){st[id]=v;st.limit=18;objects();return}
  if(id==='spell')st.spell=v;
  if(id==='macro')st.macroKind=v;
  if(id==='block'){updateLayout(+v,...st.positions[+v]);return}
  draw();r.querySelector('[data-su-field="'+id+'"]')?.focus({preventScroll:true})
 });
 listen('input',e=>{
  const a=e.target;
  if(a.hasAttribute('data-su-title'))st.label=a.value;
  if(a.hasAttribute('data-su-find')){st.query=a.value;st.limit=18;objects()}
  if(a.dataset.suAxis){const [x,y]=st.positions[st.block];updateLayout(st.block,a.dataset.suAxis==='x'?+a.value:x,a.dataset.suAxis==='y'?+a.value:y)}
 });
 let drag;
 listen('pointerdown',e=>{
  const b=e.target.closest('[data-su-block]');if(!b)return;
  const i=+b.dataset.suBlock;drag={i,box:b.parentElement.getBoundingClientRect()};b.setPointerCapture(e.pointerId);updateLayout(i,...st.positions[i])
 });
 listen('pointermove',e=>{if(!drag)return;const {box,i}=drag;updateLayout(i,100*(e.clientX-box.left)/box.width,100*(e.clientY-box.top)/box.height)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(ev,()=>{drag=null});
 listen('keydown',e=>{
  if(type!=='screen'||!st.d||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return;
  if(e.key==='Escape'&&st.full)toggleFull();
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();stepBy(e.key==='ArrowRight'?1:-1)}
 },document);
 listen('click',e=>{
  const panel=e.target.closest('[data-su-block]');if(panel){const i=+panel.dataset.suBlock;updateLayout(i,...st.positions[i]);return}
  const b=e.target.closest('[data-su-act]');if(!b)return;
  if(!b.dataset.initial)b.dataset.initial=b.textContent;
  const [a,v,w]=b.dataset.suAct.split(':');
  if(a==='mode'){if(v!==st.ctx.m)reloadProfile(st.ctx.k,v);return}
  if(a==='clear'){st.team=jobs.map(()=>'');saveParty()}
  if(a==='saveParty'){b.textContent=saveParty()?'Сохранено':'Сохранение недоступно';return}
  if(a==='share')return copy(teamURL(),b);
  if(a==='copyParty')return copy('Состав М+\n'+st.team.map((k,i)=>(i+1)+'. '+(k?title(by(k)):'Свободно')).join('\n')+'\n'+['kick','lust','rez'].map(t=>effects[t]+' — '+(covered(st.team,t).map(([i,n])=>(i+1)+'. '+by(st.team[i]).name+' · '+n).join(' → ')||'не назначено')).join('\n'),b);
  if(a==='pick'){st.team[+v]=w;saveParty()}
  if(a==='answer'){st.answers.push(v);storeQuiz()}
  if(a==='back'){st.answers.pop();storeQuiz()}
  if(a==='restart'){st.answers=[];storeQuiz()}
  if(a==='adopt'){setStore('desk-spec',v);location.hash='plan/'+v;return}
  if(a==='compact'){st.compact=!st.compact;saveScreen()}
  if(a==='full')return toggleFull();
  if(a==='prev'||a==='next')return stepBy(a==='next'?1:-1);
  if(a==='buildcode')return copy(st.builds[st.build].code,b);
  if(a==='macro')return copy(macro(),b);
  if(a==='preset'){st.positions=structuredClone(presets[v][1]);st.addons=presets[v][2].slice();st.label=presets[v][0]+' · '+st.ctx.s.name}
  if(a==='sync')return syncAddons();
  if(a==='take')st.addons=currentAddons();
  if(a==='save'||a==='delete'){
   if(a==='save'){const p=asProfile();st.saved=[p,...st.saved].slice(0,24)}else st.saved.splice(+v,1);
   put(set('profiles',st.saved)?a==='save'?'Профиль сохранён':'Профиль удалён':'Сохранение доступно только до закрытия страницы.');
  }
  if(a==='load'){const p=st.saved[+v];reloadProfile(p.k,p.m,p);return}
  if(a==='export'){
   const blob=new Blob([JSON.stringify(asProfile(),null,2)],{type:'application/json'});
   const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='atlas-'+st.ctx.s.cls+'-'+st.ctx.s.id+'-ui.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2500);return;
  }
  if(a==='tab'){
   Object.assign(st,{tab:v,show:'all',place:'all',query:'',wear:'all',limit:18});
   history.replaceState(null,'','#collection/'+v)
  }
  if(a==='mark'){
   if(st.flags[v]===w)delete st.flags[v];else st.flags[v]=w;
   if(!set('owned',st.flags))put('Не удалось сохранить отметки в браузере.');
   objects();fields().querySelector('[data-su-act="'+b.dataset.suAct+'"]')?.focus({preventScroll:true});return
  }
  if(a==='more'){st.limit+=18;objects();return}
  if(a==='retry'){mount(path,type);return}
  draw();
 });
 prepare(st,signal,restore).catch(err=>{
  if(signal.aborted||!slot())return;
  console.error(err);slot().innerHTML='<p>Раздел не загрузился. Проверь подключение.</p>'+button('retry','Повторить');
 });
}
return{render,mount,destroy};
})();
