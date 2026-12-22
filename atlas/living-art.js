/* Lights follow the scene's emitters in image space. Frames are composited
 * with the perspective renderer, so one timeline owns pause, motion and culling. */
window.AtlasLight=(()=>{
 const {sin,cos,min,max,PI,exp}=Math;
 const mod=x=>x-Math.floor(x),clamp=x=>max(0,min(1,x));
 const colors=new Map();
 function canvas(w,h,read=false){
  const n=document.createElement('canvas');n.width=w;n.height=h;
  return n.getContext('2d',{willReadFrequently:read})
 }
 function spot(tint){
  if(colors.has(tint))return colors.get(tint);
  const c=canvas(128,128),r=c.createRadialGradient(64,64,0,64,64,64);
  for(const [a,k] of [[0,'ff'],[.09,'f3'],[.24,'a7'],[.5,'46'],[.78,'10'],[1,'00']])r.addColorStop(a,'#'+tint+k);
  c.fillStyle=r;c.fillRect(0,0,128,128);colors.set(tint,c.canvas);return c.canvas
 }
 const sparks=Array.from({length:68},(_,i)=>[mod(i*.618+.14),mod(i*.4142+.38),mod(i*.71+.67),mod(i*.1341+.15)]);
 function prepare(hero,img,spec,ctx){
  const home=hero.classList.contains('hero-home'),key=spec.cls+'-'+spec.id;
  const scene=home?['mist','49ffc4',43,56,95,21]:window.CardMotion?.scene(key);
  if(!scene)return ()=>{};
  const [kind,paint,X,Y,X2,Y2,paint2=paint]=scene;
  const flame=['fire','breath','soul','blood'].includes(kind),steel=['arrow','steel','poison','slash'].includes(kind);
  const fall=['petal','leaves','ice','poison'].includes(kind),magic=['shield','arcane','lunar','void','rock'].includes(kind);
  const classView=!home&&!hero.classList.contains('spec-hero');
  const trail=window.AtlasTrail.prepare(home?'home':key,classView?spec.cls:null,paint,false);
  const focus=key==='paladin-retribution';
  const flash=spot(paint),white=spot('fff7cf');
  let pw,ph,ox,oy,ax,ay,bx,by,D,W,H,mask,bloom,colour=spot(paint2),ratio=0;
  // Build a lighting pass at reduced resolution from surface reflectivity.
  // The original illustration and all its landmarks remain stationary.
  function sample(){
   const w=Math.min(490,Math.round(pw*.67)),h=Math.round(w/ratio);
   if(w<1||h<1)return;
   const source=canvas(w,h,true);source.drawImage(img,0,0,w,h);
   const p=source.getImageData(0,0,w,h),a=p.data;
   for(let j=0;j<a.length;j+=4){
    const u=j/4%w/w,v=Math.floor(j/4/w)/h;
    const r=a[j],g=a[j+1],b=a[j+2],hi=max(r,g,b),lo=min(r,g,b);
    const near=max(exp(-((u-X*.01)**2+(v-Y*.01)**2)*14),.88*exp(-((u-X2*.01)**2+(v-Y2*.01)**2)*18));
    const bright=clamp((hi-80)/130)*clamp((hi-lo+hi*.32)/125);
    a[j+3]=255*bright*min(1,near*1.35);
   }
   source.putImageData(p,0,0);mask=source.canvas;bloom=canvas(w,h)
  }
  function fit(w,h){
   W=w;H=h;ratio=img.naturalWidth/img.naturalHeight;
   const pos=getComputedStyle(img).objectPosition.split(' ').map(n=>parseFloat(n)*.01);
   pw=max(W,H*ratio);ph=pw/ratio;ox=(W-pw)*pos[0];oy=(H-ph)*pos[1];
   ax=ox+pw*X/100;ay=oy+ph*Y/100;bx=ox+pw*X2/100;by=oy+ph*Y2/100;
   D=min(1.38,max(.54,min(w/840,h/482)));
   sample()
  }
  function light(x,y,r,opacity,sprite=flash,scale=1){
   if(opacity<=.001||x+r<0||x-r>W||y+r*scale<0||y-r*scale>H)return;
   ctx.globalAlpha=clamp(opacity);ctx.drawImage(sprite,x-r,y-r*scale,r*2,r*scale*2)
  }
  function paintLight(t,pulse){
   if(!mask)return;
   const w=mask.width,h=mask.height;
   bloom.clearRect(0,0,w,h);bloom.globalCompositeOperation='source-over';bloom.globalAlpha=1;
   bloom.drawImage(mask,0,0);bloom.globalCompositeOperation='destination-in';
   const q=mod(t*(flame?.36:.238))*1.65-.38;
   const ray=bloom.createLinearGradient(w*(q-.2),h*.52,w*(q+.2),h*.28);
   for(let [n,a] of [[0,.03],[.3,.14],[.5,.9],[.7,.18],[1,.03]])ray.addColorStop(n,'rgba(255,255,255,'+a+')');
   bloom.fillStyle=ray;bloom.fillRect(0,0,w,h);
   ctx.globalAlpha=.07+pulse*(flame?.42:.28);ctx.drawImage(mask,ox,oy,pw,ph);
   ctx.globalAlpha=.72;ctx.drawImage(bloom.canvas,ox,oy,pw,ph)
  }
  function flare(x,y,size,energy){
   const r=size*D;
   light(x,y,r,energy*.64);
   light(x,y,r*1.48,energy*.84,white,.032);
   light(x,y,r*.067,energy*.74,white,8);
   light(x,y,r*.155,energy,white)
  }
  function stroke(points,width,a,color){
   ctx.beginPath();ctx.moveTo(points[0],points[1]);
   for(let j=2;j<points.length;j+=2)ctx.lineTo(points[j],points[j+1]);
   ctx.lineWidth=D*width;ctx.globalAlpha=clamp(a);ctx.strokeStyle='#'+color;ctx.stroke()
  }
  function lightning(t,x,y,side,strength){
   const p=[x,y],seed=Math.floor(t*13);
   for(let i=1;i<=27;i++){
    const u=i/27;
    const d=(22*sin(seed+i*14.23)+12*sin(i*7.72+seed*3.1))*sin(u*PI);
    p.push(x+side*D*(78*u+23*sin(12*u)+d),y-u*(y+12));
   }
   stroke(p,10,.18*strength,paint);stroke(p,3,.75*strength,paint);stroke(p,1.3,strength,'f4fdff');
   for(const j of [16,32,42]){
    const a=p[j],b=p[j+1];
    stroke([a,b,a-side*24*D,b-21*D,a-side*20*D,b-26*D,a-side*57*D,b-52*D],1.2,strength*.76,paint)
   }
  }
  function rune(t,x,y,radius,roll,tilt,flow){
   const pad=PI*.18,angle=t*flow;
   for(let j=0;j<4;j++){
    const a0=j*PI*.5+angle;let x0,y0;
    for(let i=0;i<19;i++){
     const a=a0-i*.073,z=sin(a)*.24*tilt;
     const r=radius*D/(1-z),v=r*sin(a)*(.92-tilt*.46),u=r*cos(a);
     const X=x+cos(roll)*u-sin(roll)*v,Y=y+sin(roll)*u+cos(roll)*v;
     const l=(1-i/19)*(.65+.2*cos(a+pad));
     if(i===0){light(X,Y,25*D,l);light(X,Y,6*D,l,white)}
     else {const p=[x0,y0,X,Y];stroke(p,5,.24*l,paint);stroke(p,.75+1.1*l,l,'fff6d8')}
     x0=X;y0=Y
    }
   }
  }
  function arc(t,x,y,r,phi,water){
   for(let j=0;j<3;j++){
    const p=[],speed=t*1.82+j*1.13;
    for(let i=0;i<=36;i++){
     const q=i/36,rot=q*7.4-speed,scale=1/(1-.15*cos(rot));
     const u=r*D*q,v=r*D*(q*q*.30+sin(rot)*.12*sin(PI*q))*scale;
     p.push(x+u*cos(phi)-v*sin(phi),y+v*cos(phi)+u*sin(phi));
     if(i===Math.floor(mod(t*.39+j/3)*36))light(p.at(-2),p.at(-1),27*D,.68)
    }
    stroke(p,water?17:8,.078,paint);stroke(p,water?3:1.55,.29+.15*sin(speed),paint)
   }
  }
  // Light flecks move in front of the armour, below the face. The near
  // particles travel further in screen space than the distant, dimmer ones.
  function foreground(t,px,py){
   const natural=['leaves','petal','mist','amber'].includes(kind);
   const count=natural?13:flame?31:21;
   const rises=flame||['storm','holy','shield','void','rock','arcane'].includes(kind);
   for(let i=0;i<count;i++){
    const [u,v,z,rate]=sparks[i],dir=i%2===0?1:-1;
    const age=mod(u+t*(.095+rate*.095)*(flame?1.54:1));
    const a=age*PI,b=t*(1.44+z)+u*71,k=1/(1-(z-.42)*.78),w=D*k;
    const x=(home?.4:.23)*W+W*(home?.62:.79)*(dir===1?age:1-age)+w*(px*23+sin(b)*11);
    const y=H*(rises?.95-age*(.42+.45*v):.45+.33*v+.26*(age-.44))+w*(sin(b*.84)*(18+rate*16)+py*10);
    const glow=sin(a)*(.55+.4*z)*clamp((y/H-.36)*10+Math.abs(x/W-.51)*5-1);
    if(!(glow>.06)||x<0||x>W||y<0||y>H)continue;
    const r=(natural?7.4:flame?3.5:2.6)*w*(.74+.46*v);
    light(x,y,r*4,.64*glow,i%2?colour:flash);
    if(natural){
     const roll=b+.55*sin(b),vx=r*cos(roll),vy=r*sin(roll),s=.13+.33*Math.abs(sin(roll*.8));
     for(const side of [-1,1]){
      ctx.globalAlpha=glow*(side>0?.96:.61);ctx.fillStyle=side>0?'#'+paint:'#'+paint2;
      ctx.beginPath();ctx.moveTo(x-vx,y-vy);
      ctx.quadraticCurveTo(x-2*side*vy*s,y+2*side*vx*s,x+vx,y+vy);ctx.fill()
     }
    }else{
     ctx.globalAlpha=glow;ctx.fillStyle=flame?'#ffd36a':'#'+paint;
     ctx.beginPath();ctx.ellipse(x,y,r*.44,r*(flame?1.63:1.04),dir*.93+.36*cos(b),0,2*PI);ctx.fill();
     if(!flame&&i%5===1)light(x,y,r*3.1,glow,white,.16)
    }
   }
  }
  function particles(t,px,py){
   for(let i=0;i<(W<600?32:59);i++){
    const [u,v,z,rate]=sparks[i],age=mod(t*(.26+rate*.41)+u),a=age*PI;
    const use=i%3!==0||steel;
    const P=use?ax:bx,Q=use?ay:by;
    const depth=1/(1-(z-.5)*.81),w=D*depth;
    const drift=(v-.5)*147*age+sin(age*6+u*51+t)*13;
    const dx=((z-.5)*95+drift)*w,dy=(fall?1:-1)*w*(age*(52+v*116)+age*age*42);
    const x=P+dx+px*17*age,y=Q+dy+py*11*age;
    const alpha=sin(a)*(.53+.45*z);
    const radius=(.9+z*2.7)*w;
    light(x,y,5*radius,.65*alpha,use?flash:colour);
    light(x,y,radius*1.14,alpha,white,1.4);
    if(flame&&i%3===0)stroke([x,y,x-dx*.042,y+7*w],1.4,.75*alpha,'ffdf7b')
   }
  }
  // Buoyant, turbulent emissive plumes. A point starts near a lit edge,
  // broadens with the updraft, then splits and cools. No texture deformation.
  function fire(t,x,y,sprite,wide,energy){
   const r=D*(wide?110:74);
   for(let i=0;i<34;i++){
    const [u,v,z,k]=sparks[i],q=mod(u+t*(.65+k*.55)),swirl=t*2.3+v*17;
    const base=sin(v*34)*r*.8;
    const h=(.63+z*.81)*q,dx=base*(1-q*.39)+r*(sin(swirl+h*5)*.12+.14*q);
    const R=r*(.44-.32*q)*(.64+.55*z);
    light(x+dx,y-h*r*.94+r*.3,R,energy*(1-q)*.42,sprite,1.1+.75*q);
    if(i%4===0)light(x+dx,y-h*r+r*.2,R*.44,energy*(1-q)*.5,white,1.6)
   }
  }
  return function draw(w,h,t,px,py){
   if(!img.complete||!img.naturalWidth||w<2||h<2)return;
   if(w!==W||h!==H||!ratio)fit(w,h);
   ctx.save();ctx.globalCompositeOperation='lighter';
   const pulse=clamp(.49+.33*sin(t*2.4)+.14*sin(t*5.2)+(flame?.09*sin(t*13.4):0)),wave=.5+.5*cos(t*2.9);
   paintLight(t,pulse);
   light(ax,ay,(125+66*pulse)*D,.22+.29*pulse);light(bx,by,(115+46*wave)*D,.13+.27*wave,colour);
   const camp=key==='shaman-elemental';
   if(flame||camp){
    fire(t,camp?bx:ax,camp?by:ay,camp?colour:flash,focus||kind==='fire',.58+.42*pulse);
    if(focus||key==='warrior-fury')fire(t+1.4,bx,by,colour,true,.66+.32*wave);
    if(kind==='breath')arc(t,ax,ay,.54*min(H,W)/D,-.24,true);
    if(focus)flare(ax,ay,97,.36+.63*wave);
   }
   if(kind==='storm'){
    for(let q=0;q<(camp?1:2);q++){
     const s=.11+.85*clamp(cos(t*2.7+q*2.18))**6;
     lightning(t,q?bx:ax,q?by:ay,q?1:-1,s);light(q?bx:ax,q?by:ay,203*D,s*.52)
    }
   }
   if(magic){
    rune(t,ax,ay,kind==='shield'?101:80,-.48,.63+.21*sin(t*.4),.79);
    rune(t,ax,ay,kind==='shield'?86:63,.49,.5+.28*cos(t*.64),-.92)
   }
   if(steel){
    const k=mod(t*.47),x=ax+(bx-ax)*k,y=ay+(by-ay)*k;
    flare(x,y,75,sin(k*PI));stroke([x,y,x-(bx-ax)*.12,y-(by-ay)*.12],2,.58*sin(k*PI),paint)
   }
   if(kind==='holy'||kind==='ice'||kind==='amber'||kind==='petal'||kind==='leaves'){
    flare(ax,ay,88,.25+.75*pulse);flare(bx,by,63,.12+.5*wave)
   }
   if(['water','mist','wind','smoke','ice','soul'].includes(kind)){
    arc(t,ax,ay,home?157:214,home?-1.28:-1.6+.24*sin(t),kind==='water');
    arc(t*.7,bx,by,176,-3.3+.3*cos(t*.48),false)
   }
   trail(ctx,t,ox,oy,pw,ph);
   particles(t,px,py);foreground(t,px,py);
   ctx.restore()
  }
 }
 return{prepare}
})();
