/* ATLASWOW · курс для первой встречи с миром */
window.AtlasJourney=(()=>{
 'use strict';
/* The exact 2172 × 724 illustration is mapped into the visible picture, independent
   of pixel density. The horizon, pool and the sun stay anchored on narrow screens. */
class JourneySky extends HTMLElement {
 connectedCallback(){
  const canvas=this.querySelector('canvas'),g=canvas?.getContext('2d');
  if(!g)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const pi=Math.PI,s=Math.sin,c=Math.cos,wrap=x=>x-Math.floor(x);
  let seed=8301;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const gold=Array.from({length:64},()=>[rnd(),rnd(),rnd(),rnd()]);
  const leaves=Array.from({length:14},()=>[rnd(),rnd(),rnd()]);
  let frame=0,t=0,last=0,visible=false,w,h,scale,left,top;
  function fit(){
   w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
   const d=Math.min(devicePixelRatio||1,1.65,2400/w);
   canvas.width=Math.ceil(w*d);canvas.height=Math.ceil(h*d);
   const mobile=matchMedia('(max-width:620px)').matches,tablet=matchMedia('(max-width:800px)').matches;
   scale=mobile?h/724:Math.max(w/2172,h/724);
   left=(w-scale*2172)*(mobile?.84:tablet?.66:.65);
   top=(h-scale*724)*(tablet?.40:.5);
   g.setTransform(d*scale,0,0,d*scale,d*left,d*top);
   draw()
  }
  function glow(x,y,r,colour,a){
   g.globalAlpha=a;const v=g.createRadialGradient(x,y,0,x,y,r);
   v.addColorStop(0,colour);v.addColorStop(1,'rgba(255,195,96,0)');
   g.fillStyle=v;g.fillRect(x-r,y-r,2*r,2*r)
  }
  function gleam(x,y,r,a){
   if(a<.018)return;
   glow(x,y,r*1.6,'#ffe899',a*.8);
   g.save();g.translate(x,y);g.rotate(-.16);g.fillStyle='#fffee2';g.globalAlpha=a;
   g.beginPath();g.moveTo(-r,0);g.lineTo(-1,-1);g.lineTo(0,-r*.76);g.lineTo(1,-1);
   g.lineTo(r,0);g.lineTo(1,1);g.lineTo(0,r*.76);g.lineTo(-1,1);g.closePath();g.fill();g.restore()
  }
  function draw(){
   if(!scale)return;
   g.save();g.resetTransform();g.clearRect(0,0,canvas.width,canvas.height);g.restore();
   g.globalCompositeOperation='screen';
   const day=.5+.5*s(t*1.12);
   glow(1469,141,174+day*87,'#ffb74b',.36+day*.28);
   // Thin shafts and a moving veil of warm light across the valley.
   for(let i=0;i<9;i++){
    const angle=.07+i*.195+.057*s(.5*t+1.7*i),r=330+i%4*101;
    g.save();g.translate(1469,141);g.rotate(angle);
    const v=g.createLinearGradient(0,10,0,r);
    v.addColorStop(0,'#fff4c9');v.addColorStop(1,'rgba(255,208,120,0)');
    g.fillStyle=v;g.globalAlpha=.105+.062*s(t*.93+i*4);
    g.beginPath();g.moveTo(-3,4);g.lineTo(6,4);g.lineTo(28+i%3*16,r);g.lineTo(-10,r);g.fill();g.restore()
   }
   for(const [x,y,a] of [[1816,348,0],[1655,373,3],[2049,265,1],[1283,17,5],[1942,395,6],[1296,118,2],[1408,206,2.4],[2006,610,4]]){
    gleam(x,y,22,Math.max(0,c(t*1.4+a))**21)
   }
   // River highlights follow its bends. Falling spray drifts at the cliff edges.
   for(let i=0;i<gold.length;i++){
    const [u,v,z,p]=gold[i],a=wrap(u+t*.095),x=1213-a*250+(v-.5)*(45+a*201)+23*s(12*a),y=545+145*a;
    g.fillStyle='#fff7d1';g.globalAlpha=.82*Math.max(0,s(7*t+40*z))**3;
    g.fillRect(x,y,4+12*p,1.1+z*1.8);
    if(i<14)gleam(x,y,7,g.globalAlpha*.85)
   }
   for(const [x,y,dx,dy] of [[971,311,-12,56],[998,304,-13,62],[1504,278,12,43],[1521,289,10,35]]){
    for(let i=0;i<18;i++){
     const [u,v,z]=gold[i],a=wrap(u+t*(.58+.45*z));
     g.fillStyle='#e3f6ff';g.globalAlpha=.34*s(pi*a);
     g.beginPath();g.ellipse(x+dx*a+(v-.5)*12,y+a*dy,1+z,2+z*5,-dx/dy,0,pi*2);g.fill()
    }
    glow(x+dx,y+dy,30+5*s(t*2+x),'#ccedff',.35)
   }
   g.globalCompositeOperation='source-over';
   // A flock crosses the pass, banking and flapping out of phase.
   for(let i=0;i<7;i++){
    const p=wrap(.38+t/33),x=420+2130*p-i*34,y=96+35*s(p*7)+i%3*14+12*c(t*.65+i);
    const flap=s(t*(4.4+i*.13)+i*2.7),scale=.74+i%4*.10;
    g.save();g.translate(x,y);g.rotate(.15*c(t*.65+i));g.scale(scale,scale);
    g.fillStyle='#382f40';g.globalAlpha=.70;
    g.beginPath();g.moveTo(-13,-flap*9);g.quadraticCurveTo(-6,-flap*7-3,0,0);
    g.quadraticCurveTo(6,-flap*7-2,12,-flap*9);g.quadraticCurveTo(6,-flap*4,1,3);
    g.lineTo(-2,3);g.quadraticCurveTo(-6,-flap*4,-13,-flap*9);g.fill();g.restore()
   }
   for(const [u,v,z] of leaves){
    const p=wrap(u+t*(.058+z*.035)),x=675+v*1290+297*p+62*s(16*p+v*20),y=-28+p*795+14*s(p*24);
    const size=5+9*z;
    g.save();g.translate(x,y);g.rotate(p*8+2*s(t*1.1+u*50));
    g.scale(size,size*(.12+.55*Math.abs(c(19*p+u))));
    g.fillStyle=z>.65?'#e79c31':'#ffce60';g.globalAlpha=.82*Math.min(1,5*p,5*(1-p));
    g.beginPath();g.moveTo(-1,0);g.quadraticCurveTo(.1,-1,1,0);g.quadraticCurveTo(-.12,1,-1,0);g.fill();
    g.fillStyle='#a85b23';g.globalAlpha*=.63;g.fillRect(-.98,-.04,1.6,.105);g.restore()
   }
   g.globalCompositeOperation='screen';
   for(const [u,v,z,k] of gold){
    const p=wrap(u+t*(.045+.04*k)),x=800+v*1480-138*p+33*c(t*.8+z*24),y=725-p*352+18*s(t*1.4+k*10);
    const a=s(p*pi)*(.58+.41*s(t*1.9+u*60));
    glow(x,y,7+6*k,'#ffbd50',.65*a);g.fillStyle='#ffef9a';g.globalAlpha=a;
    g.beginPath();g.arc(x,y,1+2*z,0,pi*2);g.fill()
   }
   g.globalAlpha=1
  }
  function loop(ms){
   if(!last||ms-last>=32){
    t+=last?Math.min(ms-last,66)/1000:0;last=ms;draw()
   }
   frame=requestAnimationFrame(loop)
  }
  function play(){
   cancelAnimationFrame(frame);last=0;
   const still=reduce.matches||document.body.classList.contains('pause');
   if(visible&&!still&&!document.hidden)frame=requestAnimationFrame(loop)
  }
  const screen=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()});
  const size=new ResizeObserver(fit),motion=new MutationObserver(play);
  screen.observe(this);size.observe(canvas);motion.observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',play);reduce.addEventListener('change',play);
  this.stop=()=>{screen.disconnect();size.disconnect();motion.disconnect();cancelAnimationFrame(frame);
   document.removeEventListener('visibilitychange',play);reduce.removeEventListener('change',play)}
 }
 disconnectedCallback(){this.stop?.()}
}
if(window.customElements&&!customElements.get('journey-sky'))customElements.define('journey-sky',JourneySky);

 const chapters=[
 ['story','История Азерота','Почему все говорят о Солнечном Колодце','Начни с короткой истории мира. Позже герои из неё встретятся в заданиях. Здесь нет развязки Midnight.'],
 ['install','Перед входом','Как попасть в нужную версию игры','В Battle.net рядом живут несколько разных игр под одним знаком WoW. Начни с выбора версии и региона.'],
 ['hero','Создание героя','Кем будет твой первый герой?','Сначала реши, что тебе хочется делать в бою. Выбери роль и посмотри, каким классам она подходит.'],
 ['controls','Первые кнопки','От первого шага до первого задания','Управление можно переназначить. Если клавиша не срабатывает, наведи курсор на кнопку или проверь назначения через Esc.'],
 ['combat','Первый бой','Победи одного противника и останься в живых','В каждом бою сначала проверь цель и здоровье. Для первых заданий достаточно нескольких понятных действий.'],
 ['bags','Добыча и золото','Что надеть, что продать и что оставить','Когда сумка заполнена, игра перестаёт складывать туда награды. Разбери вещи у торговца перед дальней дорогой.'],
 ['progress','Путь до 90-го','Как не потерять сюжет при прокачке','Это маршрут нового персонажа в современной WoW. Особые вступления некоторых рас и классов могут начинаться в другой точке.'],
 ['party','Первая группа','Как пройти первое подземелье','В подземелье вы двигаетесь вместе. Если хочешь посмотреть механику без спешки, поищи доступное подземелье со спутниками.'],
 ['future','После прокачки','Что попробовать на максимальном уровне','Можно продолжить историю, искать облики, освоить ремёсла или попробовать более сложные бои. Выбери одну цель на вечер.'],
 ['dictionary','Словарь','Что говорят в чате','Введи услышанное слово, его английское написание или часть объяснения.']
 ];
 const story=[
 ['До первой войны','Почему мир носит имя Азерот','Азерот — планета с морями, материками и народами, у каждого из которых своя история. В глубине планеты дремлет душа мира. Именно поэтому существа космического масштаба так упорно пытаются завладеть Азеротом.','Титаны упорядочивали мир. Драконы-Аспекты получили силы, чтобы охранять его. Задолго до появления Орды Пылающий Легион, армия демонов, уже пытался вторгнуться сюда. Древняя война закончилась расколом огромного материка. Так по разные стороны Великого моря оказались Калимдор и Восточные королевства.','druid-balance'],
 ['Warcraft I и II','Тёмный портал и рождение Альянса','Орки жили на Дреноре. Под влиянием демонов многие кланы объединились в Орду и через Тёмный портал вторглись в Азерот. Первым на их пути оказалось человеческое королевство Штормград.','За падением Штормграда последовало бегство на север. Люди, дворфы, гномы и высшие эльфы объединили силы против Орды. После Второй войны многие орки оказались в лагерях. Позже шаман Тралл освободил их и стал собирать новую Орду.','warrior-arms'],
 ['Warcraft III','Тралл, Джайна и принц Артас','С севера пришла Плеть — армия нежити. Принц Артас так отчаянно хотел защитить людей, что взял проклятый клинок Ледяную Скорбь. В погоне за победой он сам стал слугой Короля-лича.','Артас прошёл через королевство эльфов Кель’Талас и осквернил Солнечный Колодец. Выжившие назвали себя эльфами крови в память о погибших. За морем Тралл, волшебница Джайна Праудмур и ночные эльфы вместе защитили гору Хиджал от Легиона. Их союз спас мир, но старые обиды остались.','death-knight-frost'],
 ['Начало World of Warcraft','Кто такой твой персонаж','У Орды появилась столица Оргриммар. Люди восстановили Штормград. Между державами сохраняется напряжение. Сначала ты помогаешь жителям одного посёлка, а потом находишь следы врагов, с которыми в одиночку уже не справиться.','В Запределье герои вновь встретились с армиями Легиона. Солнечный Колодец в итоге удалось возродить с помощью Света. Затем экспедиции добрались до ледяного Нордскола, где на троне восседал уже сам Артас. Истории этих походов сохранились в дополнениях The Burning Crusade и Wrath of the Lich King.','paladin-holy'],
 ['От Катаклизма до Legion','Драконы, Пандария и возвращение демонов','Смертокрыл изменил очертания материков. Позже война Орды и Альянса добралась до Пандарии, где страх и ярость буквально обретали плоть. Местные монахи учили пришельцев владеть собой.','Погоня за Гаррошем увела героев на альтернативный Дренор. Оттуда началась цепь событий, которая открыла демонам путь для нового вторжения. В финале войны с Легионом титан Саргерас вонзил в Азерот гигантский меч. Рана мира отзывается даже в поздних сюжетах.','monk-brewmaster'],
 ['Battle for Azeroth и Shadowlands','Цена войны','Из ран планеты хлынул азерит, источник огромной силы. Его захотели обе фракции. Война охватила земли эльфов, людей и троллей, а затем героям пришлось противостоять Древнему богу Н’Зоту.','Сильвана Ветрокрылая разрушила Шлем Господства и открыла разлом в мир мёртвых. В Тёмных Землях герои разбирались, почему души перестали попадать туда, куда предназначались. После этих событий у народов Азерота появилось время снова заняться исследованиями.','priest-shadow'],
 ['Dragonflight','Почему ты начинаешь на Драконьих островах','После долгого сна пробудилась родина драконов. Вместе с исследователями ты поможешь драконьим стаям и узнаешь, почему часть древних драконов отвергла волю титанов. Здесь начинается основная дорога нового игрока после обучения.','Красная стая связана с жизнью, зелёная — с Изумрудным Сном, синяя — с магией, бронзовая следит за временем, чёрная связана с землёй. Запоминай цвет и задачу стаи, тогда будет легче понять, кто просит помощи и почему.','evoker-preservation'],
 ['The War Within','Голос из глубин','Герои слышат таинственную Песнь Сияния. Её след приводит на земли Каз Алгара. Под поверхностью живут земельники, арати и нерубы. В их конфликтах участвует Ксал’атат, Предвестница Бездны.','Это начало Саги о душе мира. Обрати внимание на Аллерию Ветрокрылую. Она использует силу Бездны и одновременно пытается остановить Ксал’атат. Её супруг Туралион служит Свету, а их сын Аратор вырос между этими двумя судьбами.','hunter-marksmanship'],
 ['Midnight','Возвращение в Луносвет','Ксал’атат ведёт силы Бездны к Солнечному Колодцу. Для эльфов крови это сердце их дома и источник силы. Теперь понятно, почему известие об очередном нападении так пугает тех, кто помнит поход Артаса.','Твой ориентир — Луносвет и окрестности лесов Вечной Песни. Присмотрись к тому, как жители относятся к прибывшим защитникам Света. Что именно герои готовы отдать за спасение дома? Ответы ты найдёшь в кампании.','paladin-retribution']
 ];
 const terms=[
 ['Азерот','Azeroth','Мир, в котором происходит большая часть игры.'],
 ['Альт / твинк','alt','Ещё один персонаж на твоей учётной записи. Основного часто называют мейном.'],
 ['Квест','quest','Задание. Жёлтый восклицательный знак обычно обозначает доступное задание, вопросительный — место сдачи.'],
 ['Кампания','campaign','Главная сюжетная цепочка. Её значок похож на щит.'],
 ['Моб','mob','Противник, которым управляет игра. Группу врагов между боссами часто называют трэшем.'],
 ['НПС','NPC','Персонаж под управлением игры, например торговец, наставник или собеседник по заданию.'],
 ['Спек','spec','Специализация класса. Например, у паладина «Защита» позволяет танковать.'],
 ['Билд','build','Выбранное сочетание талантов для определённой задачи.'],
 ['Танк','tank','Игрок, который удерживает внимание противников и выдерживает их удары.'],
 ['Хил','heal healer','Лекарь или само лечение. «Хил без маны» означает, что лучше подождать.'],
 ['ДД / ДПС','DD DPS','Боец, который наносит урон. Также DPS означает урон за секунду.'],
 ['Агро','aggro threat','Внимание противника. Если враг побежал за тобой, веди его к танку.'],
 ['Пул','pull','Начало боя или группа врагов, которую танк собирает за один раз.'],
 ['Пак','pack','Стоящие вместе противники. Танк иногда объединяет несколько паков в один пул.'],
 ['Баф / дебаф','buff debuff','Полезный или вредный эффект. Значок показывает оставшееся время и иногда число накоплений.'],
 ['Прок','proc','Срабатывание эффекта. Например, следующая способность стала бесплатной.'],
 ['КД / кулдаун','CD cooldown','Время восстановления. «Отдай КД» обычно означает применить сильную способность.'],
 ['ГКД','GCD','Короткая общая задержка, из-за которой после одного заклинания другие временно недоступны.'],
 ['Каст','cast','Произнесение заклинания. Смотри на полоску у цели.'],
 ['Кик / сбить','kick interrupt','Прервать опасное заклинание противника. Защищённое от прерывания заклинание требует другого ответа.'],
 ['Контроль','CC stun','Оглушить, замедлить или временно вывести противника из боя. Некоторые враги невосприимчивы.'],
 ['Диспел','dispel','Снять подходящий вредный эффект с союзника или полезный с врага. Проверь тип эффекта и последствия снятия.'],
 ['Сейв / деф','defensive','Защитная способность. Прожми её до тяжёлого удара, если она снижает урон.'],
 ['АОЕ','AoE','Действие по области или по нескольким целям. «Выйти из АОЕ» значит покинуть опасную область.'],
 ['ДоТ / ХоТ','DoT HoT','Периодический урон или лечение. Эффект срабатывает несколько раз за время действия.'],
 ['Бурст','burst','Короткий промежуток усиленного урона или лечения.'],
 ['БЛ / герой','BL hero lust','Мощное групповое ускорение. Согласуйте, на каком боссе или группе его использовать.'],
 ['Лут','loot','Добыча. «Ролл» означает бросок за предмет, когда игра предлагает выбор.'],
 ['Илвл','ilvl item level','Уровень предмета. У персонажа также есть средний уровень надетой экипировки.'],
 ['Инст / данж','instance dungeon','Отдельное подземелье с группами противников и боссами.'],
 ['Вылазка','delve','Небольшое приключение с целями и спутником, доступное и одному игроку.'],
 ['Ключ / М+','mythic+','Эпохальное подземелье с ключом, таймером и дополнительными условиями. Число после плюса — уровень ключа.'],
 ['Вайп','wipe','Группа погибла или прервала попытку. Воскресни по договорённости и подготовься к следующей.'],
 ['БР','battle res','Воскрешение во время боя. У группы ограничены применения, поэтому дождись команды.'],
 ['Суммон','summon','Призыв к группе. У камня встречи обычно нужны два участника.'],
 ['Отряд','warband','Твои персонажи, которые разделяют часть прогресса и ресурсов. Проверь пометку на конкретной вещи.']
 ];
 const create=()=>{const p=getStore('creation-select',[]);return Array.isArray(p)&&p.length>=2?SPECS.find(x=>x.cls===p[0]&&x.id===p[1]):null};
 const direct=(s=create())=>s?'#spec/'+s.cls+'/'+s.id+'/raid/single/level/begin':'#beginner/hero';
 const path='journey11',done=()=>{const a=getStore(path,[]);return Array.isArray(a)?a.filter(id=>chapters.some(c=>c[0]===id)):[]};
 const idx=slug=>Math.max(0,chapters.findIndex(c=>c[0]===slug));
 const list=rows=>`<ol class="jr-steps">${rows.map(([t,d])=>`<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`;
 const ref=(link,name)=>`<a href="${link}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`;
 const btn=(url,copy)=>`<a class="btn primary" href="${url}">${copy} →</a>`;
 const notes=(t,d)=>`<aside class="jr-aside"><b>${t}</b><p>${d}</p></aside>`;
 const read=(id,initial)=>({
 story:()=>`<div class="btns"><a class="btn secondary" href="#lore/story">Читать историю Азерота</a><a class="de-link" href="#lore/world">Карта мира</a></div><div class="jr-story">${story.map(([time,name,small,more,pic],i)=>`<section><div class="jr-time">${time}</div><h3>${name}</h3><p>${small}</p><details><summary>Читать подробнее</summary><div class="jr-art"><img alt="" loading="lazy" src="assets/spec-art/${pic}.webp"><p>${more}</p></div></details></section>`).join('')}</div>
 ${notes('Как связаны история и задания','Дополнения выходили годами. Первая кампания проведёт тебя по выбранным главам. Старые события можно изучать в хронологии и вернуться к ним в игре позже.')}
 <div class="jr-refs">${ref('https://worldofwarcraft.blizzard.com/ru-ru/story/timeline/chapter-1','Хронология Blizzard')}${ref('https://worldofwarcraft.blizzard.com/en-us/news/24264003','История Солнечного Колодца')}</div>`,
 install:()=>list([
 ['Установи Battle.net','На компьютере открой официальный сайт Blizzard, установи приложение Battle.net и войди в свою учётную запись. В библиотеке выбери World of Warcraft. Дождись установки и обновлений.'],
 ['Проверь версию над кнопкой «Играть»','Для этих гайдов нужна современная World of Warcraft, которую также называют Retail. У Classic и Forever свои правила, серверы и развитие персонажей.'],
 ['Согласуй регион с друзьями','Регион учётной записи и игровой мир — разные вещи. Уточни у друзей регион, название мира и фракцию. Если начинаете вместе, выберите их одинаково. Язык текста и озвучки можно проверить в настройках игры в Battle.net.'],
 ['Попробуй игру до покупки','Пробный доступ позволяет играть до 20-го уровня с ограничениями на общение, торговлю и другие функции. Для дальнейшего пути нужен активный доступ к игре. Для кампании 80–90 проверь наличие Midnight на выбранной игровой записи. Условия зависят от региона.'],
 ['Выбери игровой мир','Посмотри язык и населённость мира. При первой игре можно воспользоваться рекомендацией клиента. Если после входа не видишь старых героев, сначала проверь регион, запись WoW и список миров.']
 ])+notes('Что такое сервер','В интерфейсе WoW он называется игровым миром. На нём хранятся персонажи. Для приглашения героя с другого мира часто нужно полное имя в формате Имя-Мир.')+`<div class="jr-refs">${ref('https://download.battle.net/','Скачать Battle.net')}${ref('https://worldofwarcraft.blizzard.com/en-us/news/24266319','Стартовый гайд Blizzard')}</div>`,
 hero:()=>`<p>Класс задаёт доступные способности и роли. Специализацию можно менять в игре. Раса определяет внешность и небольшие особенности, а также влияет на доступный выбор классов.</p>
 <div class="jr-choose"><h3>Что хочется делать?</h3><div class="jr-switch" role="group" aria-label="Роль">${Object.entries({melee:'Бить вблизи',ranged:'Стрелять и колдовать',tank:'Вести группу',heal:'Лечить',support:'Усиливать'}).map(([v,n])=>`<button data-jr-role="${v}" aria-pressed="${v===initial.role}">${FieldBook.badge(v)}${n}</button>`).join('')}</div>
 <div class="jr-picker"><label>Специализация<select id="jr-spec"></select></label><label>Фракция<select id="jr-side"><option value="alliance">Альянс</option><option value="horde">Орда</option></select></label><label>Раса<select id="jr-race"></select></label></div><div id="jr-choice"></div></div>`+list([
 ['Сначала фракция','Крупные столицы — Штормград у Альянса и Оргриммар у Орды. Если пришли вдвоём, одна фракция упростит общие задания. Если играешь один, посмотри, чьи города и истории тебе ближе.'],
 ['Затем раса и класс','Проверь, что раса доступна на твоей записи. Часть рас открывается за достижения или вступительные задания. Воспользуйся конструктором выше, чтобы увидеть расовые особенности и ограничения.'],
 ['На экране персонажей','Нажми «Создать персонажа», выбери расу и класс, настрой внешность. Дай герою имя и войди в игру. Если клиент предлагает обучение, пройди его. Выбор специализации появится по мере развития.']
 ])+notes('Герой создаётся в WoW','Здесь ты планируешь выбор. Сайт не запрашивает пароль от Battle.net. Если подходящая раса заблокирована, выбери доступную с тем же классом.'),
 controls:()=>`<dl class="jr-keys">${[['W A S D','Передвигайся. Удерживай правую кнопку мыши и веди мышью, чтобы повернуть героя. Колесо меняет расстояние до камеры.'],['ЛКМ / ПКМ','Левая кнопка мыши выбирает цель. Правой поговори с персонажем, собери добычу или используй предмет в сумке.'],['1 2 3','Применяй способности на нижней панели. Наведи курсор на значок, чтобы понять действие и стоимость.'],['Tab','Перебери ближайших врагов. Проверь имя и расстояние, прежде чем атаковать.'],['M / L','Посмотри карту и список заданий. Нажми на название текущей цели и проверь область выполнения.'],['B / C','Открой сумки и окно персонажа. Надетые вещи находятся вокруг портрета.'],['P / N','Книга заклинаний и таланты. Перетащи изученную способность из книги на панель.'],['Enter','Открой чат. Когда вступишь в группу, набери /p и текст. В первом чате для новичков можно спросить дорогу.'],['I / Esc','Открой поиск группы, когда он станет доступен. Esc снимает цель или открывает меню, где можно настроить интерфейс и клавиши.']].map(([k,t])=>`<div><dt><kbd>${k}</kbd></dt><dd>${t}</dd></div>`).join('')}</dl>`+
 list([['Найди поручение','Подойди к персонажу с жёлтым восклицательным знаком, нажми на него правой кнопкой и прими задание. Посмотри, какую цель добавили справа.'],['Дойди до отметки','Открой карту. Если задание требует использовать особый предмет, поищи значок рядом с его названием. Следи за счётчиком, например 2 из 5.'],['Забери награду','После выполнения вернись к вопросительному знаку и выбери награду. Если продолжения нет, проверь раздел кампании в журнале.']])+notes('Если потерялся','Открой карту и найди этаж или вход в пещеру. Описание часто подсказывает, что делать до боя. Камень возвращения в сумке переносит в таверну, где ты его привязал.'),
 combat:()=>list([
 ['Подготовь панель','Слева поставь обычную атаку заклинанием или ударом, рядом — сильный приём и умение против группы. Отдельно назначь клавиши для защиты, лечения, рывка и прерывания по мере их изучения.'],
 ['Выбери одну цель','Нажми на противника и посмотри, нет ли рядом других. Подойди на дальность первой атаки. Если значок красный, проверь расстояние и повернись лицом к цели.'],
 ['Посмотри на вторую полоску','Под здоровьем показывается ресурс, например мана, энергия или ярость. Одни действия его дают, другие тратят. Не жди полного запаса, если уже хватает на полезное действие.'],
 ['Отреагируй на подсказку','Если значок засветился, открой описание эффекта. Иногда удар доступен бесплатно или раньше обычного. Такое срабатывание называют проком. Запомни, что его вызвало.'],
 ['Уйди из опасности','Выйди из вражеского круга до взрыва. Если у врага заполняется полоска опасного заклинания и его можно прервать, используй подходящий навык. Береги защиту к следующему удару.'],
 ['После победы','Собери добычу. Восстанови здоровье едой или лечением. Если погиб, в открытом мире обычно можно освободить дух, добраться до тела и воскреснуть рядом с ним. Выбери точку подальше от врагов.']
 ])+notes('Первая тренировка','Победи три одиночные цели подряд, ни разу не задев соседнюю группу. Затем попробуй прервать заклинание. Если такой кнопки ещё нет, просто узнай, как выглядит полоса произнесения.')+btn(direct(),'Разобрать кнопки моего героя'),
 bags:()=>list([
 ['Проверь тип брони и оружие','Открой окно героя. Если предмет нельзя надеть или он не подходит специализации, не меняй экипировку только ради большего числа. Танк со щитом должен проверить и вторую руку.'],
 ['Сравни награду','На прокачке сначала смотри на подходящую основную характеристику и уровень вещи. Для атак оружием проверь урон. Аксессуары с эффектами сравни отдельно. Если сомневаешься, временно оставь обе вещи.'],
 ['Освободи место','У торговца продай ненужный серый хлам и почини доспехи. Предмет с привязкой при надевании после использования обычно теряет возможность продажи другому игроку. Не выбрасывай предметы активных заданий.'],
 ['Разбери материалы','Лишние реагенты сложи в банк. Если нравятся путешествия, узнай у учителей о травничестве и горном деле. Навыки профессий для разных дополнений изучаются отдельно.'],
 ['Сбереги первые монеты','Отложи золото на ремонт и сумки. Не трать золото на дорогие чары для вещи, которую скоро заменишь. Если пропала вещь после продажи, сразу проверь вкладку выкупа у торговца.']
 ])+notes('Проверка перед выходом','В сумке есть свободные ячейки, броня починена, оружие подходит специализации. Посмотри, где сейчас находится камень возвращения.'),
 progress:()=>list([
 ['Первые уровни · обучение','На новой записи пройди Остров Изгнанников, если игра направила туда. Некоторые расы и классы начинают с отдельной истории. Не уходи из вступления, пока тебя не направят дальше.'],
 ['До 70 · Драконьи острова','Иди по щитам кампании Dragonflight. Освой полёты, открывай точки перелётов и пробуй способности по одной. Для знакомства с историей используй сюжетные встречи, когда их предлагает задание.'],
 ['70–80 · The War Within','Пройди вводную цепочку и краткий пересказ кампании. На 71-м загляни в ветку героических талантов. Это дополнительная часть твоей специализации.'],
 ['80–90 · Midnight','В Луносвете начни с лесов Вечной Песни. Дальше пройди три сюжетные линии — Зул’Аман, Харандар и историю Аратора. После них откроется путь в Бурю Бездны. С 81-го проверь высшие таланты.'],
 ['Если уровень опередил сюжет','Заверши основную кампанию первым героем. На следующих персонажах режим приключений даст больше свободы. Пропуски вступления используй, только если они доступны в игре.']
 ])+btn(direct(),'Выбрать быстрый или сюжетный путь')+`<div class="jr-refs">${ref('https://worldofwarcraft.blizzard.com/en-gb/news/24226733','Путь нового героя')}${ref('https://www.icy-veins.com/wow/midnight-leveling-guide/','Маршруты Midnight')}</div>`,
 party:()=>list([
 ['Перед очередью','Освободи сумки, почини броню, открой поиск группы и выбери обычную сложность. Если доступен режим со спутниками, в нём можно спокойно потренироваться. Выбери роль, для которой у тебя есть специализация и оружие.'],
 ['После входа','Напиши в чат группы «Привет, я здесь впервые». Держись рядом, дай танку первым подойти к противникам. Не прыгай с уступа, если не знаешь, куда ведёт путь.'],
 ['Если ты танк','Начни с одной группы. Разверни противников от друзей, проверь, видит ли тебя лекарь. Следующую группу бери, когда все рядом и у лекаря достаточно маны.'],
 ['Если ты лекарь','Поставь рамки группы рядом с центром экрана, потренируйся выбирать союзника. Следи и за собой. Если нужна пауза, напиши об этом до следующего боя.'],
 ['Если ты боец','Сосредоточь урон на одной опасной цели и помогай прерываниями. Если враг переключился на тебя, приведи его к танку. Если ты усиливаешь союзников, держи их в радиусе.'],
 ['На боссе','Посмотри журнал приключений или раздел «Рейды и М+». При поражении обсудите одну причину и попробуйте снова. Не начинай бой, пока группа возвращается к боссу.']
 ])+btn('#logs','Посмотреть механики'),
 future:()=>list([['Люблю исследовать','Заверши кампанию, начни с доступных вылазок и побочных историй. Изучай ремёсла и собирай понравившиеся облики.'],['Хочу играть с друзьями','Начни с доступной сложности. После обычных и героических подземелий изучи эпохальные без таймера. До первого ключа узнай хотя бы одно прерывание и одну опасную способность каждого босса.'],['Хочу в рейд','Освой поиск рейда по мере доступности, проверь требования к экипировке и изучи задачи своей роли. Для организованного рейда уточни расписание и расходники у лидера.'],['Хочу сражаться с игроками','В поиске группы открой вкладку PvP. Попробуй случайное поле боя. Следи за целями карты, ходи вместе с союзниками и отдельно проверь PvP-таланты.']])+btn('#start','Подготовка к третьему сезону'),
 dictionary:()=>`<label class="jr-lookup">Поиск по словарю<input id="jr-find" type="search" placeholder="Например, прок, агро или kick"></label><div id="jr-terms"></div>`
 })[id]();
 function render(slug){
  const n=idx(slug),c=chapters[n],finished=done(),next=chapters.find(z=>!finished.includes(z[0]))||chapters[0];
  const initial=create()||SPECS.find(v=>v.cls==='hunter'&&v.id==='beast-mastery')||SPECS[0];
  return `<div class="jr-course localized-explicit">
    <section class="jr-landscape"><journey-sky aria-hidden="true"><canvas></canvas></journey-sky><div class="wrap"><div class="jr-overline">Первые шаги · World of Warcraft</div><h1>Добро пожаловать<br>в Азерот</h1>
    <p>Узнай, с чего началась война, создай героя и пройди первое подземелье. Всё с нуля, в своём темпе.</p>
    <div class="btns"><a class="btn primary" href="#beginner/${next[0]}">${finished.length===chapters.length?'Начать с первой главы':finished.length?'Продолжить':'Начать с истории'} →</a><a href="#beginner/hero" class="btn secondary">Выбрать героя</a></div>
    </div></section>
    <section class="wrap jr-content" id="jr-lessons">
     <aside class="jr-menu"><div class="jr-count"><b>Мой путь</b><span>${finished.length} из ${chapters.length}</span></div>
      <progress value="${finished.length}" max="${chapters.length}" aria-label="Глав пройдено"></progress>
      <nav aria-label="Главы курса">${chapters.map(([key,title],i)=>`<a href="#beginner/${key}" ${key===c[0]?'aria-current="step"':''}><span>${finished.includes(key)?'✓':String(i+1).padStart(2,'0')}</span>${title}</a>`).join('')}</nav>
      <select aria-label="Выбери главу" id="jr-mobile">${chapters.map(([key,t],i)=>`<option value="${key}" ${key===c[0]?'selected':''}>${i+1}. ${t}${finished.includes(key)?' ✓':''}</option>`).join('')}</select>
     </aside>
     <article class="jr-page"><div class="jr-overline">Глава ${n+1} · ${c[1]}</div><h2>${c[2]}</h2><p class="jr-deck">${c[3]}</p>
      ${read(c[0],initial)}
      <div class="jr-finish"><label><input id="jr-check" type="checkbox" ${finished.includes(c[0])?'checked':''}>Глава пройдена</label>
      <div class="jr-actions">${n>0?`<a href="#beginner/${chapters[n-1][0]}">← Назад</a>`:''}<button type="button" class="btn primary" id="jr-next">${n+1<chapters.length?'Дальше · '+chapters[n+1][1]:'К гайдам классов'} →</button></div></div>
      <p class="jr-foot">Прогресс сохраняется в этом браузере. «Дальше» отмечает главу пройденной.</p>
     </article>
    </section></div>`
 }
 function mount(slug){
   const el=document.querySelector('.jr-course'),q=s=>el.querySelector(s),n=idx(slug),id=chapters[n][0];
   const scroll=()=>{if(el.isConnected)window.scrollTo({top:q('#jr-lessons').getBoundingClientRect().top+scrollY-document.querySelector('.top').offsetHeight,behavior:'instant'})};
   if(slug)requestAnimationFrame(scroll);
   q('#jr-mobile').onchange=e=>location.hash='beginner/'+e.target.value;
   el.onclick=e=>{if(e.target.closest('a')?.hash===location.hash)scroll()};
   function check(v){
    const set=new Set(done());if(v)set.add(id);else set.delete(id);
    setStore(path,Array.from(set));
    q('.jr-count span').textContent=set.size+' из '+chapters.length;q('progress').value=set.size;
    q('.jr-menu [aria-current] span').textContent=v?'✓':String(n+1).padStart(2,'0');
    q('#jr-mobile').options[n].textContent=(n+1)+'. '+chapters[n][1]+(v?' ✓':'');
    const next=chapters.find(z=>!set.has(z[0]))||chapters[0],cta=q('.jr-landscape .primary');
    cta.href='#beginner/'+next[0];cta.textContent=(set.size===chapters.length?'Начать с первой главы':set.size?'Продолжить':'Начать с истории')+' →';
    if(done().includes(id)!==v)toast('Браузер заблокировал сохранение прогресса')
   }
   q('#jr-check').onchange=e=>check(e.target.checked);
   q('#jr-next').onclick=e=>{if(e.currentTarget.dataset.pick)setStore('creation-select',JSON.parse(e.currentTarget.dataset.pick));check(true);location.hash=n+1<chapters.length?'beginner/'+chapters[n+1][0]:'classes'};
   if(id==='dictionary'){
    const search=()=>{const norm=x=>x.toLowerCase().replaceAll('ё','е'),term=norm(q('#jr-find').value.trim());
    const results=terms.filter(t=>norm(t.join(' ')).includes(term));q('#jr-terms').innerHTML=results.length?`<dl>${results.map(([name,en,info])=>`<div><dt>${name} <small>${en}</small></dt><dd>${info}</dd></div>`).join('')}</dl>`:'<p>В словаре нет такого слова. Попробуй часть названия.</p>'};
    q('#jr-find').oninput=search;search()
   }
   if(id!=='hero')return;
   const side=q('#jr-side'),spec=q('#jr-spec'),race=q('#jr-race'),races=CreationData.races,all=getStore('creation-select',[]),last=create()||SPECS.find(s=>s.cls==='hunter'&&s.id==='beast-mastery');
   if(all?.[2]==='horde')side.value='horde';
   const current=()=>SPECS.find(s=>s.cls+'/'+s.id===spec.value);
   let ready=false;
   function fill(){
    const s=current(),c=CreationData.classes[s.cls],f=side.value,r=races[race.value];
    const args=[s.cls,s.id,f,race.value,'solo'];
    const art=`assets/spec-art/${s.cls}-${s.id}.webp`;
    q('#jr-choice').innerHTML=`<div class="jr-fit"><img src="${art}" alt=""><div><small>${r.name} · ${roles[s.role]}</small><h3>${s.className} · ${s.name}</h3><p>${esc(c.specs[s.id])}</p>${r.locked||s.cls==='demon-hunter'&&race.value==='void-elf'?'<p class="jr-lock">У расы или класса есть условие открытия. Проверь его в конструкторе.</p>':''}</div></div><div class="jr-actions">${btn('#create/'+args.join('/'),'Настроить героя')}<a href="${direct(s)}">Прокачка · 1–90 →</a></div>`;
    if(ready)setStore('creation-select',args);
    q('#jr-next').dataset.pick=JSON.stringify(args);
    q('#jr-choice').querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setStore('creation-select',args)))
   }
   function choose(reset=false){
    const prev=reset?all?.[3]:race.value;
    const valid=Object.keys(races).filter(k=>races[k].classes.includes(current().cls)&&[side.value,'both'].includes(races[k].faction)).sort((a,b)=>Number(!!races[a].locked)-Number(!!races[b].locked));
    if(!valid.length){side.value=side.value==='horde'?'alliance':'horde';return choose(reset)}
    race.innerHTML=valid.map(k=>`<option value="${k}" ${k===prev?'selected':''}>${races[k].name}${races[k].locked?' · открыть':''}</option>`).join('');fill()
   }
   function role(k){
    el.querySelectorAll('[data-jr-role]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.jrRole===k));
    spec.innerHTML=SPECS.filter(s=>s.role===k).map(s=>`<option value="${s.cls}/${s.id}" ${s===last?'selected':''}>${s.className} · ${s.name}</option>`).join('');choose(true)
   }
   el.querySelectorAll('[data-jr-role]').forEach(b=>b.onclick=()=>role(b.dataset.jrRole));
   spec.onchange=side.onchange=()=>choose();race.onchange=fill;role(last.role);ready=true
 }
 return {render,mount}
})();
