'use strict';
const MonkRotation=(()=>{
 const selected={raid:0,mythic:0};
 function render(){
  const data=MonkPriorities[spec],items=data[mode],b=current(),host=$('#steps');
  const known=new Set(Object.values(trees.builds[b.id].selected).map(x=>x.spellId));
  const index=selected[mode],row=items[index];
  const applicable=x=>(!x.only||x.only.includes(b.id))&&(known.has(x.id)||x.base)&&
   !(mw&&((x.id===116670&&known.has(399491))||(x.id===107428&&known.has(467307))));
  const steps=row.steps.filter(applicable),kind=mode==='raid'?'Рейд':'М+';
  const fallback=b.changedAt?'<p class="warning">Код талантов обновился. Показаны доступные действия из разбора 12.1.7. Проверь новые сочетания в источниках.</p>':'';
  const rule=mw?'Если союзник под угрозой, сразу перейди к спасению цели.':tank?'Оставляй защиту к ближайшему опасному удару.':'Следи за запасом ци и не повторяй одну атаку дважды подряд.';
  const scenarios=items.map((s,i)=>'<button type="button" class="rtSelect" data-situation="'+i+'" aria-pressed="'+(i===index)+'" aria-controls="rtPlan"><span>'+String(i+1).padStart(2,'0')+'</span><b>'+esc(s.name)+'</b>'+ic('chevron-right')+'</button>').join('');
  const head='<div class="rtTitle"><div><div class="overline">'+kind+' · '+esc(b.hero)+'</div><p class="sub">'+esc(b.title)+'</p></div><label>Билд<select id="rtBuild">'+builds.filter(x=>modeOf(x)===mode).map(x=>'<option value="'+esc(x.id)+'"'+(x===b?' selected':'')+'>'+esc(x.title)+'</option>').join('')+'</select></label></div>';
  const list=steps.map((x,i)=>'<li data-step="'+x.id+'"><span class="rtNum">'+(i+1)+'</span>'+spellButton(x.id)+'<div>'+spellLink(x.id)+'<p>'+esc(x.text)+'</p></div></li>').join('');
  const strip='<div class="dojoLaunch"><button id="dojoOpen" aria-haspopup="dialog"><span class="djEmblem">'+ic('swords')+'</span><span><b>Тренажёр ротации</b><small>Потренируйся на иконках или клавишах</small></span><span class="djPreview" aria-hidden="true">'+steps.slice(0,3).map(x=>pic(spells[x.id])).join('')+'</span>'+ic('chevron-right')+'</button><button type="button" class="djProcOpen" aria-haspopup="dialog">'+ic('zap')+'<span>Разобрать проки</span></button></div>';
  host.innerHTML=head+strip+'<div class="rtLayout"><div class="rtOptions"><div role="group" aria-label="Ситуации в бою">'+scenarios+'</div><p>'+ic('info')+'<span>Действия перечислены по приоритету. Если условие не выполняется, переходи к следующему. '+rule+'</span></p></div>'+
   '<div class="rtPlan panel" id="rtPlan" aria-live="polite"><div class="rtStory"><span class="overline">'+esc(kind)+' · 12.1.7</span><h3>'+esc(row.name)+'</h3><p>'+esc(row.lead)+'</p></div>'+fallback+
   (list?'<ol>'+list+'</ol>':'<p class="warning">Для этого дерева нужна новая сверка. Проверь гайд ниже.</p>')+
   '<div class="line"><button class="link" data-action="copybuild">'+ic('copy')+' Копировать билд</button><a class="link" href="#talents">Показать таланты '+ic('chevron-right')+'</a></div></div></div>'+
   '<details class="rtGuides"><summary>Источники и дата проверки · 22.12.2026</summary><div class="credit">'+data.sources.map(x=>link(x.url,x.name)).join('')+'</div></details>';
  host.querySelector('#rtBuild').onchange=e=>{
   keepPosition(e.target,()=>goBuild(e.target.value));
   if(location.hash.startsWith('#build-'))history.replaceState(null,'','#rotation');
   $('#rtBuild').focus({preventScroll:true})
  };
  host.querySelectorAll('[data-situation]').forEach(button=>button.onclick=()=>{
   const before=button.getBoundingClientRect().top;
   selected[mode]=+button.dataset.situation;render();
   const next=host.querySelector('[aria-pressed=true]');
   next.focus({preventScroll:true});
   const delta=next.getBoundingClientRect().top-before;
   if(delta)window.scrollBy({top:delta,behavior:'instant'})
  })
 }
 return {render,index:()=>selected[mode],choose:i=>{selected[mode]=i;render()}}
})();
