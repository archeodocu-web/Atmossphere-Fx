const turn=Math.PI*2;
const clamp=n=>Math.max(0,Math.min(1,n));

// Build warped cell boundaries once. Only the heat and moving embers change per frame.
export function crust(density,scale){
 const c=document.createElement("canvas");c.width=c.height=256;
 const ctx=c.getContext("2d"),im=ctx.createImageData(256,256);
 const hash=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758;return a-Math.floor(a)};
 const cells=Math.min(40,11*Math.sqrt(density)/scale);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const u=(x+4*Math.sin(y*.08)+1.4*Math.cos(x*.21+y*.17))*cells/256;
  const v=(y+3*Math.sin(x*.11)+1.4*Math.sin(y*.32-x*.15))*cells/256;
  let a=10,b=10;
  for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++)for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++){
   const dist=(i+.1+.8*hash(i,j)-u)**2+(j+.1+.8*hash(j,i+7)-v)**2;
   if(dist<a){b=a;a=dist}else if(dist<b)b=dist;
  }
  const grain=hash(x,y),heat=Math.exp(-Math.max(0,b-a)*9)*(.78+.22*Math.sin(x*.07+y*.04));
  const stone=8+grain*21+Math.sin(x*.12+y*.05)*5;
  im.data.set([stone+heat*390,stone*.5+heat**2*228,stone*.55+heat**4*87,255],(y*256+x)*4);
 }
 ctx.putImageData(im,0,0);return c;
}
export function magma(ctx,rock,seeds,t,U,L,scale,bounded){
 const diameter=bounded?L*1.04:U*Math.min(.58,.32*scale);
 const R=diameter*.5;
 ctx.save();
 if(!bounded){
  ctx.beginPath();
  for(let j=0;j<100;j++){
   const a=j*turn/100,r=R*(.9+.08*Math.sin(5*a)+.06*Math.cos(9*a)+.035*Math.sin(a*16));
   ctx.lineTo(r*Math.cos(a),r*.78*Math.sin(a));
  }
  ctx.closePath();ctx.shadowColor="#ff5400";ctx.shadowBlur=6;ctx.strokeStyle="#ff8d32";ctx.lineWidth=1.5;ctx.stroke();ctx.shadowBlur=0;ctx.clip();
 }
 ctx.drawImage(rock,-R,-R,diameter,diameter);
 ctx.globalCompositeOperation="lighter";
 for(const [a,b,d] of seeds.slice(0,35)){
  const x=diameter*((a+t*.048)%1-.5),y=diameter*(b-.5+.02*Math.sin(t+a*45)),r=diameter*(.035+d*.07);
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"#ff4a0075");g.addColorStop(1,"#b21c0000");
  ctx.globalAlpha=.6+.35*Math.sin(a*25+t*1.7);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  ctx.strokeStyle="#ffdf86";ctx.lineWidth=.8;ctx.beginPath();ctx.arc(x,y,r*.16*((a+t*.42)%1),0,turn);ctx.stroke();
 }
 ctx.restore();
}
export function frost(ctx,seeds,t,W,H,U,scale,density,motion){
 for(const [a,b,d] of seeds.slice(0,Math.ceil(24*density))){
  const age=motion?(b+t*.058)%1:.65;
  const reach=clamp(age*2.7),R=U*(.035+.105*d)*scale;
  ctx.save();ctx.translate((a-.5)*W,(b-.5)*H);ctx.rotate(d*turn);
  ctx.globalAlpha=clamp(age*8)*clamp((1-age)*6);
  const haze=ctx.createRadialGradient(0,0,0,0,0,R);
  haze.addColorStop(0,"#72d6ff62");haze.addColorStop(1,"#8acfff00");
  ctx.fillStyle=haze;ctx.fillRect(-R,-R,R*2,R*2);
  for(let i=0;i<6;i++){
   ctx.rotate(turn/6);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(R*reach,0);
   for(let j=1;j<7;j++){
    const at=j/8,len=R*Math.min(.3*(1-at)+.03,Math.max(0,reach-at));
    if(!len)continue;
    for(const sign of [-1,1]){
     ctx.moveTo(R*at,0);ctx.lineTo(R*at+len*.5,sign*len*.866);
     if(len>5){ctx.moveTo(R*at+len*.27,sign*len*.47);ctx.lineTo(R*at+len*.57,sign*len*.47)}
    }
   }
   ctx.lineWidth=Math.max(.85,R*.043);ctx.strokeStyle="#67c9f79e";ctx.stroke();
   ctx.lineWidth=Math.max(.45,R*.016);ctx.strokeStyle="#ecfdff";ctx.stroke();
  }
  ctx.restore();
 }
}
export function discharge(line,key,seeds,t,W,H,U,scale,density,motion){
 const strike=key==="bolt",size=Math.min(1,Math.max(.05,scale));
 if(strike&&motion&&t%3>.32)return;
 const count=strike?Math.ceil(density):Math.ceil(density*7);
 for(let i=0;i<count;i++){
  const [a,b,d]=seeds[i],length=strike?H*size:U*size*(.07+d*.13);
  const x=strike&&!i?0:W*(a-.5)*.8,y=strike?0:(H-length)*(b-.5);
  const angle=strike?0:d*turn,dx=Math.sin(angle),dy=Math.cos(angle);
  const pts=Array.from({length:23},(_,j)=>{
   const noise=Math.sin((j+1)*124.72+(i+1)*3.1+Math.floor(t*9))*1354;
   const drift=length*(.047*(noise-Math.floor(noise)-.5)+.038*Math.sin(j*.52+i)+.009*Math.cos(j*2.52+i));
   const along=length*(j/22-.5);
   return [x+along*dx+drift*dy,y+along*dy-drift*dx];
  });
  const width=Math.max(.6,Math.min(1.6,length*.011));
  line(pts,"#5165ff44",width*5);line(pts,"#93b7ff99",width*2.4);line(pts,"#effaff",width);
  for(const j of [6,13]){
   const [px,py]=pts[j],side=j===6?1:-1;
   line([pts[j],[px+side*length*.05,py+length*.04],[px+side*length*.04,py+length*.08],[px+side*length*.11,py+length*.12]],"#c6deffce",width*.7);
  }
 }
}
