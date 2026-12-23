/* Azeroth Atlas. Deterministic encounter exercises, fully local. */
(function(host){
'use strict';
const uniq=a=>[...new Set(a.filter(Boolean))], clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const fmt=n=>(Math.round(n*10)/10).toLocaleString('ru-RU'), copy=s=>JSON.parse(JSON.stringify(s));
const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const situations={single:'Одна цель',two:'Две цели',three:'Три цели',pack:'Группа',focus:'Смена цели',wave:'Новая волна',move:'Движение',danger:'Угроза'};
const lessons={full:'Полная тренировка',live:'Реакция в бою',talent:'Знание талантов',kick:'Прерывания и движение',cost:'Цена способностей',timer:'Восстановление',open:'Только старт',cycle:'Приоритеты',limit:'Проверка порога',proc:'Срабатывания',role:'Задача роли',change:'Смена обстановки',miss:'Разобрать ошибку'};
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
 let z={t:0,i:-1,cd:{},stats:{ok:0,errors:0,targets:0,late:0,proc:0,kicks:0,moves:0,lost:0,idle:0,interrupted:0},done:false,paused:false};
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
  log.push({time:z.t,ok,action,detail,i,target:z.target,kind:deck[i]?.kind,delay:Math.max(0,z.t-z.start)});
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
  const previousMeter=z.meter;
  z.meter=c.meter?copy(c.meter):null;
  if(c.linkBudget&&previousMeter?.metric===z.meter?.metric&&previousMeter.val===z.meter.max)z.meter.val=previousMeter.val;z.life=copy(c.life||{});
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
  if(!c.quiz&&!training.includes(p.act))use(p.act);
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
   if(before!==m.val)result=' '+m.metric+' '+amount(before)+' → '+amount(m.val)+'.';
   meterLog.push({index:z.i,before,after:m.val});
  }
  if(p.act==='Подвести питомца')z.petAway=false;
  if(c.event==='interrupt'&&p.act!==request)z.stats.kicks++;
  if(c.motion)z.stats.moves++;
  if(c.urgent&&!c.event){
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
     if(c.event){
      z.stats.errors++;
      note(false,c.urgent,'Окно ответа закрылось. '+c.why);
      next();continue;
     }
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
  if(c.quiz){m.gcd=0;m.cast=0}
  if(training.includes(act))m.gcd=.5;
  if(c.budget===act&&z.meter&&z.meter.val<z.meter.max){
   z.stats.errors++;note(false,act,'Недостаточно ресурса. Нужно '+costLabel(m.cost)+'. Сначала дождись пополнения.');return;
  }
  if((c.effect&&/Пробуждение Света|Дрожащий воздух|Ледяные пальцы|Гипертермия|Сердце демона|Полоса везения|На изготовку|Живенькое оживление/.test(c.effect))||(c.threshold&&['mage/fire','warlock/demonology','shaman/enhancement'].includes(k.key)))m.cast=0;
  if(act===a.act&&ready(act).wait>0){z.stats.errors++;note(false,act,'Идёт восстановление. Подожди '+fmt(ready(act).wait)+' сек.');return}
  const mismatched=z.target!==a.target;
  if((mismatched&&!(c.permitOld&&z.target==='main'&&!z.dead&&act===a.act))||z.target===z.out||z.target===z.dead){
   z.stats.targets++;z.stats.errors++;
   note(false,act,(z.target===z.out?'Получатель вне радиуса. ':z.target===z.dead?'Цель недоступна. ':'Неверная цель. ')+'Выбери «'+targets[a.target]+'».');return;
  }
  if(ready(act).wait){z.stats.errors++;note(false,act,'Нет готового заряда. Проверь оставшееся время.');return}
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
  if(c.quiz)return c.options.slice().sort((x,y)=>seed(code+x)-seed(code+y));
  const options=uniq([a.act,a.alt,...(c.pair||[]),...(c.event?[k.kick?.name,request,hold,dodge]:[]),...z.effects.map(e=>e.act),...k.pool.slice().sort((x,y)=>seed(x+code)-seed(y+code))]).slice(0,5);
  return options.sort((x,y)=>seed(code+x)-seed(code+y));
 }
 next();
 return {get state(){return z},deck,card,log,play,tick,interrupt,expected,choices,ready,replay,select,meterLog,pause(v){z.paused=!!v}};
}
// Lookup against the actual selected nodes. Normal spells can be baseline, replacements
// and some proc actions are recorded outside the trees in the client spellbook.
const compact=n=>String(n||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
const modes={raid:'Рейд',keys:'Ключи М+'}, types={r:'Рейд',k:'Ключи М+',b:'Рейд и М+',d:'Вылазки'};
const school=[6552,96231,147362,187707,1766,15487,57994,2139,116705,78675,106839,47528,183752,351338];
const request='Передать прерывание', dodge='Выйти из зоны', hold='Удержать прерывание', recover='Дождаться ресурса';
const training=[...special,request,dodge,hold];
const branchName={class:'Класс',hero:'Герой',spec:'Специализация'};
function rowMode(v,current){return v.mode==='r'?'raid':v.mode==='k'||v.mode==='d'?'keys':current}
function profiles(d,rows,m){
 const all=host.AtlasLoadouts[d.key],result=[],seen=new Set();
 const collect=v=>{
  if(seen.has(v.code))return;
  const full=host.AtlasTree.fullBuild(d,v.code),ids=new Set(Array.from(full.all.values(),e=>e.id));
  const hero=d.heroes[full.hero]?.name||d.heroes[full.hero];
  const mode=rowMode(v,m);
  const title=(v.base?modes[mode]+' · основной':types[v.mode])+' · '+v.title;
  if(!v.base&&(!ids.has(v.spell)||!d.book[v.spell]))throw Error('Не найден акцент сборки '+v.title);
  result.push({...v,title,ids,hero:typeof hero==='string'?hero:v.hero,format:mode,full});
  seen.add(v.code);
 };
 for(const md of [m,m==='raid'?'keys':'raid'])collect({...all[md],mode:md==='raid'?'r':'k',base:true});
 for(const v of rows)try{collect(v)}catch{}
 return result;
}
function adapted(ctx,v){
 const d=ctx.volume,m=v.format,scenario=ctx.scenario,key=d.key;
 const ref=d.guide[m],all=Object.values(d.book),byName=new Map(),available=a=>!a.node||v.ids.has(a.id);
 const score=a=>100*available(a)+20*!a.passive+8*!!a.featured+4*!!a.modes?.includes(m)+2*v.ids.has(a.id);
 for(const a of all.slice().sort((x,y)=>score(x)-score(y)))byName.set(compact(a.name),a);
 for(const [name,id] of Object.entries(d.aliases||{}))if(d.book[id]&&available(d.book[id]))byName.set(name,d.book[id]);
 let kick=all.find(a=>school.includes(a.id)&&available(a));
 if(!kick&&ctx.s.cls==='demon-hunter')kick={name:'Прерывание',cast:0,cd:15,gcd:0,desc:'Прерви отмеченное заклинание противника.'};
 if(!kick&&ctx.s.cls==='warlock'){
  // The exercise specifies the active pet. A demonologist without a Felguard talent uses a Felhunter.
  const guard=all.some(a=>a.name==='Призыв стража Скверны'&&available(a)&&!a.passive);
  kick={name:guard?'Бросок топора':'Запрет чар',cast:0,gcd:0,pet:guard?'Страж Скверны':'Охотник Скверны',desc:'Команда активному демону. В этом эпизоде он уже призван и в радиусе.'};
 }
 if(kick)byName.set(compact(kick.name),kick);
 const spells=n=>byName.get(compact(n)),ok=n=>!spells(n)||available(spells(n));
 const allowed=n=>ok(n)&&!spells(n)?.passive;
 const patch=d.changes?.[m]?.[scenario]||{},raw=[];
 for(let i=0;i<=ref.rules.length;i++){
  for(const [pos,...line] of patch.add||[])if(pos===i)raw.push(line);
  if(ref.rules[i]&&!patch.skip?.includes(i))raw.push(ref.rules[i]);
 }
 const rules=raw.filter(t=>allowed(t[1]));
 if(!rules.length)rules.push(...ref.rules.filter(t=>allowed(t[1])));
 const procs=d.guide.procs.filter(t=>(!t[4]||t[4]===m)&&allowed(t[2])&&ok(t[0]));
 const open=ref.open.filter(allowed);
 const b={...ref,open,plan:v.base?ref.plan:v.note,rules:ref.rules.filter(t=>allowed(t[1]))};
 const shape={...ctx,mode:m,rules,procs,data:{...d.guide,[m]:b},spells:n=>ok(n)?spells(n):undefined};
 const k=kit(shape);
 k.variant=v;k.round=0;k.d=d;k.lookup=spells;k.kick=kick;
 k.links={rules:k.rules.map(t=>raw.findIndex(a=>a[0]===t[0])+1),procs:k.procs.map(t=>d.guide.procs.filter(a=>!a[4]||a[4]===m).indexOf(t))};
 k.pool=k.pool.filter(allowed);
 const selected=Array.from(v.full.all.values()).map(a=>({...d.book[a.id],group:a.group,rank:a.rank}));
 const refID=host.AtlasLoadouts[key][m].code,other=host.AtlasLoadouts[key][m==='raid'?'keys':'raid'].code;
 const compare=host.AtlasTree.fullBuild(d,v.base?other:refID);
 const prior=new Set(Array.from(compare.all.values(),r=>r.id));
 k.unique=selected.filter(a=>!prior.has(a.id));
 k.selected=selected;
 k.missing=ref.open.length-open.length+raw.length-rules.length;
 const actions=k.unique.filter(a=>!a.passive&&available(a));
 const extras=[...actions.map(a=>a.name),kick?.name].filter(Boolean);
 k.pool=uniq([...k.pool,...extras]);
 for(const n of extras)k.stats[n]=meta(shape,n);
 k.bands=k.bands.filter(t=>[t.high[0],t.low[0]].every(n=>training.includes(n)||k.pool.includes(n)));
 if(!v.base&&v.hero!==host.AtlasLoadouts[key][m].hero){
  // Strategy thresholds can depend on hero modifiers. Only use direct costs for this case.
  k.bands=[];
 }
 if(!k.rules.length||!k.pool.length)throw Error('В текущем билде нет доступных правил.');
 return k;
}
const amount=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:4});
function costLabel(str){
 return String(str||'').replace(/^(\d+(?:\.\d+)?)(%?) (.*)$/,(_,n,u,r)=>amount(+n)+u+' '+(r==='осколков душ'?+n===1?'осколок души':+n<=4?'осколка души':r:r==='рун'?+n===1?'руна':+n<=4?'руны':'рун':r)).replace('1 приёмов в серии','1 приём в серии');
}
function additions(k){
 const {d,variant:v,selected,unique,kick,stats}=k;
 const trainingCards=[];
 const priorities=[d.book[v.spell],...unique.filter(a=>a.group==='hero'),...unique,...selected.filter(a=>a.group==='hero'),...selected.filter(a=>a.group==='spec')].filter(Boolean);
 const seen=new Set(),taken=new Set(selected.map(a=>compact(a.name)));
 for(const a of priorities){
  if(seen.has(a.id)||!a.desc||!a.name)continue;
  const node=d.nodes[a.node],group=node?.[0]||a.group;
  if(!branchName[group])continue;
  const others=Object.values(d.book).filter(p=>p.node&&d.nodes[p.node]?.[0]===group&&!taken.has(compact(p.name))&&p.passive===a.passive);
  const distract=others.length>=2?others:Object.values(d.book).filter(p=>p.node&&!taken.has(compact(p.name))&&p.passive===a.passive);
  const names=uniq(distract.map(b=>b.name)).sort((u,w)=>seed(v.code+u)-seed(v.code+w)).slice(0,3);
  if(!names.length)continue;
  seen.add(a.id);
  const type=a.passive?'пассивный талант':'активный талант';
  const desc=a.desc.replaceAll('«'+a.name+'»','этот талант').replaceAll(a.name,'Этот талант');
  trainingCards.push({kind:'Таланты · '+branchName[group],cue:'Какой '+type+' выбран в сборке? '+desc,act:a.name,target:'self',quiz:true,options:[a.name,...names],why:(a.passive?'Эффект действует пассивно. Отдельная кнопка не нужна. ':'Способность входит в выбранную сборку. ')+(a.id===v.spell?v.note:a.desc)});
  if(trainingCards.length===3)break;
 }
 const assigned=kick?.name||request;
 const ally='В этом упражнении личное прерывание недоступно. Назначь напарника заранее и убедись, что он готов.';
 const inter=[
  {kind:'Опасное заклинание',cue:(kick?.pet?'Активен «'+kick.pet+'». ':'')+'Второй враг читает прерываемое групповое заклинание. '+(kick?'Твоя очередь прерывать. Враг в радиусе.':'Союзник свободен. У тебя нет доступной кнопки срыва.'),act:assigned,why:kick?'Проверь, кто читает заклинание. Сбей его до окончания полосы. '+kick.desc:ally,target:'new',urgent:'Заклинание врага',event:'interrupt',limit:5,focus:true},
  {kind:'Следующий противник',cue:kick?'Сразу после первого срыва заклинание начинает главный враг. Ты уже использовал прерывание, напарник готов.':'Главного противника уже прерывает напарник. Опасной зоны нет. Сохрани оставшиеся средства контроля.',act:kick?request:hold,why:kick?'Второй срыв поручаем напарнику и не тратим лишний контроль.':'Не дублируй действие напарника. Следи за следующим врагом.',target:'main',urgent:'Второй каст',event:'assist',limit:4,follow:true},
  {kind:'Движение',cue:'Враг готовит непрерываемый удар по отмеченной области под тобой. Безопасное место рядом.',act:dodge,why:'У этого удара нет окна прерывания. Сначала выйди за границу опасной области.',target:'self',motion:true,event:'move',urgent:'Удар по области',limit:4,follow:true}
 ];
 const prices=[];
 for(const n of k.pool.slice().sort((a,b)=>Number(/маны/.test(stats[a]?.cost))-Number(/маны/.test(stats[b]?.cost)))){
  const u=stats[n]||{},x=/^(\d+(?:\.\d+)?)(%?) ([а-яА-ЯёЁ ]+)$/.exec(u.cost||'');
  if(!x||!+x[1]||+x[1]>100||/приём|серии/.test(x[3]))continue;
  const price=+x[1],unit=x[2],resource=x[3],text=costLabel(u.cost);
  const metric=({'безумия':'Безумие','осколков душ':'Осколки души','астральной силы':'Астральная сила','ци':'Ци','маны':'Мана',рун:'Руны',ярости:'Ярость',энергии:'Энергия',концентрации:'Концентрация','энергии Света':'Энергия Света','базовой маны':'Доля базовой маны','силы рун':'Сила рун','осколков души':'Осколки души','осколка души':'Осколки души','гнева':'Гнев','астральной мощи':'Астральная мощь','сущности':'Сущность'})[resource]||'Запас · '+resource;
  const goal='«'+n+'»',target=targetOf(n,k.s);
  const cue='Проверь базовую цену '+goal+' без скидок и бесплатных эффектов. Нужно '+text+'. Другие действия не назначены.';
  const start=unit?price*.5:Math.floor(price*.5);
  prices.push({kind:'Бюджет на действие',cue,act:recover,target,meter:{metric,val:start,max:price,unit,gain:price-start},pair:[recover,n],budget:n,why:'Запаса мало. Дождись заданного сценарием пополнения и проверь цену ещё раз.'},
   {kind:'Расход',linkBudget:true,follow:true,cue:'Запас пополнен до цены '+goal+'. Примени способность один раз. В этом примере цель и условия уже подготовлены.',act:n,target,meter:{metric,val:price,max:price,unit,price},pair:[recover,n],budget:n,why:'Цена по карточке составляет '+text+'. Шкала показывает сумму на одно действие.'});
  if(prices.length>=6)break;
 }
 const cd=k.pool.filter(n=>stats[n]?.cd>0&&stats[n].charges===1).sort((a,b)=>stats[a].cd-stats[b].cd).find(n=>n!==kick?.name&&stats[n].cd>Math.max(stats[n].cast,stats[n].gcd)+1);
 let timers=[];
 if(cd){
  const u=stats[cd],target=targetOf(cd,k.s);
  timers=[{kind:'Восстановление',cue:'В условиях упражнения «'+cd+'» доступно. Цель и ресурс подготовлены. Запусти восстановление.',act:cd,target,why:'Базовое восстановление по карточке — '+fmt(u.cd)+' с. Следи за таймером.'},
   {kind:'Повторное применение',cue:'Повтори «'+cd+'» после восстановления. Используй «Дождаться готовности», чтобы пропустить ожидание.',act:cd,target,follow:true,why:'Не трать нажатия до возврата кнопки. Учебная задача изолирует таймер, ресурс и цель подготовлены.'}];
 }
 return {talent:trainingCards,kick:inter,cost:prices,timer:timers};
}
function practiceDeck(k,lesson,chosen=-1){
 const spec=k.extras||(k.extras=additions(k));
 if(spec[lesson])return spec[lesson];
 if(lesson==='live'){
  const group=[frames(k,'proc',chosen),frames(k,'role'),frames(k,'cycle'),frames(k,'change'),spec.cost];
  const round=(pool,i)=>pool[(k.round+i)%pool.length];
  const events=[round(group[2],0),round(group[0],1),...spec.kick,round(group[1],0),round(group[2],1),round(group[3],0),...spec.cost.slice(0,2),round(group[0],2),round(group[1],1)];
  return events.filter(Boolean).map(c=>c.event||c.budget?c:{...c,follow:false,...(!c.effect&&!c.effects&&!c.urgent?{limit:Math.max(7,(k.stats[c.act]?.cast||0)+4),urgent:'Окно решения',event:'choice'}:{})});
 }
 const original=frames(k,lesson,chosen);
 if(lesson==='full')return [...(k.variant.base?[]:spec.talent.slice(0,1)),...original,...spec.kick,...spec.cost.slice(0,2)];
 return original;
}

let cleanup=()=>{};
const keysDefault=['1','2','3','4','5'];
function combo(ev){
 if(ev.ctrlKey||ev.metaKey||ev.altKey||!/^Key[A-Z]$|^Digit[0-9]$|^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(ev.code))return '';
 return (ev.shiftKey?'Shift+':'')+ev.code.replace(/^Key|^Digit/,'');
}
const histKey='atlas.practice.history.v13';
function attempts(){
 try{
  const a=JSON.parse(localStorage.getItem(histKey)||'[]');
  return Array.isArray(a)?a.filter(e=>e&&Number.isFinite(e.at)&&typeof e.key==='string'&&typeof e.title==='string'&&Number.isFinite(e.time)&&Number.isFinite(e.ok)&&Number.isFinite(e.total)&&Number.isFinite(e.errors)).slice(0,80):[];
 }catch{return []}
}
function record(rows){
 try{localStorage.setItem(histKey,JSON.stringify(rows.slice(0,80)));host.dispatchEvent(new CustomEvent('atlas:practice-history'));return true}catch{return false}
}
function pick(st,v){
 const wanted=rowMode(v,st.mode);
 st.practiceSelection={code:v.code,mode:wanted};
 if(wanted!==st.mode)document.querySelector('.cx-tuning [data-cx-mode="'+wanted+'"]')?.click();
 if(st.section!=='train')document.querySelector('.cx-nav [data-cx-tab="train"]')?.click();
}
async function mount(root,st){
 cleanup();if(!root||!st?.s||!st.volume)return;
 const d=st.volume,m=st.mode,ctx={...st},selected=st.practiceSelection;
 let alive=true,offline=false,variants=[];
 cleanup=()=>{alive=false};
 root.innerHTML='<div class="apt" role="status">Подготавливаем тренировку…</div>';
 try{variants=await host.AtlasVariants.load(d)}catch{offline=true}
 if(!alive||!root.isConnected||st.volume!==d||st.mode!==m)return;
 try{
  const list=profiles(d,variants,m);
  const allowSelection=!ctx.lesson||ctx.lesson==='full'||ctx.lesson==='live';
  const i=allowSelection&&selected?.mode===m?list.findIndex(x=>x.code===selected.code):-1;
  if(i<0)delete st.practiceSelection;
  const ix=Math.max(0,i);
  const k=adapted(ctx,list[ix]);k.extras=additions(k);
  build(root,ctx,k,list,ix,offline||list.length<variants.length+2,idx=>{
   const v=list[idx];if(!v)return;
   if(v.format!==m){pick(st,v);return}
   st.practiceSelection={mode:m,code:v.code};
   delete st.lesson;delete st.which;
   mount(root,st);
  });
 }catch{
  root.innerHTML='<section class="apt" role="alert">Тренировка не загрузилась. Обнови страницу, чтобы сверить версию книги и дерева талантов.</section>';
 }
}
function build(root,ctx,k,list,ix,offline,swap){
 const {key,s,scenario,data,b,mode,variant:v}=k;
 const storage='atlas.practice.v13.'+key;
 let cfg={speed:0,lesson:'full',blind:false,keys:keysDefault.slice(),proc:-1,map:{},fixed:false};
 const validKey=t=>typeof t==='string'&&/^(Shift\+)?([A-Z0-9]|Arrow(Up|Down|Left|Right))$/.test(t);
 try{
  const c=JSON.parse(localStorage.getItem(storage)||localStorage.getItem('atlas.practice.v10.'+key+'.'+mode)||'{}');
  if([0,.5,1,1.5].includes(c.speed))cfg.speed=c.speed;
  if(Object.keys(lessons).includes(c.lesson))cfg.lesson=c.lesson;
  cfg.blind=c.blind===true;cfg.fixed=c.fixed===true;
  if(Array.isArray(c.keys)&&c.keys.length===5&&c.keys.every(validKey)&&new Set(c.keys).size===5)cfg.keys=c.keys;
  if(c.map&&typeof c.map==='object'&&!Array.isArray(c.map))cfg.map=Object.fromEntries(Object.entries(c.map).filter(([a,b])=>a.length<128&&validKey(b)).slice(0,220));
 }catch{}
 const lessonList=Object.keys(lessons).filter(id=>id==='limit'?k.bands.length:id==='proc'?k.procs.length:id==='open'?k.b.open.length:k.extras[id]?k.extras[id].length:true);
 if(lessonList.includes(ctx.lesson))cfg.lesson=ctx.lesson;
 if(!lessonList.includes(cfg.lesson))cfg.lesson='full';
 if(ctx.lesson==='proc'&&ctx.procs?.[ctx.which]){
  const i=k.procs.findIndex(t=>t[0]===ctx.procs[ctx.which][0]);
  if(i!==-1)cfg.proc=i;
 }
 const save=()=>{try{localStorage.setItem(storage,JSON.stringify(cfg))}catch{}};
 const op=(value,name,selected)=>'<option value="'+esc(value)+'"'+(selected?' selected':'')+'>'+esc(name)+'</option>';
 const btn=(cmd,txt,cls='')=>'<button type="button" class="'+cls+'" data-tr="'+cmd+'">'+txt+'</button>';
 const line=(name,v)=>'<span>'+esc(name)+' <b>'+esc(v)+'</b></span>';
 const bar=(v,max=100)=>'<i class="apt-meter"><i style="width:'+clamp(100*v/Math.max(1,max),0,100)+'%"></i></i>';
 const metrics=(t)=>'<div class="apt-stats">'+line('Верно',t.ok)+line('Ошибки',t.errors)+line('Не та цель',t.targets)+line('Простой',fmt(t.idle)+' с')+line('Потеряно проков',t.proc)+line('Сверх лимита',fmt(t.lost))+line('Своих чтений сорвано',t.interrupted)+line('Опоздания',t.late)+line('Сбито заклинаний',t.kicks)+line('Перемещения',t.moves)+'</div>';
 const names=uniq([...k.pool,...training.filter(n=>['Сблизиться','Отойти','Подвести питомца',recover,request,hold,dodge].includes(n))]);
 const defaults=Array.from('1234567890QERTFGZXCVBYUHJNMKILOPASDW');
 const allKeys=[...defaults,...defaults.map(t=>'Shift+'+t)];
 const sanitizeMap=()=>{
  const existing=new Set();
  for(const n of names)if(cfg.map[n]&&!existing.has(cfg.map[n]))existing.add(cfg.map[n]);else delete cfg.map[n];
  for(const n of names)if(!cfg.map[n]){const value=allKeys.find(t=>!existing.has(t));if(value){cfg.map[n]=value;existing.add(value)}}
 };
 sanitizeMap();save();
 const art=n=>{
  const icon=k.lookup(n)?.icon;
  return /^[\w-]+$/.test(icon||'')?'<img src="assets/spells/'+icon+'.jpg" width="32" height="32" alt="" decoding="async">':'';
 };
 const ability=n=>'<span>'+art(n)+'<span>'+esc(n)+'</span></span>';
 let api,started=false,timer=null,last=0,listen=-1,show=false,saved=false,noSave=false,early=false,confirm=false;
 const q=sl=>root.querySelector(sl);
 const color=s.role==='tank'?'Танк':s.role==='heal'?'Лекарь':s.role==='support'?'Поддержка':s.role==='melee'?'Ближний бой':'Дальний бой';
 const model=v.base?'Учебные ситуации без расчёта урона и лечения.':'Учебные шаги из основного плана с учётом выбранных кнопок. Урон и лечение не рассчитываются.';
 const heading=document.querySelector('#cx-controls .cx-loc strong');
 if(heading)heading.textContent=v.title;
 root.innerHTML='<section class="apt" aria-label="Практика по специализации" tabindex="-1">'+
 '<header class="apt-head"><div><div class="apt-eyebrow">'+esc(s.name)+' · '+color+' · '+esc(situations[scenario])+'</div><h3>Тренажёр решений</h3></div><div class="apt-clock" aria-label="Учебное время">0,0 с</div></header>'+
 '<div class="apt-profile"><div class="apt-profile-row"><label>Билд · '+list.length+'<select data-tr-cfg="build">'+list.map((x,j)=>op(j,x.title,j===ix)).join('')+'</select></label>'+
 '<div class="apt-tree"><b>'+esc(v.hero)+'</b><span>Класс 34 · Спец. 34 · Герой 13</span></div></div>'+
 (!v.base?'<details class="apt-trait-info"><summary>'+esc(v.title)+'</summary><div class="apt-trait"><button type="button" data-cx-info="'+Number(v.spell)+'" aria-expanded="false">'+art(k.d.book[v.spell].name)+esc(k.d.book[v.spell].name)+'</button><p>'+esc(v.note)+'</p></div></details>':'')+
 '<p class="apt-model">'+esc(model)+'</p>'+
 (offline?'<p role="status">Часть вариантов не загрузилась. Обнови страницу для повторной проверки.</p>':'')+
 '</div><div class="apt-form"><label>Упражнение<select data-tr-cfg="lesson">'+lessonList.map(id=>op(id,lessons[id],cfg.lesson===id)).join('')+'</select></label>'+
 '<label>Разбор<select data-tr-cfg="blind">'+op('0','С подсказками',!cfg.blind)+op('1','Самостоятельно',cfg.blind)+'</select></label>'+
 '<label>Темп<select data-tr-cfg="speed">'+[0,.5,1,1.5].map(v=>op(v,v?fmt(v)+'×':'Пошагово',v===cfg.speed)).join('')+'</select></label>'+
 '<label>Срабатывание<select data-tr-cfg="proc">'+op(-1,'По сценарию',cfg.proc<0)+k.procs.map((r,i)=>op(i,r[0],cfg.proc===i)).join('')+'</select></label></div>'+
 '<div class="apt-tools">'+btn('toggle','Начать','apt-cta')+btn('step','Шаг +1 с')+btn('interrupt','Сбить своё чтение')+btn('restart','Сначала')+btn('finish','Завершить')+btn('settings','Клавиши')+btn('archive','История')+'</div>'+
 '<div class="apt-body"></div><div class="apt-msg" aria-live="polite"></div><div class="apt-under"></div>'+
 '<details class="apt-options"><summary>Клавиши и панель действий</summary>'+
 '<div class="apt-mode"><label>Назначить клавиши<select data-tr-cfg="fixed">'+op('0','Пяти позициям ответа',!cfg.fixed)+op('1','Конкретным способностям',cfg.fixed)+'</select></label>'+btn('resetkeys','Сбросить назначения')+'</div>'+
 '<p>Выбери назначение и нажми букву, цифру или стрелку. Можно добавить Shift. Занятые клавиши поменяются местами. Раскладка хранится в браузере для специализации. Вопросы о талантах всегда используют клавиши позиций.</p>'+
 '<div class="apt-binds"></div><p>Клавиши работают, пока фокус внутри тренажёра. Esc отменяет назначение или ставит тренировку на паузу.</p></details>'+
 '<details class="apt-archive"><summary></summary><div></div></details>'+
 '<details class="apt-rules"><summary>Как устроена тренировка</summary>'+
 '<p>Условия и время реакции заданы для обучения. Упражнения воспроизводят отдельные эпизоды. Между ними таймеры сбрасываются. В старте учитываются предусмотренные планом сбросы. Подсветка показывает ответ для указанного условия.</p>'+
 '<p>Значения взяты из локальной книги способностей Midnight 12.1.7. Указана базовая цена до скидок, а в задачах на порог действует условие из задания. В «Цене способностей» шкала показывает запас на одно применение. Пополнение задаёт сценарий. Постоянной регенерации и полной модели талантов здесь нет.</p>'+
 '<p>Время действия равно наибольшему из времени чтения, общей задержки и учебного минимума 0,2 с. При неизвестной общей задержке используем 1,5 с. Восстановление начинается при завершении шага. Варианты используют отфильтрованные действия основного плана без отдельного расчёта ротации. Скорость персонажа и параллельные команды не учитываются. Простой — учебное время ожидания ввода без чтения и общей задержки.</p>'+
 '<p>В пошаговом режиме время идёт после ответа или по команде «Шаг». В «Реакции в бою» события идут по таймеру. Пауза при уходе с вкладки включается автоматически. Смени упражнение или билд, чтобы начать новую попытку. Для сохранения текущей выбери «Завершить».</p>'+
 '<p>У лекарей, кроме шамана с выбранным прерыванием, отрабатывается передача напарнику. У чернокнижника задача оговаривает активного демона. <a href="https://www.method.gg/guides/restoration-shaman/playstyle-and-rotation" target="_blank" rel="noopener noreferrer">Method · шаман</a> · <a href="https://www.icy-veins.com/wow/demonology-warlock-pve-dps-mythic-plus-tips" target="_blank" rel="noopener noreferrer">Icy Veins · демоны</a> · <a href="https://www.icy-veins.com/wow/devourer-demon-hunter-pve-dps-mythic-plus-tips" target="_blank" rel="noopener noreferrer">Icy Veins · прерывания</a></p></details></section>';
 const box=q('.apt'),body=q('.apt-body'),under=q('.apt-under'),message=q('.apt-msg');
 const bindType=()=>cfg.fixed&&!api.card()?.quiz;
 function binds(){
  const labels=cfg.fixed?names:keysDefault.map((_,j)=>'Позиция '+(j+1));
  q('.apt-binds').innerHTML=labels.map((n,j)=>btn('bind'+j,'<span>'+esc(n)+'</span><kbd>'+esc(listen===j?'Нажми клавишу':cfg.fixed?cfg.map[n]:cfg.keys[j])+'</kbd>',listen===j?'apt-next':'')).join('');
 }
 function history(){
  const rows=attempts().filter(r=>r.key===key),zone=q('.apt-archive');
  zone.querySelector('summary').textContent='История · '+s.name+' · '+rows.length;
  zone.querySelector('div').innerHTML='<p>На этом устройстве хранятся последние 80 попыток всех специализаций. Здесь показана текущая специализация.</p>'+
   (rows.length?rows.map(r=>'<div class="apt-entry"><div><small>'+esc(new Date(r.at).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}))+' · '+esc(lessons[r.lesson])+' · '+esc(situations[r.scenario])+'</small><b>'+esc(r.title)+'</b></div><div><b>'+esc(r.ok)+' / '+esc(r.total)+'</b><small>'+esc(r.errors)+' ош. · '+fmt(r.time)+' с · '+(r.complete?'Финиш':'Остановлено')+'</small></div></div>').join('')+
    (confirm?'<p>Удалить попытки этой специализации?</p>'+btn('confirmclear','Да, удалить')+' '+btn('cancelclear','Отмена'):btn('clear','Очистить историю специализации')):'<p>Заверши первую попытку, чтобы увидеть результат.</p>');
 }
 function report(){
  const t=api.state.stats;
  if(!saved){
   saved=true;
   const entry={at:Date.now(),key,mode,scenario,lesson:cfg.lesson,title:v.title,hero:v.hero,complete:!early,total:api.deck.length,speed:cfg.speed,blind:cfg.blind,time:+api.state.t.toFixed(2),...t,idle:+t.idle.toFixed(2)};
   if(started||api.log.length)noSave=!record([entry,...attempts()]);
   history();
  }
  const problem=api.log.find(e=>!e.ok);
  const next=problem?'Вернись к первой ошибке «'+problem.action+'». '+problem.detail:early?'Повтори упражнение до конца.':cfg.blind?'Попробуй «Реакцию в бою» и проверь решения на время.':'Повтори без подсказок, чтобы проверить запоминание.';
  return '<div class="apt-total"><div class="apt-status"><span>'+(early?'Попытка остановлена':'Упражнение завершено')+'</span><b>'+t.ok+' / '+api.deck.length+'</b></div>'+bar(t.ok,api.deck.length)+'<h4>Разбор попытки</h4>'+metrics(t)+'<p>'+esc(next)+'</p>'+
   (noSave?'<p>Браузер запретил сохранить результат. Он доступен до закрытия страницы.</p>':'')+
   '<div class="apt-tools">'+btn('restart','Повторить события','apt-cta')+(problem?btn('errors','К первой ошибке'):'')+btn('archive','История')+'</div></div>';
 }
 function readMore(i){
  const c=api.deck[i],spell=k.lookup(c?.act);
  if(!c)return '';
  if(c.quiz&&spell?.id)return '<button type="button" data-cx-info="'+Number(spell.id)+'">О таланте</button>';
  if(c.proc!=null&&k.links.procs[c.proc]>=0)return '<button type="button" data-cx-effect="'+k.links.procs[c.proc]+'">К эффекту</button>';
  const row=k.links.rules[c.index??k.rules.findIndex(r=>r[1]===c.act)];
  if(row)return '<button type="button" data-cx-rule="'+row+'">Приоритет № '+row+'</button>';
  return '<button type="button" data-cx-tab="fight">К разбору</button>';
 }
 function refreshLog(){
  if(!api)return;
  const open=!!q('.apt-log[open]')||api.state.done;
  under.innerHTML=(api.state.done?report():'')+
   (api.log.length?'<details class="apt-log"'+(open?' open':'')+'><summary>Журнал · '+api.log.length+'</summary><ol reversed>'+api.log.map((e,j)=>'<li class="'+(e.ok?'ok':'fail')+'"><div><small>'+fmt(e.time)+' с · '+esc(e.kind)+' · '+esc(targets[e.target])+'</small><strong>'+(e.ok?'✓ ':'× ')+esc(e.action)+'</strong><p>'+esc(e.detail)+'</p></div>'+readMore(e.i)+btn('replay'+j,'Вернуться')+'</li>').reverse().join('')+'</ol></details>':'');
 }
 function actions(){
  const z=api.state;
  const t=q('[data-tr="toggle"]');
  t.textContent=z.done?'Начать заново':!started?'Начать':z.paused?'Продолжить':'Пауза';
  q('[data-tr="interrupt"]').disabled=!z.cast?.cast||z.paused||z.t-z.cast.started>=z.cast.cast;
  q('[data-tr="step"]').disabled=z.done||z.paused;
  q('[data-tr="finish"]').disabled=z.done||!started;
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
   const end=z.expires||z.effects[0]?.end;
   timing.innerHTML=tokens.map(t=>'<span>'+t+'</span>').join('')+(end?bar(end-z.t,end-z.start):'')+(z.cast?bar(z.t-z.cast.started,z.cast.end-z.cast.started):'');
  }
  for(const node of body.querySelectorAll('[data-apt-lock]')){
   const act=node.getAttribute('data-apt-lock'),ready=api.ready(act),m=k.stats[act]||{};
   const v=api.card().quiz?'':[m.charges>1?ready.left+'/'+m.charges+' зар.':'',ready.wait?'Возврат '+fmt(ready.wait)+' с':m.cast?fmt(m.cast)+' с чтения':m.cd?'КД '+fmt(m.cd)+' с':'',m.cost&&!api.card().effect&&!api.card().threshold?costLabel(m.cost):''].filter(Boolean).join(' · ');
   if(node.textContent!==v)node.textContent=v;
   node.closest('button').classList.toggle('apt-locked',ready.wait>.001);
  }
  const rack=q('.apt-cooling');
  if(rack){
   const timers=Object.keys(z.cd).filter(n=>api.ready(n).next>0);
   rack.innerHTML=timers.map(n=>'<span>'+esc(n)+' · '+fmt(api.ready(n).next)+' с</span>').join('');
  }
 }
 function paint(){
  const z=api.state,c=api.card(),a=api.expected(),was=root.contains(document.activeElement)?document.activeElement?.dataset?.tr:'';
  actions();refreshLog();
  message.innerHTML=z.msg?'<div class="'+(z.msg.ok?'ok':'fail')+'"><b>'+(z.msg.ok?'✓ ':'× ')+esc(z.msg.action)+'</b> '+esc(z.msg.detail)+'</div>':'';
  if(z.done){body.innerHTML='';return}
  const showGuide=(!cfg.blind||show||z.msg?.ok===false)&&!z.paused;
  const ids=uniq([a.target,z.target,c.out,c.dead,c.vanish?'main':'',c.focus?'main':'',c.urgent&&!c.event?'tank':'',c.urgent&&!c.event?'ally':'',...Object.keys(z.life)]);
  if(ids.length===1&&a.target==='main'&&['pack','two','three','focus','wave'].includes(scenario))ids.push('new');
  const goal='<div class="apt-status"><span>'+esc(c.kind)+'</span><b>'+(z.i+1)+' / '+api.deck.length+'</b></div>'+bar(z.i+1,api.deck.length);
  const ctext=cfg.lesson==='miss'&&!cfg.blind?data.error:(c.index===0&&v.base?data.cases[scenario]:'');
  const meter=z.meter;
  const rbar=meter?'<div class="apt-resource">'+line(meter.metric,amount(meter.val)+' / '+amount(meter.max)+(meter.unit||''))+bar(meter.val,meter.max)+'</div>':'';
  const hints=showGuide?'<div class="apt-hint"><b>'+esc(a.act)+(c.quiz?'':' · '+esc(targets[a.target]))+'</b><p class="apt-why">'+esc(a.why)+'</p><details class="apt-explain"><summary>Почему</summary><p>'+esc(a.why)+'</p></details>'+(a.alt?'<p>Также допустимо «'+esc(a.alt)+'».</p>':'')+(a.wait?'<p>Доступно через '+fmt(a.wait)+' с. Дождись восстановления.</p>':'')+'</div>':'';
  const targetline=ids.map(t=>'<button type="button" class="apt-target" data-tr="target'+t+'" aria-pressed="'+(z.target===t)+'" '+(z.cast||z.paused?'disabled':'')+'>'+esc(targets[t])+(t===z.dead?' · цель погибла':t===z.out?' · вне радиуса':typeof z.life[t]==='number'?' · '+z.life[t]+'%'+bar(z.life[t]):'')+'</button>').join('');
  const choices=api.choices().map((n,i)=>'<button type="button" data-tr="answer'+i+'" class="apt-spell '+(showGuide&&n===a.act?'apt-next':'')+'"'+(z.paused||z.cast?' disabled':'')+'><kbd>'+esc(bindType()?cfg.map[n]:cfg.keys[i])+'</kbd><span class="apt-name">'+ability(n)+'</span><small data-apt-lock="'+esc(n)+'"></small></button>').join('');
  body.innerHTML=goal+'<div class="apt-stage"><div class="apt-story">'+
   '<div class="apt-timing"></div><h4>'+esc(z.paused?'Попытка приостановлена':c.cue)+'</h4>'+
   (ctext&&!cfg.blind?'<p>'+esc(ctext)+'</p>':'')+rbar+
   (c.quiz?'<p>Выбери талант. Это проверка знаний, применение способности не требуется.</p>':'<div class="apt-targets"><span>Цель</span>'+targetline+'</div>')+
   (k.pet&&!c.quiz?'<p class="apt-pet">Питомец · '+(z.petAway?'потерял контакт':'у активной цели')+'</p>':'')+
   '<div class="apt-cooling"></div>'+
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
  started=start;show=saved=early=noSave=false;
  api=session(k,cfg.lesson,cfg.proc,practiceDeck(k,cfg.lesson,cfg.proc));
  paint();loop();
 }
 function choose(i){
  if(api.state.paused||api.state.cast||api.state.done)return;
  const n=api.choices()[i];if(!n)return;
  if(!started){started=true;loop()}
  show=false;api.play(n,!cfg.speed);window.atlasGoal?.('trainer_move');paint();
 }
 function pause(){
  if(api.state.done)return;
  started=true;api.pause(!api.state.paused);if(!api.state.paused&&!cfg.speed&&api.state.cast)advance(api.state.cast.end-api.state.t,true);paint();loop();
 }
 function cmd(t){
  if(!t)return;
  if(t.startsWith('answer'))return choose(+t.slice(6));
  if(t.startsWith('target')){api.select(t.slice(6));paint();return}
  if(t.startsWith('bind')){listen=+t.slice(4);binds();box.focus({preventScroll:true});return}
  if(t==='resetkeys'){listen=-1;cfg.keys=keysDefault.slice();cfg.map={};sanitizeMap();save();binds();paint();return}
  if(t==='settings'||t==='archive'){
   if(started&&cfg.speed&&!api.state.paused&&!api.state.done)pause();
   const panel=q(t==='settings'?'.apt-options':'.apt-archive');
   panel.open=true;panel.querySelector('summary').focus({preventScroll:true});panel.scrollIntoView({block:'start'});return;
  }
  if(t==='clear'||t==='cancelclear'||t==='confirmclear'){
   confirm=t==='clear';
   if(t==='confirmclear')record(attempts().filter(r=>r.key!==key));
   history();return;
  }
  if(t==='restart'||t==='toggle'&&api.state.done){reset(true);body.scrollIntoView({block:'nearest'});return}
  if(t==='toggle'){if(!started){started=true;paint();loop();box.focus({preventScroll:true});body.scrollIntoView({block:'nearest'})}else pause();return}
  if(t==='hint'){show=true;paint();return}
  if(t==='step'){started=true;advance(1);loop();return}
  if(t==='wait'){advance(api.expected().wait,true);paint();return}
  if(t==='interrupt'){api.interrupt();paint();return}
  if(t==='finish'){early=true;api.state.done=true;api.state.cast=null;paint();loop();return}
  if(t.startsWith('replay')||t==='errors'){
   const row=t==='errors'?api.log.find(e=>!e.ok):api.log[+t.slice(6)];
   if(row){api.replay(row.i);saved=early=noSave=show=false;started=!cfg.speed;paint();loop();box.focus({preventScroll:true});body.scrollIntoView({block:'nearest'})}
  }
 }
 function clicked(e){const t=e.target.closest('button[data-tr]');if(t&&box.contains(t)){e.preventDefault();cmd(t.dataset.tr)}}
 function changed(e){
  const prop=e.target.dataset.trCfg;if(!prop)return;
  const val=e.target.value;
  if(prop==='build')return swap(+val);
  if(prop==='speed'){
   cfg.speed=+val;if(!cfg.speed&&api.state.cast&&!api.state.paused)advance(api.state.cast.end-api.state.t,true);
   loop();paint();
  }else if(prop==='blind'){cfg.blind=val==='1';show=false;paint()}
  else if(prop==='fixed'){cfg.fixed=val==='1';listen=-1;binds();paint()}
  else{
   if(prop==='proc'){
    cfg.proc=+val;if(cfg.proc>=0){cfg.lesson='proc';q('[data-tr-cfg="lesson"]').value='proc'}
   }else{
    cfg.lesson=val;
    if(val==='live'){k.round++;if(!cfg.speed){cfg.speed=1;q('[data-tr-cfg="speed"]').value='1'}}
   }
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
  const val=combo(e);if(!val)return;
  if(listen>=0){
   if(cfg.fixed){
    const target=names[listen],old=names.find(n=>cfg.map[n]===val);
    if(old)cfg.map[old]=cfg.map[target];cfg.map[target]=val;
   }else{
    const old=cfg.keys.indexOf(val);if(old>=0)cfg.keys[old]=cfg.keys[listen];
    cfg.keys[listen]=val;
   }
   listen=-1;binds();save();paint();e.preventDefault();return;
  }
  const pos=bindType()?api.choices().findIndex(n=>cfg.map[n]===val):cfg.keys.indexOf(val);
  if(pos>=0){e.preventDefault();choose(pos)}
 }
 function hidden(){if(document.hidden&&started&&!api.state.done&&!api.state.paused)pause()}
 box.addEventListener('keydown',keydown);box.addEventListener('click',clicked);box.addEventListener('change',changed);
 document.addEventListener('visibilitychange',hidden);
 cleanup=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hidden);box.removeEventListener('keydown',keydown);box.removeEventListener('click',clicked);box.removeEventListener('change',changed);cleanup=()=>{}};
 box.dataset.trBuild=String(ix);box.dataset.trKey=key;
 binds();history();reset();
}

if(typeof module!=='undefined'&&module.exports)module.exports={kit,frames,session,authored,adapted,profiles,practiceDeck,additions,lessons};
host.AtlasPractice={mount,pick:typeof pick==="function"?pick:null,history:typeof attempts==="function"?attempts:null,destroy(){cleanup()}};
})(typeof window==='undefined'?globalThis:window);
