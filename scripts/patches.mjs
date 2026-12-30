import {TYPES} from "./analysis.mjs";
export function selection(s,key,data){
 return s[key+"Target"]==="roofs"?Uint8Array.from(data,v=>Number(v===TYPES.roof)):null;
}
// Distribute flames across occupied cells, including disconnected roof patches.
export function cityFire(fx,group,o,mask){
 const w=mask.width,h=mask.height,bytes=mask.getContext("2d").getImageData(0,0,w,h).data;
 const c=document.createElement("canvas");c.width=w;c.height=h;
 const ctx=c.getContext("2d"),unit=Math.min(w,h),step=Math.max(2,Math.round(unit*.016/Math.sqrt(o.density)));
 const points=[];
 for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
  let count=0,pos;
  for(let j=y;j<Math.min(h,y+step);j++)for(let i=x;i<Math.min(w,x+step);i++){
   if(bytes[(j*w+i)*4+3]>16&&fx.random()*++count<1)pos=[i+.5,j+.5,fx.random()*6.28];
  }
  if(pos)points.push(pos);
 }
 if(!points.length){fx.missing.push("Feuer · Auswahl und Bereiche prüfen");return}
 const sprite=fx.image(group,c);sprite.alpha=o.opacity;
 const motion=!canvas.photosensitiveMode&&!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
 const limit=fx.performance.profile==="eco"?550:1600;
 const stride=Math.max(1,points.length/limit);
 let last=-1;
 const frame=time=>{
  const n=motion?Math.floor(time*o.speed*18):0;if(n===last)return false;last=n;
  const t=n/18;ctx.clearRect(0,0,w,h);
  ctx.fillStyle="#ff490e";ctx.globalAlpha=.22;ctx.fillRect(0,0,w,h);
  for(let k=0;k<points.length;k+=stride){
   const [x,y,p]=points[Math.floor(k)],r=Math.max(1.5,unit*.013*o.size),a=t*6+p;
   const H=r*(1.3+.5*Math.sin(a)+.32*Math.sin(a*1.7)),dx=r*.43*Math.cos(a*.75);
   ctx.globalAlpha=.74+.22*Math.sin(a);
   const g=ctx.createRadialGradient(x,y,0,x,y,r*1.8);
   g.addColorStop(0,"#ffab17");g.addColorStop(1,"#e32b0000");
   ctx.fillStyle=g;ctx.fillRect(x-2*r,y-2*r,4*r,4*r);
   for(const f of [1,.51]){
    ctx.fillStyle=f===1?"#ff6014":"#fff295";ctx.beginPath();
    ctx.moveTo(x,y+r*.24);ctx.quadraticCurveTo(x-r*f,y,x+dx*f,y-H*f);
    ctx.quadraticCurveTo(x+r*f,y,x,y+r*.24);ctx.fill();
   }
   const u=(t*.62+p)%1;ctx.fillStyle="#ffdd70";ctx.globalAlpha=1-u;
   ctx.fillRect(x+r*Math.sin(a*.5),y-2.6*r*u,r*.14,r*.14);
  }
  ctx.globalAlpha=1;return true;
 };
 frame(0);fx.surfaces.push({frame,sprite});
}
