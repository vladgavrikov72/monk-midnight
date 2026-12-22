/* The audio element and controls survive all router updates. */
(()=>{
 'use strict';
 const id=x=>document.getElementById(x),song=id('atlas-track'),control=id('atlas-sound'),panel=id('au-panel'),opener=id('au-open'),volume=id('au-volume'),mute=id('au-mute');
 const pref='atlas-intercession-paused',vkey='atlas-intercession-volume';
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const save=(k,v)=>{try{localStorage.setItem(k,String(v))}catch{}};
 const saved=read(vkey);
 let enabled=read(pref)!=='1',waiting=false,played=false,previous=36,gain=null,ctx=null;
 let level=saved!=null&&/^\d{1,3}$/.test(saved)&&+saved<=100?+saved:36;
 function adjust(value,gesture=false){
  if(level>0)previous=level;
  level=Math.round(Math.min(100,Math.max(0,Number(value))));
  song.muted=!level;
  try{song.volume=level/100}catch{}
  if(level>0&&gesture&&!gain&&Math.abs(song.volume-level/100)>.01){
   try{
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    const node=ctx.createGain(),src=ctx.createMediaElementSource(song);src.connect(node);node.connect(ctx.destination);gain=node;
   }catch{}
  }
  if(gain){gain.gain.value=(level/100)/(song.volume||1);if(gesture)ctx.resume().catch(()=>{})}
  id('au-note').hidden=!!gain||!level||Math.abs(song.volume-level/100)<.01;
  volume.value=String(level);volume.style.setProperty('--pos',level+'%');volume.setAttribute('aria-valuetext',level+'%');
  id('au-value').textContent=level+'%';mute.textContent=level?'Без звука':'Вернуть звук';
  opener.classList.toggle('au-off',level===0);
  opener.title='Громкость музыки · '+level+'%';opener.setAttribute('aria-label',opener.title);
  if(gesture)save(vkey,level);
 }
 function paint(){
  const on=!song.paused&&!song.error;
  control.setAttribute('aria-pressed',String(on));
  const status=song.error?'Попробовать загрузить трек снова':on?'Приостановить музыку':'Включить музыку';
  control.title=status+' · Midnight — Intercession';control.setAttribute('aria-label',control.title);
  id('au-toggle').textContent=song.error?'Повторить':on?'Пауза':'Включить'
 }
 function play(){
  waiting=false;if(song.error)song.load();
  ctx?.resume().catch(()=>{});
  song.play().catch(err=>{if(err.name==='NotAllowedError'&&enabled)waiting=true;paint()})
 }
 function toggle(){
  enabled=song.paused||!!song.error;save(pref,enabled?'0':'1');waiting=false;
  if(enabled){if(!level)adjust(previous,true);play()}else song.pause();
  paint()
 }
 function close(focus){panel.hidden=true;opener.setAttribute('aria-expanded','false');if(focus)opener.focus({preventScroll:true})}
 opener.onclick=()=>{
  if(!panel.hidden)return close(true);
  panel.hidden=false;opener.setAttribute('aria-expanded','true');volume.focus({preventScroll:true})
 };
 id('au-close').onclick=()=>close(true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();close(true)}});
 for(const type of ['pointerdown','focusin'])document.addEventListener(type,e=>{if(!panel.hidden&&!e.target.closest?.('.au-player'))close(false)});
 window.addEventListener('hashchange',()=>close(false));
 volume.oninput=()=>{adjust(volume.value,true);if(enabled&&level&&song.paused&&!played)play()};
 mute.onclick=()=>adjust(level?0:previous,true);
 control.onclick=id('au-toggle').onclick=toggle;
 for(const ev of ['playing','pause','error','emptied'])song.addEventListener(ev,paint);
 function gesture(e){
  if(!enabled||e.target.closest?.('#atlas-sound,#au-toggle')||!(waiting||song.paused)||song.error)return;
  if(e.type==='keydown'&&(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!['Enter',' '].includes(e.key)))return;
  if(!played)play()
 }
 song.addEventListener('playing',()=>{played=true;for(const ev of ['click','keydown'])document.removeEventListener(ev,gesture,true)},{once:true});
 for(const ev of ['click','keydown'])document.addEventListener(ev,gesture,true);
 adjust(level);paint();if(enabled)play();
})();
