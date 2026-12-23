window.AtlasNews=(()=>{
 'use strict';
 const editions={any:'Все версии',retail:'Актуальная игра',classic:'Classic',forever:'WoW Forever',all:'Все версии'};
 const day=iso=>new Date(iso).toLocaleDateString('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'Europe/Moscow'});
 const stamp=iso=>new Date(iso).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' мск';
 const norm=s=>s.toLowerCase().replaceAll('ё','е').trim();
 const feed='assets/news.json',mirror='https://vladgavrikov72.github.io/monk-midnight/atlas/'+feed;
 const get=async url=>{
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
   try{
    const r=await fetch(url,{cache:'no-cache',signal:ctrl.signal,credentials:'omit'});
    if(!r.ok)throw Error();
    const d=await r.json();
    if(d.schema!==1||!d.items?.length||!Number.isFinite(Date.parse(d.checkedAt)))throw Error();
    d.items=d.items.filter(i=>/^blizzard-\d+$/.test(i.id)&&/^https:\/\/worldofwarcraft\.blizzard\.com\/[a-z-]+\/news\/\d+/i.test(i.url)&&Array.isArray(i.tags)&&typeof i.title==='string'&&typeof i.summary==='string'&&Number.isFinite(Date.parse(i.date)));
    if(!d.items.length)throw Error();
    return d;
   }finally{clearTimeout(timer)}
 };
 function render(){
  return `<section class="nf-news localized-explicit">
   <div class="nf-sky"><div class="wrap"><div class="jr-overline">Хроники Азерота</div><h1>Новости WoW</h1>
   <p>Обновления, события и исправления от Blizzard. <br>Коротко о главном на русском языке.</p></div></div>
   <div class="wrap nf-board"><div id="nf-tools" hidden>
    <div class="nf-pills" role="group" aria-label="Версия игры">${['any','retail','classic','forever'].map((k,i)=>`<button type="button" aria-pressed="${i===0}" data-nf-ver="${k}">${editions[k]}</button>`).join('')}</div>
    <div class="nf-params"><label>Поиск по ленте<input type="search" id="nf-find" placeholder="Например, рейды" maxlength="128"></label>
     <label>Тема<select id="nf-tag"></select></label></div>
    <div class="nf-stats"><span id="nf-count" role="status"></span> <button type="button" id="nf-reset" hidden>Сбросить фильтры</button></div>
    <p id="nf-time"></p></div>
    <div id="nf-list"><p role="status">Загружаем новости…</p></div></div></section>`
 }
 async function mount(id){
  const root=document.querySelector('.nf-news'),q=s=>root.querySelector(s),list=q('#nf-list'),input=q('#nf-find'),tag=q('#nf-tag'),reset=q('#nf-reset');
  let version='any',data,selected=id||'',stale=false;
  function paint(){
   const term=norm(input.value),entries=data.items.filter(i=>(version==='any'||i.edition==='all'||version===i.edition)&&(!tag.value||i.tags.includes(tag.value))&&(!term||norm([i.title,i.summary,i.sourceTitle,...i.tags].join(' ')).includes(term)));
   const chosen=entries.find(i=>i.id===selected);
   if(chosen)entries.unshift(...entries.splice(entries.indexOf(chosen),1));
   q('#nf-count').textContent='Публикаций · '+entries.length;
   reset.hidden=!term&&!tag.value&&version==='any';
   q('#nf-time').textContent='Проверяем раз в сутки. Последнее обновление ленты — '+stamp(data.lastOkAt||data.checkedAt)+'.'+(stale||data.status==='cached'?' Показана сохранённая копия.':data.status==='partial'?' Часть источников недоступна.':'');
   list.innerHTML=entries.map(i=>`<article class="nf-card${i===chosen?' nf-chosen':''}">
    <header><time datetime="${esc(i.date)}">${day(i.date)}</time><span>${esc(editions[i.edition]||editions.all)}</span></header>
    <div class="nf-body"><div class="nf-topic">${i.tags.map(esc).join(' · ')}</div>
    <h2>${esc(i.title)}</h2><p>${esc(i.summary)}</p>
    ${i.editorial==='rules'?`<small>Автоматический анонс · <span lang="en">${esc(i.sourceTitle)}</span></small>`:''}
    <footer><a href="${esc(i.url)}" rel="noopener noreferrer" target="_blank">Читать у Blizzard${i.sourceLanguage==='en'?' (EN)':''} ↗</a>
    <button type="button" data-nf-copy="${i.id}" aria-label="Скопировать ссылку на новость «${esc(i.title)}»">Ссылка на новость</button></footer></div></article>`).join('')||'<p class="nf-empty">По этим условиям новостей нет. Измени запрос или сбрось фильтры.</p>';
  }
  function update(d){
    if(!root.isConnected||data&&Date.parse(data.checkedAt)>=Date.parse(d.checkedAt))return;
    data=d;
    const prev=tag.value;
    tag.innerHTML='<option value="">Все темы</option>'+[...new Set(d.items.flatMap(i=>i.tags))].sort((a,b)=>a.localeCompare(b,'ru')).map(t=>`<option>${esc(t)}</option>`).join('');
    if([...tag.options].some(o=>o.value===prev))tag.value=prev;
    q('#nf-tools').hidden=false;paint();
  }
  function choose(key){
    version=key;selected='';
    root.querySelectorAll('[data-nf-ver]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.nfVer===key)));paint()
  }
  input.oninput=tag.onchange=()=>{selected='';paint()};
  reset.onclick=()=>{input.value=tag.value='';choose('any');input.focus()};
  root.onclick=async e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.nfVer)choose(b.dataset.nfVer);
    if(b.dataset.nfCopy){
     const u=new URL(location.href);u.hash='news/'+b.dataset.nfCopy;
     try{await navigator.clipboard.writeText(u.href);toast('Ссылка скопирована')}
     catch{const box=document.createElement('input');box.value=u.href;box.readOnly=true;box.setAttribute('aria-label','Ссылка для копирования');b.after(box);box.select();box.onblur=()=>box.remove()}
    }
  };
  async function load(){
   const urls=(location.hostname.endsWith('.chatgpt.site')||location.hostname==='atlaswow.ru')?[feed,mirror]:[feed];
   const results=await Promise.allSettled(urls.map(url=>get(url).then(update)));
   if(!root.isConnected)return;
   if(!data){
    list.innerHTML='<p class="nf-empty">Лента временно недоступна. <button type="button" class="btn secondary">Повторить</button> <a href="https://worldofwarcraft.blizzard.com/en-gb/news" target="_blank" rel="noopener noreferrer">Новости Blizzard ↗</a></p>';
    list.querySelector('button').onclick=()=>{list.textContent='Загружаем новости…';load()}
   }else if(results.at(-1).status==='rejected'){stale=true;paint()}
  }
  await load();
 }
 return {render,mount}
})();
