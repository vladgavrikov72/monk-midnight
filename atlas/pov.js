'use strict';
window.AtlasVideos=(()=>{
const roles=['Танк','Лекарь','Боец'];
function render(index,role){
 const list=window.AtlasPovs[index], key=index>=9;
 if(!list)return '';
 const active=({tank:0,heal:1,dps:2})[role]??-1;
 return `<section class="pov localized-explicit" aria-label="Записи прохождений">
 <div class="pov-head"><div><h3>${key?'Прохождения ключа':'Бой от лица игрока'}</h3>
 <p>${key?'Полные забеги по подземелью. Маршруты для импорта ниже.':'Две записи для каждой роли. Сравни позиции игроков и моменты применения способностей.'}</p></div>
 ${key?'<button type="button" class="pov-jump">К маршрутам ↓</button>':''}</div>
 <div class="pov-modes" role="group" aria-label="Роль в видео">${['Все роли',...roles].map((r,i)=>`<button type="button" data-pov="${i-1}" aria-pressed="${active===i-1}">${r}</button>`).join('')}</div>
 <div class="pov-gallery">${list.map(([id,by,num,level],j)=>{
 const s=window.SPECS[num], r=Math.floor(j/2),title=s?s.className+' · '+s.name:'Рейд от лица танка';
 return `<a target="_blank" rel="noopener noreferrer" data-povrole="${r}" href="https://www.youtube.com/watch?v=${id}" ${active!==-1&&active!==r?'hidden':''} aria-label="${esc(roles[r]+' · '+title+' · '+level+' · '+by+' · YouTube')}">
 <div class="pov-pic" style="--fallback:url(assets/spec-art/${s?s.cls+'-'+s.id:'warrior-protection'}.webp)"><img alt="" loading="lazy" src="https://i.ytimg.com/vi/${id}/mqdefault.jpg"><span aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M7 3v18l14-9z"/></svg></span><b>${esc(level)}</b></div>
 <div class="pov-info"><small>${roles[r]}</small><strong>${esc(title)}</strong><span>${esc(by)} · YouTube ↗</span></div></a>`}).join('')}</div></section>${key?window.AtlasRoutes.render(index-9):''}`
}
document.addEventListener('click',e=>{
 let target=e.target.closest('.pov-jump,[data-pov]');if(!target)return;
 let node=target.closest('.pov');
 if(target.matches('.pov-jump')){node.nextElementSibling?.scrollIntoView({block:'start'});return}
 node.querySelectorAll('[data-pov]').forEach(x=>x.setAttribute('aria-pressed',String(x===target)));
 node.querySelectorAll('[data-povrole]').forEach(x=>x.hidden=target.dataset.pov!=='-1'&&x.dataset.povrole!==target.dataset.pov)
});
document.addEventListener('error',e=>{if(e.target.matches?.('.pov-pic img'))e.target.hidden=true},true);
return{render}
})();
