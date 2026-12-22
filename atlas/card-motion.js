/* Catalogue artwork. Emitters use percentages of the original uncropped painting.
   1: focal point, 2: secondary light or the endpoint of a blade/arrow/stream. */
(() => {
 'use strict';
 const scenes={
  'death-knight-blood':     ['blood','ff1940',92,54,61,9],
  'death-knight-frost':     ['ice','45beff',21,81,86,74],
  'death-knight-unholy':    ['soul','96fa31',38,54,93,55],
  'demon-hunter-devourer':  ['void','b53aff',81,16,61,63],
  'demon-hunter-havoc':     ['slash','a3ff0b',29,90,54,97],
  'demon-hunter-vengeance': ['fire','ff7414',90,70,15,86],
  'druid-balance':          ['lunar','b690ff',67,39,79,12],
  'druid-feral':            ['leaves','b98cff',83,64,77,11],
  'druid-guardian':         ['leaves','ff9b37',18,12,76,71],
  'druid-restoration':      ['petal','ff88c8',74,44,52,6,'a5ff63'],
  'evoker-augmentation':    ['rock','ffb540',14,44,86,48],
  'evoker-devastation':     ['breath','ff5010',64,22,96,21],
  'evoker-preservation':    ['lunar','ceff42',79,38,64,45],
  'hunter-beast-mastery':   ['leaves','dfca78',12,26,72,53],
  'hunter-marksmanship':    ['arrow','68cfff',37,42,99,47],
  'hunter-survival':        ['fire','ff971d',80,67,83,29],
  'mage-arcane':            ['arcane','b957ff',74,23,16,54],
  'mage-fire':              ['fire','ff4d00',76,67,58,50],
  'mage-frost':             ['ice','52c8ff',22,28,88,60],
  'monk-brewmaster':        ['amber','ff9c2a',14,22,73,35],
  'monk-mistweaver':        ['mist','57ffcf',19,46,89,29,'9dff9f'],
  'monk-windwalker':        ['wind','85b9ff',12,44,88,20],
  'paladin-holy':           ['holy','ffe381',68,58,79,12,'fff8c4'],
  'paladin-protection':     ['shield','ffc04a',21,71,79,12],
  'paladin-retribution':    ['fire','ff8315',84,24,16,28,'ffbc41'],
  'priest-discipline':      ['shield','ffbd50',72,39,93,67],
  'priest-holy':            ['holy','ffda79',13,68,92,16],
  'priest-shadow':          ['void','b749ff',71,57,79,10],
  'rogue-assassination':    ['poison','acf80b',32,80,54,69],
  'rogue-outlaw':           ['steel','ffc45a',62,97,96,69],
  'rogue-subtlety':         ['smoke','af64ff',16,33,57,79],
  'shaman-elemental':       ['storm','559bff',17,72,92,65,'ff7610'],
  'shaman-enhancement':     ['storm','72baff',14,47,91,63],
  'shaman-restoration':     ['water','26f3ff',14,54,90,64],
  'warlock-affliction':     ['soul','65ffaf',23,30,39,12],
  'warlock-demonology':     ['soul','c555ff',31,25,76,49],
  'warlock-destruction':    ['fire','bcff08',14,40,82,16],
  'warrior-arms':           ['steel','ffb975',64,72,99,22],
  'warrior-fury':           ['fire','ff6015',12,24,89,33,'ffbe3e'],
  'warrior-protection':     ['steel','a4dbff',57,77,92,42]
 };
 const {sin,cos,PI}=Math, tau=2*PI, wrap=x=>x-Math.floor(x);
 const lights=new Map();
 function sprite(color){
  if(lights.has(color))return lights.get(color);
  const el=document.createElement('canvas');el.width=el.height=96;
  const g=el.getContext('2d'),glow=g.createRadialGradient(48,48,0,48,48,48);
  for(const [p,a] of [[0,'ff'],[.12,'bf'],[.36,'60'],[.65,'1c'],[1,'00']])glow.addColorStop(p,'#'+color+a);
  g.fillStyle=glow;g.fillRect(0,0,96,96);lights.set(color,el);return el;
 }
 function draw(s){
  const g=s.g,w=s.w,h=s.h,t=s.t,b=s.boost, [kind,color,ax,ay,bx,by,other=color]=s.scene;
  const X=x=>s.ox+s.pw*x*.01,Y=y=>s.oy+s.ph*y*.01;
  const A=X(ax),B=Y(ay),C=X(bx),D=Y(by);
  const unit=Math.min(1.38,Math.max(.74,s.pw/274));
  const swell=.5+.5*sin(t*3.1), glow=.5+.5*sin(t*4.2+sin(t*3.2));
  g.clearRect(0,0,w,h);g.globalCompositeOperation='lighter';
  function light(x,y,r,opacity,tint=color){
   if(opacity<=.001||r<.2||x+r<0||x-r>w||y+r<0||y-r>h)return;
   g.globalAlpha=Math.min(1,opacity);g.drawImage(sprite(tint),x-r,y-r,r*2,r*2);
  }
  function line(points,weight,opacity,tint=color){
   g.beginPath();g.strokeStyle='#'+tint;g.globalAlpha=Math.min(opacity,1);g.lineWidth=weight;
   for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
   g.stroke();
  }
  function glint(x,y,r,a){
   light(x,y,r*1.65,a*.77);line([x-r,y,x+r,y],.75,a*.87,'fff9da');
   line([x,y-r*.64,x,y+r*.64],.85,a,'fffdf4');
  }
  function ember(x,y,tint){
   const heat=.55+.19*sin(15*t)+.21*sin(9*t);
   light(x,y,(29+heat*14)*unit,.5+heat*.39,tint);
   for(let i=0;i<6;i++){
    const f=wrap(t*.84+i*.189),a=t*3+i*8,q=x+9*sin(a+f*3)*unit;
    const k=sin(PI*f);
    light(q,y-f*24*unit,(6+7*k)*unit,.72*k,tint);
    light(q+sin(a)*2,y-f*29*unit,4*unit,.6*k,'ffe165');
   }
  }
  function lightning(x,y,x1,y1,offset){
   const v=t+offset,seg=Math.floor(v*9),on=Math.pow(Math.max(0,cos(v*4.5)),1.6);
   const strength=.28+on*.62+b*.14;
   // Displace perpendicular to the strike. Branching tapers away from the core.
   const dx=x1-x,dy=y1-y,n=Math.max(1,Math.hypot(dx,dy)),p=[x,y];
   for(let i=1;i<13;i++){
    const f=i/13,r=(sin(i*15.3+seg*3.5)+.57*sin(6.7*i+seg))*sin(PI*f)*unit*7.9;
    p.push(x+dx*f-r*dy/n,y+dy*f+r*dx/n);
   }
   p.push(x1,y1);
   line(p,5.5,.18*strength);line(p,1.9,strength);line(p,.76,strength,'eeffff');
   for(let i of [6,14]){
    const a=p[i],z=p[i+1],dir=i===6?-1:1;
    line([a,z,a+dir*11,z-7,a+dir*9,z-15,a+dir*21,z-24+sin(seg)*5],.95,strength*.76);
   }
   light(x,y,34*unit,strength);
  }
  function current(x,y,x1,y1,width,rise){
   for(let j=0;j<3;j++){
    const trail=[];
    for(let i=0;i<=26;i++){
     const a=i/26,amp=sin(a*PI),q=t*3.2-a*9+j*2.08;
     const px=x+(x1-x)*a+sin(q)*amp*width*.36,py=y+(y1-y)*a+amp*(rise+width*cos(q));
     trail.push(px,py);
     if(i===Math.floor(26*wrap(t*.39+j/3)))light(px,py,12*unit,.98);
    }
    line(trail,(j===0?5:3)*unit,.13+.06*swell);line(trail,.94*unit,.53+.29*swell);
   }
  }
  function orbit(x,y,tilt){
   // Perspective projection of two inclined circular paths.
   const radius=unit*(kind==='shield'?27:20)*(1+.12*swell+.16*b);
   for(let j=0;j<2;j++){
    const p=[],theta=tilt+.32*sin(t*.9)+j*.66,spin=t*(j?1.31:-1.6)+j*PI;
    for(let k=0;k<=25;k++){
     const a=spin+k*.176,scale=145/(145-radius*sin(a)*.8),u=radius*scale*cos(a),v=radius*scale*sin(a)*(.34+j*.17);
     p.push(x+u*cos(theta)-v*sin(theta),y+u*sin(theta)+v*cos(theta));
    }
    line(p,3*.86*unit,.12);line(p,.92*unit,.47+.14*swell);
    light(p[0],p[1],8*unit,.99);light(p[0],p[1],2.8*unit,.98,'ffffea');
   }
  }
  const edge=(x,d=.15)=>Math.max(w*d,Math.min(w*(1-d),x));
  light(A,B,(29+12*swell+7*b)*unit,.34+.34*glow+.2*b);
  light(C,D,(21+9*glow)*unit,.26+.36*swell,other);
  switch(kind){
   case 'storm':
    lightning(edge(A,.1),B,edge(A,.1)-unit*32,-9,0);
    if(other!==color)ember(C,D,other);
    else lightning(edge(C,.1),D,edge(C,.11)+27*unit,-12,1.84);break;
   case 'fire': ember(A,B,color);if(bx>80||bx<20)ember(C,D,other);break;
   case 'breath': current(A,B,C,D,7*unit,0);ember(C-20,D,other);break;
   case 'water': current(A,B,C,D,7*unit,32*unit);break;
   case 'mist': case 'wind': case 'smoke':
    current(-16,B+6,edge(A,.22)+31*unit,B-19,9*unit,-8*unit);
    current(w*.56,h+6,w+13,h*.67,8*unit,-6*unit);break;
   case 'soul':case 'blood':
    current(A,B,A+11*unit,B-41*unit,9*unit,0);break;
   case 'arrow':case 'steel':case 'poison':case 'slash': {
    const f=wrap(t*.51),q=sin(f*PI),x=A+f*(C-A),y=B+f*(D-B);
    line([x-(C-A)*.15,y-(D-B)*.15,x,y],1.7*unit,.79*q);
    glint(x,y,14*unit,q);
    if(kind==='arrow'||kind==='poison')line([A,B,C,D],1.3*unit,.62*swell);
    break;
   }
   case 'lunar':case 'void':case 'arcane':case 'rock':case 'shield':
    orbit(A,B,kind==='shield'?.28:-.47);break;
   case 'ice':case 'holy':case 'amber':case 'petal':
    glint(A,B,(7+12*glow)*unit,.62+.33*swell);
    if(kind==='holy')glint(C,D,12*unit,.9-.54*swell);break;
  }
  s.trail?.(g,t,s.ox,s.oy,s.pw,s.ph);
  const falling=['petal','leaves','ice','poison'].includes(kind),leaf=kind==='leaves'||kind==='petal';
  const geom=leaf||['ice','arcane','rock'].includes(kind);
  const count=(w<150?13:18)+Math.round(b*8);
  for(let i=0;i<count;i++){
   const r=wrap(i*.618034+s.seed),v=wrap(i*.38487+.18),phase=t*(.18+v*.21)+r;
   const f=wrap(phase),a=sin(PI*f),angle=6.28*r+t*(.92+v),z=80*cos(angle+f*1.85);
   const perspective=185/(185-z),near=unit*perspective;
   let x,y;
   if(i%3===0&&!leaf){
    const fromB=i%2&&kind!=='poison';
    const srcX=fromB?C:A,srcY=fromB?D:B;
    x=srcX+(r-.5)*53*f*near+sin(angle*3)*f*6;
    y=srcY+(falling?1:-1)*near*((23+v*17)*f+f*f*15);
   }else{
    const lane=i%2?.02+r*.28:.70+r*.28;
    x=w*(.5+(lane-.5)*(.82+.21*perspective))+cos(angle+f*4)*unit*11;
    y=h*(falling?f:1-f);
   }
   const dx=x-s.mx,dy=y-s.my,push=240*b/(180+dx*dx+dy*dy);
   x+=dx*push+s.vx*.6*near;y+=dy*push+s.vy*.5*near;
   const alpha=a*(.59+.33*v),size=near*(1.46+v*1.7),tint=i%2?other:color;
   if(x<-12||x>w+12||y<-12||y>h+12)continue;
   light(x,y,size*4.05,alpha*.8,tint);
   if(geom&&i%2===0){
    // A folded blade projected from a slowly tumbling 3-D diamond.
    const u=angle*1.65+f*2.5,l=size*(leaf?2.45:1.84),m=l*(.06+.47*Math.abs(cos(angle*2.35)));
    const vx=l*cos(u),vy=l*sin(u),nx=m*sin(u),ny=-m*cos(u);
    for(let k of [-1,1]){
     g.fillStyle='#'+(k>0?tint:'fff8df');g.globalAlpha=alpha*(k>0?.94:.65);
     g.beginPath();g.moveTo(x-vx,y-vy);g.lineTo(x+k*nx,y+k*ny);g.lineTo(x+vx,y+vy);g.closePath();g.fill();
    }
   }else if(i%5===0)glint(x,y,size*2.3,alpha);
   else line([x,y,x+near*.74,y+size*(falling?-.65:1.13)],Math.max(.8,size*.68),alpha,'fff5df');
  }
 }

 function fit(s){
  const {img,el,canvas,g}=s,w=el.clientWidth,h=el.clientHeight;
  const scale=Math.min(devicePixelRatio||1,w<160?1.18:1.55);
  const position=getComputedStyle(img).objectPosition.split(' ').map(n=>parseFloat(n)*.01);
  const ratio=img.naturalWidth/img.naturalHeight||1.51;
  s.w=w;s.h=h;s.pw=Math.max(w,h*ratio);s.ph=s.pw/ratio;
  s.ox=(w-s.pw)*position[0];s.oy=(h-s.ph)*position[1];
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  g.setTransform(scale,0,0,scale,0,0);g.lineCap='round';g.lineJoin='round';
  s.dirty=false;
 }
 let disconnect=()=>{};
 function mount(grid){
  disconnect();disconnect=()=>{};
  if(!grid)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),controller=new AbortController();
  const on=(item,event,fn)=>item.addEventListener(event,fn,{signal:controller.signal,passive:true});
  const all=new Map(),visible=new Set();
  let frame=0,previous=0,attached=true;
  const canRun=()=>attached&&visible.size&&!document.hidden&&!reduced.matches&&!document.body.classList.contains('pause');
  function tick(now){
   frame=0;
   if(!canRun())return;
   const dt=Math.min(.07,(now-previous)/1000);
   if(dt>.031){
    previous=now;
    for(const s of visible){
     const active=s.hover||s.focus||now<s.touch;
     if(!active&&now-s.last<39)continue;
     s.t+=Math.min(.084,(now-s.last)/1000||.01);s.last=now;
     if(s.dirty)fit(s);
     if(!s.scene||!s.w||!s.h)continue;
     s.boost+=((active?1:0)-s.boost)*.19;
     s.vx*=.8;s.vy*=.8;
     draw(s);
    }
   }
   frame=requestAnimationFrame(tick);
  }
  function resume(){
   if(canRun()){if(!frame)frame=requestAnimationFrame(tick)}
   else {cancelAnimationFrame(frame);frame=0}
  }
  const io=new IntersectionObserver(entries=>{
   for(const e of entries){
    const s=all.get(e.target);if(!s)continue;
    if(e.isIntersecting&&e.intersectionRatio>0){visible.add(s);s.dirty=true}
    else visible.delete(s);
   }
   resume();
  },{threshold:[0,.001]});
  const ro=new ResizeObserver(entries=>{
   for(const e of entries){const s=all.get(e.target);if(s)s.dirty=true}
  });
  const pause=new MutationObserver(resume);
  for(const el of grid.querySelectorAll('.class-card .card-image')){
   const img=el.querySelector('.card-paint'),card=el.closest('.class-card');if(!img)continue;
   const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
   if(!g)continue;
   canvas.className='card-fx';canvas.setAttribute('aria-hidden','true');el.append(canvas);
   const s={el,img,canvas,g,last:0,boost:0,vx:0,vy:0,touch:0,mx:-200,my:-200,seed:wrap(all.size*.17+.21),t:all.size*.69,dirty:true};
   all.set(el,s);io.observe(el);ro.observe(el);
   const update=()=>{
    const key=(img.currentSrc||img.src).split('/').pop().split('.')[0];
    s.scene=scenes[key];s.trail=s.scene&&window.AtlasTrail.prepare(key,img.src.endsWith(img.dataset.default)?card.dataset.class:null,s.scene[1],true);s.dirty=true;canvas.dataset.painting=key;
    if(!s.scene)g.clearRect(0,0,canvas.width,canvas.height);
   };
   on(img,'load',update);if(img.complete)update();
   on(card,'pointerenter',e=>{s.hover=e.pointerType==='mouse'});
   on(card,'pointerleave',()=>{s.hover=false;s.mx=s.my=-200});
   on(card,'focusin',()=>{s.focus=true});
   on(card,'focusout',()=>{s.focus=false});
   function point(e){
    const rect=el.getBoundingClientRect();
    s.mx=e.clientX-rect.left;s.my=e.clientY-rect.top;
    s.vx=Math.max(-12,Math.min(12,e.movementX||0));s.vy=Math.max(-12,Math.min(12,e.movementY||0));
   }
   on(card,'pointermove',point);
   on(card,'pointerdown',e=>{
    s.touch=performance.now()+930;point(e);s.boost=1;
    const link=e.target.closest('[data-paint]');
    if(link&&e.pointerType!=='mouse'){img.src=link.dataset.paint;s.pressed=link}
   });
   const restore=()=>{if(s.pressed){s.pressed=null;img.src=img.dataset.default}};
   on(card,'pointercancel',restore);on(card,'pointerup',restore);
  }
  pause.observe(document.body,{attributes:true,attributeFilter:['class']});
  on(document,'visibilitychange',resume);on(reduced,'change',resume);
  disconnect=()=>{
   attached=false;cancelAnimationFrame(frame);controller.abort();pause.disconnect();ro.disconnect();io.disconnect();
   for(const s of all.values())s.canvas.remove();
   visible.clear();all.clear();
  };
 }
 window.CardMotion={mount,scene:key=>scenes[key]};
})();
