'use strict';
let toolPage='overview', baseReport='';
function downloadMonk(name,data,type){
 const url=URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function studio(){
 const bar=$('#workTabs'),mine=$('#mine'),host=$('#personalTools'),foot=$('#toolFoot');
 const tabs=profile?[['overview','user-round','Персонаж'],['history','clock-3','История'],['vault','gem','Хранилище'],['budget','chart-no-axes-column','Аукцион'],['week','calendar-days','Неделя']]:[['overview','user-round','Найти монаха'],['lookup','search','Локальные профили'],['history','clock-3','История']];
 if(!tabs.some(t=>t[0]===toolPage))toolPage='overview';
 bar.innerHTML=tabs.map(([key,icon,label])=>'<button type="button" data-tool="'+key+'" aria-pressed="'+(toolPage===key)+'">'+ic(icon)+label+'</button>').join('');
 bar.onclick=e=>{
  const b=e.target.closest('button[data-tool]');if(!b||toolPage===b.dataset.tool)return;
  toolPage=b.dataset.tool;renderPersonal();
  bar.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 };
 const simple=toolPage==='overview';
 mine.hidden=!simple;host.hidden=simple;host.replaceChildren();
 foot.hidden=simple||!profile;foot.replaceChildren();
 let ctx=null;
 if(profile){
  const source=sourcing==='best'?mode:sourcing;
  ctx={p:profile,mode,source,example,gear,decoded,data:matchGear(profile,gear[source]),build:selectRecommended().best,details(){
   report=[baseReport,liveRecord?(liveRecord.source==='rio'?'Raider.IO':'Blizzard')+' · '+(liveRecord.updatedAt?'Экипировка от '+new Date(liveRecord.updatedAt).toLocaleString('ru-RU'):'Дата экипировки неизвестна'):'',MonkWeek.summary(ctx),MonkVault.summary(ctx),MonkBudget.summary(ctx),
    'Срез гайда от 22.12.2026 · '+(example?'Пример. ':'')+'Сравнение по ID и очкам талантов. Неизвестные слоты и лимиты требуют проверки. Время и цены задаются вручную. '+(tank?'Учитывай защиту и выживаемость. ':'')+'Симуляция боя не выполнялась.'].filter(Boolean).join('\n\n');
   if(!simple){
    const bad=!!host.querySelector('.market [aria-invalid=true]');
    foot.innerHTML=(liveRecord?'<span class="small">Онлайн-профиль · без сохранения</span>':example?'<span class="small">Пример · без сохранения</span>':Journal.saved()?'<span class="ok">В истории</span>':planBtn('save','Сохранить в историю','check','primary'))+planBtn('copy','Скопировать план','clipboard')+planBtn('download','Скачать план','scroll-text');
    foot.querySelectorAll('button').forEach(t=>t.disabled=bad)
   }
  }};
  ctx.details()
 }
 if(simple)return;
 const draw={history:Journal.history,lookup:Journal.lookup,week:MonkWeek.render,vault:MonkVault.render,budget:MonkBudget.render};
 draw[toolPage](host,ctx)
}
