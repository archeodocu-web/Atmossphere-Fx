import {crust,magma,frost,discharge} from "./elements.mjs";
import {riverAxis} from "./regions.mjs";
import {zones,radians} from "./motion.mjs";
export const surfaces={lava:"Lava",ice:"Eis",aurora:"Polarlicht",electric:"Elektrizität",bolt:"Blitzschlag",shadow:"Lebende Schatten",dust:"Staubschleier",fireworks:"Feuerwerk",fire:"Feuer"};
export function buildSurface(fx,key,group,o){
 const r=fx.rect,water=key==="water",s=fx.state;
 const list=zones(s.areas,key,r);
 const speed=water?s.waterSpeed:o.speed,scale=water?s.waterSize:o.size;
 const density=water?s.waterDensity:o.density;
 const alpha=water?s.waterStrength:o.opacity;
 const angle=radians(water?s.waterAngle??90:o.angle);
 const mode=water?s.waterMode:key;
 if(!density||!alpha)return;
 const edge=fx.performance.profile==="eco"?320:640;
 const zoom=edge/Math.max(r.w,r.h);
 const c=document.createElement("canvas");c.width=Math.max(2,Math.round(r.w*zoom));c.height=Math.max(2,Math.round(r.h*zoom));
 const ctx=c.getContext("2d"),sprite=fx.image(group,c);sprite.alpha=alpha;
 const motion=!canvas.photosensitiveMode&&!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
 const w=c.width,h=c.height,pi=Math.PI,turn=pi*2;
 const seeds=Array.from({length:Math.min(600,Math.ceil(170*density))},()=>[fx.random(),fx.random(),fx.random()]);
 const source=s.sources?.[key],origin=source?.placed?{x:source.x*w,y:source.y*h}:null;
 let path=s.waterPath?.map(p=>[p.x*w,p.y*h])??[];
 if(mode==="flow"&&s.waterFollow&&!path.length){
  const bank=s.areas.find(a=>a.target==="water"&&a.mode==="include"&&a.points?.length>=3);
  if(bank)path=riverAxis(bank.points,w,h,angle);
 }
 const rock=key==="lava"?crust(density,scale):null;
 const bounded=s.areas.some(a=>a.mode==="include"&&(!a.target||a.target==="all"||a.target===key));
 let last=-1;
 const frame=time=>{
  const now=motion?Math.floor(time*speed*18):0;if(now===last)return false;last=now;
  const t=now/18;
  ctx.clearRect(0,0,w,h);
  const line=(pts,c,l=1)=>{
   ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=l;
   pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  };
  const dot=(x,y,r,c)=>{
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,turn);ctx.fill();
  };
  ctx.lineCap="round";
  if(mode==="flow"&&path.length>1){
   for(const [a,b,d] of seeds){
    const u=((a+t*.11)%1)*(path.length-1),j=Math.floor(u),p=path[j],q=path[j+1];
    const x=p[0]+(q[0]-p[0])*(u-j),y=p[1]+(q[1]-p[1])*(u-j);
    const dir=Math.atan2(q[1]-p[1],q[0]-p[0]);
    ctx.save();ctx.translate(x,y);ctx.rotate(dir);ctx.translate(0,(b-.5)*scale*(p[2]??70));
    line([[0,0],[4+d*8,0]],"rgba(187,243,255,"+(.2+.5*d)+")",.45+d);ctx.restore();
   }
   return;
  }
  for(const z of list){
   const cx=origin?.x??z.x*zoom,cy=origin?.y??z.y*zoom;
   const W=z.w*zoom,H=z.h*zoom,U=Math.min(W,H),L=Math.hypot(W,H);
   ctx.save();ctx.translate(cx,cy);
   if(water||key==="dust"||key==="lava")ctx.rotate(angle);
   if(mode==="vortex"){
    for(const [a,b,d] of seeds){
     const u=(b+10-t*.07%1)%1,rad=u*U*.52,rot=a*turn+5*u+t*(s.waterReverse?-1:1);
     ctx.beginPath();ctx.arc(0,0,rad,rot,rot+.04+scale*.23*d);ctx.lineWidth=.6+d*1.6;
     ctx.strokeStyle="rgba(176,231,252,"+(Math.sin(u*pi)*.75)+")";ctx.stroke();
    }
   }else if(mode==="waves"||mode==="flow"||mode==="dust"){
    for(const [a,b,d] of seeds){
     const x=((a+t*(.04+d*.035))%1-.5)*L,y=(b-.5)*L;
     ctx.save();ctx.translate(x,y+Math.sin(t*2+a*53)*2);
     if(mode==="dust"){
      const g=ctx.createRadialGradient(0,0,0,0,0,45);g.addColorStop(0,"#bb905332");g.addColorStop(1,"#ab804300");ctx.scale(scale*1.75,scale*.54);ctx.fillStyle=g;ctx.fillRect(-45,-45,90,90);
     }else if(mode==="flow")line([[0,0],[scale*16*d,0]],"rgba(164,224,255,"+(.25+d*.5)+")",d+.5);
     else{
      const len=(8+23*d)*scale;
      ctx.beginPath();ctx.moveTo(0,-len);ctx.quadraticCurveTo(8+Math.sin(t+a*43)*4,0,0,len);
      ctx.strokeStyle="rgba(207,247,255,"+(.25+.22*Math.sin(t*2+a*71))+")";ctx.lineWidth=1+d;ctx.stroke();
     }
     ctx.restore();
    }
    }else if(key==="lava"){
    magma(ctx,rock,seeds,t,U,L,scale,bounded);
   }else if(key==="fire"){
    ctx.globalCompositeOperation="lighter";
    for(const [a,b,d] of seeds){
     const f=(t*(.33+d*.18)+b)%1;
     const x=(a-.5)*W+Math.sin(f*7+b*12)*3;
     const y=H*(.44-f*.78);
     const rad=Math.max(.5,scale*(1-f)*Math.min(24,H*.27));
     const g=ctx.createRadialGradient(x,y,0,x,y,rad);
     g.addColorStop(0,"#ffdc62");g.addColorStop(.38,"#ff5513");g.addColorStop(1,"#ff320000");
     ctx.globalAlpha=.6+.35*Math.sin(a*98+t*3);ctx.fillStyle=g;ctx.fillRect(x-rad,y-rad,2*rad,2*rad);
    }
   }else if(key==="ice"){
    frost(ctx,seeds,t,W,H,U,scale,density,motion&&speed>0);
   }else if(key==="aurora"){
    for(let i=0;i<Math.ceil(density*3);i++)for(let j=0;j<W;j+=2){
     const y=H*(.22*Math.sin(j*.017+t*.66+i)+.1*Math.cos(j*.05+t)-.22+i*.13);
     const g=ctx.createLinearGradient(0,y,0,y-H*.38*scale);
     g.addColorStop(0,i%2?"#58ffc8bb":"#9490ff9a");g.addColorStop(1,"#4cbfea00");ctx.fillStyle=g;ctx.fillRect(j-W/2,y-H*.38*scale,2,H*.38*scale);
    }
   }else if(key==="bolt"||key==="electric"){
    discharge(line,key,seeds,t,W,H,U,scale,density,motion);
   }else if(key==="shadow"){
    for(const [a,b,d] of seeds.slice(0,Math.ceil(8*density))){
     const x=(a-.5)*W+Math.sin(t+d*23)*10,y=(b-.5)*H;
     dot(x,y,6*scale,"#020413bf");
     for(let j=0;j<7;j++)line(Array.from({length:18},(_,k)=>[x+k*Math.sin(j*4)*scale+Math.sin(k*.5+t)*3,y+k*Math.cos(j*4)*scale]),"#020413ac",1.5);
     for(const sign of [-1,1])dot(x+sign*2,y,1,"#ffc465");
    }
   }else if(key==="fireworks"){
    for(let i=0;i<Math.ceil(4*density);i++){
     const a=seeds[i],u=(t*.42+a[0])%1,rad=U*.24*scale*(1-(1-u)**3);
     const x=(a[1]-.5)*W*.68,y=(a[2]-.5)*H*.68+u*u*U*.11;
     ctx.globalAlpha=1-u;
     for(let j=0;j<42;j++){const v=j*turn/42;line([.85,1].map(f=>[x+rad*f*Math.cos(v),y+rad*f*Math.sin(v)]),"hsl("+a[0]*360+",96%,71%)",1.35)}
    }
   }
   ctx.restore();
  }
 };
 frame(0);fx.surfaces.push({frame,sprite});
}
