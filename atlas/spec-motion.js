/* Perspective particles and light on the illustration. +Z points toward the viewer. */
window.AtlasMotion=(()=>{
 'use strict';
 const {sin,cos,PI,max,min,abs,sqrt}=Math,tau=2*PI;
 // Paired shapes, lit material colours, trajectory, angular velocity and tilt.
 const looks={
  'warrior/arms':['blade','chip','#ffbc65','#c9e2ff','strike',.9,-.35],
  'warrior/fury':['fang','ember','#ff5e30','#ffb03d','forge',1.3,-.17],
  'warrior/protection':['shield','rune','#ffba50','#a2d4ef','orbit',.7,.12],
  'paladin/holy':['sun','spark','#ffdf77','#fff9da','light',.68,-.14],
  'paladin/protection':['shield','sun','#ffd46b','#fff7a6','orbit',.62,-.21],
  'paladin/retribution':['blade','spark','#ffe7ac','#ff9035','strike',1.12,-.57],
  'hunter/beast-mastery':['fang','leaf','#f5bd65','#b7ed68','breeze',.9,.26],
  'hunter/marksmanship':['arrow','quill','#97edff','#c6fece','strike',1.18,-.21],
  'hunter/survival':['leaf','blade','#c3ec54','#ff9837','forge',.78,.22],
  'rogue/assassination':['venom','blade','#b5fa4a','#59df71','rain',.95,.32],
  'rogue/outlaw':['coin','chip','#ffbf49','#ff7342','forge',.86,-.24],
  'rogue/subtlety':['blade','moon','#a77aff','#5b89ff','sink',.84,-.48],
  'priest/discipline':['rune','spark','#ffdf8d','#bb80ff','orbit',.65,-.42],
  'priest/holy':['quill','sun','#fff9c8','#ffd466','breeze',.61,.12],
  'priest/shadow':['eye','chip','#c17cff','#8348ff','sink',.76,-.28],
  'shaman/elemental':['bolt','ember','#7ee7ff','#ff7a30','storm',1.1,.28],
  'shaman/enhancement':['bolt','rune','#84c6ff','#b093ff','storm',1.19,-.37],
  'shaman/restoration':['drop','pearl','#69d9ff','#55ffcc','tide',.69,-.21],
  'mage/arcane':['rune','prism','#f298ff','#9a7aff','orbit',.9,.48],
  'mage/fire':['ember','chip','#ff7428','#ffce54','forge',1.19,.25],
  'mage/frost':['flake','prism','#bff8ff','#58aaff','breeze',.84,-.25],
  'warlock/affliction':['eye','ember','#a9fb68','#a865ff','sink',.67,.24],
  'warlock/demonology':['rune','fang','#bc88ff','#92fc55','light',.88,-.43],
  'warlock/destruction':['ember','bolt','#9fff29','#ff872d','forge',1.16,.41],
  'monk/brewmaster':['maple','pearl','#ffa447','#ffdf67','breeze',.92,-.27],
  'monk/mistweaver':['petal','leaf','#70ffd2','#bbffd8','tide',.78,-.31],
  'monk/windwalker':['quill','fang','#bcf4ff','#59bcff','strike',1.05,.17],
  'druid/balance':['moon','spark','#bbdeff','#ffcf59','orbit',.72,-.38],
  'druid/feral':['fang','maple','#ff7843','#ffc859','strike',1.12,-.34],
  'druid/guardian':['maple','shield','#e3b15b','#bbcf72','orbit',.57,.14],
  'druid/restoration':['leaf','petal','#9bff66','#fff3a5','breeze',.73,-.37],
  'death-knight/blood':['venom','rune','#ff3450','#ff8a59','light',.84,.19],
  'death-knight/frost':['blade','flake','#b2f6ff','#70acff','storm',.81,-.32],
  'death-knight/unholy':['rune','venom','#92e547','#67ffaf','rain',.76,-.32],
  'demon-hunter/havoc':['moon','fang','#abff40','#6dffa7','strike',1.21,.39],
  'demon-hunter/vengeance':['shield','ember','#a1ff50','#d565ff','forge',.88,-.27],
  'demon-hunter/devourer':['eye','moon','#b77bff','#4bbfff','sink',1.06,-.46],
  'evoker/devastation':['scale','ember','#ff6d57','#6ab3ff','forge',1.07,-.19],
  'evoker/preservation':['scale','petal','#5dffc0','#ffdc7f','tide',.72,.19],
  'evoker/augmentation':['scale','rune','#ffc15b','#fa7536','orbit',.72,.37]
 };
 const unit=x=>max(0,min(1,x));
 const smooth=x=>{x=unit(x);return x*x*(3-2*x)};
 const cycle=x=>x-Math.floor(x);
 const path=(n,f)=>Array.from({length:n},(_,i)=>f(i*tau/n,i));
 const geometry=new Map();
 function model(type){
  if(geometry.has(type))return geometry.get(type);
  const pts=[],faces=[],lines=[];
  const point=([x,y,z=0])=>pts.push([x,y,z])-1;
  function face(i,j,k){
   const a=pts[i],b=pts[j],c=pts[k];
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
   const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
   const n=Math.hypot(nx,ny,nz)||1;
   faces.push({i,j,k,nx:nx/n,ny:ny/n,nz:nz/n})
  }
  function line(a,b,weight=1){lines.push([point(a),point(b),weight])}
  // A pair of ridges gives these ornaments volume from either side.
  function gem(vertices,thick=.29,cx=0,cy=0){
   const loop=vertices.map(point),front=point([cx,cy,thick]),back=point([cx,cy,-thick]);
   loop.forEach((v,i)=>{const end=loop[(i+1)%loop.length];face(v,end,front);face(end,v,back)})
  }
  function strip(n,edges){
   let a,b;
   for(let i=0;i<=n;i++){
    const [c,d]=edges(i/n).map(point);
    if(i){face(a,b,c);face(c,b,d)}
    a=c;b=d
   }
  }
  const polar=(a,r,z=0)=>[cos(a)*r,sin(a)*r,z];
  const star=(n,r,inner)=>gem(path(2*n,(a,i)=>polar(a-PI/2,i%2?inner:r)),.22);
  function ring(radius,width){
   strip(18,s=>[polar(s*tau,radius-width,.12),polar(s*tau,radius,-.03)])
  }
  if(type==='flake'){
   star(6,.38,.21);
   for(const a of path(6,x=>x)){
    gem([polar(a-.6,.12),polar(a-.07,.60),polar(a,1.05),polar(a+.07,.60),polar(a+.6,.12)],.10,.5*cos(a),.5*sin(a));
    for(const dir of [-1,1])line(polar(a,.50,.08),polar(a+.30*dir,.82,.16),1.25)
   }
  }else if(type==='moon'){
   strip(16,s=>{
    const a=PI*(.32+s*1.36),z=.22*sin(s*PI);
    return [[cos(a),sin(a),z],[cos(a)+.54*sin(s*PI),sin(a)*(.77+.23*cos(tau*s)),z-.22*sin(s*PI)]]
   })
  }else if(type==='sun'){
   ring(.63,.10);star(4,1.18,.19);
   for(const a of path(4,x=>x+PI*.25))line(polar(a,.48),polar(a,.92,.16),1.15)
  }else if(type==='coin'){
   ring(1,.24);gem(path(12,a=>polar(a,.81,.04)),.12);
   for(const a of path(4,x=>x))line(polar(a,.5,.21),polar(a+PI/2,.5,.21),1.10)
  }else if(type==='rune'||type==='eye'){
   const eye=type==='eye';
   strip(eye?16:4,s=>{
    const x=cos(s*tau),y=sin(s*tau);
    return [[x*(eye?1.18:.82),y*(eye?.6:1.13),.06],[x*(eye?1.06:.63),y*(eye?.42:.84),-.12]]
   });
   gem([[0,-.55],[.21,0],[0,.55],[-.21,0]],.28);
   if(!eye){line([-.99,-.42],[0,.68,.05]);line([.99,-.42],[0,.68,.05])}
  }else if(type==='shield'){
   gem([[0,-1.03],[.82,-.72],[.73,.19],[.48,.65],[0,1.09],[-.48,.65],[-.73,.19],[-.82,-.72]],.51);
   line([0,-.95,.1],[0,.14,.53],1.2);line([0,.14,.53],[0,1.03,.07]);line([-.51,-.22,.31],[.51,-.22,.31])
  }else if(type==='blade'||type==='arrow'){
   if(type==='blade'){
    gem([[0,-1.48],[.24,-.56],[.19,.52],[-.19,.52],[-.24,-.56]],.17);
    gem([[-.62,.37],[0,.46],[.62,.37],[0,.76]],.21,0,.57);
    line([0,.5],[0,1.15],1.8);line([-.14,1.16],[.14,1.16],1.8)
   }else{
    gem([[0,-1.45],[.42,-.45],[0,-.65],[-.42,-.45]],.24,0,-.85);
    line([0,-.83],[0,1.16],1.4);
    for(const side of [-1,1])gem([[0,.77],[side*.31,.53],[side*.28,.95],[0,1.27]],.10,side*.14,.91)
   }
  }else if(type==='fang'||type==='ember'){
   strip(10,s=>{
    const x=type==='fang'?.45*cos((s-.85)*PI):.22*sin(1.95*tau*s);
    const y=2.55*s-1.42,w=sin(s*PI)*(.1+s*.48),z=sin(s*PI)*.22;
    return [[x-w,y,z],[x+w,y,z*.35-.2]]
   })
  }else if(type==='maple'){
   gem([[0,-1.13],[.23,-.52],[.55,-.77],[.51,-.23],[1.06,-.36],[.81,.10],[.88,.38],[.27,.55],[.35,.76],[0,.62],[-.35,.76],[-.27,.55],[-.88,.38],[-.81,.10],[-1.06,-.36],[-.51,-.23],[-.55,-.77],[-.23,-.52]],.25);
   line([0,.11,.26],[0,1.13,.14])
  }else if(['leaf','petal','quill'].includes(type)){
   const quill=type==='quill';
   function stem(s){return [sin(PI*s)*.21-.11,s*2.52-1.26,.29*cos(s*tau)]}
   for(const side of [-1,1])strip(7,s=>{
    const a=stem(s),w=(quill?.34:type==='petal'?.64:.52)*sin(PI*(quill?s*.98:s))**.81;
    return [a,[a[0]+w*side,a[1]+w*.09,a[2]+w*(.94+.5*side)]]
   });
   if(quill)for(const d of [-1,1])for(const s of [.35,.51,.66]){const a=stem(s);line(a,[a[0]+d*.28,a[1]-.23,a[2]+.29],.72)}
   if(type!=='petal')line(stem(.45),stem(1.11),.85)
  }else if(type==='drop'||type==='venom'){
   gem(path(10,a=>[sin(a)*.67*(1+.43*cos(a)),cos(a)-.36*sin(a*.5)**8]),.54,0,.26)
  }else if(type==='scale'){
   gem([[0,1.18],[.69,.06],[.72,-.5],[.45,-.91],[0,-1],[-.45,-.91],[-.72,-.5],[-.69,.06]],.53);
   line([-.52,-.54,.18],[0,.55,.31]);line([.52,-.54,.18],[0,.55,.31])
  }else if(type==='bolt'){
   strip(3,t=>[[[.13,-1.30],[.66,-1.30]],[[-.61,.11],[.03,-.12,.28]],[[-.10,.10,.25],[.52,-.20]],[[-.47,1.4],[-.42,1.4]]][Math.round(3*t)])
  }else if(type==='chip')gem([[-.19,-.97],[.48,-.29],[.19,.90],[-.45,.24]],.39);
  else if(type==='prism')gem([[0,-1.2],[.54,-.27],[.51,.64],[0,1.11],[-.51,.64],[-.54,-.27]],.57);
  else if(type==='pearl')gem(path(9,a=>polar(a,.89)),.84);
  else star(4,1.18,.24);
  const result={pts,faces,lines};geometry.set(type,result);return result
 }
 function material(hex){
  const rgb=hex.match(/\w\w/g).map(c=>parseInt(c,16));
  const shades=Array.from({length:48},(_,i)=>{
   const l=i/47,soft=.40+.6*min(1,l*1.6),shine=.86*unit((l-.5)*2)**1.4;
   return 'rgb('+rgb.map(x=>Math.round(x*soft+(255-x)*shine)).join(',')+')'
  });
  const halo=document.createElement('canvas');halo.width=halo.height=64;
  const g=halo.getContext('2d'),glow=g.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,hex);glow.addColorStop(.24,hex+'7c');glow.addColorStop(.63,hex+'20');glow.addColorStop(1,hex+'00');
  g.fillStyle=glow;g.fillRect(0,0,64,64);
  return {hex,halo,shades}
 }
 function ornament(mesh,pigment){
  const shape=model(mesh);
  return {
   shape,pigment,
   projected:shape.pts.map(()=>[0,0,0]),
   painter:shape.faces.map(face=>({face,z:0})),
   spin:['leaf','maple','petal','quill','chip','coin','fang'].includes(mesh),
   fast:['blade','arrow','bolt','fang'].includes(mesh)
  }
 }
 let stop=null;
 function mount(hero,spec){
  if(stop)stop();
  stop=null;
  const canvas=hero?.querySelector('canvas.specFx'),key=spec?.cls+'/'+spec?.id,style=looks[key];
  if(!canvas||!style)return;
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
  const [big,little,colour,accent,wind,speed,tilt]=style;
  const sky=hero.classList.contains("hero-home")?window.MidnightSky(hero,ctx):null;
  const illuminate=sky||window.AtlasLight.prepare(hero,hero.querySelector('.artFrame img'),spec,ctx);
  let seed=23;
  for(const c of key)seed=(seed*31+c.charCodeAt(0))%2147483647;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const primary=material(colour),secondary=material(accent);
  const dust=Array.from({length:92},(_,i)=>({
   u:random(),v:random(),z:random(),phase:random()*tau,
   size:.42+random()*1.04,rate:random()*.70+.65,colour:i%4?primary:secondary
  }));
  const motifs=Array.from({length:12},(_,i)=>({
   ...ornament(i%3===0||i===2?big:little,i%3===0||i===2?primary:secondary),
   index:i,phase:random()*tau,rate:.76+.49*random(),depth:random()-.5,
   lane:cycle(.23+.618034*i),start:cycle(.349*i+.11*random()),size:random(),a:random()*tau
  }));
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  let W=0,H=0,S=0,F=0,px=0,py=0,dx=0,dy=0,t=0,last=0,frame=0,dpr=1,mobile=false;
  let disposed=false,visible=false,sleep=false;
  const counter=[];
  const project=(x,y,z,at)=>{
   const k=F/(F-z);
   at[0]=W*.5+(x+px*z*.16)*k;
   at[1]=H*.5+(y+py*z*.115)*k;
   at[2]=k;
   return at
  };
  function position(o,clock){
   const i=o.index,a=o.phase+clock*o.rate;
   let p=cycle(o.start+.073*clock*o.rate),x=o.lane-.5,y=.52-p,z=o.depth*.55+.08*sin(.66*a);
   let turn=sin(a*.55)*.61+tilt,fade=min(1,p*9,(1-p)*9);
   if(i<2){
    // Slower paths around the two shoulders anchor the denser foreground.
    const side=i===0?1:-1;
    x=side*(.29+.078*sin(a*.54));y=(i===0?-.035:.11)+.16*cos(a*.63);
    z=.08+.103*cos(a*.54);fade=.92;
    if(o.fast)turn=side*.57+.29*sin(a*.74)
   }else if(wind==='orbit'||wind==='sink'){
    const q=o.a+clock*o.rate*(wind==='sink'?.68:.43);
    const r=wind==='sink'?1-.8*p:.7+.36*o.size;
    x=cos(q)*.42*r;
    y=.10+r*(sin(q)*.28+cos(q)*tilt*.46);
    z=.29*sin(q)*r;
    turn+=.24*sin(q);
    if(wind==='orbit')fade=1
   }else if(wind==='strike'){
    x=.56-1.12*p;y=(o.lane-.5)*.81+tilt*x*.82;
    z+=.14*(p-.5);turn=-(PI/2-tilt)+sin(a)*.12
   }else if(wind==='forge'){
    const sign=o.lane>.5?1:-1;
    x=sign*(.09+.44*p*(.45+o.size))+.037*sin(a*1.7);
    y=.56-1.95*p+(1.04+o.depth*.63)*p*p;
    turn+=a*.5
   }else if(wind==='breeze'||wind==='rain'){
    y=p*1.16-.58;
    x+=tilt*y+(wind==='rain'?.016:.068)*sin(a*.97);
    turn+=wind==='breeze'?.56*sin(a):.07*cos(a)
   }else if(wind==='storm'){
    y=p*1.21-.64;x+=tilt*y+.055*sin(a*.91);turn=tilt+.23*sin(a)
   }else if(wind==='tide'){
    x=.56-1.12*p;
    y=.08+(o.lane-.5)*.77+.12*sin(2*tau*p+o.a)+tilt*x;
    z+=.11*cos(a*.83)
   }else{
    x+=.05*cos(a*.67);y=.58-p*1.13;
    turn=.18*sin(a*.5)
   }
   o.x=x*W;o.y=y*H;o.z=z*S;
   o.sizePx=(big==="blade"||big==="shield"||big==="fang"?.62:.91)*min(1.25,max(.68,S/510))*(i===0?18.5:i===1?13:5.7+8.8*o.size);
   o.opacity=fade*(i<2?.92:.7)*(.86+.14*cos(a));
   o.turn=turn;o.aNow=a;
   counter.push(o)
  }
  function drawShape(o){
   const {x,y,z,shape,pigment,projected,painter,aNow,turn,sizePx:r}=o;
   const yaw=(o.spin?aNow*1.04:.67*sin(aNow*.85))+.28*px,pitch=.56*sin(aNow*.64)+.22*py;
   const ca=cos(yaw),sa=sin(yaw),cb=cos(pitch),sb=sin(pitch),cc=cos(turn),sc=sin(turn);
   // Rz(roll) Rx(pitch) Ry(yaw) rotates vertices and normals together.
   const m00=cc*ca-sc*sb*sa,m01=-sc*cb,m02=cc*sa+sc*sb*ca;
   const m10=sc*ca+cc*sb*sa,m11=cc*cb,m12=sc*sa-cc*sb*ca;
   const m20=-cb*sa,m21=sb,m22=cb*ca;
   const here=project(x,y,z,center);
   const fade=o.opacity*unit((here[0]+r)/(.09*W))*unit((W+r-here[0])/(.08*W))*unit((here[1]+r)/(.09*H))*unit((H+r-here[1])/(.11*H));
   if(fade<.03)return;
   for(let j=0;j<shape.pts.length;j++){
    const [u,v,w]=shape.pts[j];
    project(x+r*(u*m00+v*m01+w*m02),y+r*(u*m10+v*m11+w*m12),z+r*(u*m20+v*m21+w*m22),projected[j])
   }
   for(const f of painter){
    const {i,j,k}=f.face;
    f.z=projected[i][2]+projected[j][2]+projected[k][2]
   }
   painter.sort(byZ);
   const h=r*here[2]*2.33;
   ctx.globalAlpha=fade*.45;ctx.globalCompositeOperation='lighter';
   ctx.drawImage(pigment.halo,here[0]-h,here[1]-h,2*h,2*h);
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fade;
   for(const {face} of painter){
    const {i,j,k,nx,ny,nz}=face,p=projected[i],q=projected[j],r=projected[k];
    const u=m00*nx+m01*ny+m02*nz,v=m10*nx+m11*ny+m12*nz,w=m20*nx+m21*ny+m22*nz;
    const lambert=abs(-.34*u-.74*v+.58*w),glint=abs(-.19*u-.41*v+.89*w)**18;
    const light=unit(.15+.65*lambert+.46*glint+.13*(1-abs(w)));
    ctx.fillStyle=pigment.shades[Math.round(light*47)];
    ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.lineTo(r[0],r[1]);ctx.closePath();ctx.fill()
   }
   ctx.strokeStyle=pigment.shades[46];
   for(const [a,b,weight] of shape.lines){
    const p=projected[a],q=projected[b];
    ctx.lineWidth=max(.62,r/15*weight);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke()
   }
  }
  const byZ=(a,b)=>a.z-b.z,center=[0,0,0],point=[0,0,0];
  function sparks(clock){
   const n=mobile?35:dust.length;
   for(let i=0;i<n;i++){
    const o=dust[i],a=clock*o.rate+o.phase,p=cycle(o.v+clock*.064*o.rate);
    let x=o.u-.5,y=.53-p*1.08,z=.54*(o.z-.5)+.07*cos(a*.53);
    if(wind==='breeze'||wind==='rain'||wind==='storm'){y=-y;x+=tilt*y*.4}
    else if(wind==='strike'||wind==='tide'){x=.54-p*1.08;y=(o.u-.5)+x*tilt*.74+.062*cos(a)}
    else if(wind==='forge'){x*=.47+p;y=.56-1.81*p+.84*p*p}
    else if(wind==='sink'){
     x=(.5-.44*p)*cos(a);y=.06+(.4-.37*p)*sin(a);z=.23*sin(a)
    }
    const [l,h,k]=project(W*(x+.035*sin(a*.83)),H*y,S*z,point);
    if(l<0||l>W||h<0||h>H)continue;
    const pulse=.52+.48*sin(o.phase+clock*1.9),r=o.size*k*(.76+pulse*.44)*(mobile?.87:1);
    const alpha=min(1,p*12,(1-p)*12)*(.27+pulse*.63);
    ctx.globalAlpha=.54*alpha;ctx.drawImage(o.colour.halo,l-4*r,h-4*r,8*r,8*r);
    ctx.globalAlpha=alpha;ctx.fillStyle=o.colour.shades[36];
    ctx.beginPath();ctx.arc(l,h,r,0,tau);ctx.fill();
    if(pulse>.7&&i%7===0){
     ctx.globalAlpha=alpha*(pulse-.7)*2;
     ctx.fillRect(l-r*2.7,h-.4,r*5.4,.8);ctx.fillRect(l-.4,h-r*3.8,.8,r*7.6)
    }
   }
  }
  // Three-dimensional paths (including varying depth per sample) leave
  // a tapered, fading wake. These are isolated from the character artwork.
  function trails(clock){
   const count=mobile?28:40,angle=tilt*1.12,ca=cos(angle),sa=sin(angle);
   for(let j=0;j<3;j++){
    const pigment=j===1?secondary:primary,phase=clock*.65+j*tau/3;
    let u,v;
    for(let i=0;i<=count;i++){
     const f=i/count,t=phase+f*1.58;
     let x=(.35+.042*j)*cos(t),y=(.126+.018*j)*sin(t),z=.26*sin(t);
     let width=1;
     if(wind==='sink'){
      const d=(1.5-f)*.73;x*=d;y*=1.62*d;z*=d
     }else if(wind==='storm'){
      const n=Math.floor(i*12/count);
      const flash=.5+.5*sin(clock*2.35+j);
      y+=.043*flash*sin(n*14+j+clock*.44);width=.26+.85*flash
     }else if(wind==='strike'){
      x=.47-.94*f;y=.20*sin(phase)+.17-.3*j/2+.065*sin(t*2.1);
      z=.19*cos(phase-f);width=.6+.48*cos(phase*1.5)
     }else if(wind==='tide'||wind==='breeze'){
      x=.53-1.06*f;y=.18*sin(t*3.1)+.09*(j-1);z=.23*cos(t*3.1);
      width=.6+.39*cos(phase+f*2.7)
     }else if(wind==='light'||wind==='rain'||wind==='forge'){
      x=(j===1?1:-1)*(.34-.075*j)+.058*cos(t*2.1);y=.43-.92*f;
      if(wind==='forge')x+=.14*(j===1?1:-1)*f*f;
      z=.18*sin(t*1.7);width=.6+.41*cos(t*1.8)
     }
     const [a,b,k]=project(W*(x*ca-y*sa),H*(.13+x*sa+y*ca),z*S,point);
     if(i){
      const shape=sin(f*PI);
      const power=shape*(.30+sin(t*1.7+j)*.11)*width;
      ctx.strokeStyle=pigment.hex;ctx.globalAlpha=power*.27;ctx.lineWidth=k*shape*4.5+.05;
      ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(a,b);ctx.stroke();
      ctx.strokeStyle=pigment.shades[31];ctx.globalAlpha=power;ctx.lineWidth=.22+k*shape*1.26;ctx.stroke()
     }
     u=a;v=b
    }
   }
  }
  let mask;
  function draw(){
   ctx.clearRect(0,0,W,H);
   ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
   if(sky){sky(W,H,t,px,py);return}
   const clock=t*speed;
   ctx.globalAlpha=.7;trails(clock);sparks(clock);
   counter.length=0;
   for(let i=0;i<(mobile?8:motifs.length);i++)position(motifs[i],clock);
   for(const o of counter.sort(byZ))drawShape(o);
   // Leave the face in the upper centre completely clear at all times.
   ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-out';
   ctx.save();ctx.translate(.5*W,.30*H);ctx.scale(.31*W,.42*H);
   ctx.fillStyle=mask;ctx.fillRect(-1,-1,2,2);
   ctx.restore();ctx.globalCompositeOperation='source-over';illuminate(W,H,t,px,py)
  }
  function active(){
   return !(disposed||sleep||document.hidden||!visible||mq.matches||document.body.classList.contains('pause')||!W||!H)
  }
  function tick(now){
   frame=0;if(!active())return;
   if(!canvas.isConnected){release();return}
   if(!last||now-last>=(mobile?40:32)){
    const dt=last?min(.085,(now-last)/1000):0;
    t+=dt;last=now;
    const ease=1-Math.exp(-dt*6.2);
    px+=(dx-px)*ease;py+=(dy-py)*ease;
    draw()
   }
   frame=requestAnimationFrame(tick)
  }
  function check(){
   if(disposed)return;
   if(!active()){
    if(frame)cancelAnimationFrame(frame);
    frame=0;last=0;
    if(mq.matches)ctx.clearRect(0,0,W,H);
   }else if(!frame)frame=requestAnimationFrame(tick)
  }
  function onResize(){
   if(disposed)return;
   const w=canvas.clientWidth,h=canvas.clientHeight;
   const ratio=min(w<560?1.4:1.55,devicePixelRatio||1,sqrt(1300000/max(1,w*h)));
   if(w===W&&h===H&&Math.abs(dpr-ratio)<.005)return;
   W=w;H=h;S=min(W,H);F=max(W,H)*1.23;dpr=ratio;mobile=W<560;
   canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);
   mask=ctx.createRadialGradient(0,0,0,0,0,1);
   mask.addColorStop(0,'black');mask.addColorStop(.64,'black');mask.addColorStop(1,'transparent');
   if(visible&&!document.hidden&&!mq.matches&&W&&H)draw();
   check()
  }
  const register=new AbortController(),signal=register.signal;
  const resize='ResizeObserver' in window?new ResizeObserver(onResize):null;
  const watch=new MutationObserver(check);watch.observe(document.body,{attributes:true,attributeFilter:['class']});
  const intersection='IntersectionObserver' in window?new IntersectionObserver(entries=>{
   visible=entries[entries.length-1].isIntersecting;check()
  }):null;
  function bounds(){
   const r=canvas.getBoundingClientRect();
   visible=r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0;
   check()
  }
  function release(){
   if(disposed)return;
   disposed=true;
   cancelAnimationFrame(frame);watch.disconnect();resize?.disconnect();intersection?.disconnect();
   register.abort();ctx.clearRect(0,0,W,H);if(stop===release)stop=null
  }
  stop=release;
  hero.addEventListener('pointermove',ev=>{
   if(ev.pointerType!=='mouse'||!active())return;
   const r=canvas.getBoundingClientRect();
   if(!r.width||!r.height)return;
   dx=unit((ev.clientX-r.left)/r.width)*2-1;
   dy=unit((ev.clientY-r.top)/r.height)*2-1
  },{signal,passive:true});
  hero.addEventListener('pointerleave',()=>{dx=dy=0},{signal});
  document.addEventListener('visibilitychange',check,{signal});
  window.addEventListener('pagehide',()=>{sleep=true;check()},{signal});
  window.addEventListener('pageshow',()=>{sleep=false;bounds();onResize();check()},{signal});
  mq.addEventListener('change',check,{signal});
  window.addEventListener('resize',()=>{if(!intersection)bounds();onResize()},{signal,passive:true});
  if(intersection)intersection.observe(canvas);
  else window.addEventListener('scroll',bounds,{signal,passive:true});
  resize?.observe(canvas);
  bounds();onResize();
  return release
 }
 return {mount}
})();
