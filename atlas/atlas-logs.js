'use strict';
window.AtlasLogs=(()=>{
 const api='https://monk-midnight-api.onrender.com/api/atlas/logs';
 const origin='https://www.warcraftlogs.com/reports/';
 const mounted=new WeakMap();
 const date=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
 const folded=s=>String(s||'').normalize('NFC').trim().toLowerCase().replace(/[\s’'-]/gu,'');
 function identify(profile){
  const name=typeof profile?.name==='string'?profile.name.normalize('NFC').trim():'';
  const region=String(profile?.region||'').toLowerCase();
  if(!['eu','us','tw','kr'].includes(region)||!/^\p{L}[\p{L}\p{M}]{1,23}$/u.test(name))return;
  const catalog=typeof monkWorlds==='object'?monkWorlds:window.ATLAS_REALMS;
  const list=catalog?.[region]||[];
  const known=list.find(w=>[w.slug,w.name,...(w.aliases||[])].some(t=>t&&folded(t)===folded(profile.realm)));
  let realm=known?.slug;
  if(!realm){
   try{
    const url=new URL(profile.profile_url),[,kind,r,s,n]=url.pathname.split('/');
    if(!/^https:\/\/(?:www\.)?raider(?:io\.com|\.io)$/.test(url.origin)||kind!=='characters'||r!==region||folded(decodeURIComponent(n))!==folded(name))return;
    realm=decodeURIComponent(s);
    if(list.length&&!list.some(w=>w.slug===realm))return
   }catch{return}
  }
  if(!realm||realm.length>82||!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(realm))return;
  return {region,realm,name}
 }
 const el=(tag,cls,label)=>{
  const node=document.createElement(tag);node.className=cls;
  if(label!=null)node.textContent=label;
  return node
 };
 function label(zone){
  if(typeof zone!=='string')return '';
  const row=window.ATLAS_LOCAL?.enc?.find(x=>x[2]==='zone'&&folded(x[0])===folded(zone));
  return row?.[1]||zone.trim().slice(0,90)
 }
 function renderReport(row){
  if(typeof row?.code!=='string'||!/^[A-Za-z0-9]{8,32}$/.test(row.code)||!Number.isSafeInteger(row.startTime)||row.startTime<1e12||row.startTime>1e13)return null;
  const card=el('div','localized-explicit');
  card.style.cssText='min-width:0;overflow-wrap:anywhere';
  const name=label(row.zone);
  const title=typeof row.title==='string'?row.title.trim().slice(0,140):'';
  const when=el('time','aaNote',date.format(row.startTime)+' МСК');
  when.dateTime=new Date(row.startTime).toISOString();
  card.append(when,el('h3','',name||title||'Боевой отчёт'));
  if(name&&title&&title!==name)card.append(el('p','',title));
  const link=el('a','aaLink','Открыть отчёт ↗');
  link.target='_blank';link.href=origin+row.code;link.rel='noopener noreferrer';
  link.setAttribute('aria-label','Открыть отчёт · '+(name||title||row.code)+' · '+when.textContent);
  card.append(link);return card
 }
 function mount(container,profile){
  if(!container)return ()=>{};
  mounted.get(container)?.();
  const person=identify(profile),status=el('p','aaNote'),grid=el('div','aaLogs'),retry=el('button','aaBtn','Повторить запрос');
  status.setAttribute('role','status');
  retry.type='button';retry.hidden=true;
  container.replaceChildren(status,grid,retry);
  let live=true,controller=null,timer;
  const past=el('section','aaHistory'),toggle=el('button','aaBtn','Экипировка из последнего отчёта');
  const message=el('p','aaNote'),list=el('ul','aaPastGear');
  message.setAttribute('role','status');
  past.hidden=true;toggle.type='button';past.append(toggle,message,list);
  container.insertBefore(past,grid);
  let latest=null,historical=null;
  function paint(items){
   const dict=window.AtlasItemRU;
   list.replaceChildren(...items.map(item=>{
    const row=el('li','localized-explicit'),name=el('a','aaLink',dict.name(item.item_id,item));
    name.href='https://www.wowhead.com/ru/item='+item.item_id;
    name.target='_blank';name.rel='noopener noreferrer';
    row.append(el('b','',item.item_level),name);
    for(const [field,title,cls] of [['enchants','Чары','aaEnchant'],['gems','Камни','aaGem']]){
     const names=dict.extras(item,field).map(x=>dict.name(x.id,x.obj,x.type)+(x.count>1?' ×'+x.count:''));
     if(names.length)row.append(el('span',cls,title+' · '+names.join(', ')))
    }
    return row
   }))
  }
  toggle.onclick=async()=>{
   if(!live||!latest||historical)return;
   const call=historical=new AbortController();
   toggle.disabled=true;message.textContent='Проверяем экипировку в последнем отчёте…';
   const cancel=setTimeout(()=>call.abort(),35000);
   try{
    const res=await fetch(api+'?'+new URLSearchParams({...person,gear:'latest'}),{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:call.signal});
    if(!res.ok)throw Error('unavailable');
    const data=await res.json(),gear=data.gear;
    if(!live||call.signal.aborted)return;
    if(data.source!=='warcraftlogs')throw Error('source');
    if(!gear){message.textContent='В последнем отчёте нет подтверждённых данных об экипировке этого персонажа.';return}
    if(gear.code!==latest.code||gear.startTime!==latest.startTime){
     message.textContent='Список отчётов изменился. Обнови персонажа и открой «Логи» ещё раз.';return
    }
    const ok=n=>Number.isSafeInteger(n)&&n>0&&n<2147483648;
    if(!Array.isArray(gear.items)||!gear.items.length||gear.items.length>32||
      gear.items.some(x=>!ok(x?.item_id)||!ok(x.item_level)||!['gems','enchants'].every(k=>Array.isArray(x[k])&&x[k].length<=8&&x[k].every(ok))))throw Error('items');
    message.textContent='Экипировка в отчёте от '+date.format(gear.startTime)+' МСК. Со дня боя предметы и улучшения могли измениться.';
    paint(gear.items);
    await window.AtlasItemRU.load(gear.items,call.signal,()=>{if(live)paint(gear.items)});
    toggle.hidden=true
   }catch{
    if(live)message.textContent='Не удалось получить экипировку из отчёта. Ссылки на бои доступны ниже.'
   }finally{
    clearTimeout(cancel);toggle.disabled=false;historical=null
   }
  };

  function show(message,again=false){
   status.textContent=message;
   retry.hidden=!again;retry.style.display=again?'':'none';
   grid.hidden=!grid.childElementCount;grid.style.display=grid.hidden?'none':''
  }
  async function load(){
   if(!live||controller)return;
   if(!person){show('Для поиска отчётов нужны имя и игровой мир персонажа.');return}
   const call=controller=new AbortController();
   timer=setTimeout(()=>call.abort(),70000);
   show('Ищем открытые отчёты Warcraft Logs…');
   try{
    const res=await fetch(api+'?'+new URLSearchParams(person),{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:call.signal});
    const body=await res.json().catch(()=>null);
    if(!live)return;
    if(res.status===429){
     const n=Math.max(1,Math.min(86400,parseInt(res.headers.get('Retry-After')||body?.retryAfter,10)||60));
     show('Лимит запросов Warcraft Logs. Повтори через '+n+' с.',true);return
    }
    if(res.status===404||body?.error==='WCL_NOT_CONFIGURED'){
     show('Интеграция Warcraft Logs пока не подключена. Открытые отчёты можно найти в профиле по ссылке выше.',true);return
    }
    if(body?.error==='WCL_AUTH_FAILED'){
     show('Сервису не удалось подключиться к Warcraft Logs. Открой профиль по ссылке выше или повтори позже.',true);return
    }
    if(!res.ok||body?.source!=='warcraftlogs'||!Array.isArray(body.reports))throw Error('unavailable');
    const cards=body.reports.slice(0,8).map(renderReport).filter(Boolean);
    if(body.reports.length&&!cards.length)throw Error('malformed');
    grid.replaceChildren(...cards);
    if(!cards.length){show('Открытых отчётов для этого персонажа не найдено. Закрытые и скрытые записи здесь не отображаются.');return}
    latest=body.reports[0];past.hidden=false;
    const at=Date.parse(body.checkedAt);
    show('Последние открытые отчёты · '+cards.length+(Number.isFinite(at)?' · Проверено '+date.format(at)+' МСК':''))
   }catch{
    if(live)show('Не удалось загрузить отчёты Warcraft Logs. Проверь соединение или открой профиль по ссылке выше.',true)
   }finally{clearTimeout(timer);controller=null}
  }
  function stop(){
   if(!live)return;
   live=false;clearTimeout(timer);controller?.abort();historical?.abort();
   retry.removeEventListener('click',load);mounted.delete(container)
  }
  mounted.set(container,stop);retry.addEventListener('click',load);load();return stop
 }
 return Object.freeze({mount})
})();

