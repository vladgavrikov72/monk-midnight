/* ATLASWOW Companion v19. This worker reads only explicit public guide snapshots.
   No incidental browsing or authenticated request is written to Cache Storage. */
'use strict';
const base=self.registration.scope,prefix='atlas.offline.v19:'+base;
const meta=new URL('__atlas_snapshot__.json',base).href;
self.addEventListener('activate',ev=>ev.waitUntil(self.clients.claim()));
// A newer worker takes over after the old tabs close. Never invalidate the user's
// last good snapshot while a new version is being downloaded.
function relative(req){
 if(req.method!=='GET'||req.cache==='no-store'||req.headers.has('x-atlas-direct')||req.headers.has('authorization')||req.headers.has('range'))return;
 const u=new URL(req.url);
 if(u.origin!==self.location.origin||!u.href.startsWith(base)||u.search&&!/^\?v=[0-9.]{1,14}$/.test(u.search))return;
 const file=u.pathname.substring(new URL(base).pathname.length);
 if(!file||file==='index.html')return req.mode==='navigate'&&!u.search?base:undefined;
 if(/^([a-z0-9_-]+\.(?:css|js)|manifest\.webmanifest)$/i.test(file)&&file!=='sw.js')return u.href;
 if(/^assets\/(?:[a-z0-9_-]+\.(?:svg|png|webp)|(?:levels|books|loadouts|variants|gear)\/\d+\.json|(?:fonts|spec-art|spec-icons|spells)\/[a-z0-9_.-]+\.(?:woff2?|webp|jpg)|creation\/class-[a-z-]+\.webp)$/i.test(file)){
  u.search='';return u.href;
 }
}
async function stored(key){
 const index=await caches.match(meta,{cacheName:prefix});
 if(!index)return;
 const data=await index.json();
 if(!data.shell||!Array.isArray(data.guides))return;
 for(const entry of [data.shell,...data.guides]){
  if(typeof entry.cache!=='string'||!entry.cache.startsWith(prefix+'@'))continue;
  const r=await caches.match(key,{cacheName:entry.cache});
  if(r)return r;
 }
}
self.addEventListener('fetch',ev=>{
 const req=ev.request,key=relative(req);if(!key)return;
 ev.respondWith((async()=>{
  let online;
  try{
   online=await fetch(req);
   if(online.status<500)return online;
  }catch{}
  try{
   const copy=await stored(key);
   if(copy)return copy;
  }catch{}
  if(online)return online;
  if(req.mode==='navigate')return new Response('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ATLASWOW · Нет сети</title><body style="background:#11131a;color:#fff4d9;font:18px/1.6 system-ui;padding:8vw"><h1>ATLASWOW</h1><p>Здесь ещё нет сохранённых гайдов. Подключись к сети, открой «Приложение» и сохрани нужную специализацию.</p><button onclick="location.reload()">Повторить</button></body></html>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}});
  return Response.error();
 })());
});
self.addEventListener('notificationclick',ev=>{
 ev.notification.close();
 const route=ev.notification.data?.target==='news'?'news':'app',href=new URL('./#'+route,base).href;
 ev.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of windows)if(client.url.startsWith(base)&&client.url===href)return client.focus();
  return self.clients.openWindow(href);
 })());
});
