/* Night sky and a rotating belt of faceted crystal fragments. */
window.MidnightSky=(hero,g)=>{
 const {sin,cos,min,max,PI}=Math,wrap=x=>x-Math.floor(x);
 const mark=hero.querySelector('.midnight-mark'),frame=hero.querySelector('.artFrame');
 const sprite=(rgb)=>{
  const el=document.createElement('canvas');el.width=el.height=96;
  const c=el.getContext('2d'),d=c.createRadialGradient(48,48,0,48,48,48);
  for(const [p,a] of [[0,'ff'],[.11,'ca'],[.34,'6a'],[.64,'1f'],[1,'00']])d.addColorStop(p,'#'+rgb+a);
  c.fillStyle=d;c.fillRect(0,0,96,96);return el
 };
 const blue=sprite('6498ff'),white=sprite('eafaff'),gold=sprite('ffb36b'),purple=sprite('9267ff');
 function glow(img,x,y,r,a,h=r){
  g.globalAlpha=max(0,min(a,1));g.drawImage(img,x-r,y-h,r*2,h*2)
 }
 let cx,cy,r,w0,h0;
 function fit(w,h){
  const area=frame.getBoundingClientRect(),box=mark.getBoundingClientRect();
  cx=box.left+box.width*.5-area.left;cy=box.top+box.height*.5-area.top;r=box.width*.41;w0=w;h0=h
 }
 return function draw(w,h,t,px,py){
  if(w!==w0||h!==h0)fit(w,h);
  g.save();g.globalCompositeOperation='lighter';
  const unit=min(1.38,max(.54,r/209)),sky=.6+.26*sin(t*1.35);
  glow(purple,cx,cy,r*1.77,.68*sky);
  glow(blue,cx,cy-r*.78,r*.89,.35*sky);
  for(let i=0;i<122;i++){
   const k=wrap(i*.61803+.07),p=wrap(i*.1281+.2),phase=t*(.54+k)+i*12.23;
   const d=1/(1-.36*sin(i+t*.38)),z=unit*d,life=wrap(p+t*(.04+k*.044));
   const x=w*k+z*(px*14+cos(phase)*11),y=h*(1-life)+z*py*13;
   const a=sin(life*PI)*(.51+.47*sin(phase*1.32));
   const rad=z*(2.4+3.7*wrap(k*17));
   glow(i%6===0?gold:blue,x,y,rad*2.7,a*.78);
   glow(white,x,y,rad*.58,a);
   if(i%8===0){glow(white,x,y,rad*1.9,a,rad*.19);glow(white,x,y,rad*.17,a,rad*2.4)}
  }
  for(let j=0;j<3;j++){
   const spin=t*(j===0?.37:-.18)+2.12*j;
   const tilt=(.3+.14*cos(t*.62+j))*((j===0)?-1:1);
   const p=[],rr=(1.03+j*.16)*r;
   for(let i=0;i<43;i++){
    const u=i/42,a=spin+(j===0?-1:1)*u*1.98;
    const orbit=1/(1-.1*sin(a)),x=orbit*rr*cos(a),y=orbit*rr*(.94-j*.092)*sin(a);
    const X=cx+x*cos(tilt)-y*sin(tilt),Y=cy+y*cos(tilt)+x*sin(tilt);
    if(i===0){glow(j===2?purple:blue,X,Y,42*unit,.82);glow(white,X,Y,8*unit,.98);glow(white,X,Y,32*unit,.94,1.8*unit)}
    else{
     g.strokeStyle=j===1?'#e4b46e':'#9eb4ff';g.globalAlpha=(1-u)*.58;g.lineWidth=.42+unit*.91*(1-u);
     g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(X,Y);g.stroke()
    }
    p[0]=X;p[1]=Y
   }
  }
  for(let i=0;i<21;i++){
   const a=i*2.4+t*(i%3===0?-.086:.12),z=sin(a+i)*.37,d=1/(1-z),s=unit*d;
   const radius=r*(1.12+.32*wrap(i*.431)+z*.14);
   const x=cx+radius*cos(a)+px*16*z,y=cy+radius*.79*sin(a)+py*13*z;
   const spin=i+t*(.93+.26*sin(i)),size=(3+5*wrap(i*.63))*s;
   const dx=cos(spin)*size,dy=sin(spin)*size,k=.14+.26*Math.abs(cos(spin*1.3));
   glow(purple,x,y,size*3,.51);
   for(let side of [-1,1]){
    g.globalAlpha=.48+.31*cos(spin+side);g.fillStyle=side>0?'#abacff':'#7e60ff';
    g.beginPath();g.moveTo(x-dx,y-dy);g.lineTo(x-side*dy*k,y+side*dx*k);g.lineTo(x+dx,y+dy);g.closePath();g.fill()
   }
  }
  g.restore()
 }
};
