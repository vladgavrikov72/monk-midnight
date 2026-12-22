/* Azeroth Atlas. Deterministic encounter exercises, fully local. */
(function(host){
'use strict';
const uniq=a=>[...new Set(a.filter(Boolean))], clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const fmt=n=>(Math.round(n*10)/10).toLocaleString('ru-RU'), copy=s=>JSON.parse(JSON.stringify(s));
const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const situations={single:'Одна цель',two:'Две цели',three:'Три цели',pack:'Группа',focus:'Смена цели',wave:'Новая волна',move:'Движение',danger:'Угроза'};
const lessons={full:'От старта до развилки',open:'Только старт',cycle:'Приоритеты',limit:'Проверка порога',proc:'Срабатывания',role:'Задача роли',change:'Смена обстановки',miss:'Разобрать ошибку'};
const targets={main:'Главный враг',new:'Вторая цель',tank:'Танк',ally:'Союзник',partner:'Второй боец',self:'Ты',group:'Группа'};
const special=['Сблизиться','Сменить цель','Дождаться ресурса','Отойти','Вернуть питомца','Подвести питомца','Дождаться остановки'];
const healEnemy=/^((Слово Тьмы|Слово Света: Наказание)|Удар (порыва|восходящего)|Антимагия|Священный огонь|Выброс лавы|Взрыв разума|Исповедь|Пронизывающий ветер|Лунный огонь|Правосудие|Вспышка Бездны|Живой жар|Огненное дыхание)/;
const groupSpell=/^(Божественный гимн|Пульсирующий тотем|Тотем |Перерождение|Восстановление (здоровья|сил)|Небесный проводник|Спокойствие|Период цветения|Владение аурами|Божественный благовест|Проповедь|Призыв |Перемотка|Изумрудное дыхание|Временная аномалия|Молитва исцеления|Прославление)/;
const selfSpell=/^(Ледяной столп|Блок щитом|Буйство|Аватара|Безрассудство|Глухая оборона|Стойкость к боли|Защитник древних|Ревностный защитник|Железный мех|Инстинкты выживания|Неистовое восстановление|Демонические шипы|Кровь вампира|Небесное насыщение|Укрепляющий отвар|Очищающий отвар|Маначай|Громовой чай|Природная стремительность|Зенит$|Возгорание|Облик Бездны|Стремительность предков|Танец теней|Незаметность|Выброс адреналина|Поток времени|Бросок костей|Аватар|Гнев карателя|Звериный гнев|Меткий выстрел|Тигриное неистовство|Берсерк|Затмение|Перерождение|Хранитель бурь|Часовой|Усиление рунического оружия|Ярость дракона|Черная мощь|Воплощение|Зловредность)/;
// В сценариях учитывается назначение действия. Двуцелевые заклинания
// различаем по условию из таблицы, а не только по имени кнопки.
const personal=new Set((
 'Абордажный крюк|Антимагический панцирь|Астральный сдвиг|Благосклонность предков|Божественная защита|Божественное перышко|Божественный скакун|Бой насмерть|Войско мертвых|Воскрешение мертвых|Выживает сильнейший|Героический прыжок|Дух орла|'+
 'Затуманивание|Зеркальное изображение|Исчезновение|Коварное отступление|Кувырок|Ледяная преграда|Манипуляции со временем|Мерцание|Метаморфоза|Метаморфоза Бездны|Молитва отчаяния|Незыблемость льда|Обсидиановая чешуя|Отражение заклинаний|Отрыв|'+
 'Плащ теней|Поступь смерти|Призматический барьер|Призыв Нюцзао, Черного Быка|Пылающая преграда|Размашистые удары|Рывок Скверны|Спринт|Стазис|Стремительный бег|Темный пакт|Теневые клинки|Уловка|Уход в тень|Шквал клинков|'+
 'Меткий выстрел|Мясорубка|Святое оружие|Подготовка|Призовая игра|Прославление|Пропустить время').split('|'));
function targetOf(n,s,cue='') {
 if(selfSpell.test(n)||personal.has(n))return 'self';
 if(n==='Перенаправление')return 'tank';
 if(n==='Торжество'&&s.role==='tank')return 'self';
 if(n==='Возложение рук'&&s.role!=='heal')return 'ally';
 if(/^(Южный ветер|Мрак|Кольцо Света|Проецирование тотемов|Свет зари|Искреннее раскаяние|Созыв духов$)/.test(n)&&(s.role==='heal'||n==='Мрак'||n==='Южный ветер'))return 'group';
 if(/^(Цепная молния|Нокаутирующий удар|Круг мира|Рука-копье|Лапа тигра)/.test(n))return 'main';
 if(n==='Исповедь'&&/танк|исцелени|лечени|просел|ранено|поглощени|здоровь/i.test(cue))return /танк/i.test(cue)?'tank':'ally';
 if(n==='Живой жар'&&s.role==='heal'&&/ран|союзник|танк|лечени/i.test(cue))return /танк/i.test(cue)?'tank':'ally';
 if(s.role==='heal'&&!groupSpell.test(n)&&!healEnemy.test(n)){
  if(/танк/i.test(cue))return 'tank';
  if(/ранен|союзник|игрок|второй|групп[ауые]|первый уже покрыт/i.test(cue))return 'ally';
 }
 if(/^Придание сил|^Предвидение/.test(n))return 'ally';
 if(s.role==='heal'&&!healEnemy.test(n))return groupSpell.test(n)?'group':/^(Слово силы: Сияние|Частица добродетели|Буйный рост|Цепное исцеление|Оживить|Дар Шей-луна|Быстрое исцеление)/.test(n)?'ally':'tank';
 return 'main';
}
const petSpec=s=>s.cls==='warlock'||s.cls==='hunter'&&s.id!=='marksmanship'||s.id==='unholy';
const aid={
 'paladin/holy':[['Возложение рук','Жертвенное благословение'],['Владение аурами','Частица добродетели']],
 'priest/discipline':[['Подавление боли'],['Слово силы: Сияние']],
 'priest/holy':[['Оберегающий дух'],['Божественный гимн','Слово Света: Безмятежность']],
 'shaman/restoration':[['Быстрина'],['Тотем духовной связи']],
 'monk/mistweaver':[['Исцеляющий кокон'],['Восстановление здоровья','Восстановление сил']],
 'druid/restoration':[['Железная кора','Быстрое восстановление'],['Буйный рост']],
 'evoker/preservation':[['Замедление времени','Живой жар','Отголосок'],['Изумрудное дыхание','Перемотка']],
 'warrior/protection':[['Блок щитом'],['Глухая оборона','Деморализующий крик','Стойкость к боли']],
 'paladin/protection':[['Щит праведника'],['Ревностный защитник','Защитник древних королей']],
 'monk/brewmaster':[['Небесное насыщение'],['Укрепляющий отвар']],
 'druid/guardian':[['Железный мех'],['Инстинкты выживания','Дубовая кожа']],
 'death-knight/blood':[['Танцующее руническое оружие','Дробление хребта'],['Кровь вампира','Удар смерти']],
 'demon-hunter/vengeance':[['Демонические шипы'],['Огненное клеймо']]
};
function seed(str){let n=173;for(const c of str)n=(33*n+c.charCodeAt(0))>>>0;return n}
function meta(ctx,name){
 const v=ctx.spells?.(name)||{};
 const cast=typeof v.cast==='number'&&v.cast>0&&v.cast<20?v.cast:0;
 const gcd=typeof v.gcd==='number'&&v.gcd>=0&&v.gcd<5?v.gcd:1.5;
 const charges=Number(v.charges)>0?Math.min(10,Number(v.charges)):1;
 const cd=typeof v.cd==='number'&&v.cd>0?v.cd:0;
 return {cast,gcd,charges,cd,cost:v.cost||'',range:v.range||'',desc:v.desc||''};
}
function thresholdSets(ctx,key,pool){
 const extra=host.AtlasPracticeThresholds?.[key]?.[ctx.mode];
 return (extra||authored(key,ctx.mode,ctx.scenario)).filter(t=>t&&t.low&&t.high&&[t.low[0],t.high[0]].every(n=>pool.includes(n)||special.includes(n)));
}
function kit(ctx){
 const {s,data,mode}=ctx, scenario=ctx.scenario||'single', key=s.cls+'/'+s.id, b=data[mode];
 const normalize=n=>n==='Команда "Взять!"'?'Команда «Взять!»':n;
 const rules=(ctx.rules?.length?ctx.rules:b.rules).map(([cue,n,why])=>[cue,normalize(n),why]);
 const procs=(ctx.procs||data.procs).filter(x=>!x[4]||x[4]===mode);
 const pool=uniq([...b.open,...rules.map(x=>x[1]),...procs.map(x=>x[2])]);
 for(const n of [...authored(key,mode,scenario).flatMap(t=>[t.low[0],t.high[0]]),...(aid[key]?.flat()||[])]){
  if(pool.includes(n)||special.includes(n))continue;
  if(b.rules.some(r=>normalize(r[1])===n)){pool.push(n);continue}
  const sp=ctx.spells?.(n);
  if(sp?.name===n&&!sp.passive&&(!sp.modes||sp.modes.includes(mode)))pool.push(n);
 }
 const stats=Object.fromEntries(pool.map(n=>[n,meta(ctx,n)]));
 const bands=thresholdSets(ctx,key,pool);
 return {s,data,mode,scenario,key,b,rules,procs,pool,stats,bands,pet:petSpec(s)};
}
function frames(k,lesson='full',chosen=-1){
 const {s,data,mode,scenario,key,b,rules,procs,pool,stats,pet,bands}=k;
 const first=(names=[],fallback)=>names.find(v=>pool.includes(v))||fallback;
 const reason=n=>rules.find(row=>row[1]===n)?.[2]||stats[n]?.desc||'Сверь следующий шаг с начальной последовательностью выбранного билда.';
 const card=(kind,cue,act,why,extra={})=>({kind,cue,act,why:why||reason(act),target:targetOf(act,s),...extra});
 const opening=b.open.map((act,i)=>card('Старт',i?'Шаг '+(i+1)+' из '+b.open.length+'. Предыдущее действие — «'+b.open[i-1]+'».':'Начало боя. '+data.prep,act,reason(act),{opening:true,slot:i,follow:i>0}));
 const cycle=rules.map(([cue,act,why],i)=>card('Приоритет '+(i+1),cue,act,why,{index:i,target:targetOf(act,s,cue)}));
 const effects=procs.map(([title,cue,act,why],i)=>card('Срабатывание',cue,act,why,{effect:title,proc:i,limit:8}));
 const limit=[];
 for (const t of bands){
  for(const high of [false,true]){
   const [name,why,cue]=high?t.high:t.low;
   const val=high?(t.hi??t.threshold):(t.lo??t.threshold-(t.step||1));
   limit.push(card('Проверка порога',cue||t.cue||data.watch,name,why||reason(name),{threshold:true,meter:{metric:t.metric,val,max:t.max||t.threshold,unit:t.unit||'',price:high?t.spend||0:0,gain:high?0:t.gain||0},pair:[t.low[0],t.high[0]]}));
  }
 }
 const specialRules=[];
 if(key==='paladin/retribution'&&pool.includes('Окончательный приговор')&&pool.includes('Клинок справедливости')){
  specialRules.push(card('Пассивный прирост','Вскоре автоатаки дадут две единицы за время задержки. Хочешь освободить место для них.','Окончательный приговор','Потрать три до поступления. Следующий клинок оставь для набора.',{meter:{metric:'Энергия Света',val:4,max:5,price:3},incoming:{after:2.2,amount:2}}));
 }
 if(key==='mage/frost'&&pool.includes('Шквал')&&pool.includes('Ледяное копье')){
  specialRules.push(card('Два эффекта','Шип и кометы недоступны. «Ледяная Бездна» ещё не активна. Усиленный шквал и два заряда пальцев скоро пропадут.','Шквал','Сначала усили копьё шквалом, затем выбери копьё.',{effects:[
   {name:'Заморозка мозгов',seconds:5,act:'Шквал',why:'Перед двумя пальцами используй усиленный шквал, пока нет «Ледяной Бездны».'},
   {name:'Ледяные пальцы',seconds:5.7,act:'Ледяное копье',why:'Теперь используй усиленное копьё.'}
  ]}));
 }
 const role=[],change=[];
 const pair=aid[key];
 if(pair){
  const a=first(pair[0]),b=first(pair[1]);
  if(a&&b&&s.role==='tank'){
   role.push(card('Вход под удары','Перед тобой серия физических ударов. Запаса хватает на первую защиту. Сильную защиту сохрани к заклинанию.',a,reason(a),{urgent:'Удары оружием',limit:6,life:{self:89},target:targetOf(a,s)}));
   role.push(card('Второй удар',b==='Удар смерти'?'Магический удар уже прошёл, достаточно силы рун для лечения.':'Следующий удар магический. Первая защита уже использована. Выбери доступный резерв.',b,reason(b),{urgent:'Магический урон',limit:6,life:{self:56},follow:true}));
  }else if(a&&b){
   role.push(card('Спасение','Танк под продолжающимся уроном. Следующий удар придётся в него, вскоре пострадают и другие.',a,reason(a),{urgent:'Удар по танку',target:'tank',life:{tank:19,ally:82,partner:71},limit:7}));
   role.push(card('Общая волна','Союзники собрались под общий урон. Личное спасение танка уже израсходовано. Используй групповое лечение или защиту.',b,reason(b),{urgent:'Урон по группе',target:groupSpell.test(b)?'group':'ally',life:{tank:48,ally:26,partner:33},follow:true,limit:8}));
  }
 }
 if(s.role==='support'){
  const give=first(['Предвидение'],pool[0]);
  role.push(card('Назначение','Первый боец готовит усиление, но вышел из радиуса. У второго бойца начинается согласованная атака.',give,reason(give),{target:'partner',out:'ally',effect:'Назначенное усиление',limit:8}));
  role.push(card('Поддержка',data.watch,first(['Черная мощь'],pool[1]),data.qa[2]));
 }
 const targeted=pool.filter(n=>targetOf(n,s)==='main');
 const offensive=rules.filter(r=>targetOf(r[1],s,r[0])==='main');
 const contextual=offensive.filter(r=>!/угроз|прер|каст|заклинание врага|оборона/i.test(r[0]));
 const onMove=(contextual.find(r=>!stats[r[1]]?.cast)||contextual[0])?.[1]||targeted[0];
 const hard=targeted.find(n=>stats[n].cast>0);
 const priority=contextual[0]||offensive[0]||rules[0];
 if(pet)role.push(card('Питомец','Прежняя цель погибла. Питомец остался на старом месте. Выбери нового врага и отдай команду атаки.','Подвести питомца','Переведи питомца к живой цели. Проверь его контакт перед следующей атакой.',{target:'new',petAway:true,dead:'main'}));
 if(s.role==='ranged'||s.role==='melee'){
  role.push(card('Приоритетная цель','Отмечен новый опасный враг. '+priority[0],priority[1],priority[2],{target:targetOf(priority[1],s)==='main'?'new':targetOf(priority[1],s),focus:true}));
 }
 if(hard)change.push(card('Окно произнесения','Первая цель исчезнет во время произнесения. Заранее переведи заклинание на вторую цель.',hard,'Если цель исчезнет до завершения, действие прервётся. Вторая цель останется доступна.',{target:'new',vanish:true,permitOld:true}));
 else if(targeted.length)change.push(card('Смена цели','Первая цель ушла из боя. '+priority[0],priority[1],priority[2],{target:targetOf(priority[1],s)==='main'?'new':targetOf(priority[1],s),dead:'main'}));
 if(key==='warlock/demonology'&&pool.includes('Стрела Тьмы')&&pool.includes('Демонический заряд')){
  change.push(card('Два способа добора','В запасе два осколка и два сердца. Нужна следующая рука. Выбери быстрый добор или экономь заряд на движение.','Демонический заряд','Заряд даст два осколка за одно нажатие. Обычная стрела даст один, если нужен резерв.',{alt:'Стрела Тьмы',meter:{metric:'Осколки души',val:2,max:5,gain:2},altGain:1}));
 }
 const near=s.role==='melee'||s.role==='tank';
 change.push(card('Перемещение',near?'Враг вышел из радиуса удара. Вернись к нему с безопасной стороны.':'Впереди опасная область. Прерви чтение и выйди в безопасное место.','Отойти',data.cases.move,{target:'self',motion:true,alt:'Сблизиться',near}));
 if(onMove){
  const row=offensive.find(r=>r[1]===onMove);
  change.push(card('Возврат в бой',row?.[0]||'Продолжи после остановки с доступной атакой.',onMove,row?.[2]||data.cases.move,{target:'main',follow:true}));
 }
 if(!role.length)role.push(...cycle.slice(0,2));
 const selective=chosen>=0&&effects[chosen]?[effects[chosen]]:effects;
 const changeOrder=scenario==='move'?[...change.slice(-2),...cycle.slice(0,1)]:scenario==='danger'?[...cycle.slice(0,1),...role]:scenario==='focus'?[...change.slice(0,1),...cycle.slice(0,1)]:cycle.slice(0,2);
 const picked=changeOrder;
 const lessonsByMode={open:opening,cycle,limit:limit.length?[...limit,...specialRules.filter(c=>c.incoming)]:cycle,proc:[...selective,...(chosen<0?specialRules.filter(c=>c.effects):[])],role,change,miss:[...limit.slice(0,2),...selective.slice(0,1),cycle[0]],full:[...opening,...picked,...limit.slice(0,2),...selective.slice(0,1),...(scenario==='danger'?change.slice(0,1):role.slice(0,2))]};
 const list=lessonsByMode[lesson]||lessonsByMode.full;
 return list.filter(Boolean).map(c=>c.near?{...c,act:'Сблизиться',alt:''}:c.motion?{...c,alt:''}:c);
}

// Одна контролируемая развилка на сборку. Значения — условия отдельных задач.
function authored(key,mode,scenario){
 const r=mode==='raid', wait='Дождаться ресурса';
 const single=scenario==='single'||scenario==='focus';
 const grouped=scenario==='pack'||scenario==='three';
 const main=single||scenario==='two'||(!grouped&&r);
 const alone=single||(!grouped&&scenario!=='two'&&r);
 const defs={
 'warrior/arms':['Внезапная смерть',2,2,'Превосходство','Казнь','Хочешь сохранить бесплатную казнь. Нет срочного добивания, выбранная атака может дать новый эффект.','Один заряд пока сохраняется. Используй доступное превосходство при дефиците ярости.','Теряется следующее срабатывание. Срочно освободи заряд.'],
 'warrior/fury':['Ярость',100,100,'Казнь','Буйство','«Исступление» ещё действует, накоплены две «Внезапные смерти».','До порога сначала освободи заряд казни.','На 100 ярости сначала потрать 80.',80],
 'warrior/protection':['Ярость',65,100,'Мощный удар щитом','Стойкость к боли','Текущий блок ещё держится. Надо сохранить 30 на следующий и потратить излишек на поглощение.','Добери ярость, чтобы сохранить резерв.','После расхода 35 останется 30.',35],
 'paladin/holy':['Энергия Света',3,5,'Шок небес','Вечное пламя','Ранен танк. Бесплатного усиления нет, доступен шок.','Набери недостающее очко и поддержи танка.','Используй три единицы на лечение.',3,1],
 'paladin/protection':['Энергия Света',3,5,'Правосудие','Щит праведника','До физического удара нужен щит, бесплатной траты нет.','Правосудие даст недостающую энергию.','Набрано три. Включи защиту до удара.',3,1],
 'paladin/retribution':['Энергия Света',3,5,'Клинок справедливости','Окончательный приговор','Одна приоритетная цель. Следующая автоатака принесёт ещё единицу.','Есть место под два очка клинка и следующее поступление.','При трёх уже можно тратить. Клинок и автоатака вместе переполнят шкалу.',3,2],
 'hunter/beast-mastery':['Концентрация',30,100,wait,'Команда «Взять!»','Питомец у цели, разрывающий выстрел недоступен. Сбереги ресурс для команды.','Дождись восстановления концентрации, кобра отодвинет команду.','На команду хватает 30.',30],
 'hunter/marksmanship':['Концентрация',35,100,'Быстрая стрельба','Прицельный выстрел','Ты стоишь. Выстрел готов, «Меткий выстрел» и бесплатные эффекты отсутствуют.','Канал поможет вернуть концентрацию.','Есть 35, начни прицельный.',35],
 'hunter/survival':['Наконечник копья',2,3,'Команда «Взять!»','Огнестрел','Концентрация позволяет получить ещё 20. Сейчас команда добавит два наконечника.','Обновление уместится без потери.','Уже два. Сначала потрать усиление.',1,2],
 'rogue/assassination':['Очки серии',5,7,r?'Расправа':'Веер клинков','Рваная рана','Рана спадает. Энергии достаточно, приоритетная цель проживёт долго.','Добери очки для полноценного обновления.','Пять очков позволяют обновить рану.',5],
 'rogue/outlaw':['Очки серии',6,7,'Коварный удар','Устранение','Нет бесплатного завершения. «Промеж глаз» восстанавливается, обычный набор доступен.','До основной траты добери очко коварным ударом.','Шесть очков уже подходят для завершения.',6,1],
 'rogue/subtlety':['Очки серии',6,7,r?'Удар Тьмы':'Шквал сюрикэнов','Тайный прием','Активен танец. Тайный приём готов, есть 80 энергии.','Сначала добери очки в активном танце.','Реализуй серию тайным приёмом.',6],
 'priest/discipline':['Заряды сияния',r?2:1,2,wait,'Слово силы: Сияние',r?'До назначенной волны есть время накопить два заряда. Проповедь недоступна, маны хватит.':'Союзники собраны. До волны дождись нужного количества зарядов для пятёрки.','Дай восстановиться нужному заряду.','Начни покрытие перед волной.',1],
 'priest/holy':['Молитва восстановления',2,2,'Слово Света: Безмятежность','Молитва восстановления','Танк ранен, но стабилен. «Безмятежность» близка ко второму заряду, «Благодарения» нет.','Верни место под следующее слово, затем расходуй усиление.','Полный запас молитвы важнее при отсутствии смертельного риска.',1],
 'priest/shadow':['Безумие',45,100,'Взрыв разума','Слово Тьмы: Безумие','На враге действуют боль и прикосновение, «Безумие» спало.','Восполни ресурс взрывом.','С «Глазом разума» нужны 45 единиц.',45],
 'shaman/elemental':['Водоворот',main?90:60,r?100:150,alone?'Молния':'Цепная молния',main?'Удар духов стихий':'Землетрясение',main?'Главная цель под шоком. Лава недоступна, зарядов хранителя нет, усиление лавы активно.':'Три или больше целей стоят в зоне, предок активен. Лава недоступна.','Добери энергию доступной молнией.','Потрать накопленное до следующего набора.',main?90:60],
 'shaman/enhancement':['Оружие Водоворота',5,10,wait,alone?'Молния':'Цепная молния',(alone?'Одна цель. ':'Две цели рядом. ')+'Ветра закончились, ближние атаки и пламя восстанавливаются. Улучшения до бури нет.','Дождись пятого эффекта в контакте с целью.','Мгновенный разряд ускорит возврат атак.',5],
 'shaman/restoration':['Ранены рядом',3,5,'Волна исцеления','Цепное исцеление','Первая цель серьёзно ранена. Остальные стоят рядом. Учебный ориентир для полезных переходов при наличии маны.','Подними главную цель, оцени состояние второго союзника.','Для троих рядом используй переходы цепи. При небольших ранах хватило бы тотема.'],
 'mage/arcane':['Чародейский залп',20,20,'Чародейская вспышка','Чародейский обстрел','Четыре заряда, маны достаточно. Ясности, шара и замены вспышки нет.','Добери эффект для «Интуиции».','Отдай усиленный обстрел. Три эффекта вернутся.',17],
 'mage/fire':['Враги в зоне',5,8,'Огненная глыба','Огненный столб','Есть «Полоса везения». Враги стоят, отдельного приоритета нет. Используй порог этого гайда.','По принятому ориентиру пока используй глыбу.','Пять противников останутся в зоне столба.'],
 'mage/frost':['Замерзание',main?12:10,20,'Стрела ледяного огня','Ледяное копье',main?'Одна или две цели. Пальцев нет, шип, шар, кометы, луч и шквал недоступны.':'Плотная группа. Пальцев нет, другие приоритетные заклинания восстанавливаются.','Пока набирай «Замерзание» стрелой.','Достигнут ориентир для копья без пальцев.'],
 'warlock/affliction':['Осколки души',2,5,'Темная жатва',main?'Нестабильное колдовство':'Семя порчи',(main?'Бей главную цель. ':'Три врага рядом. ')+'Метки нанесены, есть время на полный канал. Оставь место под три осколка и один дополнительный от агонии.','Жатва не переполнит шкалу.','Сначала потрать ещё один осколок.',1,3],
 'warlock/demonology':['Осколки души',4,5,'Демонический заряд',"Рука Гул'дана",'Горят четыре «Сердца демона». Охотники восстанавливаются, портал закрыт.','Два осколка поместятся. Реализуй сердце.','Освободи место под два осколка.',3,2],
 'warlock/destruction':['Осколки души',main?2:3,5,'Испепеление',main?'Стрела Хаоса':'Огненный ливень',main?'Под «Зловредностью» бей босса. Других доступных трат нет.':'Три врага стоят под «Зловредностью». Скидки нет, поджигание недоступно.','Добирай фрагменты до цены основной траты.','Сейчас хватает на выбранную трату.',main?2:3],
 'monk/brewmaster':['Заряды очищения',2,2,'Нокаутирующий удар','Очищающий отвар','Умеренное пошатывание. Здоровье стабильно, следующий тяжёлый удар раньше возврата заряда.','Сохрани последний заряд и готовь серию для бочонка.','Освободи один заряд, оставив второй к удару.',1],
 'monk/mistweaver':['Заживляющий туман',3,3,r?'Удар порыва ветра':'Удар восходящего солнца','Заживляющий туман','Есть контакт. Туманы уже действуют, тяжёлых ранений нет. Следующий удар сократит восстановление тумана.','Используй удар, пока ещё можно ускорить возврат тумана.','Прежде освободи заряд тумана.',1],
 'monk/windwalker':['Ци',3,6,'Лапа тигра','Неистовые кулаки','Зенит закончился. Кулаки доступны, энергия не переполнится за канал. Предыдущий удар — солнце.','Добери две ци.','Проведи полную серию за три ци.',3,2],
 'druid/balance':['Астральная мощь, %',91,100,'Звездный огонь','Затмение','Скоро восстановится второе затмение. Эффекты на целях есть, вход планируется по ориентиру выше 90%.','До ориентира можно добрать ресурс.','Входи в затмение и используй усиленные применения.'],
 'druid/feral':['Очки серии',5,5,r?'Полоснуть':'Размах',r?'Разорвать':'Первобытный гнев','Скоро надо обновить кровотечение, энергии достаточно, бесплатного укуса нет.','Добери последнюю единицу серии.','Обнови кровотечение полной серией.',5,1],
 'druid/guardian':['Ярость',40,100,'Увечье','Железный мех','Скоро физический удар. Мех нужен по обычной цене, скидки нет.','Набери ярость до защиты.','Есть 40 на слой меха.',40],
 'druid/restoration':['Мана на омоложения',1,3,wait,'Омоложение','Счётчик показывает число применений сверх резерва на «Буйный рост» и спасение. Группа пока стабильна.','Сохрани стоимость следующей волны.','Можно покрыть ещё одного союзника.',1],
 'death-knight/blood':['Сила рун',35,100,r?'Удар вампира':'Удар в сердце','Удар смерти','Сразу после удара у тебя пять костей и оба снижения стоимости. Доступен генератор.','Сначала добери силу рун.','Отдай 35 на восстановление после удара.',35],
 'death-knight/frost':['Сила рун',60,100,r?'Уничтожение':'Ледяная коса','Дыхание Синдрагосы','Столп активен, руны доступны. Готовишь дыхание с полным резервом, усиление оружия уже потрачено.','Добери силу рун доступной атакой.','Запусти дыхание с подготовленным запасом.'],
 'death-knight/unholy':['Сила рун',30,100,'Удар Плети',r?'Лик смерти':'Эпидемия','Болезнь на целях, вурдалаки есть. Бесплатной траты и усиления от войска нет, руна готова.','Атакуй за руну до следующей траты.','Хватает на обычную трату силы рун.',30],
 'demon-hunter/havoc':['Гнев',75,110,'Клинок Скверны','Разрыв сущности','Готовишь окно на взмах и аннигиляцию, дополнительных поступлений от автоатак не ожидается.','Накопи недостающий гнев.','Запаса хватит на обе атаки.'],
 'demon-hunter/vengeance':['Фрагменты душ',6,6,'Раскалывание душ','Взрывная душа','Гнев 40, защиты хватает. Тренируем полную трату по Method. Следующее поступление душ не угрожает переполнением.','Израсходуй три на раскалывание.','Шесть душ готовы к полному взрыву.',6],
 'demon-hunter/devourer':['Собранные души',50,50,'Поглощение','Метаморфоза Бездны','Ты вне формы, готовишь вход. Нет доступной жатвы или луча.','Добери недостающее перед переходом.','Вход в форму открыт.'],
 'evoker/devastation':r?['Сущность',3,6,'Живой жар','Дезинтеграция','Одна цель, скидки от вдоха нет, усиленные заклинания недоступны.','Заполни паузу живым жаром.','Обычный канал стоит три единицы.',3]:['Цели рядом',4,8,'Дезинтеграция','Погребальный костер','Враги собраны, есть три сущности. Массового канала нет. Используй ориентир Method.','В этом наборе сохраняем канал до четырёх целей.','Группа достаточно велика для костра.'],
 'evoker/preservation':['Сущность',3,6,r?'Отголосок':'Живительные объятия','Изумрудный цветок','Ранены несколько союзников рядом. Время на раскрытие цветка есть, бесплатного применения нет.','Используй доступную адресную помощь.','Три единицы позволяют дать групповое лечение.',3],
 'evoker/augmentation':['Сущность',2,6,wait,'Извержение','Активна мощь. После полёта скидка закончилась, свободного применения нет.','До обычной траты дождись восстановления сущности.','С «Вулканическим процессом» трата стоит две единицы.',2]
 };
 const a=defs[key];if(!a)return [];
 const [metric,threshold,max,low,high,cue,l,h,spend,gain]=a;
 return [{metric,threshold,max,low:[low,l,cue],high:[high,h,cue],spend,gain}];
}

// Между эпизодами состояние устанавливается сценарием. Внутри эпизода
// часы, выбор цели, занятые заряды и ошибки принадлежат конкретной попытке.
function session(k,lesson='full',chosen=-1,override){
 const deck=override||frames(k,lesson,chosen);
 const log=[],snapshots=[],meterLog=[];
 let z={t:0,i:-1,cd:{},stats:{ok:0,errors:0,targets:0,late:0,proc:0,lost:0,idle:0,interrupted:0},done:false,paused:false};
 const card=()=>deck[z.i],spec=n=>k.stats[n]||{cast:0,cd:0,gcd:0,charges:1};
 function ready(n){
  const u=spec(n),arr=(z.cd[n]||[]).filter(t=>t>z.t+.0001);
  return {left:Math.max(0,u.charges-arr.length),wait:arr.length>=u.charges?Math.max(0,arr[0]-z.t):0,next:arr.length?arr[0]-z.t:0};
 }
 function use(n){
  const m=spec(n);if(!m.cd)return;
  const arr=(z.cd[n]||[]).filter(t=>t>z.t);
  arr.push((arr.at(-1)||z.t)+m.cd);z.cd[n]=arr;
 }
 function note(ok,action,detail,i=z.i){
  log.push({time:z.t,ok,action,detail,i,target:z.target,kind:deck[i]?.kind});
  z.msg={ok,action,detail};
 }
 function next(){
  z.i++;z.cast=null;
  if(z.i>=deck.length){z.done=true;return}
  const c=card();
  if(!c.follow)z.cd={};
  if(c.opening&&!ready(c.act).left)delete z.cd[c.act]; // Руководство допускает сбросы и оговорённые паузы.
  z.start=z.t;z.hit=false;z.motion=!!c.motion;z.dead=c.dead||'';z.activeTarget=c.target;
  z.vanishAt=null;z.petAway=c.petAway||false;z.out=c.out||'';
  z.target=c.target==='new'?'main':c.target==='partner'?'ally':c.target;
  z.meter=c.meter?copy(c.meter):null;z.life=copy(c.life||{});
  if(c.opening&&k.s.role==='support'&&c.act==='Предвидение'&&deck[z.i-1]?.act===c.act)z.activeTarget=z.target='partner';
  z.gainAt=c.incoming?z.t+c.incoming.after:null;
  z.expires=c.limit?z.t+c.limit:null;
  z.effects=(c.effects||[]).map(e=>({...e,end:z.t+e.seconds}));
  if(c.effect)z.effects.push({name:c.effect,act:c.act,end:z.expires||z.t+8});
  snapshots[z.i]={state:copy(z),len:log.length};
 }
 function expected(){
  if(z.done)return null;
  const c=card();
  let active=z.effects.filter(e=>e.end>z.t&&e.act).sort((a,b)=>a.end-b.end||((a.order||0)-(b.order||0)));
  const desired=active.length&&c.effects?active[0].act:c.act;
  const target=z.activeTarget===z.dead?'new':z.activeTarget;
  const alt=c.alt&&ready(c.alt).left?c.alt:null;
  return {act:desired,target,alt,wait:ready(desired).wait,why:active[0]?.why||c.why};
 }
 function loseResource(n){
  if(!z.meter)return;
  const m=z.meter,loss=Math.max(0,m.val+n-m.max);m.val=clamp(m.val+n,0,m.max);
  if(loss){z.stats.lost+=loss;note(false,'Переполнение','Потеряно '+fmt(loss)+' · '+m.metric+'. Перед следующим поступлением освободи место.')}
 }
 function finish(){
  const p=z.cast;if(!p)return;
  z.cast=null;
  const c=card(),a=expected();
  if(p.target===z.dead&&p.target!=='self'){
   z.stats.interrupted++;z.stats.targets++;z.stats.errors++;
   note(false,p.act,'Цель исчезла до завершения. Выбери живую цель и начни заново.');return;
  }
  use(p.act);
  if(c.effects&&p.act!==a.act&&z.effects.some(e=>e.act===p.act)){
   z.effects=z.effects.filter(e=>e.act!==p.act);
  }
  if(p.act!==a.act&&p.act!==a.alt||a.target!==p.target){
   z.stats.errors++;
   if(a.target!==p.target)z.stats.targets++;
   if(z.meter&&p.act===c.pair?.[0]&&c.meter?.val>=c.meter?.max)loseResource(c.otherGain||0);
   note(false,p.act,'Упущено действие «'+a.act+'». '+a.why+' Сейчас проверь цель и доступность кнопки.');
   return;
  }
  if(z.effects.length>1&&c.effects){
   z.effects=z.effects.filter(e=>e.act!==p.act);
   if(z.effects.length){note(true,p.act,'Первый эффект реализован. Проверь время второго.');return}
  }
  const m=z.meter;let result='';
  if(m){
   const before=m.initial??m.val;loseResource((p.act===c.alt?c.altGain||0:m.gain||0)-(m.price||0));if(z.gainAt){z.t=z.gainAt;z.gainAt=null;loseResource(c.incoming.amount)}
   if(before!==m.val)result=' '+m.metric+' '+fmt(before)+' → '+fmt(m.val)+'.';
   meterLog.push({index:z.i,before,after:m.val});
  }
  if(p.act==='Подвести питомца')z.petAway=false;
  if(c.urgent){
   const t=p.target==='main'?'self':p.target;
   for(const name of Object.keys(z.life))if(t===name||t==='group'||c.urgent==='Урон по группе')z.life[name]=clamp(z.life[name]+28,0,100);
   result+=' Учебное здоровье после помощи '+Object.values(z.life).join(' / ')+'%.';
  }
  z.stats.ok++;
  note(true,p.act,(c.opening?'Шаг выполнен.':a.why)+result);
  next();
 }
 function tick(delta,manual=false){
  if(z.paused||z.done||!Number.isFinite(delta)||delta<=0)return;
  const stop=z.t+delta;
  while(z.t<stop-.00001&&!z.done){
   const c=card(),before=z.t;
   const pending=[stop,z.cast?.end,z.vanishAt,z.expires,z.gainAt,...z.effects.map(e=>e.end)].filter(t=>t!=null&&t>z.t+.00001);
   z.t=Math.min(...pending);
   if(!z.cast&&!manual)z.stats.idle+=z.t-before;
   if(z.gainAt&&z.t>=z.gainAt){z.gainAt=null;loseResource(c.incoming.amount)}
   if(z.vanishAt&&z.t>=z.vanishAt){z.dead='main';z.vanishAt=null}
   if(z.expires&&z.t>=z.expires){
    z.expires=null;z.hit=true;
    if(c.urgent){
     z.stats.late++;
     for(const name of Object.keys(z.life))z.life[name]=Math.max(1,z.life[name]-18);
     note(false,c.urgent,'Защита или помощь задержана. Удар прошёл. '+c.why);
    }
   }
   const expired=z.effects.filter(e=>e.end<=z.t+.00001);
   if(expired.length){
    z.effects=z.effects.filter(e=>e.end>z.t+.00001);z.stats.proc+=expired.length;
    note(false,'Эффект пропущен',expired.map(e=>e.name).join(', ')+'. '+c.why);
    if(!z.effects.length&&(c.effect||c.effects)){z.stats.errors++;next();continue}
   }
   if(z.cast&&z.t>=z.cast.end-.00001)finish();
  }
 }
 function select(t){if(!z.done&&!z.paused&&!z.cast&&targets[t])z.target=t}
 function play(act,auto=true){
  if(z.done||z.paused||z.cast)return;
  const c=card(),a=expected(),m={...spec(act)};
  if(special.includes(act))m.gcd=1;
  if((c.effect&&/Пробуждение Света|Дрожащий воздух|Ледяные пальцы|Гипертермия|Сердце демона|Полоса везения|На изготовку|Живенькое оживление/.test(c.effect))||(c.threshold&&['mage/fire','warlock/demonology','shaman/enhancement'].includes(k.key)))m.cast=0;
  if(act===a.act&&ready(act).wait>0){note(false,act,'Идёт восстановление. Подожди '+fmt(ready(act).wait)+' сек.');return}
  const mismatched=z.target!==a.target;
  if((mismatched&&!(c.permitOld&&z.target==='main'&&!z.dead&&act===a.act))||z.target===z.out||z.target===z.dead){
   z.stats.targets++;z.stats.errors++;
   note(false,act,(z.target===z.out?'Получатель вне радиуса. ':z.target===z.dead?'Цель недоступна. ':'Неверная цель. ')+'Выбери «'+targets[a.target]+'».');return;
  }
  if(ready(act).wait){note(false,act,'Нет готового заряда. Проверь оставшееся время.');return}
  if(z.motion&&act!==a.act){z.stats.errors++;if(m.cast)z.stats.interrupted++;note(false,act,'Потеря позиции. Сначала заверши перемещение, затем вернись к очереди.');return}
  const duration=Math.max(m.cast,m.gcd,.2);
  if(c.incoming&&act===a.act&&z.gainAt&&z.meter){
   const from=z.meter.val;loseResource(-z.meter.price);z.meter.price=0;z.meter.initial=from;
  }
  if(c.vanish&&!z.dead)z.vanishAt=z.t+Math.max(.05,Math.min(m.cast||duration,duration)*.5);
  z.cast={act,target:z.target,end:z.t+duration,started:z.t,cast:m.cast};
  if(auto)tick(duration,true);
 }
 function interrupt(){
  if(!z.cast||z.paused||z.done)return;
  if(!z.cast.cast||z.t-z.cast.started>=z.cast.cast)return;
  const n=z.cast.act;z.cast=null;z.stats.interrupted++;
  note(false,n,'Чтение прервано. Проверь позицию и цель перед повтором.');
 }
 function replay(i){
  if(!snapshots[i])return;
  z=copy(snapshots[i].state);z.paused=false;z.msg=null;log.length=snapshots[i].len;
  snapshots.splice(i+1);meterLog.splice(0,meterLog.length,...meterLog.filter(m=>m.index<i));
 }
 function choices(){
  if(z.done)return [];
  const c=card(),a=expected(),code=k.key+z.i+k.mode+c.kind;
  const options=uniq([a.act,a.alt,...(c.pair||[]),...z.effects.map(e=>e.act),...k.pool.slice().sort((x,y)=>seed(x+code)-seed(y+code))]).slice(0,5);
  return options.sort((x,y)=>seed(code+x)-seed(code+y));
 }
 next();
 return {get state(){return z},deck,card,log,play,tick,interrupt,expected,choices,ready,replay,select,meterLog,pause(v){z.paused=!!v}};
}
let cleanup=()=>{};
const keysDefault=['1','2','3','4','5'];
function combo(ev){
 if(ev.ctrlKey||ev.metaKey||ev.altKey||!/^Key[A-Z]$|^Digit[0-9]$|^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(ev.code))return '';
 return (ev.shiftKey?'Shift+':'')+ev.code.replace(/^Key|^Digit/,'');
}
function mount(root,ctx){
 cleanup();if(!root||!ctx?.s)return;
 const k=kit(ctx), {key,s,scenario,data,b,mode}=k;
 const storage='atlas.practice.v10.'+key+'.'+mode;
 let cfg={speed:0,lesson:'full',blind:false,keys:keysDefault.slice(),proc:-1};
 try{
  const c=JSON.parse(localStorage.getItem(storage)||'{}');
  if([0,.5,1,1.5].includes(c.speed))cfg.speed=c.speed;
  if(Object.keys(lessons).includes(c.lesson))cfg.lesson=c.lesson;
  cfg.blind=c.blind===true;
  if(Array.isArray(c.keys)&&c.keys.length===5&&c.keys.every(v=>typeof v==='string'&&v.length<18))cfg.keys=c.keys;
 }catch{}
 if(Object.hasOwn(lessons,ctx.lesson))cfg.lesson=ctx.lesson;
 if(ctx.lesson==='proc'&&k.procs[ctx.which])cfg.proc=ctx.which;
 const save=()=>{try{localStorage.setItem(storage,JSON.stringify(cfg))}catch{}};
 const ability=n=>special.includes(n)?'<span>'+esc(n)+'</span>':ctx.ability?.(n)||'<span>'+esc(n)+'</span>';
 const op=(value,name,selected)=>'<option value="'+esc(value)+'"'+(selected?' selected':'')+'>'+esc(name)+'</option>';
 const btn=(cmd,txt,cls='')=>'<button type="button" class="'+cls+'" data-tr="'+cmd+'">'+txt+'</button>';
 const line=(name,v)=>'<span>'+esc(name)+' <b>'+esc(v)+'</b></span>';
 const bar=(v,max=100)=>'<i class="apt-meter"><i style="width:'+clamp(100*v/Math.max(1,max),0,100)+'%"></i></i>';
 const metrics=(v)=>'<div class="apt-stats">'+line('Верно',v.ok)+line('Ошибки',v.errors)+line('Цель',v.targets)+line('Без действия',fmt(v.idle)+' с')+line('Упущено эффектов',v.proc)+line('Сверх лимита',v.lost)+line('Прервано',v.interrupted)+line('Опоздания',v.late)+'</div>';
 let api,started=false,timer=null,last=0,listen=-1,show=false;
 const q=sl=>root.querySelector(sl);
 root.innerHTML='<section class="apt" aria-label="Практика по специализации" tabindex="-1">'+
 '<header class="apt-head"><div><div class="apt-eyebrow">'+esc(s.name)+' · '+(mode==='raid'?'Рейд':'Ключи М+')+' · '+esc(situations[scenario])+'</div><h3>Тренажёр решений</h3></div><div class="apt-clock" aria-label="Учебное время">0,0 с</div></header>'+
 '<div class="apt-form"><label>Упражнение<select data-tr-cfg="lesson">'+Object.entries(lessons).filter(([id])=>id!=='limit'||k.bands.length).map(([v,n])=>op(v,n,cfg.lesson===v)).join('')+'</select></label>'+
 '<label>Разбор<select data-tr-cfg="blind">'+op('0','С подсказками',!cfg.blind)+op('1','Самостоятельно',cfg.blind)+'</select></label>'+
 '<label>Темп<select data-tr-cfg="speed">'+[0,.5,1,1.5].map(v=>op(v,v?fmt(v)+'×':'Пошагово',v===cfg.speed)).join('')+'</select></label>'+
 '<label>Срабатывание<select data-tr-cfg="proc">'+op(-1,'По сценарию',cfg.proc<0)+k.procs.map((r,i)=>op(i,r[0],cfg.proc===i)).join('')+'</select></label></div>'+
 '<div class="apt-tools">'+btn('toggle','Начать','apt-cta')+btn('step','Шаг +1 с')+btn('interrupt','Прервать')+btn('restart','Сначала')+btn('finish','Завершить')+'</div>'+
 '<div class="apt-body"></div><div class="apt-msg" aria-live="polite"></div>'+
 '<div class="apt-under"></div>'+
 '<details class="apt-options"><summary>Клавиши и правила тренировки</summary><p>Клавиши относятся к позициям ответов и работают, пока фокус внутри тренажёра. Выбери позицию и нажми букву или цифру, можно с Shift. Esc ставит на паузу.</p><div class="apt-binds"></div>'+
 '<p><b>Учебная модель.</b> Отдельные эпизоды задают готовые условия и сбрасывают таймеры между задачами. Старт следует ленте билда, включая указанные в плане сбросы и пропуски. Кнопки в вариантах ответа могут быть недоступны в показанной ситуации.</p>'+
 '<p>Значения ресурса моделируются в задачах на порог. При отсутствии точной цены выводится только условие. Длительность чтения и восстановления берётся из карточки без поправки на скорость. Если общая задержка неизвестна, шаг занимает 1,5 сек. Произнесение и ожидание проходят в один шаг, параллельные команды разложены по порядку.</p>'+
 '<p>Для проверки реакции используются учебные интервалы, здоровье и позиции. Срабатывания назначены сценарием. Потери ресурса считаются только для явно заданного поступления. Числа не служат оценкой урона или лечения в игре. В пошаговом режиме время идёт после действия или по команде «Шаг».</p></details></section>';
 const box=q('.apt'),body=q('.apt-body'),under=q('.apt-under'),message=q('.apt-msg');
 function binds(){
  q('.apt-binds').innerHTML=cfg.keys.map((v,i)=>btn('bind'+i,(i+1)+' · '+(listen===i?'Нажми клавишу':esc(v)))).join('')+btn('resetkeys','Сбросить');
 }
 function readMore(i){
  const card=api.deck[i];
  if(!card)return '';
  const row=card.index??k.rules.findIndex(r=>r[1]===card.act);
  if(card.proc!=null)return '<button type="button" data-cx-effect="'+card.proc+'">К эффекту</button>';
  if(row>=0)return '<button type="button" data-cx-rule="'+(row+1)+'">Приоритет № '+(row+1)+'</button>';
  return '<button type="button" data-cx-tab="fight">К разбору</button>'
 }
 function refreshLog(){
  if(!api)return;
  const open=!!q('.apt-log[open]')||api.state.done;
  under.innerHTML=(api.state.done?'<div class="apt-total"><h4>Разбор попытки</h4>'+metrics(api.state.stats)+'<p>'+esc(data.drill)+'</p><div class="apt-tools">'+btn('restart','Повторить события','apt-cta')+(api.log.some(e=>!e.ok)?btn('errors','К первой ошибке'):'')+'</div></div>':'')+
   (api.log.length?'<details class="apt-log"'+(open?' open':'')+'><summary>Журнал · '+api.log.length+'</summary><ol reversed>'+api.log.map((e,j)=>'<li class="'+(e.ok?'ok':'fail')+'"><div><small>'+fmt(e.time)+' с · '+esc(e.kind)+' · '+esc(targets[e.target])+'</small><strong>'+(e.ok?'✓ ':'× ')+esc(e.action)+'</strong><p>'+esc(e.detail)+'</p></div>'+readMore(e.i)+btn('replay'+j,'Вернуться')+'</li>').reverse().join('')+'</ol></details>':'');
 }
 function actions(){
  const z=api.state;
  const t=q('[data-tr="toggle"]');
  t.textContent=z.done?'Начать заново':!started?'Начать':z.paused?'Продолжить':'Пауза';
  q('[data-tr="interrupt"]').disabled=!z.cast?.cast||z.paused||z.t-z.cast.started>=z.cast.cast;
  q('[data-tr="step"]').disabled=z.done||z.paused;
  q('[data-tr="finish"]').disabled=z.done;
  q('.apt-clock').textContent=fmt(z.t)+' с';
 }
 function clock(){
  const z=api.state;actions();
  if(z.done)return;
  const timing=q('.apt-timing');
  if(timing){
   let tokens=z.effects.map(e=>esc(e.name)+' · '+fmt(e.end-z.t)+' с');
   if(z.expires&&api.card().urgent)tokens.push(esc(api.card().urgent)+' через '+fmt(z.expires-z.t)+' с');
   if(z.gainAt)tokens.push('Приток через '+fmt(z.gainAt-z.t)+' с');
   if(z.cast)tokens.push(esc(z.cast.act)+' · '+fmt(z.cast.end-z.t)+' с');
   if(z.paused)tokens.push('Пауза');
   timing.innerHTML=tokens.map(t=>'<span>'+t+'</span>').join('');
  }
  for(const node of body.querySelectorAll('[data-apt-lock]')){
   const act=node.getAttribute('data-apt-lock'),ready=api.ready(act),m=k.stats[act]||{};
   const v=[m.charges>1?ready.left+'/'+m.charges+' зар.':'',ready.wait?'Возврат '+fmt(ready.wait)+' с':m.cast?fmt(m.cast)+' с':'',''].filter(Boolean).join(' · ');
   if(node.innerHTML!==v)node.innerHTML=v;
  }
 }
 function paint(){
  const z=api.state,c=api.card(),a=api.expected(),was=root.contains(document.activeElement)?document.activeElement?.dataset?.tr:'';
  actions();refreshLog();
  message.innerHTML=z.msg?'<div class="'+(z.msg.ok?'ok':'fail')+'"><b>'+(z.msg.ok?'✓ ':'× ')+esc(z.msg.action)+'</b> '+esc(z.msg.detail)+'</div>':'';
  if(z.done){body.innerHTML='';return}
  const showGuide=(!cfg.blind||show||z.msg?.ok===false)&&!z.paused;
  const ids=uniq([a.target,z.target,c.out,c.dead,c.vanish?'main':'',c.focus?'main':'',c.urgent?'tank':'',c.urgent?'ally':'',...Object.keys(z.life)]);
  if(ids.length===1&&a.target==='main'&&['pack','two','three','focus','wave'].includes(scenario))ids.push('new');
  const goal='<div class="apt-status"><span>Учебный пример · '+esc(c.kind)+'</span><b>'+(z.i+1)+' / '+api.deck.length+'</b></div>'+bar(z.i+1,api.deck.length);
  const ctext=cfg.lesson==='miss'&&!cfg.blind?data.error:(c.index===0?data.cases[scenario]:'');
  const meter=z.meter;
  const rbar=meter?'<div class="apt-resource">'+line(meter.metric,fmt(meter.val)+(meter.unit||''))+bar(meter.val,meter.max)+'</div>':'';
  const hints=showGuide?'<div class="apt-hint"><b>'+esc(a.act)+' · '+esc(targets[a.target])+'</b><p>'+esc(a.why)+'</p>'+(a.alt?'<p>Также допустимо «'+esc(a.alt)+'».</p>':'')+(a.wait?'<p>Доступно через '+fmt(a.wait)+' с. Дождись восстановления.</p>':'')+'</div>':'';
  const targetline=ids.map(t=>'<button type="button" class="apt-target" data-tr="target'+t+'" aria-pressed="'+(z.target===t)+'" '+(z.cast||z.paused?'disabled':'')+'>'+esc(targets[t])+(t===z.dead?' · цель погибла':t===z.out?' · вне радиуса':typeof z.life[t]==='number'?' · '+z.life[t]+'%'+bar(z.life[t]):'')+'</button>').join('');
  const choices=api.choices().map((n,i)=>'<button type="button" data-tr="answer'+i+'" class="apt-spell '+(showGuide&&n===a.act?'apt-next':'')+'"'+(z.paused||z.cast?' disabled':'')+'><kbd>'+esc(cfg.keys[i])+'</kbd><span class="apt-name">'+ability(n)+'</span><small data-apt-lock="'+esc(n)+'"></small></button>').join('');
  body.innerHTML=goal+'<div class="apt-stage"><div class="apt-story">'+
   '<div class="apt-timing"></div><h4>'+esc(z.paused?'Попытка приостановлена':c.cue)+'</h4>'+
   (ctext&&!cfg.blind?'<p>'+esc(ctext)+'</p>':'')+rbar+
   '<div class="apt-targets"><span>Цель</span>'+targetline+'</div>'+
   (k.pet?'<p class="apt-pet">Питомец · '+(z.petAway?'потерял контакт':'у активной цели')+'</p>':'')+
   hints+(cfg.blind&&!show?btn('hint','Показать подсказку'):'')+
   (showGuide&&c.opening?'<details><summary>Условия старта</summary><p>'+esc(b.plan)+'</p></details>':'')+
   (a.wait?btn('wait','Дождаться готовности'):'')+'</div><div class="apt-answers">'+choices+'</div></div>';
  clock();
  if(was&&/^answer|^target/.test(was)){const next=q('[data-tr="'+was+'"]:not([disabled])');(next||box).focus({preventScroll:true})}
 }
 function advance(dt,manual=false){
  const before=api.state,frame=before.i,msg=before.msg,active=before.cast,done=before.done;
  api.tick(dt,manual);
  if(frame!==before.i||msg!==before.msg||before.cast!==active||done!==before.done){show=false;paint()}else clock();
 }
 function loop(){
  clearInterval(timer);timer=null;
  if(!cfg.speed||!started||api.state.done||api.state.paused)return;
  last=performance.now();
  timer=setInterval(()=>{
   if(!root.isConnected){cleanup();return}
   if(api.state.done||api.state.paused){clearInterval(timer);return}
   const now=performance.now();advance(Math.min(.4,(now-last)/1000)*cfg.speed);last=now;
  },100);
 }
 function reset(start=false){
  started=start;show=false;api=session(k,cfg.lesson,cfg.proc);paint();loop();
 }
 function choose(i){
  if(api.state.paused||api.state.cast||api.state.done)return;
  const n=api.choices()[i];if(!n)return;
  if(!started){started=true;loop()}
  show=false;api.play(n,!cfg.speed);paint();
 }
 function pause(){
  if(api.state.done)return;
  started=true;api.pause(!api.state.paused);paint();loop();
 }
 function cmd(t){
  if(!t)return;
  if(t.startsWith('answer'))return choose(+t.slice(6));
  if(t.startsWith('target')){api.select(t.slice(6));paint();return}
  if(t.startsWith('bind')){listen=+t.slice(4);binds();box.focus({preventScroll:true});return}
  if(t==='resetkeys'){listen=-1;cfg.keys=keysDefault.slice();save();binds();paint();return}
  if(t==='restart'||t==='toggle'&&api.state.done){reset(true);return}
  if(t==='toggle'){if(!started){started=true;paint();loop();box.focus({preventScroll:true})}else pause();return}
  if(t==='hint'){show=true;paint();return}
  if(t==='step'){started=true;advance(1);loop();return}
  if(t==='wait'){advance(api.expected().wait,true);paint();return}
  if(t==='interrupt'){api.interrupt();paint();return}
  if(t==='finish'){api.state.done=true;api.state.cast=null;paint();loop();return}
  if(t.startsWith('replay')||t==='errors'){
   const row=t==='errors'?api.log.find(e=>!e.ok):api.log[+t.slice(6)];
   if(row){api.replay(row.i);show=false;started=!cfg.speed;paint();loop();box.focus({preventScroll:true});body.scrollIntoView({block:'nearest'})}
  }
 }
 function clicked(e){const t=e.target.closest('button[data-tr]');if(t&&box.contains(t)){e.preventDefault();cmd(t.dataset.tr)}}
 function changed(e){
  const prop=e.target.dataset.trCfg;if(!prop)return;
  const v=e.target.value;
  if(prop==='speed'){
   cfg.speed=+v;if(!cfg.speed&&api.state.cast)advance(api.state.cast.end-api.state.t,true);
   loop();paint();
  }else if(prop==='blind'){cfg.blind=v==='1';show=false;paint()}
  else{
   if(prop==='proc'){
    cfg.proc=+v;if(cfg.proc>=0){cfg.lesson='proc';q('[data-tr-cfg="lesson"]').value='proc'}
   }else cfg.lesson=v;
   reset();
  }
  save();
 }
 function keydown(e){
  if(e.target.closest('select,textarea,input,[contenteditable=true]')||e.repeat)return;
  if(e.key==='Escape'){
   if(listen>=0){listen=-1;binds()}else if(started&&!api.state.done)pause();
   e.preventDefault();return;
  }
  const v=combo(e);if(!v)return;
  if(listen>=0){
   const old=cfg.keys.indexOf(v);if(old>=0)cfg.keys[old]=cfg.keys[listen];
   cfg.keys[listen]=v;listen=-1;binds();save();paint();e.preventDefault();return;
  }
  const ix=cfg.keys.indexOf(v);
  if(ix>=0){e.preventDefault();choose(ix)}
 }
 function hidden(){if(document.hidden&&started&&!api.state.done&&!api.state.paused)pause()}
 box.addEventListener('keydown',keydown);box.addEventListener('click',clicked);box.addEventListener('change',changed);
 document.addEventListener('visibilitychange',hidden);
 cleanup=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hidden);box.removeEventListener('keydown',keydown);box.removeEventListener('click',clicked);box.removeEventListener('change',changed);cleanup=()=>{}};
 binds();reset();
}
if(typeof module!=='undefined'&&module.exports)module.exports={kit,frames,session,authored};
host.AtlasPractice={mount,destroy(){cleanup()}};
})(typeof window==='undefined'?globalThis:window);
