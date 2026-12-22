'use strict';
const MonkArmory=(()=>{
 const left=['head','neck','shoulder','back','chest','wrist','hands'];
 const right=['waist','legs','feet','finger1','finger2','trinket1','trinket2'];
 const hands=['main_hand','off_hand'];
 const races={'Night Elf':'Ночной эльф','Blood Elf':'Эльф крови','Void Elf':'Эльф Бездны','Dwarf':'Дворф',Human:'Человек',Troll:'Тролль',Orc:'Орк',Pandaren:'Пандарен',Tauren:'Таурен','Dark Iron Dwarf':'Дворф Черного Железа',Gnome:'Гном',Undead:'Нежить',Vulpera:'Вульпера',Draenei:'Дреней',Goblin:'Гоблин',Nightborne:'Ночнорожденный','Zandalari Troll':'Зандалар',Worgen:'Ворген',Earthen:'Земельник','Highmountain Tauren':'Таурен Крутогорья',Mechagnome:'Механогном','Kul Tiran':'Култирасец','Lightforged Draenei':'Озарённый дреней',"Mag'har Orc":'Маг’хар'};
 const grade=['Низкое','Обычное','Необычное','Редкое','Эпическое','Легендарное','Артефакт','Наследуемое','Особое'];
 let close=()=>{},clean=()=>{};
 function html(info,actions){
  clean();
  const p=profile,net=liveRecord;
  const demo=example?[...players,raidExample].find(t=>t.name===p.name&&(t.realmRu===p.realm||t.realm===p.realm)):null;
  const eq=Object.fromEntries(p.items.map(x=>[x.slot,x]));
  const ilvl=net?.ilvl||demo?.ilvl;
  const portraitUrl=net?.avatar||(demo?.portrait?'assets/portraits/'+spec+'-'+demo.portrait:'assets/'+spec+'.jpg');
  const line=[p.level?p.level+' ур.':'',demo?.raceRu||races[net?.race]||net?.race,roleLabel].filter(Boolean).join(' · ');
  function cell(slot){
   const cur=eq[slot],extra=net?.images?.[slot],known=itemIndex.get(cur?.id),rank=extra?.quality;
   const name=cur?lookupName(cur):slot==='off_hand'?'Не указано':'Нет данных';
   const asset=known?.icon?'assets/icons/'+known.icon+'.jpg':extra?.icon?'https://wow.zamimg.com/images/wow/icons/large/'+extra.icon+'.jpg':'';
   const lev=cur?.ilvl||'';
   const title=slLabel(slot)+' · '+name+(lev?' · '+lev:'');
   const marker=cur&&gear.tier.pieces.some(x=>x.id===cur.id)?'<i aria-label="Часть комплекта"></i>':'';
   const icon='<span class="armIcon">'+ic(hands.includes(slot)?'swords':'shield')+(asset?'<img referrerpolicy="no-referrer" alt="" width="50" height="50" src="'+esc(asset)+'">':'')+marker+(lev?'<b>'+esc(lev)+'</b>':'')+'</span>';
   return '<button class="armSlot" data-piece="'+slot+'" data-quality="'+(rank??(cur?'known':'empty'))+'" aria-label="'+esc(title)+'" aria-expanded="false" aria-controls="armTip">'+icon+
     '<span class="armLabels"><small>'+slLabel(slot)+'</small><strong>'+esc(name)+'</strong></span></button>'
  }
  const who=[p.realm,p.region?.toUpperCase(),net?'':example?'Рейтинг':'Импорт'].filter(Boolean).join(' · ');
  const head='<div class="cabHead"><div class="armTop userline"><div class="cabName"><div class="armPortrait"><img src="'+esc(portraitUrl)+'" alt="" referrerpolicy="no-referrer" width="72" height="72"></div><div>'+
    '<div class="overline">'+esc(roleLabel)+' · '+(mode==='raid'?'Рейд':'М+')+'</div><h3>'+esc(p.name||'Монах')+(example?' <small>Пример</small>':'')+'</h3><span>'+esc(who)+'</span></div></div>'+
    '<div class="cabLevel"><b>'+esc(ilvl||info.median||'—')+'</b><small>'+(ilvl?'Уровень вещей':'Медиана уровня')+'</small></div>'+
    '<div class="line armCommands">'+actions+'</div></div>'+OnlineMonk.proof()+'</div>';
  const body='<div class="armory">'+
   '<div class="armStage"><div class="armCol">'+left.map(cell).join('')+'</div>'+
   '<div class="armScene" data-size="'+(['Dwarf','Gnome','Dark Iron Dwarf','Goblin','Vulpera','Mechagnome','Earthen'].includes(net?.race)?'short':'full')+'"><div class="armHeading">'+esc(line)+'</div><div class="armFigure"><div class="armArt"></div>'+
    (net?.render?'<img class="armRender" src="'+esc(net.render)+'" alt="Облик персонажа '+esc(p.name)+'" referrerpolicy="no-referrer" fetchpriority="high">':'')+
    '<span class="armCaption">Иллюстрация специализации</span></div>'+
   '<div class="armNumbers"><span><b>'+esc(ilvl||info.median||'—')+'</b>'+(ilvl?'Уровень вещей':'Медиана ур.')+'</span><i></i><span><b>'+info.parts+'<em> / 5</em></b>Комплект</span></div></div>'+
   '<div class="armCol armRight">'+right.map(cell).join('')+'</div><div class="armHands">'+hands.map(cell).join('')+'</div></div>'+
   '<div class="armBar"><span>'+ic('mouse-pointer-2')+'<span>Выбери предмет для сравнения с целью.</span></span><button type="button" class="link" data-arm-path>'+ic('network')+'Карта развития</button></div>'+
   '<div class="armTip" role="dialog" aria-label="Сведения о предмете" id="armTip" hidden></div></div>';
  return {head,body}
 }
 function detailCard(slot){
  const set=sourcing==='best'?mode:sourcing;
  const {eq,rows}=matchGear(profile,gear[set]),cur=eq[slot],r=rows.find(x=>x.cur?.slot===slot)||rows.find(x=>x.slot===slot&&!x.cur);
  const desired=r?.tierAction?r.targetTier:r?.g;
  const extra=liveRecord?.images?.[slot],known=itemIndex.get(cur?.id);
  const gems=cur?.gems;
  const itemLink=(id,title)=>link('https://www.wowhead.com/ru/item='+id,title,false);
  const attr=(name,value)=>'<div class="armLine"><span>'+name+'</span><span>'+value+'</span></div>';
  const gemsText=!Array.isArray(gems)?'Нет данных':gems.length?gems.map(g=>itemLink(g,itemIndex.get(g)?.name||'№'+g)).join(' · '):'Без вставок';
  const enchantText=cur?.enchant===0?'Без чар':cur?.enchant&&extra?.scroll?itemLink(extra.scroll,itemIndex.get(extra.scroll)?.name||extra.scrollName||'№'+extra.scroll):cur?.enchant?'№'+cur.enchant:'Нет данных';
  const where=r?.tierAction?'Рейд или катализатор':desired&&sourceLabel(desired);
  const setItem=gear.tier.pieces.find(x=>x.id===cur?.id);
  const showStats=Array.isArray(known?.stats)&&known.stats.length;
  return '<div class="armTipHeader"><span>'+esc(slLabel(slot))+'</span><button class="iconbtn" data-arm-close aria-label="Закрыть подсказку">'+ic('x')+'</button></div>'+
   (cur?'<h4>'+itemLink(cur.id,lookupName(cur))+'</h4><div class="armIL">'+esc(cur.ilvl?'Уровень предмета '+cur.ilvl:'Уровень неизвестен')+(grade[extra?.quality]?' · '+grade[extra.quality]:'')+'</div>'+
    (setItem?'<p class="armSet">Комплект короля обезьян</p>':'')+
    (showStats?'<p>'+esc(known.stats.join(' · '))+'</p>':'')+
    (cur.upgrade!=null&&cur.maxUpgrade?attr('Улучшение',cur.upgrade+' из '+cur.maxUpgrade):'')+
    attr('Чары',enchantText)+attr('Камни',gemsText):'<h4>Нет данных о предмете</h4><p>'+(slot==='off_hand'?'У двуручного оружия вторая рука не заполняется.':'Для уточнения импортируй текст /simc.')+'</p>')+
    '<div class="armCompare">'+(r?.match&&!r?.tierAction?'<b>Совпадает с целью по ID</b>':desired?'<small>'+(r.protectedSet?'При замене сохрани 4 части':'Цель · '+(mode==='raid'?'рейд':'М+'))+'</small><b>'+itemLink(desired.id,desired.name)+'</b><span>'+esc(where)+'</span>':'<b>Проверь сочетание оружия</b>')+'</div>'+
    (cur?'<div class="armRefs">'+link('https://www.wowhead.com/ru/item='+cur.id,'Wowhead')+'<button class="link" data-arm-aim="'+slot+'">На карте '+ic('chevron-right')+'</button></div>':'')
 }
 function bind(){
  const root=$('#mine .armory'),tip=$('#armTip');if(!root)return;
  let active=null,pinned=false,leaveTimer;
  const onError=img=>{
   if(img.classList.contains('armRender'))img.closest('.armScene').classList.remove('hasRender');
   if(img.closest('.armPortrait')&&!img.dataset.failed){img.dataset.failed='1';img.src='assets/'+spec+'.jpg';return}
   img.hidden=true
  };
  root.querySelectorAll('img').forEach(img=>{
   const loaded=()=>{if(img.classList.contains('armRender'))img.closest('.armScene').classList.add('hasRender')};
   img.onerror=()=>onError(img);img.onload=loaded;
   if(img.complete){if(img.naturalWidth)loaded();else onError(img)}
  });
  const position=()=>{
   if(!active)return;
   const a=active.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight;
   const nav=$('.nav').offsetHeight,top=Math.max(nav+6,Math.min(innerHeight-height-8,a.top+a.height/2-height*.45));
   const x=a.x+a.width/2>innerWidth/2?a.left-width-12:a.right+12;
   tip.style.left=Math.max(8,Math.min(x,innerWidth-width-8))+'px';tip.style.top=top+'px';
  };
  close=()=>{
   clearTimeout(leaveTimer);active?.setAttribute('aria-expanded','false');active=null;pinned=false;
   tip.hidden=true;tip.replaceChildren()
  };
  const display=(b,lock)=>{
   clearTimeout(leaveTimer);
   if(active===b){if(lock)pinned=true;position();return}
   close();active=b;pinned=lock;
   b.setAttribute('aria-expanded','true');tip.innerHTML=detailCard(b.dataset.piece);
   tip.dataset.quality=b.dataset.quality;tip.hidden=false;tip.scrollTop=0;position()
  };
  const later=()=>{clearTimeout(leaveTimer);if(!pinned)leaveTimer=setTimeout(close,180)};
  root.querySelectorAll('[data-piece]').forEach(b=>{
   b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!pinned&&innerWidth>620)display(b,false)};
   b.onpointerleave=later;
   b.onfocus=()=>{if(b.matches(':focus-visible'))display(b,false)};
   b.onblur=e=>{if(!tip.contains(e.relatedTarget))later()};
   b.onclick=e=>{
    if(active===b&&pinned){close();return}
    display(b,true);if(e.detail===0)tip.querySelector('[data-arm-close]').focus({preventScroll:true})
   }
  });
  tip.onpointerenter=()=>clearTimeout(leaveTimer);tip.onpointerleave=later;
  tip.onfocusout=e=>{if(e.relatedTarget&&!tip.contains(e.relatedTarget)&&!active?.contains(e.relatedTarget))close()};
  const dismiss=()=>{const el=active;el?.focus({preventScroll:true});close()};
  root.onclick=e=>{
   if(e.target.closest('[data-arm-close]'))dismiss();
   const aim=e.target.closest('[data-arm-aim]'),path=e.target.closest('[data-arm-path]');
   if(aim||path){close();MonkCabinet.go('growth');if(!aim||!MonkGrowth.selectSlot(aim.dataset.armAim))$('#growthHost').scrollIntoView({block:'start'})}
  };
  const outside=e=>{if(!tip.contains(e.target)&&!e.target.closest('[data-piece]'))close()};
  const escape=e=>{if(active&&e.key==='Escape')dismiss()};
  const scroll=()=>{if(!active)return;const r=active.getBoundingClientRect();if(r.bottom<$('.nav').offsetHeight||r.top>innerHeight)close();else position()};
  const abort=new AbortController(),signal=abort.signal;
  document.addEventListener('pointerdown',outside,{signal});document.addEventListener('keydown',escape,{signal});
  window.addEventListener('resize',position,{signal});window.addEventListener('scroll',scroll,{passive:true,signal});
  clean=()=>{close();abort.abort()}
 }
 return {html,bind,close:()=>close(),clean:()=>clean()}
})();
