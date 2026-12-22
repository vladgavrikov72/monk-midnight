// A small perspective renderer. All moving surfaces are built in 3D.
// The illustrated background stays untouched, including in still mode.
(()=>{
 const canvas=document.getElementById('air'),button=document.getElementById('motion'),zone=document.getElementById('overview'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const kind=document.body.dataset.spec,brew=kind==='brewmaster',jade=kind==='mistweaver';
 const {sin,cos,PI,abs,max,min}=Math,T=PI*2;
 let seed=87382;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const dust=Array.from({length:94},(_,i)=>({u:random(),v:random(),z:random(),a:random()*T,r:.35+random()*1.5}));
 const leaves=Array.from({length:brew?15:12},(_,i)=>({u:(i+.45)/15,v:random(),z:random(),a:random()*T,rate:.7+random()*.6}));
 const shape=brew?[[0,1.05,.05],[-.09,.34,0],[-.69,.33,.2],[-.5,.11,0],[-1,-.38,.18],[-.5,-.35,0],[-.6,-.87,.2],[-.22,-.56,.05],[0,-1.34,.4],[.19,-.52,0],[.65,-.87,.25],[.5,-.3,0],[1,-.35,.2],[.52,.11,.08],[.64,.34,.18],[.06,.31,0]]:jade?Array.from({length:16},(_,i)=>{let a=T*i/16,x=sin(a)*.56*(1+.38*cos(a));return [x,cos(a)*1.25,.78*x*x+.48*cos(a)**2]}):[[0,1.85,0],[-.31,.24,.21],[-.18,-.67,0],[0,-1.9,.26],[.32,.19,0],[.15,.85,.23]];
 const rgb=brew?'255,176,69':jade?'91,255,194':'119,216,255';
 let W,H,part,visible=true,frame=0,last=0,clock=5,fx=0,fy=0,tx=0,ty=0;
 let manual;try{manual=localStorage.getItem('monk-motion')}catch{}
 let run=manual==='play'||(manual!=='pause'&&!reduced.matches);
 function project(x,y,z){
  const k=970/(970-z);
  return [W/2+(x-W/2+fx*z*.092)*k,part/2+(y-part/2+fy*z*.058)*k,k]
 }
 function model(o,t){
  const phase=o.a+t*o.rate,progress=(o.v+t*(brew?.049:jade?.038:.077)*o.rate)%1;
  const z=-235+385*o.z+105*sin(phase*.5);
  const x=W*(brew?.24+.78*o.u:jade?.32+.83*o.u:1.04-progress*.92)+part*.13*sin(.63*phase);
  const y=part*(brew?progress*1.35-.18:jade?1.13-1.22*progress:.06+o.u*1.18)+sin(phase*.51)*part*.09;
  const [u,v]=project(x,y,z);
  if(u<0||u>W+50||v< -40||v>part+40)return;
  const fade=min(1,progress*10,(1-progress)*10)*min(1,max(0,(u/W-(W<760?.03:.29))*7));
  const size=(2.6+o.z**3*16)*min(1.45,part/410);
  const yaw=phase*1.3,pitch=sin(phase*.8)*1.1,roll=brew?t*.42+o.a:jade?sin(phase*.44)*1.3:1.34+.3*cos(phase);
  function turn([a,b,c]){
   const X=a*cos(yaw)+c*sin(yaw),Z=c*cos(yaw)-a*sin(yaw),Y=b*cos(pitch)-Z*sin(pitch);
   return [X*cos(roll)-Y*sin(roll),X*sin(roll)+Y*cos(roll),b*sin(pitch)+Z*cos(pitch)]
  }
  const world=shape.concat([[0,0,brew?-.22:jade?-.27:-.34]]).map(turn);
  const pts=world.map(([a,b,c])=>project(x+size*a,y+size*b,z+size*c));
  const center=pts.at(-1),origin=world.at(-1),faces=[];
  for(let i=0;i<shape.length;i++){
   const j=(i+1)%shape.length;
   const [a,b,c]=world[i].map((n,k)=>n-origin[k]),[d,e,f]=world[j].map((n,k)=>n-origin[k]);
   const nx=b*f-c*e,ny=c*d-a*f,nz=a*e-b*d;
   const light=abs((nx*.17-ny*.73+nz*.66)/Math.hypot(nx,ny,nz));
   faces.push({i,j,light,z:c+f})
  }
  ctx.globalAlpha=fade*(.38+.52*o.z);
  for(const f of faces.sort((a,b)=>a.z-b.z)){
   const A=pts[f.i],B=pts[f.j];
   ctx.beginPath();ctx.moveTo(...center.slice(0,2));ctx.lineTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.closePath();
   ctx.fillStyle='hsl('+(brew?15+27*f.light:jade?152+17*f.light:205-12*f.light)+',92%,'+(brew?35+35*f.light:40+52*f.light)+'%)';ctx.fill()
  }
  ctx.strokeStyle='rgba(255,244,184,.8)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);ctx.lineTo(center[0],center[1]);ctx.stroke();
 }
 function draw(t){
  ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
  const sw=W<760;
  for(let band=0;band<3;band++){
   const period=t*(brew?.42:jade?.49:.84)+band*2.08;
   const centerX=sw?W*.61:W*(brew?.74:jade?.54:.66),centerY=part*(sw?.57:jade?.68:.71);
   const p=[],total=60;
   for(let i=0;i<=total;i++){
    const a=period+i*.021, r=part*(.46+.085*band);
    const x=r*cos(a)*(brew?1.41:1.25),y=r*sin(a)*.27,rot=brew?-.23:jade?-.53:.21;
    const [u,v]=project(centerX+x*cos(rot)-y*sin(rot),centerY+y*cos(rot)+x*sin(rot)+r*.07*cos(a*3+band),r*.69*sin(a));
    p.push([u,v])
   }
   for(let s=1;s<=total;s++){
    const [x,y]=p[s],u=s/total;
    ctx.globalAlpha=sin(u*PI)*.35*min(1,max(0,(x/W-(sw?0:.32))*7));
    ctx.beginPath();ctx.moveTo(...p[s-1]);ctx.lineTo(x,y);ctx.strokeStyle='rgb('+rgb+')';ctx.lineWidth=.4+u*1.7;ctx.stroke()
   }
  }
  for(const o of dust){
   let pct=(o.v+t*.048*(o.z+.6))%1;
   let [x,y,k]=project(W*(.15+.92*o.u)+part*.079*sin(o.a+t*.7),part*(1.09-1.19*pct),380*o.z-148+74*cos(o.a+t));
   const b=o.r*k;
   ctx.globalAlpha=(.46+.36*sin(o.a+t*1.6))*min(1,pct*10,(1-pct)*10)*(x<W*.36?.28:.9);
   ctx.fillStyle=o.z>.76?'#ffcd68':'rgb('+rgb+')';ctx.beginPath();ctx.arc(x,y,b,0,T);ctx.fill();
   ctx.globalAlpha*=.13;ctx.beginPath();ctx.arc(x,y,b*3.1,0,T);ctx.fill()
  }
  ctx.globalCompositeOperation='source-over';for(const leaf of leaves)model(leaf,t);
  ctx.globalAlpha=1;
 }
 function resize(){
  const d=min(devicePixelRatio||1,1.65);W=canvas.clientWidth;H=canvas.clientHeight;part=W<=760?H*.59:H;
  canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);draw(clock)
 }
 function tick(now){
  frame=requestAnimationFrame(tick);
  if(now-last<31)return;
  clock+=min(.055,(now-last)/1000);last=now;
  fx+=(tx-fx)*.1;fy+=(ty-fy)*.1;draw(clock)
 }
 function refresh(){
  cancelAnimationFrame(frame);
  if(run&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  const label=run?'Приостановить анимацию':'Включить анимацию';
  button.title=label;button.setAttribute('aria-label',label);
  button.innerHTML='<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="'+(run?'M5 3h3v14H5zM12 3h3v14h-3z':'M5 3v14l12-7Z')+'"/></svg>';
  button.hidden=false
 }
 zone.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){const r=zone.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1}});
 zone.addEventListener('pointerleave',()=>tx=ty=0);
 button.onclick=()=>{run=!run;try{localStorage.setItem('monk-motion',run?'play':'pause')}catch{}refresh()};
 reduced.addEventListener('change',()=>{run=!reduced.matches;refresh()});
 document.addEventListener('visibilitychange',refresh);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(zone);
 resize();new ResizeObserver(resize).observe(zone);refresh()
})();
