// Eclipse snapshot only. Do not feed PTR rows into live builds, rankings or the planner.
(function () {
  'use strict';
  const host = document.getElementById('patchBody');
  if (!host || host.querySelector('#eclipse')) return;

  // [spell ID, DB2 node ID, local icon, display name, effect on the PTR]
  const talents = {
    mistweaver: [
      [388020, 101126, "spell_nature_abolishmagic", "Сверкающий туман", "«Туманный поток» сильнее лечит раненых союзников. Прибавка зависит от текущего здоровья цели."],
      [451017, 101228, "ability_titankeeper_cleanse", "Убежденная целеустремленность", "В ветке «Мастер гармонии» дополнительную жизненную силу теперь даёт «Туманный поток». На основной версии её даёт «Окутывающий туман»."],
      [451024, 101220, "ability_titankeeper_piercingcorruption", "Подавляющая мощь", "«Удар восходящего солнца» наносит ещё 15% урона по линии перед тобой. После пятой цели урон снижается. «Древние учения» могут превратить этот урон в лечение."],
      [450892, 101225, "inv_drink_25_honeytea", "Бесконечный настой", "«Громовой чай» получает дополнительный заряд. Под его действием мгновенное исцеление «Окутывающего тумана» удваивается, а «Заживляющий туман» длится на 10 секунд дольше."]
    ],
    brewmaster: [
      [450529, 101227, "ability_monk_effuse", "Слияние", "Эффект «Аспекта гармонии» может перейти на соседнего противника. Прямая атака по отмеченной цели может усилить эффект до 20% за счёт жизненной силы. В подсказке PTR больше нет отдельного расхода ресурса на «Удар бочонком»."],
      [455139, 101085, "monk_ability_cherrymanatea", "Эликсир решимости", "В менеджере восстановления можно отслеживать готовность защитного эффекта. Это поможет проверить, доступен ли щит перед следующим сильным ударом."]
    ],
    windwalker: [
      [443087, 101242, "ability_monk_summontigerstatue", "Смелость Белого Тигра", "В ветке «Проводник Небожителей» урон удара Сюэня при срабатывании от «Лапы тигра» увеличен на 20%."],
      [443110, 110211, "ability_monk_chargingoxwave", "Сила Черного Быка", "После помощи Сюэня следующий «Нокаутирующий удар» вызывает топот Нюцзао. Урон топота повышен на 20%."],
      [443294, 109701, "ability_monk_dragonkick", "Сердце Нефритовой Змеи", "«Удар Владыки Ветра» и «Удар крутящегося дракона» продлевают уже действующий эффект Юй-лун. Отдельная аура при повторном срабатывании больше не появляется."]
    ]
  };
  const branch = document.body.dataset.spec;
  const rows = talents[branch];
  if (!Array.isArray(rows)) return;

  const live = '12.1.7.71586', ptr = '12.2.0.71569';
  const table = (name, build) => 'https://wago.tools/db2/' + name + '?build=' + build;
  const notes = 'https://us.forums.blizzard.com/en/wow/t/midnight-eclipse-ptr-development-notes/2437748';
  const effects = rows.map(([id, nodeId, icon, name, note]) =>
    '<div class="priority" data-ptr-spell="' + id + '" data-node-id="' + nodeId + '">' +
      pic({icon}) + '<div><h4>' + link('https://www.wowhead.com/ptr-2/spell=' + id, name) + '</h4>' +
      '<p>' + esc(note) + '</p></div></div>'
  ).join('');

  const comparison =
    '<p>Сравнили 18 таблиц DB2 для дерева монаха №1000 в основной игре ' + live + ' и на PTR ' + ptr + '.</p>' +
    '<p>У всего класса совпадают 253 узла, 449 связей и 317 записей о выборе талантов и рангах. В эти числа входят все три специализации.</p>' +
    '<div class="credit">' +
      link(table('TraitNode', live), 'Узлы в основной игре') +
      link(table('TraitNode', ptr), 'Узлы PTR') +
      link(table('TraitNodeEntry', ptr), 'Ранги PTR') +
      link(table('TraitEdge', ptr), 'Связи PTR') +
    '</div>';

  // Only top-level chapters participate in guide.js navigation and patch badges.
  const section = document.createElement('div');
  section.setAttribute('role', 'region');
  section.id = 'eclipse';
  section.className = 'patchgrid';
  section.setAttribute('aria-labelledby', 'eclipse-heading');
  section.dataset.build = ptr;
  section.innerHTML =
    '<div><h3 id="eclipse-heading">Как изменились таланты</h3>' + effects +
      '<div class="credit">' + link(notes, 'Изменения классов · 3 декабря') +
      (branch === 'brewmaster' ? link(notes + '/10', 'Дополнение · 15 декабря') : '') + '</div></div>' +
    '<div class="panel"><div class="overline">PTR ' + ptr + ' · 22 декабря 2026</div>' +
      '<h3>Узлы остались на местах</h3>' +
      '<p>Схема дерева и доступные ранги совпадают с основной игрой. Изменились сами эффекты, поэтому привычный набор талантов может работать иначе.</p>' +
      '<p class="small sub">В справочнике пока нет проверенных кодов для 12.2, профилей лидеров и рейтингов третьего сезона. Личный план использует данные второго сезона.</p>' +
      detail('Как сверили дерево', comparison) +
    '</div>';

  const next = host.querySelector(':scope > details, :scope > .credit');
  host.insertBefore(section, next);
})();
