'use strict';
const {builds,trees,spells,players:ladder,gear,tips,icons}=GUIDE;
const guideReferences=window.monkReferences;
const players=ladder.players, spec=GUIDE.spec,mw=spec==='mistweaver',tank=spec==='brewmaster';
const guideTitles={brewmaster:'Хмелевар',mistweaver:'Ткач туманов',windwalker:'Танцующий с ветром'};
const groupStat=mw?'49 игроков выбрали «Проводника Небожителей», один — «Мастера гармонии».':tank?'40 игроков выбрали «Мастера гармонии», трое — «Шадо-Пан».':'48 игроков выбрали «Проводника Небожителей», двое — «Шадо-Пан».';
const raidBlurb=mw?'6-е место All Stars среди «Ткачей туманов» в разделе 12.1.5 Warcraft Logs на 17 декабря. Таланты и вещи из Оружейной от 19 декабря могут отличаться от сборки в логе.':tank?'Sunaris прошёл все восемь боссов в эпохальном режиме и вошёл в тройку хмелеваров этой выборки М+. В ноябрьском срезе Warcraft Logs занял 28-е место All Stars.':'4-е место All Stars среди монахов «Танцующий с ветром» в разделе 12.1.5 Warcraft Logs на 21 декабря. Активный билд в Оружейной может отличаться от рейдового.';
const slotTime=new Date(ladder.updated).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=k=>'<svg class="ic" aria-hidden="true" viewBox="0 0 24 24">'+icons[k]+'</svg>';
const pic=(x,cl='spIcon')=>'<img alt="" class="'+cl+'" width="38" height="38" src="assets/icons/'+esc(x.icon)+'.jpg">';
const link=(url,title,ext=true)=>'<a class="link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+(ext?ic('external-link'):'')+'</a>';
const btn=(action,name,icon,cl='secondary',disabled=false)=>'<button class="btn '+cl+'" data-action="'+esc(action)+'"'+(disabled?' disabled':'')+'>'+(icon?ic(icon):'')+esc(name)+'</button>';
const tabs=(type,entries,value)=>'<div class="tabs">'+entries.map(([key,label])=>'<button aria-pressed="'+(value===key)+'" data-action="'+type+':'+key+'">'+esc(label)+'</button>').join('')+'</div>';
const detail=(title,body,open=false)=>'<details'+(open?' open':'')+'><summary>'+title+ic('chevron-down')+'</summary><div class="reveal">'+body+'</div></details>';
const statNames={haste:'Скорость',crit:'Критический удар',mastery:'Искусность',vers:'Универсальность'};
const mBase='https://www.method.gg/guides/'+spec+'-monk', wBase='https://www.wowhead.com/guide/classes/monk/'+spec+'/';
const refs={talent:builds[0].source,rotation:mBase+'/playstyle-and-rotation',macros:mBase+'/interface-and-macros',stats:wBase+'stat-priority-pve-healer',ptr:'https://us.forums.blizzard.com/en/wow/t/midnight-eclipse-ptr-development-notes/2437748',road:gear.sources.blizzard,logs:ladder.sources.raidStats};
const sections={overview:['Обзор','book-open'],character:['Мой персонаж','user-round'],talents:['Билды и таланты','network'],rotation:[GUIDE.rot,'refresh-cw'],encounters:['Подземелья и рейды','swords'],stats:['Характеристики','chart-no-axes-column'],gear:['Экипировка BiS','shield'],supplies:['Чары и расходники','flask-round'],players:['Топ игроков','trophy'],macros:['Макросы','code-xml'],addons:['Аддоны и импорты','layout-grid'],updates:['Новости и билды','calendar-days'],patch:['Изменения 12.2','scroll-text'],sources:['Гайды и источники','book-marked']};
const menu=extra=>Object.entries(sections).filter(([id])=>!extra||!$('.desk>a[href="#'+id+'"]')).map(([id,[label,icon]])=>'<a href="#'+id+'">'+ic(icon)+label+'</a>').join('');
$$('[data-ic]').forEach(x=>x.outerHTML=ic(x.dataset.ic));
$('#more').innerHTML=menu(true);
const dialog=$('#dialog');
let mode=new URLSearchParams(location.search).get('mode')==='raid'?'raid':'mythic',tree='spec',kind='best',sup='enchants',fight=0,limit=5,region='all',raidOnly=false,playerQuery='',slot='',ownedOnly=false;
const choice={mythic:'mplus-standard',raid:'raid-standard'};
const current=()=>builds.find(b=>b.id===choice[mode]);
const modeOf=b=>b.id.startsWith('raid')?'raid':'mythic';
function renderModes(){
 for(const a of $$('.specnav a')){
 const file=a.getAttribute('href').split(/[?#]/)[0];
 a.href=file+(mode==='raid'?'?mode=raid':'')
 }
 for(const el of $$('.modes'))el.innerHTML=[['mythic','key-round','Ключи М+'],['raid','users','Рейд']].map(([key,i,t])=>'<button aria-pressed="'+(mode===key)+'" data-action="mode:'+key+'">'+ic(i)+t+'</button>').join('')
}
const spellButton=id=>'<button class="spell" data-action="spell:'+id+'" data-tip="'+esc(spells[id].name)+'" aria-label="'+esc(spells[id].name)+'">'+pic(spells[id])+'</button>';
const spellRow=ids=>'<div class="spellrow">'+ids.map(spellButton).join('')+'</div>';
const spellLink=id=>link(spells[id].url,spells[id].name,false);
function treeView(b){
 const build=trees.builds[b.id], sel=build.selected;
 const nodes=trees[tree==='hero'?build.hero:tree], cols=1+Math.max(...nodes.map(n=>n.x)),rows=1+Math.max(...nodes.map(n=>n.y));
 const svg=nodes.flatMap(a=>a.next.map(id=>{
 const z=nodes.find(x=>x.id===id);
 return z?'<line x1="'+(a.x+.5)*50+'" y1="'+(a.y+.5)*50+'" x2="'+(z.x+.5)*50+'" y2="'+(z.y+.5)*50+'" stroke="'+(sel[id]&&sel[a.id]?'#a18148':'#28403f')+'" stroke-width="2.3" />':''
 })).join('');
 const chips=nodes.map(n=>{
 const pick=sel[n.id], rank=pick?.rank||0,id=pick?.spellId||n.spells[0],s=spells[id];
 const tip=s.name+' · '+(n.free?'Базовый талант':(rank+' / '+n.max));
 return '<button class="node '+(pick?'chosen ':'')+n.type+'" data-action="node:'+n.id+'" aria-label="'+esc(tip)+'" data-tip="'+esc(tip)+'" style="left:'+((n.x+.5)/cols*100)+'%;top:'+((n.y+.5)/rows*100)+'%">'+pic(s)+(n.max>1?'<b>'+rank+'/'+n.max+'</b>':'')+'</button>'
 }).join('');
 return '<div class="tree-block">'+tabs('tree',[['class','Монах'],['spec',GUIDE.title],['hero','Герой']],tree)+'<div class="tree" style="--cols:'+cols+';--rows:'+rows+'"><svg viewBox="0 0 '+cols*50+' '+rows*50+'" aria-hidden="true">'+svg+'</svg>'+chips+'</div><small>Золотая рамка отмечает выбранные таланты. Нажми на узел, чтобы увидеть его ранг и варианты.</small></div>'
}
function renderBuild(){
 const b=current();
 const set=builds.filter(x=>modeOf(x)===mode);
 $('#buildContent').innerHTML=tabs('build',set.map(x=>[x.id,x.title]),b.id)+
 '<div class="panel build">'+
 '<div class="bcopy"><div class="line"><span class="overline">'+b.mode+' · 12.1.7</span>'+(b.recommended?'<span class="badge">Основной билд</span>':'')+'</div>'+
 '<h3>'+b.hero+'</h3>'+(b.changedAt?'<p class="small"><a class="link" href="#updates">Обновлены таланты · '+new Date(b.changedAt).toLocaleDateString('ru-RU')+'</a></p>':'')+'<p>'+esc(b.description)+'</p>'+spellRow(b.spellIds)+'<p class="note">'+esc(b.note)+'</p><div class="controls">'+btn('copybuild','Скопировать билд','copy','primary')+btn('share','Ссылка на билд','link')+'</div>'+
 detail('Импорт в игру и код','<p>Открой «Таланты», раскрой список конфигураций и выбери «Импорт». Вставь строку, задай имя и создай новую конфигурацию.</p><pre>'+esc(b.code)+'</pre>'+(!mw||b.id==='mplus-damage'?'':'<p class="small">После импорта проверь узел «Танцующие туманы». При выборе существующей конфигурации может сохраниться прежний вариант.</p>'))+
 '<div class="credit">'+link(b.calculator,'Калькулятор Wowhead')+link(b.source,b.sourceTitle)+'<span>'+new Date(b.updated).toLocaleDateString('ru-RU')+'</span></div></div><div id="treeHost">'+treeView(b)+'</div></div>';
}
const skillNotes=!mw?{
115069:'Часть входящего урона откладывается. Следи за объёмом отложенного урона перед использованием очищения.',
119582:'Снимает половину накопленного урона «Пошатывания». Сохраняй заряд для тяжёлого попадания.',
121253:'Собирай противников вокруг цели и ускоряй восстановление отваров.',
115181:'Подожги противников после попадания бочонком. Следи, чтобы они оставались перед тобой.',
1241059:'Подготовь защиту перед серией атак и следи за оставшимся запасом поглощения.',
116705:'Прерви опасное заклинание. Договорись с группой об очереди прерываний.',
116844:'Помогает оттеснить противников от союзника или прервать применение способностей уязвимых к отбрасыванию врагов.',
100780:tank?'Заполняй паузы между основными атаками, оставляя энергию для «Удара бочонком».':'Используй для накопления ци. Избегай переполнения ресурса и повторов одной атаки подряд.',
113656:'Запланируй применение так, чтобы противники оставались перед тобой на протяжении всей серии.',
1249625:'Согласуй окно усиления с основными атаками и временем появления противников.',
107428:'Приоритетная атака по одной цели. Учитывай её восстановление для «Удара крутящегося дракона».',
152175:'Становится доступным, когда «Неистовые кулаки» и «Удар восходящего солнца» восстанавливаются.'}:{

115151:'Распределяй туманы заранее. Если цель здорова, туман может перейти к раненому союзнику.',
116670:'Прямое лечение цели. Используй на раненом союзнике после удара, пока доступно мгновенное применение.',
116680:'Усиливает следующее подходящее заклинание. Выбирай усиление в зависимости от ситуации и талантов.',
467307:'Атакуй в направлении противников. Этот талант заменяет «Удар восходящего солнца».',
443028:'Мощное групповое лечение в движении. Прибереги для серии ударов по группе.',
399491:'Расходует накопленные облака. Замещает «Оживить» и помогает быстро восстановить здоровье одной цели.',
100780:'Чередуй с «Нокаутирующим ударом», чтобы чаще восстанавливался основной удар ногой.',
100784:'Расходует накопленные эффекты. Следи за досрочным восстановлением удара ногой.',
107428:'Приоритетная атака в ближнем бою. С «Учением нефритового пламени» урон лечит союзников.',
467293:'Переводит урон от атак в исцеление раненых союзников. Важно оставаться в радиусе ближнего боя.',
124682:'Поддерживает цель под длительным уроном и увеличивает получаемое от тебя исцеление.',
116849:'Защищает одну цель щитом. Дай до опасного удара или в момент резкой потери здоровья.',
115869:'Восстанавливай ману в короткие паузы между волнами урона. Прерви поддержание, если группе снова нужна помощь.',
115310:'Массовое лечение и рассеивание эффектов. Учитывай опасные магические эффекты, которые нельзя снимать одновременно.',
388615:'Массовое лечение без снятия магии. Подходит для боёв, где магические эффекты нужно рассеивать по очереди.',
322118:'Призови перед массовым уроном и накладывай «Окутывающий туман» на разные цели.',
325197:'Лечи через атаки и используй мгновенный «Окутывающий туман», пока активен Чи-Цзи.',
115450:'Снимает вредоносную магию. Для ядов и болезней нужна «Улучшенная детоксикация».',
115203:'Используй до сильного удара по себе, чтобы поднять запас здоровья и снизить входящий урон.',
1270958:'В сборке «Мастер гармонии» используй «Лапу тигра» после «Громового чая», когда можно безопасно атаковать.',
101546:'Наноси урон сразу нескольким противникам между основными ударами. Передвигайся вместе с танком.',
1260511:'Вершинный талант. Усиливает лечение при использовании «Громового чая».',
1268807:'Усиливает комбинацию с «Громовым чаем» и «Ударом порыва ветра» в сборке на урон.',
388193:'Развернись к группе противников, чтобы задеть как можно больше целей.'};
function spellInfo(ids,node){
 const sel=trees.builds[current().id].selected[node?.id];
 const body=ids.map(id=>{
 const s=spells[id],chosen=sel?.spellId===id;
 return '<div class="spell-detail"><div class="together">'+pic(s)+'<h3>'+esc(s.name)+'</h3></div><p class="small">'+(s.en?esc(s.en)+' · ':'')+'ID '+s.id+'</p>'+(node?'<p class="small">'+(node.free?'Базовый талант':(chosen?'Выбран · ранг '+sel.rank+' из '+node.max:'Не выбран в этом билде'))+'</p>':'')+(skillNotes[id]?'<p>'+esc(skillNotes[id])+'</p>':'')+link(s.url,'Описание на Wowhead')+'</div>'
 }).join('');
 openDialog(node?'Таланты · '+current().title:'Способность',body)
}
const sequences=!mw?GUIDE.rotations:{
'raid-standard':[[116680,115151,322118,124682,124682,115151,467307,116670],'Перед массовым уроном','Подготовь туманы и призови Юй-лун. Два раза примени «Окутывающий туман» на разные цели. Продли туманы ударом и используй мгновенное «Оживить».'],
'raid-sheilun':[[116680,115151,322118,124682,124682,115151,467307,399491],'Юй-лун и точечное лечение','После раздачи туманов примени «Дар Шей-луна» на самом раненом игроке. Не трать облака на цель с полным здоровьем.'],
'raid-harmony':[[116680,115151,322118,124682,124682,467307,116670],'Подготовка с Юй-лун','Усиль «Заживляющий туман» чаем. Готовь лечение к массовому урону, подлечи раненого через «Оживить». Сохраняй запас жизненной силы для следующего пика.'],
'mplus-standard':[[116680,124682,325197,124682,107428,100784],'Сильный урон по группе','Перед ударом дай усиленный туман танку и призови Чи-Цзи. Наложи мгновенные туманы на раненых. Вернись к атакам. Если «Удар восходящего солнца» восстановился досрочно, используй его снова.'],
'mplus-damage':[[116680,467307,467307,101546],'Урон по пачке','Встань лицом к группе противников. Два удара после чая активируют «Нефритовый топот» через «Императорский эликсир». Если союзнику угрожает смерть, прерви серию и подлечи его.'],
'mplus-harmony':[[116680,100780,107428,100784],'Урон через «Мастера гармонии»','Используй запас жизненной силы после чая. Продолжай чередовать атаки, повторяя «Удар восходящего солнца» при досрочном восстановлении. Для сильного группового урона в этом билде есть Юй-лун.']
};
function renderSteps(){
 const b=current(),[ids,title,body]=sequences[b.id],raid=mode==='raid',harmony=b.id.endsWith('harmony'),attack=raid||b.id==='mplus-damage'?467307:107428,heal=b.spellIds.includes(399491)?399491:116670;
 const rows=!mw?sequences[b.id][3]:[
 ['Опасность для одного игрока',[[116849,'Перед смертельным ударом прикрой цель щитом.'],[heal,'Если здоровье продолжает падать, дай прямое лечение.'],[124682,'Поддерживай туман, пока урон не прекратится.']]],
 [raid?'Между волнами урона':'Обычный бой',[[115151,raid?'Расходуй заряды заранее, чтобы к массовому урону туманы уже действовали.':'Распредели туманы перед боем и обновляй их, пока подходишь к новой пачке.'],[attack,raid?'Продли туманы. После удара используй доступное мгновенное лечение.':'Используй при первой возможности, когда группе не грозит опасность.'],[100784,'Чередуй с «Лапой тигра», следи за сбросом времени восстановления.']]],
 ['Следующий пик урона',[[harmony?322118:443028,harmony?'Начни подготовку до попадания по группе.':'Используй отдельно от призыва Небожителя, чтобы закрыть следующую волну.'],[b.spellIds.includes(388615)?388615:115310,b.spellIds.includes(388615)?'Лечи весь рейд без массового снятия магии.':'Убедись, что снятие магии со всей группы сейчас безопасно.'],[115869,'В паузе восстанови ману. Прерви чай, если нужен срочный отхил.']]]
 ];
 $('#steps').innerHTML='<p class="sub">Пример для билда «'+b.title+'». '+(!mw?(tank?'Следи за «Пошатыванием» и зарядами отваров.':'Чередуй разные атаки, чтобы не терять бонус искусности.'):raid?'Согласуй мощные заклинания с другими лекарями.':'Не жди конца комбинации, если союзнику нужно срочное лечение.')+'</p><div class="panel combo"><h3>'+title+'</h3><div class="chain">'+ids.map((id,i)=>(i?ic('chevron-right'):'')+spellButton(id)).join('')+'</div><p>'+body+'</p><div class="credit">'+link(refs.rotation,'Ротация Method')+'<a class="link" href="#talents">Сменить билд</a></div></div>'+
 '<div class="tiles">'+rows.map(([t,r])=>'<div><h4>'+t+'</h4>'+r.map(([id,note])=>'<div class="priority">'+spellButton(id)+'<div>'+spellLink(id)+'<p>'+note+'</p></div></div>').join('')+'</div>').join('')+'</div>';
}
function renderFights(){
 const t=tips[mode][fight],list=tips[mode];
 $('#fights').innerHTML='<div class="fight-layout"><div class="fightgrid">'+list.map((x,i)=>'<button data-action="fight:'+i+'" aria-pressed="'+(i===fight)+'">'+pic(x)+esc(x.name)+'</button>').join('')+'</div><div class="panel encounter"><div class="overline">'+(t.zone||'М+ · Сезон 2')+'</div><h3>'+esc(t.name)+'</h3><p>'+esc(t.tip)+'</p><div class="credit">'+(t.spell?link(t.spell,t.mechanic):'')+link(t.url,'Тактика Method')+link(t.source,'Советы Wowhead')+'</div></div></div>';
}
function renderStats(){
 if(!mw){
 const st=gear.stat[mode];
 $('#statBody').innerHTML='<div class="panel"><div class="statline">'+st.map((x,i)=> (i?ic((tank?i===2:i===2||i===3)?'equal':'chevron-right'):'')+'<strong>'+esc(x)+'</strong>').join('')+'</div><p>'+esc(gear.stat.note)+'</p><div class="credit">'+link(gear.stat.url,'Приоритет характеристик')+link(gear.sources.qe,'Сравнить урон в Raidbots')+'</div></div>';return
 }
 const raid=mode==='raid',st=['Интеллект','Скорость',...(raid?['Критический удар','Универсальность','Искусность']:['Искусность','Критический удар','Универсальность'])];
 $('#statBody').innerHTML='<div class="panel"><div class="statline">'+st.map((x,i)=> (i?ic('chevron-right'):'')+'<strong>'+x+'</strong>').join('')+'</div><p>Это ориентир Wowhead при сопоставимом уровне вещей. '+(raid?'В рейде скорость помогает быстрее распределять туманы. Критический удар усиливает исцеление, а универсальность также снижает входящий урон.':'В ключах искусность усиливает точечное лечение. В выборке Murlok её ценность хорошо видна по экипировке игроков.')+'</p><p>У Method другой приоритет вторичных характеристик. После скорости крит и универсальность равны, искусность последняя. Сравни конкретную замену в QE Live, особенно если меняешь аксессуар или теряешь бонус комплекта.</p><div class="credit">'+link(refs.stats,'Wowhead')+link(gear.sources.extras,'Method')+link(gear.sources.qe,'Сравнить в QE Live')+'</div></div>'
}

const raidExample=GUIDE['raid-player'];
const itemIndex=new Map();
for(const x of [...players,raidExample].flatMap(p=>p.items))itemIndex.set(x.id,x);
for(const x of [...gear.tier.pieces,...Object.values(gear).filter(Array.isArray).flat().filter(x=>x.id)]){itemIndex.set(x.id,x);if(x.alternative)itemIndex.set(x.alternative.id,x.alternative)}
const storageKey=spec+'-midnight-s2-items';
let owned=new Set();
try{owned=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]'))}catch{}
const ach=(x)=>'<button data-action="own:'+x.id+'" class="own" aria-label="Есть предмет '+esc(x.name)+'" aria-pressed="'+owned.has(x.id)+'" title="Отметить полученный предмет">'+ic('check')+'</button>';
const itemName=x=>'<div class="item"><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer" data-tip="'+esc(x.en+' · ID '+x.id)+'">'+pic(x)+'<span>'+esc(x.name)+ic('external-link')+'</span></a><button aria-label="Скопировать название '+esc(x.name)+'" title="Скопировать название" class="iconbtn tiny" data-action="item:'+x.id+'">'+ic('copy')+'</button></div>';
const sourceCell=x=>x.sourceUrl?link(x.sourceUrl,x.source):esc(x.source);
function gearRows(list){
 const filtered=list.filter(x=>(!slot||x.slot===slot)&&(!ownedOnly||!owned.has(x.id)));
 return '<div class="table"><div class="grow th"><span>Есть</span><span>Слот</span><span>Предмет</span><span>Характеристики</span><span>Где взять</span></div>'+
 (filtered.map(x=>'<div class="grow">'+ach(x)+'<small>'+x.slot+'</small><div>'+itemName(x)+(x.note?'<small>'+esc(x.note)+'</small>':'')+(x.tierName?'<small>Катализатор · '+link(x.tierUrl,x.tierName,false)+'</small>':'')+(x.alternative?'<small>Замена · '+link(x.alternative.url,x.alternative.name,false)+' · '+sourceCell(x.alternative)+'</small>':'')+'</div><small>'+esc(x.stats?.join(' · ')||(x.kind==='craft'?'По выбору':'Особый эффект'))+'</small><div class="where">'+sourceCell(x)+(x.zone&&x.source!==x.zone?'<small>'+esc(x.zone)+'</small>':'')+'</div></div>').join('')||'<p class="empty">В выбранных слотах всё собрано. Измени фильтры, чтобы показать остальные предметы.</p>')+'</div>';
}
const bonus=g=>'<h3>'+link(g.url,g.name)+'</h3>'+g.bonuses.map(x=>'<p>'+link(x.url,x.count+' части',false)+' · '+esc(x.text)+'</p>').join('')+'<p class="small">'+esc(g.note)+'</p>';
function renderGear(){
 const active=kind==='best'?mode:kind,list=gear[active],origin=kind==='best'?gear.sources.bis:gear.sources.drops;
 const n=list.filter(x=>owned.has(x.id)).length;
 $('#gearBody').innerHTML=tabs('kind',[['best','Для '+(mode==='raid'?'рейда':'ключей')],['dropMythic',mw?'Добыча из М+':'Ключи и крафт'],['dropRaid',mw?'Добыча из рейдов':'Рейд и крафт'],['overall','Общий список Method']],kind)+
 '<p class="sub">'+(!mw?({best:esc(gear.note),dropMythic:'Подборка Method по подземельям с дополнительными источниками, включая крафт и хранилище.',dropRaid:'Подборка Method для рейда. У отдельных слотов указаны крафтовые варианты или хранилище.',overall:'Общий список Method для второго сезона.'}[kind]):{best:'Итоговый набор по Wowhead. Вещи можно собирать в обоих режимах. Для бонуса комплекта выбери четыре подходящих слота.',dropMythic:'Только предметы из подземелий второго сезона. Часть вещей можно превратить в комплект в катализаторе.',dropRaid:'Вариант для тех, кто собирает вещи в рейдах. Учитывай бонус комплекта из четырёх частей.',overall:'Альтернативный список Method для второго сезона с предметами из рейдов и ключей.'}[kind])+'</p>'+
 '<div class="line filters"><div class="together"><select id="slot" aria-label="Фильтр по слоту"><option value="">Все слоты</option>'+list.map(x=>'<option '+(slot===x.slot?'selected':'')+'>'+x.slot+'</option>').join('')+'</select><label><input id="missing" type="checkbox" '+(ownedOnly?'checked':'')+'> Только недостающие</label></div><strong>Собрано '+n+' из '+list.length+'</strong></div>'+
 gearRows(list)+'<div class="credit">'+link(origin,kind==='best'?'Wowhead':'Method')+'<span>Отметки сохраняются в этом браузере отдельно для каждой специализации.</span></div>'+
 '<div class="extras">'+detail('Комплект второго сезона',bonus(gear.tier)+'<div class="pieces">'+gear.tier.pieces.map(itemName).join('')+'</div>')+detail('Порядок улучшений','<p>Рекомендации по расходованию вознесённых ядокамней во втором сезоне. Сначала доведи вещь до максимума доступной ветки улучшений.</p><ol>'+gear.upgrades.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><div class="credit">'+link(gear.sources.bis,'Рекомендации Wowhead')+link('https://worldofwarcraft.blizzard.com/en-us/news/24316984/reflecting-on-midnight-season-2-rewards-and-upcoming-reward-changes','Награды Blizzard')+'</div>')+'</div>';
}
function renderSupplies(){
 const entries=[['enchants','Чары'],['gems','Камни'],['consumables','Расходники'],['craft','Крафт'],['alternatives','Замены']];
 $('#supBody').innerHTML=tabs('sup',entries,sup)+'<div class="table">'+gear[sup].map(x=>'<div class="srow"><small>'+esc(x.slot)+'</small>'+itemName(x)+'<p>'+esc(x.note||x.source)+'</p></div>').join('')+'</div><div class="credit">'+link(gear.sources.enchants,'Чары и расходники Wowhead')+link(gear.sources.extras,'Варианты Method')+link(gear.sources.bis,'Крафт Wowhead')+'</div>';
}
const portrait=p=>'<img alt="" class="portrait" src="assets/portraits/'+spec+'-'+esc(p.portrait)+'" width="46" height="46">';
const playerKey=p=>p===raidExample?'raidcase':p.rank;
const getPlayer=id=>id==='raidcase'?raidExample:players[Number(id)-1];
const heroName=p=>p.hero.startsWith('Master')?'Мастер гармонии':p.hero.startsWith('Shado')?'Шадо-Пан':'Проводник Небожителей';
const normalize=s=>String(s??'').toLocaleLowerCase().replace(/ё/g,'е').replace(/['’‘-]/g,'').trim();
function renderPlayers(){
 $('#playerBody').innerHTML='<p class="sub">Рейтинг М+ по Murlok · 22 декабря 2026, '+slotTime+' МСК. Всего игроков — '+players.length+'. '+(guideReferences?.regions(players)||'EU, US, KR и TW')+'. '+groupStat+'</p>'+
 '<div class="controls filters"><label class="searchbox">'+ic('search')+'<input autocomplete="off" type="search" aria-label="Поиск по игрокам" id="playerQuery" placeholder="Ник или сервер"></label>'+
 '<select aria-label="Регион" id="region"><option value="all">Все регионы</option><option>EU</option><option>US</option><option>KR</option><option>TW</option></select><label><input type="checkbox" id="raidOnly"> Прогресс 8/8 эпох.</label></div><div id="ranking"></div>'+
 '<div class="credit">'+link(ladder.source,'Murlok')+link(ladder.sources.global,'Рейтинг Raider.IO')+link(ladder.sources.highKeys,'Высокие ключи Archon')+'</div>'+
 '<div class="panel raid-case"><div>'+portrait(raidExample)+'<div><div class="overline">Пример из рейда · '+esc(raidExample.region)+' · 8/8 эпох.</div><h3>'+esc(raidExample.name)+' · '+esc(raidExample.realmRu)+'</h3></div></div><p>'+raidBlurb+'</p><div class="controls">'+btn('player:raidcase','Посмотреть персонажа','user-round')+link(raidExample.warcraftLogs,'Warcraft Logs')+'</div></div>';
 renderRanking();
}
function renderRanking(){
 const a=players.filter(x=>(region==='all'||x.region===region)&&(!raidOnly||x.mythicRaid===8)&&normalize([x.name,x.realmRu,x.realm,x.guild].join(' ')).includes(normalize(playerQuery)));
 $('#ranking').innerHTML='<div class="table"><div class="prow th"><span>Место</span><span>Персонаж</span><span>Рейтинг М+</span><span>Ур. вещей</span><span>Рейд</span><span>Профиль</span></div>'+a.slice(0,limit).map(x=>'<button class="prow" data-action="player:'+x.rank+'"><strong>'+x.rank+'</strong><span class="together">'+portrait(x)+'<span><b>'+esc(x.name)+'</b><small>'+x.region+' · '+esc(x.realmRu)+'</small></span></span><b class="score">'+x.score+'<small>М+</small></b><span>'+x.ilvl+' <small>ilvl</small></span><span>'+(x.mythicRaid==null?'—':x.mythicRaid+'/8 <small>эпох.</small>')+'</span><span class="detailsLink">Билд и вещи '+ic('chevron-right')+'</span></button>').join('')+(a.length?'':'<p class="empty">Ник или сервер не найден. Попробуй убрать фильтр региона.</p>')+'</div><div class="line tail"><small>Показано '+Math.min(limit,a.length)+' из '+a.length+' · Места по М+, прогресс по «Отравленной бездне»</small>'+(limit<a.length?btn('expand','Показать всех','chevron-down'):a.length>5?btn('collapse','Свернуть список','chevron-up'):'')+'</div>';
}
function playerInfo(p){
 const source=guideReferences?.source(p)||'<div class="credit">'+(p.armory?link(p.armory,'Оружейная'):'')+(p.profile?link(p.profile,'Murlok')+link(p.build,'Таланты')+link(p.gear,'Экипировка'):link(p.warcraftLogs,'Warcraft Logs'))+'</div>';
 const date=new Date(p.armoryUpdated).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'});
 const intro='<div class="together profile">'+portrait(p)+'<div><h3>'+esc(p.raceRu)+' · '+esc(p.realmRu)+'</h3><small>'+esc(p.region)+' · '+(p.guild?esc(p.guild)+' · ':'')+esc(p.ilvl)+' ilvl · '+(p.mythicRaid==null?'Рейд · нет данных':p.mythicRaid+'/8 эпох.')+(p.rank?' · '+p.score+' М+':'')+'</small></div></div>';
 const sline='<div class="pstats">'+Object.entries(statNames).map(([k,n])=>'<div><small>'+n+'</small><b>'+p.stats[k]+'</b></div>').join('')+'</div>';
 openDialog(p.name,intro+source+sline+
 '<h4>'+heroName(p)+'</h4><p class="small">'+(!p.armory?'Оружейная недоступна. Сборку и надетые вещи можно проверить в Murlok.':!p.code?'Строку импорта подтвердить не удалось. Посмотри таланты по ссылке Murlok выше.':'Активный билд из Оружейной на '+date+' может отличаться от билда в конкретном бою.')+'</p>'+
 (p.code?'<div class="controls">'+btn('pcopy:'+playerKey(p),'Скопировать билд','copy','primary')+'</div>':'')+
 (p.rank?'':guideReferences?.talents(p)||'')+
 '<h4'+(p.rank?'':' id="raid-profile-gear" tabindex="-1"')+'>Экипировка · '+(p.rank?'Murlok':'Оружейная')+'</h4><div class="pitems">'+p.items.map(it=>'<div><small>'+esc(it.slot)+(it.ilvl?' · '+it.ilvl:'')+'</small>'+itemName(it)+'</div>').join('')+'</div>','large');
}

const macros=!mw?[
 [116705,'Прерывание по фокусу','Прерывает заклинание противника в фокусе. Если живого вражеского фокуса нет, использует обычную цель.','[@focus,harm,nodead][]'],
 [116844,'Круг под курсором','Мгновенно ставит «Круг мира» в указанную точку. Убедись, что талант выбран.','[@cursor]'],
 [115078,'Паралич по наведению','Используй контроль на противнике под курсором, сохраняя основную цель.','[@mouseover,harm,nodead][]'],
 [116841,'Тигриное рвение','Сними замедление с союзника под курсором. Без союзника под курсором ускорение получишь ты.','[@mouseover,help,nodead][@player]'],
 [218164,'Снятие яда и болезни','Если выбрана «Детоксикация», сними яд или болезнь с союзника под курсором либо с себя.','[@mouseover,help,nodead][@player]'],
 tank?[325153,'Взрывной бочонок','Брось бочонок в точку под курсором. Только для сборок с этим талантом.','[@cursor]']:[115078,'Паралич по фокусу','Останови противника в фокусе. Без подходящего фокуса сработает обычный выбор цели.','[@focus,harm,nodead][]']
]:[
 [115151,'Туман по наведению','Наведи курсор на рамку союзника. Если подходящей цели под курсором нет, сработает обычный выбор цели.','[@mouseover,help,nodead][]'],
 [116849,'Кокон без смены цели','Защити союзника под курсором, сохраняя текущую цель для атак.','[@mouseover,help,nodead][]'],
 [115450,'Рассеивание','Наведи курсор на союзника с негативным эффектом. Для ядов и болезней возьми дополнительный талант.','[@mouseover,help,nodead][]'],
 [116844,'Круг под курсором','Установи «Круг мира» сразу в точке под курсором. Перед применением наведи его на землю.','[@cursor]'],
 [115078,'Паралич по фокусу','Контроль противника в фокусе. Если подходящего фокуса нет, заклинание пойдёт в текущую цель.','[@focus,harm,nodead][]'],
 [399491,'Дар Шей-луна по наведению','Для билда с «Даром Шей-луна». Дай прямое лечение тому, на чью рамку наведён курсор.','[@mouseover,help,nodead][]']
];
const menuSpecs=()=>$$('.specnav a').map(x=>'<a class="menu-spec" href="'+x.getAttribute('href')+'" '+(x.hasAttribute('aria-current')?'aria-current="page"':'')+'>'+x.innerHTML+esc(x.dataset.tip)+'</a>').join('')+'<div class="menu-separator"></div>';
const macroText=([id,,,rule])=>'#showtooltip\n/cast '+rule+' '+spells[id].name;
function renderMacros(){
 $('#macroBody').innerHTML='<p class="sub">Для русского клиента. Открой /macro, создай новый макрос, вставь текст и перетащи значок на панель. Проверь выбор цели вне боя.</p><div class="macros">'+macros.map((x,i)=>detail('<span class="together">'+pic(spells[x[0]])+x[1]+'</span>','<p>'+x[2]+'</p><pre>'+esc(macroText(x))+'</pre>'+btn('macro:'+i,'Скопировать макрос','copy'))).join('')+'</div><p class="section-note">'+(tank?'Отслеживай объём отложенного урона, заряды отваров и доступность личной защиты. Расположи полосы здоровья противников так, чтобы замечать потерю угрозы.':!mw?'Тебе нужны хорошо заметные шкалы энергии и ци. Рядом размести восстановление «Зенита» и «Неистовых кулаков».':'Поставь рамки группы рядом с персонажем. Включи отображение отрицательных эффектов и своих туманов. Выведи на панель отслеживания «Громовой чай», «Исцеляющий кокон» и призыв Небожителя.')+'</p><div class="credit">'+link(refs.macros,'Интерфейс и макросы Method')+'</div>'
}
function renderPatch(){
 const changes=tank?[
 [322507,'Божественный отвар','На PTR усиливает «Пошатывание» на 20% на 16 секунд и позволяет откладывать магический урон. В корректировке от 15 декабря эффективность против магии снижена со 100% до 80%.'],
 [1241059,'Небесное насыщение','На PTR снижает получаемый урон на 30% на 16 секунд. При смене талантов учитывай разницу между снижением урона и отсрочкой через «Пошатывание».'],
 [450508,'Мастер гармонии','«Чистый дух» после активации «Божественного отвара» или «Небесного насыщения» распределяет накопленную жизненную силу каждые две секунды. За ресурсом можно следить в менеджере восстановления.'],
 [100784,'Нокаутирующий удар','В интерфейсе добавлена подсветка при сбросе восстановления удара от четырёх частей комплекта.']
 ]:!mw?[
 [392983,'Удар Владыки Ветра','На тестовом сервере урон увеличен на 30%. Обновлена иконка способности.'],
 [1249625,'Зенит','С талантом «Чехол от рога для питья» внутреннее время восстановления увеличено вместе с длительностью эффекта. Это помогает не запустить усиление повторно, пока предыдущее ещё действует.'],
 [1261703,'Отвар тигриной силы','Третий ранг усиливает урон топота «Зенита» по одной цели на 80%.'],
 [450615,'Шадо-Пан','Урон «Серии ударов» повышен на 50%. Финальный выбор ветки зависит от баланса перед запуском.'],
 [1248989,'Проводник Небожителей','Урон «Небесного проводника» повышен на 125%. Эффективность помощи Небожителей от «Внутреннего единства» теперь 100% вместо 200%.']
 ]:[
 [467293,'Лечение и щиты','В PvE общее исцеление и поглощение снижены на 15%. Отдельные изменения на −15% указаны для лечения от Ancient Teachings и «Пути Журавля». В ключах проверь, где к урону в ближнем бою придётся добавить прямое лечение.'],
 [115869,'Маначай','Базовая скорость поддержания выше на 20%. «Будоражащий отвар» даёт 40% вместо 50%. Талант «Яства» даёт три заряда вместо пяти.'],
 [443028,'Проводник Небожителей','Урон «Небесного проводника» повышен на 125%. Эффективность помощи Небожителей от «Внутреннего единства» снижена с 200% до 100%. Повторные срабатывания продлевают «Сердце Нефритовой Змеи».'],
 [450508,'Мастер гармонии','Запас жизненной силы увеличен со 100% до 300% максимального здоровья. С талантом «Чистый дух» «Громовой чай» высвобождает 20% запаса каждые две секунды в течение восьми секунд или до его исчерпания.'],
 [1260511,'Купель духа','Эффект всегда выбирает до пяти доступных целей. Если союзник уже полностью здоров, его лечение больше не переходит к другому игроку.']
 ];
 $('#patchBody').innerHTML='<p class="sub">Blizzard ориентируется на середину февраля 2027 года. Дата может измениться. Третий сезон начнётся после выхода обновления. Сборки и BiS второго сезона относятся к патчу 12.1.7. Перед импортом на 12.2 проверь финальное дерево талантов.</p><div class="patchgrid"><div class="changes">'+changes.map(([id,n,t])=>'<div class="priority">'+pic(spells[id])+'<div><h4>'+n+'</h4><p>'+t+'</p></div></div>').join('')+'</div><div class="panel"><div class="overline">Комплект третьего сезона</div>'+bonus(gear.ptr)+'<div class="credit">'+link(gear.sources.ptr,mw?'Разбор Swirl':'Изменения комплекта')+'</div></div></div>'+
 detail('Третий сезон и подготовка к переходу','<p>В The Worldcore ожидаются восемь боссов, включая Ксал’атат. В пуле ключей заявлены Thraegar’s Stand, Подгнилье, Железные доки, Кровавые катакомбы, Каменные Недра, Ульдаман: Наследие Тира, Терраса Магистров и Пещеры Маисары.</p><p>Сохрани сборки второго сезона отдельно. После выхода обновления заново проверь очки талантов и рассеивания для новых подземелий. Не разбирай комплект второго сезона, пока не сравнишь бонусы двух и четырёх частей на своём персонаже.</p>')+
 '<div class="credit">'+link(refs.ptr,'Официальные изменения PTR')+link(refs.road,'Сроки выхода от Blizzard')+'<a class="link" href="#talents">К билдам 12.1.7</a></div>';
}
const library=[
 ['Билды и игра за монаха',[[mBase,'Гайд по специализации · Method'],[refs.talent,'Таланты и импорт · Method'],[refs.rotation,GUIDE.rot+' · Method'],[refs.macros,'Макросы · Method'],...(mw?[['https://www.youtube.com/watch?v=UOSfwF00VSE','Видео по М+ · LBNinja7 (EN)']]:[[gear.sources.qe,'Сравнение урона · Raidbots']])]],
 ['Экипировка и тактика',[[gear.sources.bis,'Экипировка · Wowhead'],[gear.sources.enchants,'Камни и чары · Wowhead'],[gear.sources.drops,'Добыча · Method'],[tips.mythic[0].source,'Ключи · Wowhead'],[tips.raid[0].source,'Рейдовые боссы · Wowhead'],...(mw?[['https://www.icy-veins.com/wow/mistweaver-monk-pve-healing-mythic-plus-tips','Подземелья · Icy Veins']]:[])]],
 ['Статистика и патчи',[[ladder.source,'Топ М+ · Murlok'],[ladder.sources.raidTalents,'Рейдовые таланты · Archon'],[refs.logs,'Статистика · Warcraft Logs'],[refs.road,'Планы Blizzard'],[refs.ptr,'Изменения 12.2 · Blizzard'],['https://www.raidbots.com/static/data/live/talents.json','Данные талантов · Raidbots']]]];
function renderLibrary(){
 $('#sourceBody').innerHTML='<div class="tiles">'+library.map(([title,items])=>'<div><h4>'+title+'</h4>'+items.map(([u,t])=>link(u,t)).join('')+'</div>').join('')+'</div>'+(guideReferences?.audit()||'')+'<p class="section-note small">Материалы сверены 22 декабря 2026 года. Рейтинг и предметы сохранены на эту дату. Профили на внешних сайтах обновляются самостоятельно. Названия способностей и предметов приведены для русского клиента. Иконки взяты из базы Wowhead, портреты из Оружейной Blizzard.</p>';
}
let toastTimer;
function notify(msg){const t=$('#toast');t.textContent=msg;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),2300)}
async function copyText(value,message='Скопировано'){
 let ok=false;
 try{await navigator.clipboard.writeText(value);ok=true}catch{
 const area=document.createElement('textarea');area.value=value;area.className='clipboard';(dialog.open?$('#modal'):document.body).append(area);area.select();
 try{ok=document.execCommand('copy')}catch{}area.remove()
 }
 if(ok){if(dialog.open){let t=$('#dialogStatus');if(!t){t=document.createElement('p');t.id='dialogStatus';t.role='status';$('.dialogHead').append(t)}t.textContent=message;setTimeout(()=>t.remove(),2300)}else notify(message)}
 else{openDialog('Скопируй текст вручную','<textarea class="manual" readonly>'+esc(value)+'</textarea>');$('.manual').select()}
}
function openDialog(title,markup,cl=''){
 closePop();$('#hover').hidden=true;$('#dialogStatus')?.remove();$('#modalName').textContent=title;$('#modal').innerHTML=markup;dialog.className=cl;
 if(!dialog.open)dialog.showModal();else if(!dialog.contains(document.activeElement))$('.dialogHead [data-action=close]').focus({preventScroll:true});dialog.scrollTop=0;
}
function closePop(){
 $$('.opener').forEach(x=>{x.setAttribute('aria-expanded','false');$('#'+x.getAttribute('aria-controls')).hidden=true});
}
function loadMode(){
 renderModes();renderBuild();renderSteps();renderStats();renderFights();renderGear();window.updateMonkPlan?.()
}
function switchMode(key){
 if(mode!==key){mode=key;fight=0;slot='';kind='best';loadMode()}
}
function goBuild(id){
 const b=builds.find(x=>x.id===id);if(!b)return;
 choice[modeOf(b)]=id;tree='spec';
 if(modeOf(b)===mode){renderBuild();renderSteps()}else switchMode(modeOf(b))
}
const searchIndex=[
 ...Object.entries(guideTitles).map(([id,t])=>[t,'Специализация монаха','changespec:'+id,'<img class="spIcon" alt="" src="assets/'+id+'.jpg">',id]),
 ...Object.entries(sections).map(([id,[label,icon]])=>[label,'Раздел гайда','jump:'+id,ic(icon),id]),
 ...LIBRARY.addons.filter(a=>a.roles.includes(spec)).map(a=>[a.name,'Аддоны · '+a.group,'addon:'+LIBRARY.addons.indexOf(a),ic('layout-grid'),'аддон '+a.purpose]),
 ...builds.map(x=>[x.title,x.mode+' · '+x.hero,'resultbuild:'+x.id,ic('network'),x.id]),
 ...players.concat(raidExample).map(p=>[p.name,p.region+' · '+p.realmRu,'player:'+playerKey(p),portrait(p),p.realm]),
 ...Object.entries(tips).flatMap(([m,list])=>list.map((x,i)=>[x.name,x.mechanic,'fightgo:'+m+':'+i,pic(x),x.en+' '+x.tip])),
 ...macros.map((x,i)=>[x[1],'Макрос · '+spells[x[0]].name,'showmacro:'+i,pic(spells[x[0]]),'макросы']),
 ...Object.values(spells).map(s=>[s.name,'Способность · '+(s.en?s.en+' · ':'')+'ID '+s.id,'spell:'+s.id,pic(s),s.en||'']),
 ...Array.from(itemIndex.values()).map(x=>[x.name,x.slot+' · '+x.en+' · ID '+x.id,'founditem:'+x.id,pic(x),x.source||'']),
 ...(guideReferences?.entries()||[])
];
const searchKeys=searchIndex.map(([name,tag,action,,extra])=>{
 const names=[name],entry=/^(spell|founditem|reference):/.test(action);
 if(entry)names.push(...tag.split(' · ').slice(-2),action.split(':').pop());
 return {text:normalize([name,tag,extra].join(' ')),names:names.map(normalize),entry}
});
function results(q=''){
 const query=normalize(q),words=query.split(/\s+/).filter(Boolean),direct=[],exact=[],more=[];
 if(words.length)searchKeys.forEach(({text,names,entry},i)=>{
  if(words.every(w=>text.includes(w)))(names.includes(query)?(entry?direct:exact):more).push(searchIndex[i])
 });
 const all=words.length?direct.concat(exact,more):searchIndex.slice(0,14);
 $('#results').innerHTML=all.slice(0,40).map(([n,t,a,i])=>'<button data-action="'+a+'">'+i+'<span>'+esc(n)+'<small>'+esc(t)+'</small></span></button>').join('')+(all.length>40?'<small>Показаны первые 40 результатов. Уточни запрос.</small>':'')||'<p class="empty">Ничего не найдено. Попробуй часть названия или ID.</p>';
}
function search(){
 openDialog('Поиск по гайду','<label class="searchbox">'+ic('search')+'<input autocomplete="off" type="search" aria-label="Поиск по гайду" id="query" placeholder="Название RU / EN, ID или ник"></label><div id="results"></div>','searchdialog');
 results();$('#query').focus()
}
function jump(id){
 if(dialog.open)dialog.close();location.hash=id;$('#'+id).scrollIntoView({block:'start'})
}
function keepPosition(el,fn){
 const parent=el.closest('.chapter'),prev=parent?.getBoundingClientRect().top;const focus=el.dataset.action;
 fn();if(parent){const delta=parent.getBoundingClientRect().top-prev;if(delta)window.scrollBy({top:delta,behavior:'instant'});if(focus)parent.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true})}
}
function selectAction(el){
 const [act,v,i]=el.dataset.action.split(':');
 switch(act){
 case 'menu':openDialog('Разделы гайда',menuSpecs()+'<div class="menuList">'+menu(false)+'</div>');break;
 case 'search':search();break;
 case 'close':dialog.close();break;
 case 'mode':keepPosition(el,()=>switchMode(v));if(location.hash.startsWith('#build-'))history.replaceState(null,'','#build-'+current().id);break;
 case 'build':keepPosition(el,()=>goBuild(v));if(location.hash.startsWith('#build-'))history.replaceState(null,'','#build-'+v);break;
 case 'tree':tree=v;keepPosition(el,()=>$('#treeHost').innerHTML=treeView(current()));break;
 case 'node':{const node=[...trees.class,...trees.spec,...(trees.harmony||[]),...(trees.conduit||[]),...(trees.shadopan||[])].find(n=>n.id===+v);spellInfo(node.type==='tiered'?node.spells.slice(0,1):node.spells,node);break}
 case 'spell':spellInfo([+v]);break;
 case 'reference':guideReferences?.show(v,i);break;
 case 'copybuild':copyText(current().code,'Код билда скопирован');break;
 case 'share':{const url=new URL(location.href);url.hash='build-'+current().id;copyText(url.href,'Ссылка на билд скопирована');break}
 case 'fight':fight=Number(v);keepPosition(el,renderFights);break;
 case 'kind':kind=v;slot='';keepPosition(el,renderGear);break;
 case 'sup':sup=v;keepPosition(el,renderSupplies);break;
 case 'own':{
 const id=+v;if(owned.has(id))owned.delete(id);else owned.add(id);
 try{localStorage.setItem(storageKey,JSON.stringify([...owned]))}catch{notify('Отметка сохранена только до закрытия страницы')}
 const top=el.getBoundingClientRect().top;renderGear();
 const b=$('[data-action="own:'+id+'"]');if(b){window.scrollBy({top:b.getBoundingClientRect().top-top,behavior:'instant'});b.focus({preventScroll:true})}else if(!$('#gearBody .grow:not(.th)'))$('.filters').scrollIntoView({block:'center'});
 break}
 case 'item':copyText(itemIndex.get(+v).name,'Название скопировано');break;
 case 'expand':limit=50;renderRanking();($$('#ranking button.prow')[5]||$('#ranking [data-action="collapse"]'))?.focus();break;
 case 'collapse':limit=5;renderRanking();jump('players');$('#playerQuery')?.focus({preventScroll:true});break;
 case 'player':playerInfo(getPlayer(v));break;
 case 'pcopy':copyText(getPlayer(v).code,'Код скопирован');break;
 case 'macro':copyText(macroText(macros[+v]),'Макрос скопирован');break;
 case 'addon':window.findAddon(+v);break;
 case 'jump':jump(v);break;
 case 'changespec':location.href=(v==='mistweaver'?'index':v)+'.html'+(mode==='raid'?'?mode=raid':'');break;
 case 'resultbuild':goBuild(v);jump('talents');break;
 case 'fightgo':switchMode(v);fight=+i;renderFights();jump('encounters');break;
 case 'showmacro':$$('#macroBody details').forEach((el,k)=>el.open=k===+v);jump('macros');break;
 case 'founditem':{const x=itemIndex.get(+v);openDialog('Предмет · '+x.slot,itemName(x)+'<p class="small">'+esc(x.en)+' · ID '+v+'</p><p>'+(x.source?sourceCell(x):'Из экипировки одного из игроков')+'</p>'+(x.stats?.length?'<p>'+esc(x.stats.join(' · '))+'</p>':'')+(x.tierName?'<p>Катализатор · '+link(x.tierUrl,x.tierName)+'</p>':'')+'<div class="credit">'+link(x.url,'Открыть на Wowhead')+'</div>');break}
 }
}
document.addEventListener('click',e=>{
 $('#hover').hidden=true;
 const opener=e.target.closest('.opener'),b=e.target.closest('[data-action]'),a=e.target.closest('a');
 if(opener){const p=$('#'+opener.getAttribute('aria-controls')),show=p.hidden;closePop();p.hidden=!show;opener.setAttribute('aria-expanded',String(show));return}
 closePop();
 if(b)selectAction(b);
 if(a&&a.hash&&a.getAttribute('href').startsWith('#')&&dialog.open)dialog.close();
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
});
document.addEventListener('input',e=>{
 if(e.target.id==='query')results(e.target.value);
 if(e.target.id==='playerQuery'){playerQuery=e.target.value;limit=5;renderRanking()}
});
document.addEventListener('change',e=>{
 const {id,value,checked}=e.target;
 if(id==='slot'||id==='missing'){if(id==='slot')slot=value;else ownedOnly=checked;renderGear();$('#'+id).focus({preventScroll:true})}
 if(id==='raidOnly'||id==='region'){if(id==='region')region=value;else raidOnly=checked;limit=5;renderRanking()}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){closePop();$('#hover').hidden=true}
 if(e.key==='Enter'&&e.target.id==='query'&&!e.isComposing){e.preventDefault();$('#results button')?.click()}
 if((e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'))&&!dialog.open&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();search()}
});
function showTip(el){
 if(dialog.open)return;
 const t=$('#hover'),r=el.getBoundingClientRect();t.textContent=el.dataset.tip;t.hidden=false;
 t.style.left=Math.max(8,Math.min(innerWidth-t.offsetWidth-8,r.left+r.width/2-t.offsetWidth/2))+'px';t.style.top=(r.top-t.offsetHeight-9<76?r.bottom+9:r.top-t.offsetHeight-9)+'px';
}
document.addEventListener('pointerover',e=>{const el=e.target.closest('[data-tip]');if(el&&e.pointerType==='mouse')showTip(el);else $('#hover').hidden=true});
document.addEventListener('focusin',e=>{const el=e.target.closest('[data-tip]');if(el&&el.matches(':focus-visible'))showTip(el);else $('#hover').hidden=true});
function navUpdate(){
 const cur=$$('main section[id]').filter(x=>x.getBoundingClientRect().top<=135).pop()?.id||'overview';
 const to=window.scrollY+innerHeight>=document.documentElement.scrollHeight-4?'sources':cur;
 const a=to==='character'&&$('.enterChar').offsetWidth?null:$('.desk>a[href="#'+to+'"]')||$('.desk .opener');
 $$('.desk [aria-current]').forEach(x=>{if(x!==a)x.removeAttribute('aria-current')});
 a?.setAttribute('aria-current','location');
 $('#current').textContent=to==='patch'?'12.2 PTR':'12.1.7';$('.live').classList.toggle('ptr',to==='patch');$('.patch.opener').setAttribute('aria-label',$('#current').textContent+' · Версии игры')
}
let tick=false;
window.addEventListener('scroll',()=>{$('#hover').hidden=true;if(!tick)requestAnimationFrame(()=>{navUpdate();tick=false});tick=true},{passive:true});
function onHash(){
 const b=builds.find(x=>location.hash==='#build-'+x.id);
 if(b){goBuild(b.id);$('#talents').scrollIntoView({block:'start',behavior:'instant'})}
}
loadMode();renderSupplies();renderPlayers();renderMacros();renderPatch();renderLibrary();navUpdate();
window.addEventListener('hashchange',onHash);
window.addEventListener('load',()=>{onHash();const id=location.hash.slice(1);if(sections[id])document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'})});
