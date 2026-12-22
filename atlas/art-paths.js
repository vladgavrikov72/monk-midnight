/* Tracks in percent of each original painting. The last line of a class
   scene highlights a second detail in the class portrait. No video downloads. */
window.AtlasPaths=(()=>{
 const tracks={
  'home':[
   ['mist',42,57,51,54,49,93,76,80],['leaf',94,18,101,49,89,70,70,66],
   ['mist',49,94,64,78,79,107,93,75]],
  'death-knight-blood':[
   ['edge',75,60,78,40,89,32,99,34],['blood',93,54,97,68,83,74,89,90],
   ['blood',6,91,16,74,26,91,23,71]],
  'death-knight-frost':[
   ['ice',27,74,14,79,16,91,4,99],['ice',83,74,90,80,95,84,104,89]],
  'death-knight-unholy':[
   ['soul',39,57,21,48,30,85,5,85],['soul',92,58,77,52,98,35,92,18]],
  'demon-hunter-devourer':[
   ['void',82,16,91,32,63,29,69,4],['void',61,64,47,45,38,77,31,86],['edge',95,77,103,63,93,39,85,42]],
  'demon-hunter-havoc':[
   ['edge',73,45,86,47,95,57,99,84],['fel',7,66,2,43,20,45,25,24],['edge',16,93,38,86,51,98,65,101]],
  'demon-hunter-vengeance':[
   ['fire',85,84,101,59,80,49,84,26],['fire',14,84,2,60,19,45,6,22]],
  'druid-balance':[
   ['star',79,12,60,18,90,28,67,39],['mist',66,40,50,45,70,80,99,73]],
  'druid-feral':[
   ['mist',77,11,101,8,105,47,84,64],['leaf',77,69,65,84,85,100,103,80]],
  'druid-guardian':[
   ['leaf',13,6,0,45,38,40,2,85],['breath',84,40,95,26,96,60,110,36]],
  'druid-restoration':[
   ['leaf',74,46,99,29,63,10,90,0],['mist',74,46,51,60,90,79,105,56],['leaf',52,4,32,-1,37,44,8,51]],
  'evoker-augmentation':[
   ['star',15,45,33,12,42,61,9,65],['star',85,48,93,32,108,31,100,50],['rock',83,56,79,73,91,84,102,65]],
  'evoker-devastation':[
   ['breath',64,22,82,24,86,8,105,13],['fire',65,22,78,11,92,30,103,19],['fire',13,54,2,40,19,35,10,12]],
  'evoker-preservation':[
   ['mist',79,38,46,10,39,55,94,64],['leaf',77,38,107,15,111,75,71,77]],
  'hunter-beast-mastery':[
   ['leaf',4,14,20,47,5,64,15,79],['edge',73,44,72,53,75,61,70,67],['leaf',99,13,91,26,87,63,101,72]],
  'hunter-marksmanship':[
   ['edge',37,42,61,43,76,45,99,47],['star',96,47,97,36,82,30,83,10]],
  'hunter-survival':[
   ['fire',80,67,73,57,95,51,85,36],['edge',72,72,76,51,82,22,91,5]],
  'mage-arcane':[
   ['star',16,54,8,95,51,64,74,23],['star',74,23,69,-4,102,8,95,43],['star',95,43,88,67,69,53,74,23]],
  'mage-fire':[
   ['fire',76,67,61,64,78,39,92,67],['fire',89,60,99,95,55,98,65,57],['fire',94,69,108,35,75,36,64,22]],
  'mage-frost':[
   ['ice',22,28,33,6,19,1,16,-6],['ice',26,28,34,48,6,44,0,22],['ice',88,61,92,47,104,34,99,18]],
  'monk-brewmaster':[
   ['leaf',18,12,1,39,18,62,7,83],['star',74,34,83,25,84,53,66,45],['leaf',91,4,80,21,96,41,95,70]],
  'monk-mistweaver':[
   ['mist',19,46,4,53,15,12,37,34],['mist',89,29,74,10,87,5,97,27],['leaf',90,35,87,65,70,79,100,88]],
  'monk-windwalker':[
   ['wind',11,44,15,81,69,65,94,88],['wind',88,20,77,4,55,12,66,28],['wind',9,79,32,94,72,45,108,76]],
  'paladin-holy':[
   ['sun',68,58,82,19,101,34,94,50],['sun',68,58,69,83,81,93,99,73],['sun',79,11,76,28,64,41,68,58]],
  'paladin-protection':[
   ['edge',0,58,13,41,17,45,25,32],['edge',25,32,35,43,41,42,51,48],
   ['sun',29,15,46,-7,84,-1,65,20],['sun',20,71,37,64,46,59,65,69]],
  'paladin-retribution':[
   ['fire',16,28,14,12,5,12,0,3],['sun',15,27,23,39,7,39,2,31],
   ['fire',84,24,66,20,78,14,67,-6],['fire',85,26,99,41,96,13,103,-2],
   ['edge',54,49,68,35,86,49,84,70],['sun',84,24,99,40,89,63,103,69]],
  'priest-discipline':[
   ['sun',72,39,86,25,98,62,97,91],['sun',43,6,66,2,87,24,92,55]],
  'priest-holy':[
   ['sun',14,68,28,75,41,88,72,103],['sun',92,16,81,9,78,2,74,-9],['sun',11,68,-5,74,13,92,24,98]],
  'priest-shadow':[
   ['void',78,11,99,37,72,30,71,57],['void',71,57,55,87,93,81,85,51],['void',77,66,93,63,97,83,98,93]],
  'rogue-assassination':[
   ['edge',32,80,42,78,49,75,54,69],['venom',42,78,42,84,42,86,42,99],
   ['edge',77,58,86,66,91,71,97,70],['venom',90,69,91,75,89,79,90,95]],
  'rogue-outlaw':[
   ['edge',59,99,79,90,88,81,96,69],['smoke',13,4,15,14,5,20,1,-1],['sun',68,31,74,26,86,31,101,24]],
  'rogue-subtlety':[
   ['smoke',56,79,42,82,31,105,1,85],['smoke',15,33,0,47,45,51,0,71],['edge',70,69,62,73,51,83,39,94]],
  'shaman-elemental':[
   ['bolt',17,72,12,48,35,56,32,40],['fire',92,65,80,47,104,38,94,20,'ff7b13'],['bolt',16,72,7,48,-2,75,-6,39]],
  'shaman-enhancement':[
   ['bolt',14,47,11,30,23,15,7,-4],['bolt',91,63,75,33,100,33,83,5],['bolt',91,63,77,69,81,45,69,37]],
  'shaman-restoration':[
   ['water',14,54,42,52,44,122,90,64],['water',90,64,58,93,48,101,15,54],['water',14,54,6,38,9,53,0,35]],
  'warlock-affliction':[
   ['soul',22,30,14,3,44,8,39,12],['soul',39,12,65,20,36,40,49,54],['mist',27,59,3,54,11,34,22,30]],
  'warlock-demonology':[
   ['void',16,67,0,42,22,50,31,25],['void',31,25,23,-6,12,22,7,8],['void',76,49,95,61,96,33,94,11]],
  'warlock-destruction':[
   ['fel',14,40,22,21,1,25,4,-3],['fel',15,40,42,28,11,9,26,1],['fel',83,16,97,5,67,3,65,24]],
  'warrior-arms':[
   ['edge',64,72,75,55,83,42,99,22],['fire',79,85,91,61,93,67,104,36],['leaf',0,33,22,53,11,85,34,94]],
  'warrior-fury':[
   ['fire',13,24,0,20,8,9,10,-8],['fire',89,33,101,25,82,22,96,-1],['edge',84,24,92,21,99,36,98,49]],
  'warrior-protection':[
   ['edge',56,86,49,45,81,8,99,42],['edge',57,78,58,45,81,26,98,53],['star',80,65,76,50,90,49,94,77]]
 };
 const crests={
  warrior:['edge',22,37,35,15,41,46,43,49,'ffe4ac'],
  paladin:['sun',65,69,80,58,93,72,106,38,'fff9ae'],
  hunter:['star',83,10,98,28,74,49,59,49,'a3efff'],
  rogue:['venom',48,76,49,81,47,96,48,99,'bcff33'],
  priest:['void',77,11,68,-4,98,-2,88,21,'d37bff'],
  shaman:['bolt',17,72,24,87,31,68,39,92,'72e7ff'],
  mage:['fire',76,67,84,33,45,42,68,79,'ffb931'],
  warlock:['fel',13,40,37,37,24,15,46,26,'afff36'],
  monk:['mist',89,29,70,58,54,108,19,46,'7dffc2'],
  druid:['leaf',76,42,60,79,82,79,97,53,'88ff62'],
  'death-knight':['blood',18,62,4,39,9,63,-7,12,'f92c40'],
  'demon-hunter':['fel',38,35,49,42,45,55,56,60,'a1ff39'],
  evoker:['fire',89,12,99,33,75,34,109,57,'ffac29']
 };
 return (key,cls)=>cls&&crests[cls]?[...tracks[key],crests[cls]]:tracks[key]
})();

/* Moving highlights along curved surfaces. A separate, wider layer follows
   the same spline, with depth and turbulence for ribbons, jets and sparks. */
window.AtlasTrail=(()=>{
 const {PI,sin,cos,min,max,abs}=Math,wrap=x=>x-Math.floor(x);
 const TAU=2*PI;
 const sprites=new Map();
 function sprite(rgb){
  if(sprites.has(rgb))return sprites.get(rgb);
  const el=document.createElement('canvas');el.width=el.height=80;
  const c=el.getContext('2d'),g=c.createRadialGradient(40,40,0,40,40,40);
  for(const [offset,a] of [[0,'ff'],[.11,'e6'],[.35,'79'],[.64,'26'],[1,'00']])g.addColorStop(offset,'#'+rgb+a);
  c.fillStyle=g;c.fillRect(0,0,80,80);sprites.set(rgb,el);return el
 }
 function prepare(key,cls,base,small){
  const paths=window.AtlasPaths(key,cls);
  if(!paths)return ()=>{};
  const routes=paths.map(([mode,x0,y0,x1,y1,x2,y2,x3,y3,tint=base],j)=>{
   const linear=['edge','sun','venom','ice'].includes(mode),bolt=mode==='bolt',hot=['fel','blood','breath','fire'].includes(mode);
   const leaf=mode==='leaf',soft=mode==='smoke'||mode==='mist';
   const rate=(bolt?.93:hot?.64:mode==='wind'?.48:leaf?.22:linear?.41:.33)*(1-.035*j);
   const size=bolt?8:linear?1:hot?9:leaf?19:soft?13:7;
   const glow=sprite(tint),warm=sprite('fff7cf');
   return function track(g,t,ox,oy,pw,ph,D){
    const time=t*rate+.257*j+.03;
    const pulse=.5+.5*cos(time*TAU),speed=bolt?Math.floor(t*13):time*7;
    const power=bolt?.16+.84*pulse**6:.64+.29*sin(time*6+j);
    const count=small?12:bolt?25:38;
    let lastX=0,lastY=0;
    for(let i=0;i<=count;i++){
     const a=i/count,b=1-a,u=b*b*b,v=3*b*b*a,w=3*b*a*a,z=a*a*a;
     const depth=1/(1-.15*sin(a*7-time*3));
     const taper=sin(PI*a),vortex=a*(hot?13:9)-speed;
     const jitter=linear?0:bolt?2.3*sin(i*38+speed*3.57):sin(vortex)+.45*sin(vortex*1.72+3);
     const shift=size*D*taper*depth;
     const x=ox+.01*pw*(u*x0+v*x1+w*x2+z*x3)+shift*(.52*cos(vortex)+.29*jitter);
     const y=oy+.01*ph*(u*y0+v*y1+w*y2+z*y3)+shift*jitter;
     const charge=wrap(time-a),wave=bolt?power:max(0,1-charge*2.7)**2;
     const k=depth*(.46+.54*taper);
     if(i&&!leaf){
      const f=bolt?power:((hot?.28:.12)*power+wave*.99)*k;
      const weight=(hot?22:linear?7:bolt?7:soft?30:14)*D;
      g.beginPath();g.moveTo(lastX,lastY);g.lineTo(x,y);
      g.strokeStyle='#'+tint;g.globalAlpha=f*.24;g.lineWidth=max(.7,weight*k);g.stroke();
      g.globalAlpha=min(1,f*.75);g.lineWidth=max(.72,(hot?5:soft?4:2.55)*D*k);g.stroke();
      g.globalAlpha=min(1,f*(soft?.5:.91));g.strokeStyle='#fff9dc';g.lineWidth=max(.52,1.3*D*k);g.stroke()
     }
     if(!leaf&&i%2===0&&(wave>.08||soft||hot)){
      const radius=D*(soft?49:hot?34:24)*k;
      g.globalAlpha=min(1,(wave*.77+(soft?.13:hot?.18:0))*k);
      g.drawImage(glow,x-radius,y-radius,radius*2,radius*2);
      if(wave>.47){
       const r=radius*(soft?.13:.24);
       g.globalAlpha=wave*taper;g.drawImage(warm,x-r,y-r,2*r,2*r)
      }
     }
     lastX=x;lastY=y;
    }
    const n=small?4:leaf?10:hot?24:13;
    for(let i=0;i<n;i++){
     const seed=wrap(.61803*i+.127*j),angle=seed*42+t*(1.8+seed),a=wrap(time*(.74+.4*seed)+seed);
     const b=1-a,u=b*b*b,v=3*b*b*a,w=3*b*a*a,z=a*a*a;
     const depth=1/(1-.32*cos(angle*.77)),k=D*depth;
     const radius=(leaf?30:hot?26:linear?7:19)*k;
     const alpha=sin(PI*a)*(.56+.42*seed);
     const x=ox+.01*pw*(u*x0+v*x1+w*x2+z*x3)+sin(angle+2.7*a)*radius;
     const y=oy+.01*ph*(u*y0+v*y1+w*y2+z*y3)+radius*(cos(angle+.2)-(hot?a*1.4:0));
     const r=(leaf?9:hot?4:2.7)*k*(.47+seed*.68);
     g.globalAlpha=.6*alpha;g.drawImage(glow,x-4*r,y-4*r,8*r,8*r);
     if(leaf||mode==='ice'||mode==='rock'){
      const l=r*(leaf?1:2.4),h=l*(.08+.43*abs(sin(angle*1.14)));
      const dx=l*cos(angle),dy=l*sin(angle),nx=-h*sin(angle),ny=h*cos(angle);
      for(const side of [1,-1]){
       g.fillStyle=side>0?'#'+tint:'#ffefd4';g.globalAlpha=alpha*(side===1?1:.79);
       g.beginPath();g.moveTo(x-dx,y-dy);g.quadraticCurveTo(x+nx*side*2,y+ny*side*2,x+dx,y+dy);g.closePath();g.fill()
      }
     }else{
      g.globalAlpha=alpha;g.fillStyle=hot?'#ffeb99':'#fff8e7';
      g.beginPath();g.ellipse(x,y,r*.54,r*(hot?1.67:.89),.55*cos(angle),0,TAU);g.fill()
     }
    }
   }
  });
  return function paint(g,t,ox,oy,pw,ph){
   const D=max(small?.25:.42,min(1.43,pw/900));
   g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
   for(const render of routes)render(g,t,ox,oy,pw,ph,D);
   g.restore()
  }
 }
 return{prepare}
})();
