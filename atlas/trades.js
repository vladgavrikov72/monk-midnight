/* Atlas V17 · Midnight · calculations use the player's inputs in gold. */
window.AtlasTrades=(()=>{
'use strict';
const h=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roots='https://www.wow-professions.com/',wh='https://www.wowhead.com/ru/';
const guide=k=>roots+'guides/wow-'+k+(k==='archaeology'?'-guide':'-leveling-guide');
const link=(href,name)=>'<a target="_blank" rel="noopener noreferrer" href="'+h(href)+'">'+h(name)+' ↗</a>';
const read=(k,def)=>{try{return JSON.parse(localStorage.getItem('atlas-trades-1-'+k))??def}catch{return def}};
const save=(k,v)=>{try{localStorage.setItem('atlas-trades-1-'+k,JSON.stringify(v));return true}catch{return false}};
const prof={
alchemy:['Алхимия','Зелья, настои и трансмутация','herbalism','1–20 Начни с луносветского лечебного зелья. Часть первой партии оставь на переработку зелий.|20–50 Сделай по одному новому рецепту у учителя. Оставшиеся очки добирай лечебным зельем, пока оно даёт навык.|50–100 Выбери настой, зелье или трансмутацию своей ветки. После 80 сравнивай затраты за очко навыка. Настои дают по два очка до 90.','Зелья / Potion Prowess|Настои и их длительность / Fluent in Flasks|Трансмутация / Transmutation Authority|Общие бонусы / Alchemical Mastery','Для постоянных рейдов начни с настоев. Перед большой партией сравни расход трав на один готовый флакон с ценой той же редкости на аукционе.','M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8M11 17h1'],
blacksmithing:['Кузнечное дело','Латы, оружие и инструменты','mining','1–15 Выплави слитки сверкающей меди. Заранее купи сияющий плавень.|15–50 Открывай рецепты у учителя, делай по одному предмету ради бонуса за первое изготовление.|50–70 Переходи на сплав высокой пробы. Потребуются слитки меди, серебряная руда и плавень.|70–100 Для заказов выбери один тип лат, оружия или профессионального снаряжения. Проверь доступные рецепты до покупки материалов.','Инструменты / Craftsmithing|Общие бонусы / The Old Ways|Латы / Armorsmithing|Оружие / Weaponsmithing','Если делаешь латы для себя, выбери одну ячейку снаряжения. Учитывай цену руды даже при собственной добыче, иначе переплавка будет казаться бесплатной.','M4 20l8-10 3 3-9 9zM8 5l4-3 9 8-4 4-6-6-4 1z'],
enchanting:['Наложение чар','Чары, масла и распыление','tailoring','1–25 Распыляй ненужные предметы Midnight. Сравни цену пыли и медных жезлов, если решишь докачаться изготовлением жезлов.|25–62 Изучи чары для шлема, колец и плеч. Для первых очков после 25 подойдёт и талассийское масло феникса.|62–90 Выбирай доступные рецепты, пока они дают навык. После 80 проверь альтернативы чарам для колец.|90–100 Перейди на чары для оружия. Сверь цену осколков и кристаллов с ценой готового свитка.','Чары экипировки / Elevating Equipment|Масла, жезлы и расходники / Transitories, Tonics, and Tools|Распыление / Disenchanting Delegate|Эффективность / Spellbound Shatterer','Для продажи чар добавь стоимость свитка в прочие расходы, если он нужен. Для распыления сравни стоимость добытых реагентов с ценой предмета у торговца.','M3 19L16 6l3 3L6 22zM12 10l3 3M5 3v6M2 6h6M20 14v6m-3-3h6M17 1v2'],
engineering:['Инженерное дело','Устройства, очки и инструменты','mining','1–16 Изготовь поющие шестеренки из медной и оловянной руды с проволочным каркасом.|16–25 Перерабатывай компоненты, собери первые варианты очков из вечноядер.|25–45 Для открытия схем вложи 10 очков в Recycling и открой Resourcefulness. Сделай звёздочки и зубчатые колёса.|45–80 Открывай через переработку рецепты кель’дорайского снаряжения и создавай доступные предметы.|80–100 Подбери заказы на инструменты или боевое снаряжение своей ветки.','Инструменты / Market Mobility|Боевое снаряжение / Combat Analytics|Переработка / Recycling|Боты и устройства / Bits and Bots','Для начала выгоднее открыть доступ к схемам переработки. Сравни цену рулонов льна, медных слитков и пигмента перед каждой серией.','M9 2h6l1 4 4 1 2 5-3 3 1 4-5 3-3-2-3 2-5-3 1-4-3-3 2-5 4-1zM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
inscription:['Начертание','Чернила, трактаты и оружие','herbalism','1–20 Измельчай травы Midnight. Сохрани пигменты для следующего этапа.|20–35 Смешай многоцветные и сиеновые чернила. Затем изготовь первые жезлы, трость и фонарь.|35–50 Забирай новые рецепты у учителя, закрывай бонусы первого изготовления.|50–100 Начни с трактата по начертанию. При изготовлении можно открыть остальные трактаты. Проверяй заказы на них и оружие.','Оружие и инструменты / Blueprints|Общие бонусы / Calm Hands|Реагенты и готовые изделия / Perfected Products|Карты Новолуния / Darkmoon Curiosity','Для продажи чернил записывай реальный выход пигментов за несколько измельчений. Для трактатов проверь доступные заказы и плату заказчика.','M3 22L17 7M7 17Q4 6 21 2L19 10l-6 2 4 1-5 4zM3 22h7'],
jewelcrafting:['Ювелирное дело','Самоцветы, кольца и ожерелья','mining','1–14 Просеивай недорогую руду. Используй самоцветную пыль и кристаллическое стекло для первых линз.|14–50 Учи рецепты каждые несколько очков и изготавливай по одному предмету ради бонуса.|50–65 Изготавливай кубки для монологов из кристаллического стекла.|65–100 Сравни огранку доступных алмазов с заказами на эпические кольца и ожерелья.','Эффективность / Thoughtful Throughput|Огранка / Glamorous Gems|Кольца и ожерелья / Alluring Accessories|Просеивание и реагенты / Proficient Processor','Для заказов сосредоточься на одном виде украшений. Для огранки сравни стоимость готового камня с продажей исходного самоцвета.','M2 9l5-6h10l5 6-10 12zM2 9h20M12 21L8 9l4-6 4 6z'],
leatherworking:['Кожевничество','Кожа, кольчуга и накладки','skinning','1–7 Изготовь кожаные и чешуйчатые наручи. Для обоих рецептов нужны и кожа, и чешуя.|7–60 Отфильтруй бонусы первого изготовления. Возвращайся к учителю каждые 5–10 очков навыка.|60–91 Проверь, какие накладки и дополнительные реагенты уже изучены. Схемы могут требовать задания или очков знаний.|91–100 Заказы на эпическую броню дают по три очка навыка. Проверь заявки покровителей.','Эффективность / Learned Leatherworker|Кожаная броня / Lasting Leather|Кольчуга / Safeguarding Scales|Накладки и инструменты / Flawless Fortes','Для своего героя выбери кожу или кольчугу по типу брони. Остатки второго вида материала оцени отдельно перед продажей.','M8 3Q12 8 16 3l5 4-4 4v4l4 4-5 3q-4-5-8 0l-5-3 4-4v-4L3 7zM10 11h4m-4 4h4'],
tailoring:['Портняжное дело','Ткань, рулоны и вышивки','enchanting','1–25 Сотки рулоны светлого льна, оставь запас сребролистной нити.|25–50 Сделай насыщенные рулоны, затем первые изделия учителя и наплечники.|50–65 Переходи на чародейские нити из льна. В расчёт включи вечнопоющую пыль.|65–100 Если доступны выкройки подкладок, используй их до 90. Дальше проверь поварские колпаки и заказы на тканевую броню.','Тканевая броня / Sin’dorei Finery|Редкие рулоны / Nimble Needlework|Добыча ткани / Fabric Specialist|Эффективность / Fiber Arts','Если часто убиваешь противников ради ткани, начни с Fabric Specialist. Сравни цену рулона и стоимость ткани с нитью перед переработкой.','M4 4h16v3H4zM4 17h16v3H4zM6 7v10M18 7v10M6 12l12-4M6 16l12-4'],
herbalism:['Травничество','Травы для зелий и чернил','alchemy','1–30 Включи поиск трав и собирай всё по пути. Раньше остальных перестанет давать навык тихоцвет.|30–60 Переходи на остальные травы. Не пропускай пышные и насыщенные энергией растения.|60–100 Обычные растения уже серые. Ищи пышные и усиленные разновидности.','Сбор верхом / Botany|Объём и качество / Bountiful Harvests|Перегрузка усиленных растений','Для сбора верхом вложи 40 очков в Botany. Друиду в облике птицы удобнее сразу развивать Bountiful Harvests.','M3 22L17 8M6 18Q2 5 21 3q0 17-15 15M10 15l7-1M11 14V9'],
mining:['Горное дело','Руда для слитков, камней и механизмов','blacksmithing','1–30 Включи поиск минералов. Разрабатывай встреченные залежи меди, олова и серебра.|30–60 Обычные залежи ещё дают навык. Приоритет у богатых, усиленных и протяжённых жил.|60–100 Выбирай богатые залежи, жилы и насыщенные энергией месторождения. Обычная руда годится на продажу.','Добыча верхом / Meticulous Mining|Качество руды / Plentiful Ores|Перегрузка залежей / Over-LODED','Для сбора верхом вложи 40 очков в Meticulous Mining, затем до 50 в Plentiful Ores. Дальнейшие очки направляй в руду, которую чаще продаёшь.','M3 20L16 7l2 2L5 22zM3 5Q15 1 21 17L11 9zM15 5l3-3 3 3-3 3'],
skinning:['Снятие шкур','Кожа, чешуя и приманки','leatherworking','Выучи профессию у Tyn и надень нож для снятия шкур. Забирай добычу с убитых зверей, затем снимай шкуру.|Для сбора выбери кожу или чешую и сравни, сколько получаешь за десять минут. Не трать время на врагов, которых долго убивать.|Для редкой добычи открой приманки, проверь места призыва и бери нож с бонусом к редкой добыче перед охотой.','Шкуры и чешуя / Thorough Tanning|Редкие материалы / Gainful Gathering|Следопыт и приманки / Talented Tracker','Для массового сбора начни с 10 очков Thorough Tanning и выбери Lasting Leather или Superb Scales. Для охоты на призывных зверей развивай Talented Tracker.','M2 20l7-7 3 3-7 7zM9 13Q13 4 22 2q-1 10-10 14M7 11l7 7'],
cooking:['Кулинария','Еда для группы и личные усиления','fishing','1–25 Готовь пряные бисквиты из масла и специй.|25–35 Переходи на инжир со скверноягодами. Проверь запас растительного белка и овощей.|35–100 Изучи сытную еду. Оставь часть приготовленных ранее блюд для её создания.','Личные блюда|Сытная еда|Групповые пиры','Порции зависят от навыка. В расчёте укажи итоговое количество еды после готовки. Перед рейдом сравни цену одной порции и долю стоимости пира на человека.','M3 10h18q0 9-9 9t-9-9M8 21h8M7 7q-2-3 0-5M12 7q-2-3 0-5M17 7q-2-3 0-5'],
fishing:['Рыбная ловля','Рыба, филе и наживки','cooking','1–75 Начни на берегу у Луносвета или в Лесах Вечной Песни.|75–150 Останься у города для быстрой прокачки. Косяки выбирай ради нужной рыбы.|150–225 Добавь водоёмы Зул’Амана.|225–300 Отправляйся в Харандар или оставайся у привычного берега, если там нет помех.','Открытая вода|Рыбные косяки|Наживки и лески','Сравни цену целой рыбы и филе. До разделки проверь, нужна ли эта рыба для приманок или редких блюд.','M7 12Q14 2 22 12q-8 10-15 0L2 7v10zM16 8q-4 4 0 8M18 12h.2'],
archaeology:['Археология','Коллекции предыдущих дополнений',null,'Обучись археологии в столице фракции. Включи отображение раскопок на карте и лети в отмеченную область.|1–750 Начни на Расколотых островах. Используй «Исследование», двигайся по направлению прибора и собирай фрагменты.|750–950 Перемещайся в Зандалар и Кул-Тирас. Последние 150 очков дают раскопки и сборка артефактов этих регионов.','Раскопки|Фрагменты и артефакты','Это коллекционная профессия прошлых дополнений. Отдельной ветки и рецептов Midnight в этом маршруте нет.','M4 21l8-8M2 18l4 4M9 12l5-5 4 4-5 5zM14 7l3-5 5 5-4 4M16 5l4 4']
};
const gather=['herbalism','mining','skinning'],extra=['cooking','fishing','archaeology'];
const group=k=>gather.includes(k)?'Сбор':extra.includes(k)?'Дополнительная':'Производство';
const zone={'2393':'Луносвет','2395':'Леса Вечной Песни','2437':'Зул’Аман','2536':'Атал’Аман','2413':'Харандар','2444':'Буря Бездны','2405':'Буря Бездны'};
const names=()=>Object.fromEntries((window.SPECS||[]).map(s=>[s.cls,s.className]));
const badge=k=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+prof[k][6]+'"/></svg>';
const tag=k=>'<a class="tx-tag" href="#trades/'+k+'">'+badge(k)+prof[k][0]+'</a>';
let book=null,ac=null,profile='warrior',live=null;
const button=(k,caption)=>'<button type="button" data-tx-action="'+k+'">'+h(caption)+'</button>';
const select=(id,caption,entries,selected)=>'<label>'+caption+'<select data-tx-select="'+id+'">'+entries.map(([a,b])=>'<option value="'+h(a)+'" '+(a===selected?'selected':'')+'>'+h(b)+'</option>').join('')+'</select></label>';
function classes(cls){
 const list=names();profile=Object.hasOwn(list,cls)?cls:Object.hasOwn(list,read('class',''))?read('class',''):'warrior';
 save('class',profile);
 const pair=['warrior','paladin','death-knight'].includes(profile)?['blacksmithing','mining','Латы и оружие из своей руды. Если заказываешь готовые латы, руду можно использовать в ювелирном деле.']:['mage','warlock','priest'].includes(profile)?['tailoring','enchanting','Сшей тканевую броню. Ненужные вещи разбери на реагенты для чар.']:['shaman','hunter','evoker'].includes(profile)?['leatherworking','skinning','Для кольчуги выбирай ветку Safeguarding Scales. Чешую добывай со зверей, запасы кожи тоже пригодятся.']:['leatherworking','skinning','Для кожаных доспехов выбери Lasting Leather. Запасай и кожу, и чешую для стартовых изделий.'];
 const alt={druid:'Облик птицы упрощает сбор трав. Для золота в открытом мире возьми травничество и горное дело.',hunter:'Для изготовления ружей пригодится инженерное дело, а для луков — начертание.',rogue:'Если броню получаешь в подземельях, алхимия с травничеством обеспечит зелья к ключам.',shaman:'Если закрываешь несколько ролей, подумай о ювелирном деле ради колец и камней.'};
 return '<section class="tx-advisor"><div>'+select('class','Твой класс',Object.entries(list),profile)+'<p>Выбери до двух основных профессий. Кулинария и рыбалка не занимают эти места.</p></div><div><h2>'+h(list[profile])+' · для экипировки</h2><div class="tx-links">'+tag(pair[0])+tag(pair[1])+'</div><p>'+pair[2]+'</p><p>'+h(alt[profile]||'Для регулярных походов в ключи можно взять травничество и алхимию ради своих зелий и настоев.')+'</p></div></section>';
}
function overview(cls){
 return classes(cls)+['Производство','Сбор','Дополнительная'].map((g,i)=>'<h2>'+['Создание предметов','Сбор ресурсов','Дополнительные профессии'][i]+'</h2><div class="tx-grid">'+Object.keys(prof).filter(k=>group(k)===g).map(k=>'<a class="tx-card" href="#trades/'+k+'">'+badge(k)+'<div><b>'+prof[k][0]+'</b><small>'+prof[k][1]+'</small></div><span>→</span></a>').join('')+'</div>').join('');
}
const routeData={
herbalism:[['Леса Вечной Песни','Облети область по кругу. С двух сторон делай короткие петли к центру, собирая растения по мини-карте.'],['Зул’Аман','Совмещай травы и руду. У Маисары держись подальше от элитных противников, особенно при перегрузке узлов.'],['Харандар','Проверяй шляпки грибов и землю под ними. Если тратишь много времени на смену высоты, оставь только нижний круг.'],['Буря Бездны','Начни по краю карты. Возвращайся через центр и пропускай растения в плотных группах врагов.']],
mining:[['Леса Вечной Песни','Лети по периметру, осматривай уступы и дважды отклоняйся к центру. Замерь добычу за полный круг.'],['Зул’Аман','Включи поиск минералов и трав. Не задерживайся у элитных врагов Маисары и осторожно перегружай залежи.'],['Харандар','Проверяй нижний ярус. За рудой спускайся к земле, за травами поднимайся на шляпки грибов.'],['Буря Бездны','Собирай по внешнему контуру, затем пересекай середину. Переключись на богатые залежи, если обычные уже не дают навыка.']],
skinning:[['Шкуры','Обходи отмеченную на карте область за зверями, дающими кожу. Оставляй безопасный выход к началу круга.'],['Чешуя · Леса Вечной Песни','Чередуй маназмеев и дракондоров. Если бой с крупной птицей слишком долгий, возвращайся к мелким целям.'],['Охота с приманкой','Для приманки на великого зверя открой 40 очков Talented Tracker. Проверь четыре нуль-рыбы Бездны в сумках. Место призыва в Буре Бездны — 43,13 и 82,81.']],
fishing:[['На навык','Лови у Луносвета. На 150 попробуй водоёмы Зул’Амана, на 225 перемещайся в Харандар.'],['На продажу','Включи поиск рыбы, двигайся вдоль берега между косяками. Перед выездом выбери целевую рыбу по данным о косяках.']]
};
function routes(k){
 if(!routeData[k])return '';
 const anchor=k==='skinning'?'where-to-farm':k==='fishing'?'pools':'routes';
 return '<div class="tx-top"><h2>Маршруты сбора</h2>'+link(guide(k)+'#'+anchor,k==='fishing'?'Таблица косяков':'Карты маршрутов')+'</div><div class="tx-routes">'+routeData[k].map(([n,p],i)=>'<article><small>0'+(i+1)+'</small><b>'+n+'</b><p>'+p+'</p></article>').join('')+'</div><div class="tx-links"><a class="tx-tag" href="#trades/market/gather">Сколько золота в час →</a></div>';
}
const way=(m,x,y,label)=>'/way #'+m+' '+x+' '+y+' '+label;
function knowledge(k){
 const d=book[k];if(!d.ways)return '';
 const found=read('gems-'+profile+'-'+k,{}),cnt=d.ways.filter((_,i)=>found?.[i]).length;
 return '<details class="tx-box"><summary>Сокровища знаний · <span data-tx-count>'+cnt+'</span> из '+d.ways.length+'</summary><p>Порядок точек по зонам. Скопируй команду для аддона TomTom и вставь в игровой чат. Отметки сохраняются в этом браузере для класса «'+h(names()[profile])+'».</p>'+d.ways.map(([id,x,y,label],i)=>'<div class="tx-treasure"><label><input type="checkbox" data-tx-node="'+i+'" '+(found?.[i]?'checked':'')+'><span><b>'+zone[id]+' · '+x+' / '+y+'</b><small>'+h(label)+'</small></span></label>'+button('way-'+i,'/way')+'</div>').join('')+'<p>'+link(['herbalism','mining'].includes(k)?roots+'midnight/'+k+'-specialization-guide-and-builds':k==='skinning'?guide(k):roots+'midnight/'+k+'-guide','Карты и ориентиры')+'</p></details>';
}
function detail(k){
 const [name,pitch,pair,steps,branches,advice]=prof[k],d=book[k],npc=d.npc;
 const extraJob=extra.includes(k),source=roots+'midnight/'+k+'-specialization-guide-and-builds';
 return '<div class="tx-top"><a href="#trades">← Все профессии</a>'+link(guide(k),'Прокачка · WoW-Professions')+'</div><section class="tx-box"><div class="tx-top"><div><small>'+group(k)+'</small><h2>'+name+'</h2><p>'+pitch+'</p></div>'+(pair?'<div><small>Хорошая пара</small>'+tag(pair)+'</div>':'')+'</div>'+
 (npc?'<div class="tx-top"><b>Луносвет · '+h(npc[2])+' · '+npc[0]+' / '+npc[1]+'</b>'+button('trainer','Координаты /way')+'</div>':'')+'</section>'+
 '<div class="tx-columns"><section class="tx-box"><h2>Как прокачать</h2><ol>'+steps.split('|').map(s=>'<li>'+h(s)+'</li>').join('')+'</ol><small>Этапы ориентировочные. Проверяй цвет рецепта и остаток навыка в игре.</small></section><section class="tx-box"><h2>'+(extraJob?'Чем заняться':'Специализации')+'</h2>'+branches.split('|').map(z=>{const [a,b]=z.split(' / ');return '<div class="tx-branch"><b>'+h(a)+'</b>'+(b?'<small>'+h(b)+'</small>':'')+'</div>'}).join('')+'<p>'+advice+'</p>'+(!extraJob?link(k==='skinning'?guide(k)+'#specializations':source,'Развитие по очкам знаний'):'')+'</section></div>'+
 routes(k)+knowledge(k)+(d.recipes.length?'<div class="tx-top"><h2>Рецепты · '+d.recipes.length+'</h2><a href="#trades/market/'+k+'">Калькулятор →</a></div><p>Базовые материалы на одно изготовление. Открой рецепт, чтобы рассчитать закупку на всю партию.</p><div class="tx-grid">'+d.recipes.map(([id,n,items])=>'<a class="tx-recipe" href="#trades/market/'+k+'/'+id+'"><b>'+h(n)+' →</b><small>'+items.map(([,a,q])=>q+' × '+h(a)).join(' · ')+'</small></a>').join('')+'</div>':'');
}
const num=x=>String(x??'').trim()!==''&&Number.isFinite(Number(x))?Number(x):NaN;
const amount=n=>Number.isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:4}):'—';
const money=n=>Number.isFinite(n)?amount(n)+' з.':'—';
const field=(key,label,value,kind='number',hint='')=>'<label>'+h(label)+'<input data-tx-val="'+key+'" type="'+kind+'" '+(kind==='number'?'inputmode="decimal" min="0" step="any"':'maxlength="85"')+' value="'+h(value)+'" placeholder="'+h(hint)+'"></label>';
const kinds=()=>Object.keys(prof).filter(k=>book[k].recipes.length);
const makeItem=(name='',qty=1,id=0)=>({name,qty,id,price:'',have:0});
function market(k,id){
 const options=[['sale','Перепродажа'],['gather','Доход за час'],['custom','Свой рецепт'],...kinds().map(t=>[t,prof[t][0]])];
 if(!options.some(([t])=>t===k))k='sale';
 const list=Object.hasOwn(prof,k)?book[k].recipes:[],r=list.find(x=>String(x[0])===id)||list[0],code='plan-'+(r?r[0]:k),g=k==='gather',sale=k==='sale';
 const def={batches:1,output:'',price:'',fee:5,extra:0,mins:60,items:r?r[2].map(([id,name,qty])=>makeItem(name,qty,id)):[makeItem(sale?'Предмет для перепродажи':'')]};
 const stored=read(code,def),model=stored&&Array.isArray(stored.items)&&stored.items.length&&stored.items.every(a=>a&&typeof a==='object')?stored:def;
 if(r&&model.items.length===r[2].length)r[2].forEach(([id,n,q],i)=>Object.assign(model.items[i],{id,name:n,qty:q}));
 if(sale)model.items[0].qty=1;
 live={k,r,code,model,g,sale};
 return '<div class="tx-top"><h2>Аукцион и прибыль</h2>'+link('https://lootavern.com/market/retail/','Проверить цены EU и US')+'</div><p>Введи цены за штуку в золоте с учётом качества предмета. Расчёты и список покупок сохраняются в этом браузере.</p><div class="tx-fields">'+select('market','Вид расчёта',options,k)+(r?select('recipe','Рецепт',list.map(([i,n])=>[String(i),n]),String(r[0])):'')+'</div>'+
 (r?'<div class="tx-top"><a href="#trades/'+k+'">← '+prof[k][0]+'</a>'+link(wh+'spell='+r[0],'Рецепт · Wowhead')+'</div>':'')+
 '<section class="tx-box"><h2>'+(g?'Улов и добыча':sale?'Покупка и продажа':h(r?.[1]||'Своя партия'))+'</h2><div class="tx-fields">'+(g?field('mins','Время сбора, мин',model.mins):field('batches',sale?'Количество штук':'Число изготовлений',model.batches))+
 (sale||g?'':field('output','Выход за всю партию, шт.',model.output,'number','Из окна профессии'))+(g?'':field('price','Продажа за 1 шт.',model.price))+field('fee','Комиссия, %',model.fee)+field('extra','Прочие расходы',model.extra)+'</div>'+
 (!g&&!sale?'<p>Укажи общее число готовых предметов. Выход может меняться от навыка и дополнительных срабатываний. Для заказа укажи одну услугу, плату заказчика и фактическую комиссию.</p>':'')+
 '<div class="tx-top"><b>'+(g?'Собрано':sale?'Закупка':'Материалы')+'</b>'+(!sale&&!r?button('add','+ Строка'):'')+'</div><div data-tx-materials>'+matRows()+'</div><div class="tx-links">'+button('copy',g?'Скопировать добычу':'Скопировать закупку')+button('reset','Сбросить расчёт')+'</div></section><div data-tx-result aria-live="polite"></div>'+
 '<details class="tx-box"><summary>Как считается прибыль</summary><p>Чистая выручка равна сумме продаж за вычетом комиссии. Из неё вычитается себестоимость всей партии и прочие расходы, включая потерянные залоги. Запасы уменьшают сумму закупки, но тоже учитываются в себестоимости. Для своих реагентов укажи цену возможной продажи.</p><p>Для сбора укажи стоимость продажи единицы добычи. В прочие расходы включи приманки и расходники. Прибыль за час пересчитывается по фактической длительности выезда.</p><p>Комиссия по умолчанию 5 %. Если предмет нельзя продать, используй расчёт только для закупки или оценки заказа. Налоги и округление в игре могут отличаться.</p>'+link('https://warcraft.wiki.gg/wiki/Auction_House','Условия аукциона')+'</details>';
}
function matRows(){
 const {model,r,g,sale}=live;
 return model.items.map((a,i)=>'<div class="tx-mat"><div>'+(r?link(wh+'item='+a.id,a.name):field('name-'+i,'Предмет',a.name,'text',g?'Руда, трава, рыба':'Материал'))+'</div>'+
 (!sale?(r?'<b>'+a.qty+' за раз</b>':field('qty-'+i,g?'Собрано, шт.':'За раз, шт.',a.qty)):'')+
 field('price-'+i,g?'Продажа за 1 шт.':'Цена за 1 шт.',a.price)+(!g&&!sale?field('have-'+i,'В сумке, шт.',a.have):'')+
 (!r&&!sale&&model.items.length>1?button('drop-'+i,'Убрать'):'')+'<small data-tx-line="'+i+'"></small></div>').join('');
}
function calculate(root){
 const {model:m,g,sale}=live,out=root.querySelector('[data-tx-result]'),validInt=n=>Number.isSafeInteger(n)&&n>0,fee=num(m.fee),costs=num(m.extra),batches=g?1:num(m.batches),output=g?1:sale?batches:num(m.output),sell=num(m.price),t=num(m.mins);
 let cost=0,spend=0,prices=true,pieces=true,items=[];
 for(const [i,a] of m.items.entries()){
  const q=num(a.qty),unit=num(a.price),have=g||sale?0:num(a.have),needed=batches*q,buy=Math.max(0,needed-have),line=root.querySelector('[data-tx-line="'+i+'"]');
  const ok=validInt(q)&&validInt(batches)&&Number.isSafeInteger(needed)&&Number.isSafeInteger(have)&&have>=0;
  if(!ok)pieces=false;
  if(!(unit>=0))prices=false;
  const sum=unit>=0&&ok?needed*unit:NaN;
  cost+=sum;spend+=unit>=0&&ok?buy*unit:NaN;
  line.textContent=ok?(g?'Всего '+needed+' шт.':'Нужно '+needed+' шт. · купить '+buy+' шт.')+' · '+money(sum):'Проверь количество';
  if(ok&&(g||buy>0))items.push((a.name||'Позиция '+(i+1))+' × '+(g?needed:buy));
 }
 live.shopping=pieces?(items.join('\n')||'Все материалы в наличии'):'';
 const ok=pieces&&prices&&fee>=0&&fee<100&&costs>=0&&(g?t>0:validInt(output)&&sell>=0);
 const total=costs>=0&&prices&&pieces?(g?0:cost)+costs:NaN;
 const gross=ok?(g?cost:sell*output):NaN,cut=gross*fee/100,net=gross-cut,profit=net-total;
 const even=!g&&validInt(output)&&fee>=0&&fee<100?Math.ceil(total/(1-fee/100)/output*10000-1e-8)/10000:NaN;
 const metrics=[['Прибыль',profit],...(g?[['За час',profit*60/t]]:[['На закупку',spend],['Без убытка за 1 шт.',even]]),['Себестоимость',total],['Сумма продаж',gross],['Комиссия',cut],['Чистая выручка',net]];
 out.innerHTML=(!ok?'<p class="tx-info">Заполни цены и количество. Для бесплатных материалов введи 0. Комиссия должна быть меньше 100 % и не ниже нуля. Для количества укажи целое число больше нуля.</p>':'')+'<dl>'+metrics.map(([k,n],i)=>'<div><dt>'+k+'</dt><dd class="'+(!i&&ok?(n>=0?'tx-good':'tx-bad'):'')+'">'+money(n)+'</dd></div>').join('')+'</dl>';
}
function render(path=''){
 const [k,part]=path.split('/'),special=Object.hasOwn(prof,k),isMarket=k==='market';
 const title=isMarket?'Мастерская расчётов':special?prof[k][0]:'Профессии';
 const subtitle=isMarket?'Сравни цену продажи с затратами на материалы и комиссией аукциона.':special?prof[k][1]:'Подбери пару профессий для своего класса. Найди учителя, спланируй прокачку и рассчитай затраты.';
 return '<section id="atlas-trades" class="wrap localized-explicit"><div class="tx-banner"><div>Midnight · профессии</div><h1>'+title+'</h1><p>'+subtitle+'</p></div><nav class="tx-links" aria-label="Профессии"><a class="tx-tag" '+(!isMarket?'aria-current="page"':'')+' href="#trades">Справочник</a><a class="tx-tag" '+(isMarket&&part!=='gather'?'aria-current="page"':'')+' href="#trades/market">Аукцион</a><a class="tx-tag" '+(isMarket&&part==='gather'?'aria-current="page"':'')+' href="#trades/market/gather">Доход за час</a></nav><div data-tx-content>Загружаем справочник…</div><footer>Сверено 23.12.2026 · Москва. Маршруты и обучение по материалам '+link(roots+'midnight','WoW-Professions')+'. Названия и состав рецептов сверены с '+link('https://www.wowhead.com/ru/','Wowhead')+'. В справочнике показана подборка рецептов.</footer></section>';
}
function destroy(){ac?.abort();ac=null;live=null}
function mount(path=''){
 destroy();
 const root=document.getElementById('atlas-trades');if(!root)return;
 const [k,part,id]=path.split('/'),pane=root.querySelector('[data-tx-content]'),controller=ac=new AbortController(),signal=controller.signal;
 const draw=()=>{
  if(signal.aborted||!root.isConnected)return;
  const last=read('class','');if(Object.hasOwn(names(),last))profile=last;
  pane.innerHTML=k==='market'?market(part,id):Object.hasOwn(prof,k)?detail(k):overview(k==='class'?part:'');
  if(live)calculate(root);
 };
 const update=(replace=false)=>{
  if(replace)root.querySelector('[data-tx-materials]').innerHTML=matRows();
  calculate(root);save(live.code,live.model);
 };
 root.addEventListener('change',e=>{
  const ctrl=e.target.dataset.txSelect,val=e.target.value,node=e.target.dataset.txNode;
  if(ctrl==='class')location.hash='trades/class/'+val;
  if(ctrl==='market')location.hash='trades/market/'+val;
  if(ctrl==='recipe')location.hash='trades/market/'+live.k+'/'+val;
  if(node!==undefined){
   const flags=Object.fromEntries(Array.from(root.querySelectorAll('[data-tx-node]:checked')).map(el=>[el.dataset.txNode,true]));
   save('gems-'+profile+'-'+k,flags);root.querySelector('[data-tx-count]').textContent=Object.keys(flags).length;
  }
 },{signal});
 root.addEventListener('input',e=>{
  const id=e.target.dataset.txVal;if(!live||!id)return;
  const [a,i]=id.split('-');
  if(i==null)live.model[a]=e.target.value;else live.model.items[i][a]=e.target.value;
  update();
 },{signal});
 root.addEventListener('click',async e=>{
  const b=e.target.closest('[data-tx-action]');if(!b)return;
  const [act,n]=b.dataset.txAction.split('-');let text='';
  if(act==='way')text=way(...book[k].ways[n]);
  if(act==='trainer'){const [x,y,t]=book[k].npc;text=way(2393,x,y,t)}
  if(act==='copy'){text=live.shopping;if(!text){b.textContent='Проверь количество';return}}
  if(act==='add'){live.model.items.push(makeItem());update(true);root.querySelector('[data-tx-val="name-'+(live.model.items.length-1)+'"]')?.focus();return}
  if(act==='drop'){live.model.items.splice(Number(n),1);update(true);return}
  if(act==='reset'){save(live.code,null);draw();return}
  if(text){
   try{await navigator.clipboard.writeText(text);b.textContent='Скопировано'}catch{
    let t=b.nextElementSibling;if(!t?.matches('[data-tx-copy]')){t=document.createElement('textarea');t.readOnly=true;t.setAttribute('aria-label','Текст для копирования');t.dataset.txCopy='';b.after(t)}
    t.value=text;t.select()
   }
  }
 },{signal});
 if(book)return draw();
 fetch('assets/trades/catalog.json',{signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
  if(signal.aborted)return;
  if(!Object.keys(prof).every(k=>Array.isArray(data[k]?.recipes)))throw Error();
  book=data;draw()
 }).catch(()=>{if(!signal.aborted)pane.innerHTML='<p>Данные о материалах не загрузились. Обнови страницу.</p>'+overview(part)});
}
return{render,mount,destroy};
})();
