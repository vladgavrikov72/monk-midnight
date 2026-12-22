/* This player and its control live outside the hash router's #view. */
(()=>{
  const song=document.getElementById('atlas-track'),control=document.getElementById('atlas-sound');
  const pref='atlas-intercession-paused';
  let enabled=true,waiting=false;
  try{enabled=localStorage.getItem(pref)!=='1'}catch{}
  song.volume=0.36;
  function paint(){
    const active=!song.paused&&!song.error;
    control.setAttribute('aria-pressed',String(active));
    const status=song.error?'Попробовать загрузить трек снова':active?'Приостановить музыку':'Включить музыку';
    control.title=status+' · Midnight — Intercession';
    control.setAttribute('aria-label',control.title);
  }
  function play(){
    waiting=false;
    if(song.error)song.load();
    song.play().catch(err=>{
      if(err.name==='NotAllowedError'&&enabled)waiting=true;
      paint();
    });
  }
  for(const name of ['playing','pause','error','emptied'])song.addEventListener(name,paint);
  control.addEventListener('click',()=>{
    enabled=song.paused||!!song.error;
    try{localStorage.setItem(pref,enabled?'0':'1')}catch{}
    waiting=false;
    if(enabled)play();else song.pause();
    paint();
  });
  function gesture(e){
    if(!enabled||e.target.closest?.('#atlas-sound')||!(waiting||song.paused)||song.error)return;
    if(e.type==='keydown'&&(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!['Enter',' '].includes(e.key)))return;
    if(!playedOnce)play();
  }
  let playedOnce=false;
  song.addEventListener('playing',()=>{playedOnce=true;for(const ev of ['click','keydown'])document.removeEventListener(ev,gesture,true)},{once:true});
  for(const ev of ['click','keydown'])document.addEventListener(ev,gesture,true);
  paint();if(enabled)play();
})();
