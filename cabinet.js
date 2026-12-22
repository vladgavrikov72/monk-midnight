'use strict';
window.MonkCabinet=(()=>{
 const tabs=[
  ['overview','user-round','Обзор'],['armory','shield','Оружейная'],['growth','network','Развитие'],['gear','scroll-text','План вещей'],
  ['history','clock-3','История'],['vault','gem','Хранилище'],['budget','chart-no-axes-column','Аукцион'],['week','calendar-days','Неделя']
 ];
 const guestTabs=[['overview','user-round','Мой монах'],tabs[1],tabs[4]];
 const api={pending:location.hash==='#armory'?'armory':'',show,go,init,guest,attach,paint,tasks};
 function init(){
  const initial=api.pending||(location.hash==='#armory'?'armory':'overview');
  api.pending='';
  return initial
 }
 function guest(){
  const bar=$('#workTabs'),mine=$('#mine');
  if(bar&&mine.contains(bar))mine.before(bar);
  mine.hidden=false;
  mine.classList.remove('cabinet');
 }
 function attach(html){
  const bar=$('#workTabs'),mine=$('#mine');
  mine.hidden=false;
  mine.classList.add('cabinet');
  mine.innerHTML=html;
  $('.cabHead').after(bar);
  const avatar=$('.cabHead .armPortrait img');
  if(avatar){
   const fallback=()=>{avatar.onerror=null;avatar.src='assets/'+spec+'.jpg'};
   avatar.onerror=fallback;
   if(avatar.complete&&!avatar.naturalWidth)fallback()
  }
 }
 function paint(){
  const bar=$('#workTabs'),mine=$('#mine'),list=profile?tabs:guestTabs;
  if(!list.some(([key])=>key===toolPage))toolPage='overview';
  const simple=!profile?toolPage!=='history':tabs.slice(0,4).some(([key])=>key===toolPage);
  mine.hidden=!profile&&!simple;
  if(!profile){
   const head=$('#monkOnline h3'),intro=$('#monkOnline .netTitle p');
   if(head)head.textContent=toolPage==='armory'?'Оружейная':'Найди своего монаха';
   if(intro)intro.textContent=toolPage==='armory'?'Введи мир и ник или загрузи профиль из игры. Откроем персонажа и его экипировку.':'Введи мир и ник. Получишь рекомендации по билду, экипировке и целям на неделю.';
  }
  bar.classList.toggle('cabTabs',!!profile);
  bar.innerHTML=list.map(([key,icon,label])=>{
   const panel=profile&&tabs.slice(0,4).some(([k])=>k===key)?'cab-'+key:!profile&&key!=='history'?'mine':'personalTools';
   return '<button type="button" aria-controls="'+panel+'" data-tool="'+key+'" aria-pressed="'+(toolPage===key)+'">'+ic(icon)+label+'</button>'
  }).join('');
  bar.onclick=e=>{
   const b=e.target.closest('button[data-tool]');if(!b||toolPage===b.dataset.tool)return;
   go(b.dataset.tool)
  };
  if(toolPage!=='armory')MonkArmory.close();
  for(const node of $$('#mine [data-cab-page]'))node.hidden=node.dataset.cabPage!==toolPage;
  const exports=$('#mine .cabExport');
  if(exports)exports.hidden=!simple;
  return simple
 }
 function show(key){
  if(!tabs.some(([k])=>key===k))return;
  if(typeof profile==='undefined'||!profile){
   api.pending=key==='armory'?'armory':'';
   key=guestTabs.some(([k])=>k===key)?key:'overview'
  }else api.pending='';
  if(toolPage!==key){toolPage=key;studio()}
 }
 function go(key,scroll=false){
  show(key);
  const hash=toolPage==='armory'?'#armory':'#character';
  if(location.hash!==hash)try{history.replaceState(history.state,'',hash)}catch{}
  const tab=$('#workTabs [aria-pressed=true]');
  tab?.focus({preventScroll:true});
  if(scroll)$('#workTabs').scrollIntoView({block:'start'})
 }
 function tasks(info){
  const task=(icon,title,sub,route)=>'<button type="button" data-cab-go="'+route+'"><span>'+ic(icon)+'</span><span><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span>'+ic('chevron-right')+'</button>';
  return '<div class="cabTasks"><h3>Мои задачи</h3>'+
   task('crown','Комплект · '+info.parts+' из 5',info.parts>=4?'Сохранить бонус четырёх частей':'Проверить недостающие части','growth:tier')+
   task('shield','Совпадения · '+info.matched+' из '+info.count,'Сравнить предметы с целевым набором','gear:all')+
   task('chevrons-up','Улучшения',info.estimate,'gear:improve')+
   task('sparkles','Чары',info.needs==='Нет данных'?'Проверить неизвестные слоты':Number(info.needs)?'Без чар · '+info.needs:'Проверить камни и расходники','gear:shop')+
   '</div>'
 }
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href="#character"],a[href="#armory"]');
  if(link&&link.hash===location.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   show(link.hash==='#armory'?'armory':'overview');$('#character').scrollIntoView({block:'start'})
  }
  const action=e.target.closest('[data-cab-go]');if(!action||!profile)return;
  const [key,detail]=action.dataset.cabGo.split(':');
  if(key==='gear'&&detail){personalPage=detail;renderPersonal()}
  go(key,true);
  if(key==='growth'&&detail)$('#growthHost [data-gm-step="'+detail+'"]')?.click();
  if(key==='overview'&&detail==='build'){
   const diff=$('.chosenBuild .diff details');if(diff)diff.open=true;
   $('#intent')?.focus({preventScroll:true})
  }
 });
 return api;
})();
