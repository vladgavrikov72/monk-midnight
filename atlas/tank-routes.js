/* Midnight S2, Tactyks / Method. Each pair is [units, cumulative forces %]
 * derived from the exact Wago versions in routes.js and MDT enemy weights.
 * Group sizes include bosses. Entries absent in the MDT map do not count.
 */
(() => {
 'use strict';
 const checkpoints={
  "altar-of-fangs":["42a194a1bfe5d270aa8ed05a308d4d761bcfef73080f6fcf31640784834f1b89",[[15,8.7],[6,15.1],[6,21.9],[7,29.1],[5,35.1],[2,41.2],[1,41.2],[7,48.2],[6,54.6],[6,61.2],[5,61.2],[5,64.7],[4,67.7],[1,71.4],[9,76.4],[11,82.6],[7,89.8],[5,100.2],[2,100.2]]],
  "den-of-nalorakk":["6ebf080aa0c39212bd8575a6517f74ab2c11c4f7d8cc9c239ebf4a5cb3bc4229",[[8,8.1],[8,11.9],[9,18.1],[12,26.7],[1,26.7],[12,34.2],[6,39.1],[9,50.3],[7,56.8],[6,70.8],[3,70.8],[5,76.8],[9,83.7],[5,87.5],[5,95.3],[1,100.1],[3,100.1]]],
  "murder-row":["1297ef76e783751ea4356309beff48bd25652c17bb572d0c08a1606ade6e24a1",[[8,12.5],[8,17.1],[8,21.1],[11,28.9],[14,36.3],[3,36.3],[8,40.3],[7,40.3],[6,47.3],[11,53.9],[11,61.1],[3,67.2],[2,67.2],[9,75.9],[10,81.5],[5,91.5],[5,100.5],[4,100.5]]],
  "ruby-life-pools":["d67ecce90b29248ec1272a41631c194dfb7441642687b320bf77f80540aa0509",[[8,11.3],[7,21.6],[6,29.2],[1,29.2],[5,38.8],[3,45.9],[3,55.7],[5,65.3],[5,75.0],[1,75.0],[11,83.1],[11,92.9],[14,100.2],[2,100.2]]],
  "the-blinding-vale":["43d41b3142828a904226985259bf0d9ff1e9353469f78208da885510374ada1a",[[9,8.6],[6,15.3],[5,22.4],[3,28.1],[6,34.0],[1,34.0],[12,45.8],[3,45.8],[9,52.5],[4,58.2],[3,58.2],[14,76.2],[4,87.6],[15,100.3],[1,100.3]]],
  "temple-of-sethraliss":["c516a7e5277c29d218fb2a2e69a4538e851c5e6cff704d0884fb10dede4f2ef3",[[6,8.4],[7,17.9],[4,21.7],[2,21.7],[6,29.1],[4,33.9],[5,40.3],[6,47.7],[6,54.9],[6,60.7],[8,60.7],[8,72.2],[7,83.0],[3,83.0],[2,83.7],[4,88.8],[4,93.9],[13,100.4],[11,100.4]]],
  "kings-rest":["dab4abeb1a1e8c8124a9a59853afce8c34f75aa96c14bcc1d29ce17e36353a29",[[10,7.2],[6,17.9],[8,23.7],[1,23.7],[2,31.9],[5,40.6],[3,48.0],[2,53.8],[1,57.9],[12,64.1],[11,70.2],[2,70.2],[7,82.1],[6,87.2],[4,96.5],[6,96.5],[2,101.5],[3,101.5]]],
  "voidscar-arena":["5cc8733a9034f1a26cb8ce6deae8bc8a67d2eaed4271fecfefe4371cc58f8d1b",[[10,9.9],[1,15.3],[12,22.2],[7,29.4],[7,36.7],[2,36.7],[9,44.4],[7,53.5],[9,64.0],[3,64.0],[9,73.4],[7,82.1],[16,87.8],[14,92.7],[6,100.7],[3,100.7]]]
 };
 const fmt=x=>x.toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1});
 const groupName=n=>n===1?'цель':n>=2&&n<=4?'цели':'целей';
 const mark='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm14 14a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 5h10a3.5 3.5 0 1 1 0 7H6a3.5 3.5 0 1 0 0 7h10"/></svg>';
 const credentials={
  warrior:'Заранее подними «Блок щитом», если собираешь несколько групп с физическими атаками.',
  paladin:'Выбери место для «Освящения» и сведи туда противников, прежде чем группа начнёт наносить урон.',
  monk:'Перед следующим пулом оцени «Пошатывание» и проверь, хватит ли зарядов «Очищающего отвара».',
  druid:'На переходе между группами сохрани ярость, чтобы к первым физическим ударам включить «Железный мех».',
  'death-knight':'Оставь руническую силу на «Удар смерти», чтобы восстановить здоровье после первых тяжёлых ударов.',
  'demon-hunter':'Дай лекарю подойти. До первых ударов ближнего боя включи «Демонические шипы».'
 };
 let current=0;
 const positions=new Map();
 function replays(index){
  const clips=(window.AtlasPovs?.[9+index]||[]).slice(0,2).map(([id,author,num,key])=>{
   const spec=window.SPECS?.[num];
   if(spec?.role!=='tank'||!/^[\w-]{11}$/.test(id))return '';
   return '<a href="https://www.youtube.com/watch?v='+id+'" target="_blank" rel="noopener noreferrer">'+
     '<img alt="" src="assets/creation/class-'+spec.cls+'.webp" width="38" height="38" loading="lazy">'+
     '<span><strong>'+esc(spec.className)+' '+esc(key)+'</strong><small>'+esc(author)+' ↗</small></span></a>'
  }).join('');
  return clips?'<section class="tr-clips"><strong>Забеги от лица танка</strong><div>'+clips+'</div><p>На видео игроки могут идти другим маршрутом.</p></section>':''
 }
 function timeline(row){
  const pair=checkpoints[row.slug];
  if(!pair||pair[0]!==row.sha256||pair[1].length!==row.pulls)return '';
  const groups=pair[1],max=Math.max(...groups.map(x=>x[0]));
  const i=positions.get(row.slug)||0;
  const bars=groups.map(([n],j)=>'<i'+(j===i?' class="tr-now"':'')+' style="height:'+Math.max(7,Math.round(100*n/max))+'%"></i>').join('');
  return '<section class="tr-track" aria-label="Пулы маршрута Tactyks"><div class="tr-track-title"><strong>Пулы Tactyks</strong><span>Силы противника</span></div>'+
   '<div class="tr-numbers"><b data-tr-group></b><b data-tr-force></b></div>'+
   '<div class="tr-meter"><div class="tr-bars" aria-hidden="true">'+bars+'</div>'+
    '<input type="range" min="1" max="'+groups.length+'" value="'+(i+1)+'" step="1" aria-label="Номер пула" data-tr-pull></div>'+
   '<div class="tr-step"><button type="button" data-tr-step="-1" aria-label="Предыдущий пул">‹</button><span data-tr-label></span><button type="button" data-tr-step="1" aria-label="Следующий пул">›</button></div>'+
   '<p>Высота столбца показывает число целей вместе с боссами. Процент считается с начала маршрута.</p></section>';
 }
 function refresh(root,i){
  const row=window.AtlasRoutes.catalog[current],input=root.querySelector('[data-tr-pull]');
  if(!input)return;
  const groups=checkpoints[row.slug][1];
  i=Math.max(0,Math.min(i,groups.length-1));
  positions.set(row.slug,i);
  const [n,force]=groups[i];
  const text='Пул '+(i+1)+' из '+groups.length,units=n+' '+groupName(n),percent=fmt(force)+' %';
  root.querySelector('[data-tr-group]').textContent=units;
  root.querySelector('[data-tr-force]').textContent=percent;
  root.querySelector('[data-tr-label]').textContent=text;
  input.value=i+1;input.setAttribute('aria-valuetext',text+', '+units+', '+percent);
  root.querySelectorAll('.tr-bars i').forEach((el,k)=>el.classList.toggle('tr-now',i===k));
  root.querySelector('[data-tr-step="-1"]').disabled=i===0;
  root.querySelector('[data-tr-step="1"]').disabled=i===groups.length-1;
 }
 function pick(root,index){
  const row=window.AtlasRoutes.catalog[index];if(!row)return;
  current=index;
  root.querySelectorAll('[data-tr-choose]').forEach((el,k)=>el.setAttribute('aria-pressed',String(index===k)));
  root.querySelector('.tr-current').innerHTML=window.AtlasRoutes.render(index)+replays(index);
  root.querySelector('.tr-chart').innerHTML=timeline(row);
  refresh(root,positions.get(row.slug)||0);
 }
 function render(s,mode,level){
  const catalog=window.AtlasRoutes?.catalog;
  if(s?.role!=='tank'||!catalog?.length)return '';
  const row=catalog[current];
  const choices=catalog.map((r,i)=>'<button type="button" data-tr-choose="'+i+'" aria-pressed="'+(i===current)+'" aria-controls="trCurrent">'+
    '<strong>'+r.name+'</strong><span>'+r.pulls+' пулов · '+fmt(r.forces)+' %</span></button>').join('');
  const hint=level==='advanced'?credentials[s.cls]:'Пул — это группа врагов, которую ты берёшь в бой за раз. На первом прохождении согласуй с лекарем, где разделить большие группы.';
  const html='<details class="tr-guide anchor localized-explicit" id="tankRoutesJump"'+(mode==='keys'?' open':'')+'>'+
    '<summary>'+mark+'<span><small>Midnight · 2-й сезон</small><strong>Маршруты М+</strong></span><span class="tr-count">'+catalog.length+' подземелий</span></summary>'+
    '<div class="tr-grid"><div class="tr-left"><div class="tr-choices" role="group" aria-label="Выбор подземелья">'+choices+'</div></div>'+
    '<div class="tr-current" id="trCurrent">'+window.AtlasRoutes.render(current)+replays(current)+'</div>'+
    '<div class="tr-review"><div class="tr-chart">'+timeline(row)+'</div><p class="tr-tip">'+hint+'</p></div></div>'+
    '<footer>Маршруты Tactyks для импорта в MDT и отдельные карты других авторов. <a href="https://worldofwarcraft.blizzard.com/en-us/news/24294369/" target="_blank" rel="noopener noreferrer">Список подземелий Blizzard ↗</a></footer>'+
   '</details>';
  queueMicrotask(()=>{const root=document.getElementById('tankRoutesJump');if(root)refresh(root,positions.get(row.slug)||0)});
  return html
 }
 document.addEventListener('click',event=>{
  if(event.target.closest('[data-jump="tankRoutesJump"]')){
   const root=document.getElementById('tankRoutesJump');if(root)root.open=true;
  }
 },true);
 document.addEventListener('click',event=>{
  const button=event.target.closest('button'),root=button?.closest('.tr-guide');
  if(!root)return;
  if(button.hasAttribute('data-tr-choose'))pick(root,Number(button.dataset.trChoose));
  if(button.hasAttribute('data-tr-step'))refresh(root,Number(root.querySelector('[data-tr-pull]').value)-1+Number(button.dataset.trStep))
 });
 document.addEventListener('input',event=>{
  const input=event.target;if(!input.matches('[data-tr-pull]'))return;
  refresh(input.closest('.tr-guide'),Number(input.value)-1)
 });
 window.TankRoutes=Object.freeze({render});
})();
