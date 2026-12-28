import {advance,fieldZones,localCount,radians} from "./motion.mjs";
export function vapor(seed){
 const c=document.createElement("canvas");c.width=256;c.height=192;
 const ctx=c.getContext("2d");
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // Layered lobes with soft edges and a shaded underside.
 const lobes=[];
 for(let i=0;i<18;i++){
  const x=38+180*rand(),y=82+34*rand();
  lobes.push([x,y,15+25*rand()]);
 }
 for(const [x,y,r] of lobes){
  const g=ctx.createRadialGradient(x,y-5,1,x,y,r);
  g.addColorStop(0,"rgba(255,255,255,.82)");
  g.addColorStop(.48,"rgba(240,246,255,.55)");
  g.addColorStop(1,"rgba(225,237,255,0)");
  ctx.fillStyle=g;ctx.fillRect(0,0,256,192);
 }
 return PIXI.Texture.from(c);
}
import {banks} from "./art.mjs";
export function grains(count=36){
 const c=document.createElement("canvas");c.width=c.height=96;
 const ctx=c.getContext("2d");let seed=435;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<count;i++){
  const a=rand()*Math.PI*2,r=44*Math.sqrt(rand());
  ctx.fillStyle="rgba(255,255,255,"+(.3+.7*rand())+")";
  ctx.beginPath();ctx.arc(48+Math.cos(a)*r,48+Math.sin(a)*r,.95+rand()*1.75,0,Math.PI*2);ctx.fill();
 }
 return PIXI.Texture.from(c);
}
export function buildSky(fx){
 const s=fx.state;
 if(!s.sky||!s.skyOpacity||!s.skyDensity)return;
 const shade=s.sun&&s.cloudOpacity?fx.group("sun",["sky"]):null;
 const g=fx.group("sky",["sky"]),regions=fieldZones(s,"sky","sky",fx.rect);
 const levels=Math.max(1,Math.min(3,Math.round(Number(s.skyLayers)||3)));
 const sand=["sandSpin","sandReverse"].includes(regions[0]?.flow);
 const storm=sand||["cyclone","reverseStorm"].includes(regions[0]?.flow);
 const count=Math.max(0,Math.min(fx.budget-fx.spawned,Math.max(levels,Math.ceil((sand?128:storm?54:13*localCount(regions,fx.rect))*s.skyDensity))));
 const layers=Array.from({length:levels},(_,index)=>{
  const layer=new PIXI.Container();layer.eventMode="none";layer.name="Wolkenschicht "+(index+1);g.addChild(layer);return layer;
 });
 for(let i=0;i<count;i++){
  const depth=i%levels,rank=levels===1?1:levels===2?depth*2:depth;
  const zone=regions[(Math.floor(i/levels)+depth)%regions.length],u=fx.random()-.5,v=fx.random()-.5;
  const dim=Math.min(zone.w,zone.h);
  const grit=sand&&i%5>=3;
  const w=(grit?.48:sand?1.18:1)*dim*[.28,.40,.55][rank]*(.82+.39*fx.random())*s.skySize;
  const index=rank*3+(Math.floor(i/levels)+rank)%3;
  const tex=banks[index],rotation=(fx.random()-.5)*.55,stretch=.76+.24*fx.random();
  const sprite=(group,texture,tint,alpha)=>{
   const a=new PIXI.Sprite(texture??fx.textures[9+i%3]);group.addChild(a);a.anchor.set(.5);
   a.width=w;a.height=w*stretch;a.tint=tint;a.alpha=alpha;a.rotation=rotation;return a;
  };
  fx.sky.push({zone,x:zone.x+u*zone.w,y:zone.y+v*zone.h,speed:[.009,.017,.029][rank]*dim*(.86+.28*fx.random()),
   drift:[-7,0,8][rank],offset:[.09,.16,.24][rank],depth,
   body:sprite(layers[depth],grit?fx.textures[12]:tex?.body,sand?[0xaf6a30,0xedac54,0xffdb94][rank]:[0xc5d4ea,0xe6eefb,0xffffff][rank],Math.min(1,s.skyOpacity*[.68,.92,1.14][rank])),
   shadow:shade&&!grit?sprite(shade,tex?.shade,0x10192d,s.skyOpacity*.7):null});
  if(storm){
   const cloud=fx.sky.at(-1),q=(i*.618034+depth*.21)%1;
   cloud.band=.08+.84*q;
   cloud.theta=(i%3)*Math.PI*2/3+q*3.1+u*.58;
   cloud.spin=(["reverseStorm","sandReverse"].includes(zone.flow)?-1:1)*(grit?2.45:sand?1.8:1)*(.33+.18*(1-q)+.05*depth);
   for(const sprite of [cloud.body,cloud.shadow])if(sprite){
    sprite.height*=.58;sprite.width*=.93;
   }
  }
  fx.spawned++;
 }
}
export function tickSky(fx,dt){
 const s=fx.state,r=fx.rect;
 for(const p of fx.sky){
  if(p.spin){
   const z=p.zone;
   p.theta+=p.spin*dt*s.skySpeed;
   const band=p.band+.04*Math.sin(p.theta*3+p.depth);
   const radius=z.w*.5*(z.inner+band*(1-z.inner));
   p.x=z.x+radius*Math.cos(p.theta);p.y=z.y+radius*Math.sin(p.theta);
   p.body.rotation=p.theta+Math.PI*.45;
   if(p.shadow)p.shadow.rotation=p.body.rotation;
  }else advance(p,dt,"straight",s.skyAngle+p.drift,p.speed*s.skySpeed);
  p.body.position.set(r.x+p.x,r.y+p.y);
  if(p.shadow){
   const a=radians(s.shadowAngle),off=p.body.width*p.offset;
   p.shadow.position.set(r.x+p.x+Math.cos(a)*off,r.y+p.y+Math.sin(a)*off);
  }
 }
}
