window.AtlasSync=(()=>{
 'use strict';
 const endpoint='https://monk-midnight-api.onrender.com/api/atlas/favorites';
 const ids=()=>Object.fromEntries(Object.entries(AtlasLoadouts).map(([k,b])=>[k,b.raid.specID]));
 const storage='favorite-pair-v20';
 const values=()=>{const map=ids();return saved.map(k=>map[k]).filter(Number.isInteger)};
 const valid=t=>typeof t==='string'&&/^[\w-]{43}$/.test(t);
 function mount(){
  const el=document.querySelector('#de-sync');if(!el)return;
  const q=s=>el.querySelector(s);
  el.innerHTML=`<section class="de-block"><h2>Избранное на двух устройствах</h2>
   <p>Передаются только номера избранных специализаций. Имя героя, экипировка и заметки остаются на устройстве. Сервер хранит список 30 дней с последней записи. Облачная копия может быть потеряна при перезапуске временного хранилища.</p>
   <div id="sy-local"><div class="de-row"><button class="de-main" data-sy="create">Создать код доступа</button> <a href="#saved">Моё избранное →</a></div>
    <details><summary>У меня есть код</summary><label>Личный код доступа<input maxlength="43" autocomplete="off" type="password" id="sy-code"></label><button data-sy="join">Войти и объединить списки</button></details></div>
   <div id="sy-paired" hidden><div class="de-row"><button class="de-main" data-sy="merge">Синхронизировать</button><button class="de-btn" data-sy="copy">Скопировать код</button><a href="#saved">Избранное ↗</a></div>
    <p class="de-note">Код хранится в этом браузере. Введи его на другом устройстве в разделе «Приложение». Любой, кто знает код, может читать и менять список. Храни код в тайне. Синхронизация объединяет списки по кнопке.</p>
    <details><summary>Управление копией</summary><div class="de-row"><button data-sy="load">Принять список с сервера</button><button data-sy="replace">Заменить серверный список моим</button><button data-sy="leave">Выйти на устройстве</button><button data-sy="delete">Удалить с сервера</button></div></details></div>
   <p id="sy-status" role="status"></p></section>`;
  const msg=s=>q('#sy-status').textContent=s;
  function paintSync(){const on=valid(getStore(storage,''));q('#sy-local').hidden=on;q('#sy-paired').hidden=!on}
  paintSync();
  async function send(op,token,values,rev){
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(35000),body:JSON.stringify({op,token,values,rev})});
   if(!r.ok)throw Error(String(r.status));
   return r.json()
  }
  el.onclick=async e=>{
   const b=e.target.closest('[data-sy]');if(!b)return;
   const act=b.dataset.sy,token=act==='join'?q('#sy-code').value.trim():getStore(storage,'');
   if(act==='copy'){try{await navigator.clipboard.writeText(token);msg('Код скопирован. Не отправляй его другим людям.')}catch{msg('Копирование запрещено браузером. Разреши доступ к буферу обмена.')}return}
   if(act==='leave'){setStore(storage,'');paintSync();msg('Код удалён с этого устройства. Избранное сохранено.');return}
   if(act!=='create'&&!valid(token))return msg('Проверь код из 43 символов.');
   if(['delete','replace','load'].includes(act)&&!confirm(({delete:'Удалить облачную копию для всех устройств? Местные списки сохранятся.',replace:'Заменить список на сервере текущим избранным?',load:'Заменить избранное в этом браузере списком с сервера?'})[act]))return;
   const lock=on=>el.querySelectorAll('button').forEach(x=>x.disabled=on);
   lock(true);msg('Соединяемся с сервером…');
   try{
    if(act==='create'){
     const res=await send('create',undefined,values());if(!valid(res.token))throw Error();
     setStore(storage,res.token);if(getStore(storage,'')!==res.token)throw Error('storage');
     msg('Копия создана. Скопируй код для входа на другом устройстве.')
    }else if(act==='delete'){await send('delete',token);setStore(storage,'');msg('Копия удалена.')}
    else{
     const r=await send('get',token),map=ids(),local=values(),target=act==='load'?r.values:act==='replace'?local:[...new Set([...local,...r.values])];
     if(act!=='load')await send('update',token,target,r.rev);
     setStore(storage,token);q('#sy-code').value='';
     saved=Object.keys(map).filter(k=>target.includes(map[k]));setStore('saved',saved);msg('Синхронизировано специализаций · '+saved.length)
    }
   }catch(err){
    const errors={'409':'Список изменился на другом устройстве. Синхронизируй ещё раз.','410':'Код не найден или срок хранения истёк. Проверь код или создай новый.','429':'Слишком много попыток. Попробуй через минуту.','storage':'Браузер заблокировал сохранение кода.'};msg(errors[err.message]||'Сервер временно недоступен. Локальное избранное сохранено.')
   }finally{lock(false);paintSync()}
  }
 }
 return {mount}
})();
