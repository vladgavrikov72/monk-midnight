'use strict';
(()=>{
 const root=document.documentElement;
 const buttons={font:[['auto','По спеку'],['mist','Туман'],['brew','Хмель'],['wind','Ветер'],['book','Лора'],['sans','Манроп']],accent:[['auto','По спеку'],['jade','Нефрит'],['gold','Янтарь'],['sky','Лёд'],['rose','Коралл'],['violet','Аметист']],density:[['normal','Обычная'],['compact','Компактная']],frame:[['seal','Медальоны'],['square','Печати']]};
 const defaults={font:'auto',accent:'auto',density:'normal',frame:'seal'};
 const key='monk.nav2.'+spec;
 let config={...defaults};
 function apply(values){
  for(const name in buttons){
   const v=buttons[name].some(([k])=>k===values?.[name])?values[name]:defaults[name];
   root.dataset['menu'+name]=v;
   config[name]=v
  }
  $$('.ornStyles button[data-part]').forEach(x=>x.setAttribute('aria-pressed',String(config[x.dataset.part]===x.dataset.pick)));
  navUpdate()
 }
 try{apply(JSON.parse(localStorage.getItem(key)))}catch{apply(config)}
 const field=(part,label)=>'<fieldset><legend>'+label+'</legend><div class="ornChoices">'+buttons[part].map(([value,name])=>'<button type="button" data-part="'+part+'" data-pick="'+value+'" aria-pressed="'+(config[part]===value)+'">'+name+'</button>').join('')+'</div></fieldset>';
 let backup;
 function customize(){
  backup={...config};
  openDialog('Стиль панели','<p class="small">'+guideTitles[spec]+' · настройки для этой специализации</p><div class="ornStyles">'+field('font','Шрифт меню')+field('accent','Цвет выделения')+field('frame','Значки специализаций')+field('density','Высота панели')+'<div class="line"><button class="btn primary" data-orn="save">Сохранить</button><button class="btn secondary" data-orn="reset">Сбросить</button></div></div>','ornDialog')
 }
 $('#customNav').addEventListener('click',customize);
 dialog.addEventListener('close',()=>{if(backup){apply(backup);backup=null}});
 dialog.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.dataset.part)apply({...config,[b.dataset.part]:b.dataset.pick});
  if(b?.dataset.orn==='reset')apply(defaults);
  if(b?.dataset.orn==='save'){
   backup=null;dialog.close();
   try{localStorage.setItem(key,JSON.stringify(config));notify('Стиль панели сохранён')}catch{notify('Настройки действуют до перезагрузки')}
  }
 });
 const char=$('.enterChar');
 const position=()=>{
  const r=$('#character').getBoundingClientRect();
  if(r.top<=135&&r.bottom>135)char.setAttribute('aria-current','location');else char.removeAttribute('aria-current')
 };
 let timed=false;
 window.addEventListener('scroll',()=>{if(!timed){timed=true;requestAnimationFrame(()=>{timed=false;position()})}},{passive:true});
 position();
 // Native links retain ordinary mouse and keyboard navigation. Provide menu shortcuts too.
 $('.nav').addEventListener('keydown',e=>{
  const a=e.target.closest('a,button');
  if(!a)return;
  const pop=a.closest('.popup');
  if(!pop)return;
  const b=pop.querySelector('.opener'),box=pop.querySelector('.popover');
  if(e.key==='Escape'){b.focus();closePop();return}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  e.preventDefault();if(box.hidden)b.click();
  const links=[...box.querySelectorAll('a')],i=links.indexOf(a);
  links[e.key==='Home'?0:e.key==='End'?links.length-1:e.key==='ArrowDown'?(i+1)%links.length:i<=0?links.length-1:i-1]?.focus()
 });
 document.addEventListener('focusin',e=>{if(!e.target.closest('.nav .popup')?.querySelector('.opener[aria-expanded=true]'))closePop()});
})();

