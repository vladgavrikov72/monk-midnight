'use strict';
window.Expansion=(()=>{
 const {tracks,sources}=window.AtlasStart, captions=['Новый игрок','Возвращение','Перед ключами','Перед рейдом','Подготовка к S3','Сезон 3 · PTR'];
 const titles=['Первые шаги в Азероте','Вернуться в игру','Перед первым ключом','Подготовка к рейду','До конца сезона','Третий сезон'];
 const art=['hunter-marksmanship','paladin-holy','rogue-outlaw','warrior-protection','druid-balance','evoker-augmentation'];
 const mem=new Map(), get=t=>{if(!mem.has(t.id)){let ids;try{ids=JSON.parse(localStorage.getItem('atlas-midnight-steps-'+t.id))}catch{}mem.set(t.id,new Set(Array.isArray(ids)?ids:[]))}return mem.get(t.id)};
 const groups=t=>t.groups.flatMap(g=>g.items),count=(t,items=groups(t))=>items.filter(x=>get(t).has(x.id)).length;
 const link=(url,txt)=>`<a href="${esc(url)}" ${url.startsWith('#')?'':'target="_blank" rel="noopener noreferrer"'}>${esc(txt)} ${url.startsWith('#')?'→':'↗'}</a>`;
 function render(id){
 const t=tracks.find(t=>t.id===id)||tracks[0], k=tracks.indexOf(t);
 return `<section class="quest localized-explicit" data-route="${t.id}">
 <div class="qtop" style="--qimage:url('assets/spec-art/${art[k]}.webp')"><div class="wrap"><div class="eyebrow">Midnight · Старт дополнения</div><h1>${titles[k]}</h1><p>${esc(t.lead)}</p><a class="ac-entry" href="#create">Выбрать класс и расу →</a></div></div>
 <div class="wrap"><nav class="qnav" aria-label="Маршруты">${tracks.map((a,i)=>`<a href="#start/${a.id}" ${a===t?'aria-current="page"':''}><span>${captions[i]}</span><small data-routecount="${a.id}">${count(a)} / ${groups(a).length}</small></a>`).join('')}</nav>
 <div class="qgrid"><aside><div class="qsticky">
 <div class="qsummary"><div class="section-tag">Твой прогресс</div><strong id="stepcount" aria-live="polite"></strong><progress max="${groups(t).length}"></progress>
 <button type="button" class="btn primary" data-next>К следующему шагу ↓</button><label class="qhide"><input type="checkbox">Скрыть выполненное</label><button class="qreset" type="button">Сбросить этот маршрут</button><small class="qstorage">Отметки сохраняются в этом браузере.</small></div>
 <div class="qrefs"><h3>Материалы Лариаса</h3>${link(sources.laria.url,'Гайд по экипировке')}${link(sources.check.url,'Чек-лист по неделям')}${link('#armory','Проверить персонажа')}</div></div></aside>
 <div class="qsteps">${k>3?'<section class="season-watch"><div class="section-tag">Лариас · сезон 3</div><div role="status">Проверяем публикации…</div><button type="button" data-recheck>Проверить сейчас</button></section>':''}
 ${t.groups.map((g,i)=>`<details open class="qgroup"><summary><span>${String(i+1).padStart(2,'0')}</span><h2>${esc(g.title)}</h2><small></small></summary>
 ${g.items.map(x=>`<article class="qitem"><input type="checkbox" id="step-${x.id}" value="${x.id}" ${get(t).has(x.id)?'checked':''}><div><label for="step-${x.id}">${esc(x.title)}</label><p>${esc(x.text)}</p><div class="qfoot">${x.href?link(x.href,x.link||'Открыть'):''}${link(sources[x.source].url,sources[x.source].name)}</div></div></article>`).join('')}</details>`).join('')}
 <p data-end hidden>Все шаги выполнены. Сними отметку «Скрыть выполненное», чтобы повторить материал.</p>
 <a class="btn secondary" href="#start/${tracks[(k+1)%tracks.length].id}">${captions[(k+1)%tracks.length]} →</a></div></div></div></section>`
 }
 function mount(){
 const el=document.querySelector('.quest'),t=tracks.find(x=>x.id===el.dataset.route),set=get(t),items=groups(t),$=x=>el.querySelector(x),all=x=>Array.from(el.querySelectorAll(x));
 const save=()=>{try{localStorage.setItem('atlas-midnight-steps-'+t.id,JSON.stringify([...set]))}catch{$('.qstorage').textContent='Хранилище недоступно. Отметки сохранятся до перезагрузки.'}};
 const update=()=>{
 let n=count(t),hide=$('.qhide input').checked;
 $('#stepcount').textContent=`${n} из ${items.length} шагов`;$('progress').value=n;
 $(`[data-routecount="${t.id}"]`).textContent=n+' / '+items.length;
 $('[data-next]').disabled=n===items.length;$('[data-next]').textContent=n===items.length?'Маршрут пройден ✓':'К следующему шагу ↓';
 $('.qreset').disabled=!n;$('[data-end]').hidden=!(hide&&n===items.length);
 all('.qgroup').forEach((el,i)=>{const a=t.groups[i].items,k=count(t,a);el.querySelector('summary small').textContent=k+' / '+a.length;el.hidden=hide&&k===a.length});
 all('.qitem').forEach(x=>{x.hidden=hide&&x.querySelector('input').checked});
 };
 el.addEventListener('change',ev=>{let b=ev.target;if(b.matches('.qitem input')){if(b.checked)set.add(b.value);else set.delete(b.value);save()}update()});
 $('[data-next]').onclick=()=>{let b=$('.qitem input:not(:checked)');if(!b)return;b.closest('details').open=true;b.focus({preventScroll:true});b.closest('article').scrollIntoView({block:'center'})};
 $('.qreset').onclick=()=>{if(!confirm('Снять отметки только в этом маршруте?'))return;set.clear();all('.qitem input').forEach(x=>x.checked=false);save();update()};
 update();
 if($('[data-recheck]')){
 const check=async force=>{const btn=$('[data-recheck]'),panel=$('.season-watch [role=status]');btn.disabled=true;btn.textContent='Проверяем…';
 try{const r=await window.LariasWatch.check(force),date=new Date(r.checkedAt).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'});
 panel.innerHTML=(r.status==='found'?`Опубликовано обновление. ${r.weeks.length?'Недели '+r.weeks.join(', ')+'. ':''}${link(r.url,'Открыть у Лариаса')}`:r.status==='waiting'?(r.partial?'Часть источников недоступна. В остальных нет недель сезона 3.':'Недельный план сезона 3 пока не опубликован. Используй предварительные шаги по материалам Blizzard.'):'Не удалось проверить публикации. '+link(sources.laria.url,'Открыть гайд'))+`<small>${esc(date)} МСК · Проверка при открытии раз в сутки</small>`
 }catch{panel.textContent='Источник временно недоступен. Повтори проверку позже.'}finally{btn.disabled=false;btn.textContent='Проверить сейчас'}};
 $('[data-recheck]').onclick=()=>check(true);check(false)
 }
 }
 return{render,mount}
})();
