/* 22.12.2026 · CurseForge project downloads, Retail release file with 12.1.7 in Supported game versions. */
(() => {
  'use strict';
  const data = [
  {
    "slug": "deadly-boss-mods",
    "title": "Deadly Boss Mods",
    "tier": 0,
    "tags": [
      "raid",
      "keys"
    ],
    "body": "Отмечает опасные фазы боя звуком и таймерами. Для подземелий нужен отдельный модуль DBM.",
    "tip": "Запусти тест предупреждений и выбери звук для важной механики. Если оставляешь DBM, отключи такие же оповещения в BigWigs.",
    "terms": "дбм dbm core боссы таймеры босс моды",
    "count": 650924696,
    "date": "2026-12-14",
    "file": "10313018",
    "zip": "DBM-Core-12.1.30.zip",
    "icon": "deadly-boss-mods.png"
  },
  {
    "slug": "deadly-boss-mods-dbm-dungeons",
    "title": "DBM · Dungeons",
    "tier": 0,
    "tags": [
      "keys",
      "world"
    ],
    "body": "Добавляет в DBM предупреждения для подземелий, вылазок и событий.",
    "tip": "После установки открой настройки DBM и найди своё подземелье. Оставь громкий звук для механик, которые требуют твоего действия.",
    "terms": "дбм данжи боссы вылазки delves",
    "count": 100468675,
    "date": "2026-12-13",
    "file": "10265525",
    "zip": "DBM-Dungeons-r275.zip",
    "icon": "deadly-boss-mods-dbm-dungeons.png"
  },
  {
    "slug": "raiderio",
    "title": "Raider.IO",
    "tier": 0,
    "tags": [
      "keys",
      "raid"
    ],
    "body": "Показывает в подсказках рейтинг в ключах и рейдовый прогресс персонажей из базы Raider.IO.",
    "tip": "Включи данные своего региона. Обновляй аддон перед поиском группы, поскольку результаты новых забегов появляются в базе с задержкой.",
    "terms": "рио rio рейдер ио рейтинг поиск группы",
    "count": 460518100,
    "date": "2026-12-18",
    "file": "10403978",
    "zip": "RaiderIO-v202612180600.zip",
    "icon": "raiderio.png"
  },
  {
    "slug": "bigwigs",
    "title": "BigWigs",
    "tier": 1,
    "tags": [
      "raid"
    ],
    "body": "Позволяет настроить таймеры и звуки для отдельных способностей рейдовых боссов.",
    "tip": "Выбери босса и выдели личные механики отдельным звуком. Для ключей подключи LittleWigs. Проверь, что DBM не дублирует предупреждения.",
    "terms": "бигвигс босс моды bw таймеры",
    "count": 213036874,
    "date": "2026-12-14",
    "file": "10292024",
    "zip": "BigWigs-v431.zip",
    "icon": "bigwigs.jpg"
  },
  {
    "slug": "littlewigs",
    "title": "LittleWigs",
    "tier": 1,
    "tags": [
      "keys",
      "world"
    ],
    "body": "Расширяет BigWigs механиками подземелий, сценариев и вылазок.",
    "tip": "Выбери следующий ключ и проверь модули для боссов и обычных противников. Подними громкость для опасных заклинаний своей группы.",
    "terms": "литлвигс данжи мобы вылазки delves",
    "count": 135500012,
    "date": "2026-12-19",
    "file": "10453399",
    "zip": "LittleWigs-v12.1.34.zip",
    "icon": "littlewigs.jpg"
  },
  {
    "slug": "bartender4",
    "title": "Bartender4",
    "tier": 1,
    "tags": [
      "ui"
    ],
    "body": "Меняет расположение панелей действий, размеры кнопок и сочетания клавиш.",
    "tip": "Сохрани текущие привязки. Настрой одну панель, проверь клавиши на манекене и только потом переноси остальные способности.",
    "terms": "бармен панели действий кнопки бинды",
    "count": 83940424,
    "date": "2026-12-12",
    "file": "10245408",
    "zip": "Bartender4-4.19.3.zip",
    "icon": "bartender4.png"
  },
  {
    "slug": "method-raid-tools",
    "title": "Method Raid Tools",
    "tier": 1,
    "tags": [
      "raid",
      "heal"
    ],
    "body": "Собирает рейдовые заметки и назначения группы в одном окне. Пригодится лидеру и лекарям.",
    "tip": "Согласуй с лидером формат заметки. Проверь на тренировочном пуле, что видно свою группу и время применения защитной способности.",
    "terms": "мрт mrt exrt рл кулдауны хилеры",
    "count": 54863254,
    "date": "2026-12-11",
    "file": "10226867",
    "zip": "MRT5350.zip",
    "icon": "method-raid-tools.png"
  },
  {
    "slug": "gathermate2",
    "title": "GatherMate2",
    "tier": 0,
    "tags": [
      "craft",
      "world"
    ],
    "body": "Запоминает места сбора травы и руды и отмечает их на карте и миникарте.",
    "tip": "Включи только нужные профессии и собери первые ресурсы. Метка указывает место прошлой находки, там может пока ничего не быть.",
    "terms": "гатермейт собирательство горное дело руда трава травничество фарм",
    "count": 37319793,
    "date": "2026-12-12",
    "file": "10245933",
    "zip": "GatherMate2-1.52.8.zip",
    "icon": "gathermate2.png"
  },
  {
    "slug": "all-the-things",
    "title": "All The Things",
    "tier": 1,
    "tags": [
      "world"
    ],
    "body": "Помогает выяснить, каких предметов, обликов и достижений ещё нет в коллекции.",
    "tip": "Ограничь список одной категорией, например транспортом. Открой текущую зону и выбери цель с доступным тебе источником.",
    "terms": "att атт трансмог маунты питомцы ачивки",
    "count": 65202236,
    "date": "2026-12-16",
    "file": "10351095",
    "zip": "AllTheThings-5.5.7.zip",
    "icon": "all-the-things.png"
  },
  {
    "slug": "details",
    "title": "Details! Damage Meter",
    "tier": 0,
    "tags": [
      "keys",
      "raid",
      "heal"
    ],
    "body": "Показывает вклад игроков в урон и лечение по доступным данным боя.",
    "tip": "После босса переключись на завершённый бой и сравни свои попытки на одинаковой фазе. Лечение оценивай с учётом полученного группой урона.",
    "terms": "детейлс дпс хпс урон исцеление dps hps метр",
    "count": 382771572,
    "date": "2026-12-10",
    "file": "10187926",
    "zip": "Details-Details.20261210.15472.172.zip",
    "icon": "details.png"
  },
  {
    "slug": "mythic-dungeon-tools",
    "title": "Mythic Dungeon Tools",
    "tier": 1,
    "tags": [
      "keys"
    ],
    "body": "Помогает спланировать группы противников и проверить процент зачистки до запуска ключа.",
    "tip": "Выбери подземелье, добавь группы врагов до нужного процента и покажи маршрут команде. Согласуйте, где используете сильные способности.",
    "terms": "мдт mdt танк танкам маршрут паки проценты",
    "count": 104930303,
    "date": "2026-12-16",
    "file": "10366600",
    "zip": "MythicDungeonTools-6.3.38.zip",
    "icon": "mythic-dungeon-tools.png"
  },
  {
    "slug": "dbm-pvp",
    "title": "DBM · PvP Mods",
    "tier": 0,
    "tags": [
      "pvp"
    ],
    "body": "Добавляет таймеры и предупреждения DBM для целей на полях боя.",
    "tip": "Проверь, что модуль включён вместе с DBM. В первом матче настрой оповещения о захвате точек и флагах, если карта их поддерживает.",
    "terms": "дбм бг поля боя флаги точки",
    "count": 24989638,
    "date": "2026-11-27",
    "file": "9845314",
    "zip": "DBM-PvP-r197.zip",
    "icon": "dbm-pvp.png"
  },
  {
    "slug": "leatrix-plus",
    "title": "Leatrix Plus",
    "tier": 0,
    "tags": [
      "ui",
      "world"
    ],
    "body": "Упрощает повседневные действия, от ремонта у торговца до сдачи заданий.",
    "tip": "Начни с автоматического ремонта. Если читаешь сюжет, оставь ручное принятие заданий и просмотр роликов.",
    "terms": "летрикс автоматизация квесты ремонт удобство",
    "count": 86753954,
    "date": "2026-12-15",
    "file": "10316094",
    "zip": "Leatrix_Plus-12.1.25.zip",
    "icon": "leatrix-plus.png"
  },
  {
    "slug": "silver-dragon",
    "title": "SilverDragon",
    "tier": 0,
    "tags": [
      "world"
    ],
    "body": "Предупреждает о встрече с редким противником и помогает найти его на карте.",
    "tip": "Выбери интересующую зону. Проверь звук и убери из оповещений цели, ради которых уже не нужно останавливаться.",
    "terms": "рарники редкие мобы маунты rare",
    "count": 32222339,
    "date": "2026-12-08",
    "file": "10129953",
    "zip": "SilverDragon-v2026.44.zip",
    "icon": "silver-dragon.jpg"
  },
  {
    "slug": "danders-frames",
    "title": "Danders Frames",
    "tier": 1,
    "tags": [
      "heal",
      "ui",
      "raid",
      "keys"
    ],
    "body": "Даёт отдельные настройки рамок группы и рейда для лечения и отслеживания доступных эффектов.",
    "tip": "В тестовом режиме размести рядом рамки пяти игроков. Проверь читаемость имён, дефицита здоровья и меток рассеивания. Для рейда сохрани отдельную раскладку.",
    "terms": "дандерс фреймы хил исцеление диспел",
    "count": 4891563,
    "date": "2026-12-12",
    "file": "10243813",
    "zip": "DandersFrames-v6.3.0.zip",
    "icon": "danders-frames.png"
  },
  {
    "slug": "baganator",
    "title": "Baganator",
    "tier": 0,
    "tags": [
      "ui",
      "craft"
    ],
    "body": "Группирует вещи в сумках по категориям, помогает быстро найти реагенты и снаряжение.",
    "tip": "Для начала открой вид по категориям и вынеси реагенты в отдельную секцию. Для работы нужен Syndicator, клиент CurseForge ставит его автоматически.",
    "terms": "баганатор инвентарь сумки банк",
    "count": 50469781,
    "date": "2026-12-19",
    "file": "10450777",
    "zip": "Baganator-876.zip",
    "icon": "baganator.png"
  },
  {
    "slug": "sarena-reloaded",
    "title": "sArena Reloaded",
    "tier": 1,
    "tags": [
      "pvp",
      "ui"
    ],
    "body": "Позволяет расположить рамки противников на арене рядом с основными кнопками.",
    "tip": "Запусти тестовый режим. Поставь рамки по порядку целей арены и сверь их с привязками выбора противника.",
    "terms": "сарена арена фреймы arena",
    "count": 3044751,
    "date": "2026-12-06",
    "file": "10073982",
    "zip": "sArena_Reloaded-v2.7.4c.zip",
    "icon": "sarena-reloaded.png"
  },
  {
    "slug": "sweepyboops-pvp-helper",
    "title": "SweepyBoop’s PvP Helper",
    "tier": 0,
    "tags": [
      "pvp"
    ],
    "body": "Помогает различать игроков и следить за положением команды в бою на арене.",
    "tip": "Сначала включи только визуальные отметки игроков. Проверь их в стычке и убери те, что перекрывают имена и полосы здоровья.",
    "terms": "свипи арена метки союзники",
    "count": 18032828,
    "date": "2026-12-06",
    "file": "10092644",
    "zip": "SweepyBoop.zip",
    "icon": "sweepyboops-pvp-helper.png"
  },
  {
    "slug": "tomtom",
    "title": "TomTom",
    "tier": 0,
    "tags": [
      "world",
      "craft"
    ],
    "body": "Показывает направление до точки по координатам. Удобен для сокровищ и сбора ресурсов.",
    "tip": "Проверь, что открыта нужная зона. Для пробы введи /way 50 50 в чат и проследи за стрелкой к центру карты.",
    "terms": "томтом навигация маршрут квесты сокровища",
    "count": 94684979,
    "date": "2026-12-02",
    "file": "9964066",
    "zip": "TomTom-v4.5.0-release.zip",
    "icon": "tomtom.png"
  },
  {
    "slug": "plater-nameplates",
    "title": "Plater Nameplates",
    "tier": 1,
    "tags": [
      "ui",
      "keys"
    ],
    "body": "Позволяет настроить полосы здоровья и индикаторы заклинаний над противниками.",
    "tip": "На группе манекенов проверь ширину и расстояние между полосами. Импортируй только профили под текущую версию игры и сохрани прежние настройки.",
    "terms": "плейтер платер неймплейты касты таблички",
    "count": 106216206,
    "date": "2026-11-15",
    "file": "9628184",
    "zip": "Plater-v664.zip",
    "icon": "plater-nameplates.png"
  },
  {
    "slug": "twintops-insanity-bar",
    "title": "Twintop’s Resource Bar",
    "tier": 1,
    "tags": [
      "ui"
    ],
    "body": "Выводит ресурс поддерживаемой специализации на отдельную настраиваемую шкалу.",
    "tip": "Проверь поддержку своей специализации на странице проекта. Расположи шкалу возле основных кнопок и сравни показания на манекене со стандартным интерфейсом.",
    "terms": "ресурсы энергия ярость мана",
    "count": 1280406,
    "date": "2026-12-02",
    "file": "9964061",
    "zip": "TwintopInsanityBar-12.1.7.1-release.zip",
    "icon": "twintops-insanity-bar.png"
  },
  {
    "slug": "platynator",
    "title": "Platynator",
    "tier": 0,
    "tags": [
      "ui",
      "keys"
    ],
    "body": "Меняет внешний вид полос здоровья над целями и помогает выделить выбранного противника.",
    "tip": "Выбери готовый стиль, подстрой размер шрифта и проверь видимость текущей цели в группе противников. Оставь один аддон для этих полос.",
    "terms": "платинатор неймплейты таблички",
    "count": 20867361,
    "date": "2026-12-20",
    "file": "10457090",
    "zip": "Platynator-557.zip",
    "icon": "platynator.png"
  },
  {
    "slug": "profession-shopping-list",
    "title": "Profession Shopping List",
    "tier": 0,
    "tags": [
      "craft",
      "gold"
    ],
    "body": "Собирает недостающие реагенты для отмеченных рецептов в общий список покупок.",
    "tip": "Выбери рецепт и количество изделий. Сверь остатки с банком и проверь качество материалов перед покупкой на аукционе.",
    "terms": "psl крафт реагенты материалы рецепты знания",
    "count": 2616074,
    "date": "2026-12-02",
    "file": "9977238",
    "zip": "ProfessionShoppingList-v247.zip",
    "icon": "profession-shopping-list.png"
  },
  {
    "slug": "routes",
    "title": "Routes",
    "tier": 1,
    "tags": [
      "craft",
      "world"
    ],
    "body": "Рисует на карте маршрут между точками сбора, чтобы удобнее было облетать зону.",
    "tip": "Выбери зону и тип ресурса. Если есть данные GatherMate2, используй их как основу. После первого круга поправь неудобные участки маршрута.",
    "terms": "рутс травничество руда фарм маршрут",
    "count": 4458446,
    "date": "2026-11-18",
    "file": "9689031",
    "zip": "Routes-v1.9.1.zip",
    "icon": "routes.png"
  },
  {
    "slug": "simulationcraft",
    "title": "Simulationcraft",
    "tier": 1,
    "tags": [
      "raid",
      "keys"
    ],
    "body": "Готовит строку с данными персонажа для сравнения экипировки в SimulationCraft или Raidbots.",
    "tip": "Выбери специализацию и таланты, надень исходный комплект и введи /simc. Скопируй строку в Raidbots Top Gear для сравнения урона разных комплектов.",
    "terms": "симкрафт симк симуляция дд дпс шмот",
    "count": 53297167,
    "date": "2026-12-07",
    "file": "10123590",
    "zip": "Simulationcraft-12.1.7-01.zip",
    "icon": "simulationcraft.png"
  },
  {
    "slug": "bagnon",
    "title": "Bagnon",
    "tier": 0,
    "tags": [
      "ui"
    ],
    "body": "Объединяет сумки в одно окно с поиском по предметам.",
    "tip": "Открой сумки и набери часть названия предмета. Подстрой размер иконок так, чтобы окно помещалось рядом с окном торговца.",
    "terms": "багнон инвентарь сумки банк",
    "count": 178628051,
    "date": "2026-12-11",
    "file": "10214741",
    "zip": "Bagnon-12.1.18.zip",
    "icon": "bagnon.png"
  },
  {
    "slug": "auctionator",
    "title": "Auctionator",
    "tier": 0,
    "tags": [
      "gold",
      "craft"
    ],
    "body": "Упрощает поиск лотов, сравнение цен и покупку материалов по списку.",
    "tip": "У аукциониста найди один реагент, сравни цену за штуку и итоговую стоимость всего количества. Сохрани часто покупаемые материалы в список.",
    "terms": "аукционатор голд аукцион торговля покупки реагенты",
    "count": 230494721,
    "date": "2026-12-16",
    "file": "10356071",
    "zip": "Auctionator-360.zip",
    "icon": "auctionator.png"
  },
  {
    "slug": "craftsim",
    "title": "CraftSim",
    "tier": 1,
    "tags": [
      "craft",
      "gold"
    ],
    "body": "Сравнивает варианты изготовления вещи с разными реагентами и оценивает расходы и прибыль.",
    "tip": "Настрой источник цен, выбери рецепт и качество результата. Сверь цену материалов с аукционом и учти комиссию перед большой серией.",
    "terms": "крафтсим изготовление прибыль себестоимость ремесло",
    "count": 10515923,
    "date": "2026-12-14",
    "file": "10298311",
    "zip": "CraftSim-27.0.10.zip",
    "icon": "craftsim.png"
  },
  {
    "slug": "world-quest-tracker",
    "title": "World Quest Tracker",
    "tier": 0,
    "tags": [
      "world"
    ],
    "body": "Собирает локальные задания и их награды на карте мира.",
    "tip": "Сначала выбери интересующую награду. Перед вылетом проверь, сколько времени осталось до завершения каждого задания в зоне.",
    "terms": "локалки квесты карта wqt",
    "count": 91624494,
    "date": "2026-12-06",
    "file": "10096496",
    "zip": "WorldQuestTracker-v12.1.7.562.zip",
    "icon": "world-quest-tracker.png"
  },
  {
    "slug": "battlegroundenemiesfixed",
    "title": "BattleGroundEnemiesFixed",
    "tier": 1,
    "tags": [
      "pvp"
    ],
    "body": "Выводит список участников поля боя, чтобы быстрее различать игроков по имени и классу.",
    "tip": "Размести список у края экрана. Проверь размер строк на большом поле боя. В Midnight часть информации о целях ограничена игрой.",
    "terms": "бг bge поля боя противники",
    "count": 1155490,
    "date": "2026-12-13",
    "file": "10286088",
    "zip": "BattleGroundEnemiesFixed-v12.1.7.3.zip",
    "icon": "battlegroundenemiesfixed.png"
  },
  {
    "slug": "clique",
    "title": "Clique",
    "tier": 0,
    "tags": [
      "heal",
      "ui"
    ],
    "body": "Привязывает заклинания к щелчкам мыши по рамкам игроков. Удобен для лечения и снятия эффектов.",
    "tip": "Назначь одно лечение на Shift с левой кнопкой мыши. Проверь его на союзнике вне боя. Удали повторяющиеся привязки в других настройках.",
    "terms": "клика кликаст хил мышь диспел click casting",
    "count": 21228735,
    "date": "2026-12-16",
    "file": "10356736",
    "zip": "Clique-v5.2.0-release.zip",
    "icon": "clique.png"
  },
  {
    "slug": "premade-groups-filter",
    "title": "Premade Groups Filter",
    "tier": 1,
    "tags": [
      "keys",
      "raid"
    ],
    "body": "Сужает список заранее собранных групп по выбранным условиям поиска.",
    "tip": "Выбери тип группы и поставь один фильтр, например свободное место для своей роли. Если выдача пуста, убери последнее условие.",
    "terms": "pgf премейд поиск группы лфг lfg",
    "count": 18666747,
    "date": "2026-12-10",
    "file": "10203268",
    "zip": "PremadeGroupsFilter-7.6.6.zip",
    "icon": "premade-groups-filter.jpg"
  },
  {
    "slug": "tradeskill-master",
    "title": "TradeSkillMaster",
    "tier": 1,
    "tags": [
      "gold",
      "craft"
    ],
    "body": "Группирует товары и задаёт правила выставления лотов для регулярной торговли.",
    "tip": "Создай группу для одного товара. Проверь источник цен, нижнюю границу стоимости и размер партии на нескольких лотах.",
    "terms": "тсм tsm трейдскилл голд аукцион торговля золото",
    "count": 66069833,
    "date": "2026-12-17",
    "file": "10390809",
    "zip": "TradeSkillMaster.zip",
    "icon": "tradeskill-master.png"
  },
  {
    "slug": "hidingbar",
    "title": "HidingBar",
    "tier": 0,
    "tags": [
      "ui"
    ],
    "body": "Переносит кнопки аддонов с миникарты на компактную выдвижную панель.",
    "tip": "Закрепи панель сбоку и проверь, что нужные значки открываются. Оставь у миникарты кнопки, которыми пользуешься постоянно.",
    "terms": "хайдингбар миникарта значки панель",
    "count": 7676492,
    "date": "2026-12-08",
    "file": "10136691",
    "zip": "HidingBar-v12.1.11.zip",
    "icon": "hidingbar.jpg"
  },
  {
    "slug": "syndicator",
    "title": "Syndicator",
    "tier": 0,
    "tags": [
      "ui",
      "craft"
    ],
    "body": "Обеспечивает поиск по вещам и учёт запасов для Baganator и других совместимых аддонов.",
    "tip": "Проверь, что модуль включён вместе с Baganator. Открой банк на нужных персонажах, чтобы обновить данные, затем проверь поиск реагентов.",
    "terms": "синдикатор инвентарь сумки банк",
    "count": 35159041,
    "date": "2026-12-20",
    "file": "10457115",
    "zip": "Syndicator-296.zip",
    "icon": "syndicator.png"
  }
];
  const bySlug = new Map(data.map(a => [a.slug,a]));
  const base='https://www.curseforge.com/wow/addons/';
  const catalog='https://www.curseforge.com/wow/search?class=addons&amp;page=1&amp;pageSize=50&amp;sortBy=total+downloads&amp;version=12.1.7';
  const app='https://www.curseforge.com/download/app';
  const external='target="_blank" rel="noopener noreferrer"';
  const storageKey='atlas.addons.v1';
  const levels=['Новичкам','Опытным'];
  const needs={'deadly-boss-mods-dbm-dungeons':'deadly-boss-mods','dbm-pvp':'deadly-boss-mods',littlewigs:'bigwigs',baganator:'syndicator'};
  const alternatives=[['deadly-boss-mods','bigwigs','таймеры боссов'],['baganator','bagnon','окно сумок'],['plater-nameplates','platynator','полосы здоровья над целями']];
  const cats={all:'Все профили',ui:'Интерфейс',keys:'М+',raid:'Рейды',heal:'Лекарям',pvp:'PvP',craft:'Профессии',gold:'Аукцион',world:'Мир и коллекции'};
  const aliases={ui:'ui интерфейс',keys:'m+ ключи ключей подземелья данжи данжи мифик mythic плюс пве pve',raid:'рейды рейдовый пве pve',heal:'хил хилер лекарь лечение',pvp:'пвп игроки бг',craft:'профессии профа профы крафт',gold:'цены торговля золото экономика аукцион',world:'мир коллекции исследование'};
  const paths={
    set:'M12 3 2 8l10 5 10-5z M2 12l10 5 10-5M2 16l10 5 10-5',
    save:'M6 4h12v17l-6-4-6 4z',check:'m4 12 5 5L20 6',
    down:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    arrow:'m6 18 12-12M7 6h11v11',
    help:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
    search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5',
    expand:'m6 9 6 6 6-6',
    copy:'M9 8h11v13H9zM5 16H4V3h11v2',
    close:'M6 6l12 12M18 6 6 18',
    sort:'M3 5h18M3 12h12M3 19h6',
    all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    ui:'M3 4h18v16H3zM3 9h18M10 9v11',
    keys:'M21 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0zM12.5 10.5 3 20m2-2 3 3m0-6 3 3',
    raid:'M12 2q4 3 9 4c0 11-6 14-9 16-3-2-9-5-9-16q5-1 9-4ZM12 3v18',
    heal:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    pvp:'m3 3 4 1 13 14-2 2L4 7zM14 18l4-4M7 14l-4 4 2 2 4-4m-4-2 5 5M14 9l4-5 3-1-1 4-4 4',
    craft:'m4 21-1-1L16 6l2 2zM9 5Q17 2 21 15L9 5Z',
    gold:'M19 6a7 3 0 1 0-14 0 7 3 0 1 0 14 0zM5 6v12c0 4 14 4 14 0V6M5 10c0 4 14 4 14 0M5 14c0 4 14 4 14 0',
    world:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0z M16 8l-3 5-5 3 3-5z'
  };
  const icon=k=>`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
  const logo=(a,hero=false)=>`<img src="assets/addons/${a.icon}" width="56" height="56" alt="" ${hero?'':'loading="lazy"'} decoding="async">`;
  const halo=(list,dir)=>`<div aria-hidden="true" class="ax-halo ax-${dir}">${list.map(k=>logo(bySlug.get(k),true)).join('')}</div>`;
  const project=a=>base+a.slug;
  const file=a=>project(a)+'/files/'+a.file;
  const formatDate=d=>d.slice(8)+'.'+d.slice(5,7)+'.'+d.slice(2,4);
  const number=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1,minimumFractionDigits:1});
  const plain=s=>s.toLowerCase().replace(/ё/g,'е').replace(/([a-z])\.([a-z])/g,'$1$2').replace(/[^a-zа-я0-9+]+/g,' ').replace(/м\s*\+/g,'m+').trim();
  const searchIndex=new Map(data.map(a=>[a.slug,plain([a.title,a.slug,a.terms,a.body,...a.tags.map(k=>cats[k]+' '+aliases[k])].join(' '))]));
  const sorted={
    downloads:(a,b)=>b.count-a.count,
    date:(a,b)=>b.date.localeCompare(a.date)||b.count-a.count,
    name:(a,b)=>a.title.localeCompare(b.title,'en')
  };
  function render(){
    return `<section class="wrap ax" id="ax-page" aria-labelledby="ax-title">
      <div class="ax-head">
        ${halo(['auctionator','details','craftsim','gathermate2','silver-dragon'],'left')}
        ${halo(['bagnon','raiderio','bigwigs','tomtom','leatrix-plus'],'right')}
        <div class="ax-kicker">CurseForge <i></i> Retail 12.1.7</div>
        <h1 id="ax-title">Аддоны</h1>
        <p>Выбери модификации под свои задачи и собери набор для установки.</p>
        <div class="ax-actions">
          <button type="button" class="ax-btn ax-gold" data-ax="set" aria-pressed="false">${icon('set')} <span>Мой набор</span> <b id="ax-saved">0</b></button>
          <button type="button" class="ax-btn" data-ax="install" aria-expanded="false" aria-controls="ax-guide">${icon('help')} Как установить</button>
        </div>
      </div>
      <section id="ax-guide" class="ax-guide" hidden aria-label="Как установить аддоны">
        <h2>Как установить аддоны</h2>
        <ol>
          <li>Закрой игру. Сохрани копии папок <code>Interface</code> и <code>WTF</code> на случай, если захочешь вернуть прежние настройки.</li>
          <li>В <a href="${app}" ${external}>приложении CurseForge ${icon('arrow')}</a> выбери World of Warcraft и клиент Retail. На странице проекта нажми Install via App. Проверь версию игры 12.1.7 и тип выпуска Release.</li>
          <li>Для ручной установки открой ссылку «Файл 12.1.7» на карточке. Скачай ZIP и распакуй папки аддона в <code>World of Warcraft/_retail_/Interface/AddOns</code>. Проверь, что файл <code>.toc</code> лежит в папке аддона без лишнего уровня вложенности. Отдельно установи необходимые модули.</li>
          <li>Запусти WoW и на экране выбора персонажа открой «Модификации». Включи нужные модули. В игре проверь настройки и привязки клавиш вне боя.</li>
        </ol>
      </section>
      <div class="ax-tools">
        <div class="ax-level" role="group" aria-label="Опыт игрока">
          ${['Все',...levels].map((s,i)=>`<button type="button" data-ax="level" data-val="${i-1}" aria-pressed="${i===0}">${s}</button>`).join('')}
        </div>
        <label class="ax-search">${icon('search')}<input type="search" aria-label="Найти аддон" id="ax-search" placeholder="Название или задача" maxlength="96" autocomplete="off"></label>
        <label class="ax-order">${icon('sort')}<select id="ax-order" aria-label="Сортировка">
          <option value="downloads">По скачиваниям</option><option value="date">По дате файла</option><option value="name">По названию</option></select>${icon('expand')}</label>
      </div>
      <div class="ax-tags" role="group" aria-label="Профиль">
        ${Object.entries(cats).map(([v,s])=>`<button type="button" data-ax="profile" data-val="${v}" aria-pressed="${v==='all'}">${icon(v)}${s}</button>`).join('')}
      </div>
      <div id="ax-selection" hidden></div>
      <div class="ax-summary"><span id="ax-found" role="status"></span>
        <button type="button" data-ax="reset" hidden>Сбросить фильтры</button>
        <span class="ax-date">Проверено 22.12.2026</span>
      </div>
      <div class="ax-cards" id="ax-grid"></div>
      <details class="ax-note"><summary>Как составлялся каталог</summary>
        <p>В подборке ${data.length} популярных проектов из <a href="${catalog}" ${external}>каталога CurseForge ${icon('arrow')}</a>. По умолчанию они отсортированы по общему числу скачиваний за всё время по всем версиям WoW. Значения округлены.</p>
        <p>На каждой карточке указан один стабильный файл с заявленной поддержкой Retail 12.1.7 и дата его выпуска. У проекта могут быть более новые файлы, в том числе для PTR. Уровень опыта отражает сложность начальной настройки по оценке редакции. В Midnight игра ограничивает доступ аддонов к части боевых данных.</p>
      </details>
      <div class="ax-toast" role="status" aria-atomic="true"></div>
    </section>`;
  }
function card(a,on,open){
    const required=bySlug.get(needs[a.slug]);
    return `<article class="ax-card" data-active="${on}">
      <div class="ax-line">
        ${logo(a)}
        <div class="ax-meta">
          <h3><a href="${project(a)}" ${external}>${a.title}</a></h3>
          <div class="ax-facts"><span class="ax-tier-${a.tier}">${levels[a.tier]}</span><span class="ax-count" title="По всем версиям WoW">${icon('down')} ${number.format(a.count/1e6)} млн</span></div>
        </div>
        <button type="button" class="ax-save" data-ax="toggle" data-val="${a.slug}" aria-pressed="${on}" aria-label="${on?'Убрать из набора':'В набор'} · ${a.title}" title="${on?'Убрать из набора':'В мой набор'}">${icon(on?'check':'save')}</button>
      </div>
      <p>${a.body}</p>
      <div class="ax-topics">${a.tags.map(t=>`<span>${icon(t)} ${cats[t]}</span>`).join('')}</div>
      <details class="ax-tip" data-id="${a.slug}" ${open?'open':''}>
        <summary>${icon('expand')} Первая настройка</summary>
        ${required?`<a href="${project(required)}" ${external}>Нужен ${required.title} ${icon('arrow')}</a>`:''}
        <p>${a.tip}</p>
        <small>Проверенный файл от ${formatDate(a.date)}<br>${a.zip}</small>
      </details>
      <div class="ax-out">
        <a href="${project(a)}" ${external} aria-label="${a.title} на CurseForge">CurseForge ${icon('arrow')}</a>
        <a href="${file(a)}" ${external} aria-label="${a.title} · Файл 12.1.7 · ${formatDate(a.date)}" title="${a.zip}">Файл 12.1.7 <time datetime="${a.date}">${formatDate(a.date)}</time></a>
      </div>
    </article>`;
  }
  let memory;
  function read(){
    if(memory) return new Set(memory);
    try{
      const s=JSON.parse(localStorage.getItem(storageKey));
      return new Set(Array.isArray(s)?s.filter(x=>bySlug.has(x)):[]);
    }catch{ return new Set() }
  }
  function mount(){
    const root=document.getElementById('ax-page');
    if(!root||root.dataset.ready)return;
    root.dataset.ready='true';
    const find=s=>root.querySelector(s),grid=find('#ax-grid'),search=find('#ax-search'),order=find('#ax-order');
    const chosen=read();
    let own=false,level=-1,cat='all',timer;
    const subjects=()=>Array.from(chosen,s=>bySlug.get(s)).sort((a,b)=>Number(!!needs[a.slug])-Number(!!needs[b.slug]));
    const lines=()=>subjects().map(a=>a.title+' · '+file(a)).join('\n');
    const reset=()=>{level=-1;cat='all';search.value='';order.value='downloads'};
    function announce(msg){
      const pop=find('.ax-toast');
      clearTimeout(timer);
      pop.textContent=msg;
      pop.classList.add('ax-show');
      timer=setTimeout(()=>pop.classList.remove('ax-show'),3600);
    }
    function checkSet(){
      const warnings=alternatives.filter(([a,b])=>chosen.has(a)&&chosen.has(b)).map(([a,b,label])=>`${bySlug.get(a).title} и ${bySlug.get(b).title} меняют ${label}. Выбери один, чтобы избежать дублей.`);
      if(chosen.has('clique')&&chosen.has('danders-frames'))warnings.push('Проверь привязки щелчков в Clique и Danders Frames. Каждую комбинацию назначай в одном месте.');
      return warnings;
    }
    function select(slug){
      const on=chosen.has(slug),name=bySlug.get(slug).title,dep=needs[slug];
      let msg;
      if(on){
        const child=Array.from(chosen).find(x=>needs[x]===slug);
        if(child){announce(`Сначала убери ${bySlug.get(child).title}. Для него нужен ${name}.`);return}
        chosen.delete(slug);
        msg=name+' убран из набора';
      }else{
        const addDep=dep&&!chosen.has(dep);
        if(addDep)chosen.add(dep);
        chosen.add(slug);
        msg=addDep?`В наборе ${name} и нужный для него ${bySlug.get(dep).title}.`:name+' добавлен в набор';
        if(!addDep&&checkSet().length)msg=checkSet()[0];
      }
      try{localStorage.setItem(storageKey,JSON.stringify([...chosen]));memory=null}
      catch{memory=[...chosen];msg+=' · Набор сохранён только до перезагрузки.'}
      update();
      const next=find('[data-ax="toggle"][data-val="'+slug+'"]')||find('[data-ax="set"]');
      next.focus({preventScroll:true});
      announce(msg);
    }
    function update(){
      const open=new Set([...grid.querySelectorAll('details[open]')].map(e=>e.dataset.id));
      const terms=plain(search.value).split(' ').filter(Boolean);
      const list=data.filter(a=>(!own||chosen.has(a.slug))&&(level<0||level===a.tier)&&(cat==='all'||a.tags.includes(cat))&&terms.every(s=>searchIndex.get(a.slug).includes(s))).sort(sorted[order.value]||sorted.downloads);
      find('#ax-found').textContent=`${own?'В наборе':'Показано'} ${list.length} из ${own?chosen.size:data.length}`;
      find('#ax-saved').textContent=chosen.size;
      find('[data-ax="reset"]').hidden=level<0&&cat==='all'&&!search.value&&order.value==='downloads';
      root.querySelectorAll('[data-ax="level"]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.val===level));
      root.querySelectorAll('[data-ax="profile"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.val===cat));
      const toggle=find('[data-ax="set"]');
      toggle.setAttribute('aria-pressed',own);
      toggle.querySelector('span').textContent=own?'Весь каталог':'Мой набор';
      const box=find('#ax-selection');
      box.hidden=!own;
      box.innerHTML=own?`<div><h2>Мой набор</h2><p>${chosen.size?'Копируется весь набор со ссылками на файлы 12.1.7. Сначала установи основные аддоны, затем их модули.':'Добавляй аддоны кнопкой с закладкой на карточке. Для модулей из каталога мы добавим и основные аддоны.'}</p>
      ${checkSet().map(s=>`<p class="ax-warn">${s}</p>`).join('')}</div>
      ${chosen.size?`<button type="button" class="ax-btn" data-ax="copy">${icon('copy')} Скопировать ссылки</button><textarea readonly hidden aria-label="Ссылки на файлы"></textarea>`:''}`:'';
      grid.innerHTML=list.length?list.map(a=>card(a,chosen.has(a.slug),open.has(a.slug))).join(''):`<div class="ax-empty">
        <h2>${own&&!chosen.size?'Набор пока пуст':'Ничего не найдено'}</h2>
        <button type="button" class="ax-btn" data-ax="${own&&!chosen.size?'set':'reset'}">${own&&!chosen.size?'Перейти в каталог':'Сбросить фильтры'}</button>
      </div>`;
    }
    root.addEventListener('click',async e=>{
      const b=e.target.closest('button[data-ax]');
      if(!b)return;
      const v=b.dataset.val;
      switch(b.dataset.ax){
        case 'install': {
          const g=find('#ax-guide');g.hidden=!g.hidden;b.setAttribute('aria-expanded',!g.hidden);return;
        }
        case 'copy': {
          const text=lines();
          try{await navigator.clipboard.writeText(text);announce('Ссылки на файлы скопированы')}
          catch{const box=find('#ax-selection textarea');if(box){box.hidden=false;box.value=text;box.select();announce('Выделенные ссылки можно скопировать вручную')}}
          return;
        }
        case 'toggle':select(v);return;
        case 'set':own=!own;reset();break;
        case 'reset':reset();break;
        case 'level':level=+v;break;
        case 'profile':cat=v;break;
        default:return;
      }
      update();
      if(!b.isConnected||b.hidden)search.focus({preventScroll:true});
    });
    search.addEventListener('input',update);
    order.addEventListener('change',update);
    reset();update();
  }
  window.AtlasAddons=Object.freeze({render,mount});
})();
