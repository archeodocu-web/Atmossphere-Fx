import {loadWildlife,animalKind,animalTexture,glide} from "./wildlife.mjs";
import {variants} from "./art.mjs";
import {surfaces,buildSurface} from "./surfaces.mjs";
import {path} from "./show.mjs";
import {advance,fieldZones,localScale,localCount,radians} from "./motion.mjs";
export const animals={eagle:"Adler",fish:"Fische",bat:"Fledermäuse",bird:"Vögel",frog:"Frösche",spider:"Spinnen",butterfly:"Schmetterlinge",raven:"Raben",rat:"Ratten",lizard:"Eidechsen"};
export const extras={...surfaces,petal:"Kirschblüten",summer:"Sommerblätter",ghost:"Geister",crystal:"Magiekristalle",custom:"Eigene Partikel",glow:"Pulsierendes Licht",spark:"Glut",leaves:"Herbstblätter",bubbles:"Blasen",stars:"Sterne",hail:"Hagel",blizzard:"Schneesturm",firefly:"Glühwürmchen",caustic:"Wasserlicht"};
export const labels={...animals,...extras};
export const defaults={on:false,angle:90,speed:1,density:1,opacity:.8,size:1,placement:"auto",mode:"straight"};
export function habitat(key,placement,manual){
 if(placement==="free"||placement==="auto"&&manual)return [];
 if(placement!=="auto")return [Number(placement)];
 return ({fish:[1],frog:[1,4],spider:[3,4,6],caustic:[1],spark:[],glow:[1,4]})[key]||[];
}
export const directions={leaves:155,bubbles:0,spark:0,hail:190,blizzard:120,stars:0,firefly:55};
const fauna={};
let loading;
export function loadAnimals(){
 if(typeof Image==="undefined")return;
 return loading??=Promise.all(["bird","bat","frog","spider","butterfly","raven","rat","lizard","leaves","wildlife"].map(async(key,i)=>{
   const image=new Image();
   image.src=new URL(i===9?"../art/wildlife.png":i===8?"../effects.png":"../fauna/"+i+".webp",import.meta.url).href;
   try{await image.decode();
   if(key==="wildlife"){loadWildlife(image);return}
   if(key==="leaves"){
    const c=document.createElement("canvas");c.width=c.height=160;
    const ctx=c.getContext("2d");ctx.drawImage(image,0,image.height*.575,image.width*.13,image.height*.13,0,0,160,160);
    const pixels=ctx.getImageData(0,0,160,160),b=pixels.data;
    for(let n=0;n<b.length;n+=4){
     const x=n/4%160,y=Math.floor(n/640);
     b[n+3]=x+y<63||x+y>213?0:Math.min(255,Math.max(0,(b[n]-b[n+2]-8)*6));
    }
    ctx.putImageData(pixels,0,0);fauna[key]=[PIXI.Texture.from(c)];return;
   }
   fauna[key]=[PIXI.Texture.from(image)]}
   catch(e){console.warn("Atmosphere FX: Ersatzgrafik",key,e)}
 }));
}
function art(key,phase){
 const c=document.createElement("canvas");c.width=c.height=96;
 const x=c.getContext("2d");x.translate(48,48);
 x.fillStyle=x.strokeStyle=({frog:"#729647",spider:"#271916",bird:"#273547",bat:"#231c32",spark:"#fff4a8",caustic:"#bdfaff"})[key];
 x.lineCap="round";x.lineWidth=4;
 const oval=(a,b,w,h)=>{x.beginPath();x.ellipse(a,b,w,h,0,0,Math.PI*2);x.fill()};
 const line=(...p)=>{x.beginPath();x.moveTo(...p[0]);for(const pt of p.slice(1))x.lineTo(...pt);x.stroke()};
 const f=Math.sin(phase*Math.PI/4);
 if(key==="fish"||key==="eagle"){
  x.fillStyle=key==="fish"?"#eb8939":"#553a25";oval(3,0,27,11);
  if(key==="fish"){
   x.beginPath();x.moveTo(-14,0);x.lineTo(-40,-17+7*f);x.lineTo(-37,18+7*f);x.fill();x.fillStyle="#fff5dd";oval(7,0,6,10);oval(-9,0,4,8);
  }else for(const sign of [-1,1]){
   for(let j=0;j<7;j++){x.beginPath();x.moveTo(12-j*4,0);x.lineTo(7-j*5,(44-j*2+f*3)*sign);x.lineTo(18-j*4,0);x.fill()}
   x.fillStyle="#e9e3ce";oval(22,0,10,7);x.fillStyle="#553a25";
  }
  x.fillStyle="#221717";oval(23,-5,2,2);
 }else if(key==="crystal"){
  for(const sign of [-1,1]){x.fillStyle=sign<0?"#95eaff":"#8650df";x.beginPath();x.moveTo(0,-44);x.lineTo(23*sign,0);x.lineTo(0,44);x.fill()}
 }else if(key==="ghost"){
  const g=x.createLinearGradient(-40,0,36,0);g.addColorStop(0,"#c0f6ff00");g.addColorStop(1,"#eaffffcf");x.fillStyle=g;oval(0,0,39,20);x.fillStyle="#3c507c";oval(17,-7,4,3);oval(17,7,4,3);
 }else if(key==="summer"||key==="petal"){
  x.fillStyle=key==="petal"?"#ffbbd9":"#86bc42";oval(0,0,21,35);x.strokeStyle=key==="petal"?"#ec87a0":"#4d7729";line([0,38],[1,-28]);
 }else if(key==="bubbles"||key==="hail"){
  const g=x.createRadialGradient(-15,-16,2,0,0,41);
  g.addColorStop(0,"#fff");g.addColorStop(.24,key==="hail"?"#dceaff":"#87ddff25");
  g.addColorStop(.78,key==="hail"?"#95b3d2":"#ab8cfe12");g.addColorStop(1,"#a4f5ff");
  x.fillStyle=g;oval(0,0,41,41);x.strokeStyle="#fff";x.beginPath();x.arc(0,0,34,3.8,4.5);x.stroke();
 }else if(key==="leaves"){x.fillStyle="#dc6516";oval(0,0,19,37)}
 else if(key==="stars"||key==="blizzard"){
  x.fillStyle="#fff";oval(0,0,10,10);
  for(let i=0;i<4;i++){x.rotate(Math.PI/2);x.beginPath();x.moveTo(-6,0);x.lineTo(0,43);x.lineTo(6,0);x.fill()}
 }else if(key==="spark"||key==="firefly"){
  const g=x.createRadialGradient(0,0,1,0,0,46);
  g.addColorStop(0,"#fffde0");g.addColorStop(.21,key==="spark"?"#ff7615":"#eaff49");g.addColorStop(.48,"rgba(255,124,22,.38)");g.addColorStop(1,"rgba(255,135,0,0)");
  x.fillStyle=g;x.fillRect(-48,-48,96,96);x.fillStyle="#fffbe0";oval(0,0,10,10);
 }
 else if(key==="spider"){oval(-9,0,17,13);oval(10,0,10,9);
 for(let j=0;j<4;j++)for(const d of [-1,1])line([0,0],[12*j-18,18*d],[22*j-33+6*f*(-1)**j,33*d]);}
 else if(key==="frog"){oval(0,0,21,15);oval(14,0,13,16);
 for(const d of [-1,1]){x.lineWidth=7;line([-10,0],[-13,19*d],[-28-10*f,12*d]);line([8,0],[5,18*d],[17,23*d]);}
 x.fillStyle="#132219";for(const d of [-1,1])oval(19,10*d,3,3);}
 else {oval(0,0,20,6);for(const d of [-1,1]){
 const h=d*(30+13*f);x.beginPath();x.moveTo(12,0);x.quadraticCurveTo(22,h*.6,5,h);
 if(key==="bat"){x.quadraticCurveTo(4,h*.7,-8,h*.68);x.quadraticCurveTo(-5,h*.4,-16,h*.35)}
 x.lineTo(-8,0);x.fill();line([-10,0],[-24,6*d]);}}
 return PIXI.Texture.from(c);
}
export function populate(fx,maskFrom){
 const r=fx.rect,dim=Math.min(r.w,r.h);

 const limit=Math.floor(fx.budget*.45/Math.max(1,Object.keys(labels).filter(k=>fx.state.ambient?.[k]?.on).length));
 for(const key of Object.keys(labels)){
  const opt={...defaults,...fx.state.ambient?.[key]};
  if(!opt.on||!opt.density||!opt.opacity)continue;
  const useWater=["fish","caustic"].includes(key)&&opt.placement==="auto"&&!fx.state.areas.some(a=>a.target===key&&a.mode==="include")&&fx.state.areas.some(a=>a.target==="water"&&a.mode==="include");
  const manual=useWater||fx.state.areas.some(a=>a.mode==="include"&&a.target===key);
  const types=habitat(key,opt.placement,manual);
  if(types.length&&!types.some(t=>fx.data.includes(t))){fx.missing.push(labels[key]);continue}
  const group=fx.group(key,useWater?["water",key]:[key],types.length?maskFrom(fx.data,types):null);
  if(surfaces[key]){buildSurface(fx,key,group,opt);continue}
  let personal=variants[key];
  const wild=animalTexture(animalKind(key,opt.species,0));
  if(key==="custom"){
   const files=String(opt.files||"").split("|").map(v=>v.trim()).filter(v=>path(v,/\.(png|webp|jpg|gif|avif)$/i)).slice(0,12);
   if(!files.length){fx.missing.push("Eigene Partikel (Bildpfad fehlt)");continue}
   personal=files.map(v=>PIXI.Texture.from(v));
  }
  const pool=key==="caustic",soft=pool||key==="glow";
  const frames=wild?[wild]:personal??fauna[key]??(soft?[fx.textures[0]]:Array.from({length:key==="spark"?1:8},(_,i)=>art(key,i)));
  if(!wild&&!personal&&!soft&&!fauna[key])fx.owned.push(...frames);
  const areas=fieldZones(fx.state,key,useWater?"water":key,r);
  const n=Math.min(limit,Math.max(0,fx.budget-fx.spawned),Math.ceil(localCount(areas,r)*opt.density*(key==="eagle"?4:key==="fish"?22:key==="ghost"?6:key==="crystal"?10:key==="petal"?48:key==="summer"?34:key==="spark"?120:key==="blizzard"?450:key==="hail"?260:key in directions?55:pool?18:key==="glow"?5:12)));
  for(let i=0;i<n;i++){
   const z=areas[i%areas.length],s=new PIXI.Sprite(frames[0]);
   s.anchor.set(.5);group.addChild(s);
   if(pool)s.tint=i%2?0x28cfe9:0x50ffe1;
   if(key==="glow")s.tint=0xffdb94;
   let a,b;
   for(let j=0;j<100;j++){
    a=z.x+(fx.random()-.5)*z.w;b=z.y+(fx.random()-.5)*z.h;
    if(["cw","ccw"].includes(opt.mode)&&Math.hypot((a-z.x)/z.w,(b-z.y)/z.h)>.5)continue;
    if(!types.length||types.includes(fx.data[Math.floor(b/r.h*256)*256+Math.floor(a/r.w*256)]))break;
   }
   const size=localScale(z,r)*(key in directions?(.48+fx.random())*({leaves:.54,bubbles:.43,stars:.32,spark:.3,hail:.13,blizzard:.19,firefly:.31}[key]):1)*Math.max(10,dim*.034)*opt.size*(key==="glow"?8:1.35);
   if(pool&&!z.flow){s.width=Math.min(z.w,z.h)*.74*opt.size;s.height=s.width*.74;s.position.set(r.x+a,r.y+b)}
   const variant=i%4;
   const kind=wild?animalKind(key,opt.species,i):null;
   const factor=({golden:1.75,bald:1.73,gull:1.05,swallow:.76,pigeon:.88,raven:1.1,trout:.79,koi:.91,herring:.65}[kind]??1)*({summer:.64,petal:variant===2?.35:.57,ghost:2.05,crystal:.98}[key]??1);
   const scale=factor*(variants[key]?.length ? .77+.46*((i*1.618)%1) : 1);
   let halo=null;
   if(key==="crystal"||key==="ghost"){
    halo=new PIXI.Sprite(fx.textures[0]);halo.anchor.set(.5);halo.tint=key==="ghost"?0x8ac9ff:[0xaf73ff,0x65ffff,0xc58aff,0xffdb76][variant];
    halo.width=halo.height=size*scale*1.8;halo.blendMode=PIXI.BLEND_MODES?.ADD??0;
    if(group.addChildAt)group.addChildAt(halo,0);else group.addChild(halo);
   }
   fx.ambient.push({s,halo,variant,kind,frames:kind?[animalTexture(kind)]:personal?[personal[i%personal.length]]:frames,key,opt,zone:z,x:a,y:b,angle:radians(opt.angle),phase:fx.random()*6.28,size:size*scale});
   fx.spawned++;
  }
 }
}
export function animate(fx,dt){
 for(const p of fx.ambient){
  const {s,opt,key,zone,frames,size}=p;
  const t=fx.elapsed*opt.speed*5+p.phase;
  if(key==="caustic"&&!zone.flow){s.alpha=opt.opacity*(.4+.12*Math.sin(fx.elapsed*opt.speed*.74+p.phase));continue}
  const jump=key==="frog"?Math.max(0,Math.sin(t)):1;
  advance(p,dt,opt.mode,opt.angle,Math.min(zone.w,zone.h)*opt.speed*(animals[key]?.055:({petal:.047,summer:.054,ghost:.022,hail:.6,blizzard:.32,leaves:.055,stars:zone.flow?.045:0,bubbles:.045,spark:.065}[key]??.012))*jump);
  s.position.set(fx.rect.x+p.x,fx.rect.y+p.y);
  s.rotation=p.angle;s.alpha=opt.opacity*(animals[key]?1:key==="spark"?.82+.18*Math.sin(t):.65+.35*Math.sin(t));
  s.texture=frames[Math.floor(t*4)%frames.length];
  s.width=s.height=size*(key==="frog"?1+.3*jump:1);
  if(key==="summer"||key==="petal"){
   const f=t*(.39+p.variant*.065)+p.phase;
   s.rotation=p.phase+f*(p.variant%2?1:-1)*.52;
   s.width*=.33+.67*Math.abs(Math.sin(f));
   s.x+=Math.sin(f*.72)*size*1.15;s.y+=Math.sin(f*1.32)*size*.3;
   s.alpha=opt.opacity*(.92+.08*Math.sin(f));
  }
  if(key==="ghost"){
   s.rotation=.12*Math.sin(t*.38);s.y+=Math.sin(t*.53)*size*.18;
   s.x+=Math.cos(t*.32)*size*.19;s.alpha=opt.opacity*(.57+.33*Math.sin(t*.32));
   s.height*=1+.045*Math.cos(t*.5);
  }
  if(key==="crystal"){
   s.rotation=.22*Math.sin(t*.41)+p.variant*.07;
   s.y+=Math.sin(t*.64)*size*.24;s.width*=.84+.16*Math.cos(t*.8);
   s.alpha=opt.opacity*(.92+.08*Math.sin(t*1.7));
  }
  if(p.halo){p.halo.position.set(s.x,s.y);p.halo.alpha=s.alpha*(.66+.3*Math.sin(t*.85))}
  if(zone.flow==="radial"&&variants[key]){s.alpha*=Math.min(1,(1-p.distance)*6);if(p.halo)p.halo.alpha*=Math.min(1,(1-p.distance)*6)}
  if(p.kind){glide(p,t);continue}
  if(key==="fish")s.rotation+=Math.sin(t*2)*.14;
  if(key in directions){
   const wave=Math.sin(t*.83);
   if(zone.flow==="radial")s.alpha*=Math.min(1,(1-p.distance)*6);
   if(key==="wildlife"){loadWildlife(image);return}
   if(key==="leaves"){s.rotation=t*.58;s.width*=.18+.82*Math.abs(wave);s.x+=size*wave}
   if(key==="bubbles"||key==="spark"||key==="firefly")s.x+=size*Math.sin(t*.64)*.68;
   if(key==="spark"){s.rotation=p.angle;s.width*=1.6;s.height*=.72;s.alpha*=.62+.38*Math.sin(t*2.7)}
   if(key==="stars")s.width=s.height=size*(.72+.28*wave);
   if(key==="firefly")s.y+=size*Math.cos(t*.56);
   if(key==="blizzard")s.rotation=t;
   continue;
  }
  if(fauna[key]){
    if(["bat","bird","butterfly","raven"].includes(key))s.height*=.8+.2*Math.sin(t*(key==="bat"?5:3));
    if(["spider","rat","lizard"].includes(key))s.rotation+=.06*Math.sin(t*5);
    if(key==="frog")s.width*=1+.16*jump;
  }
 }
}
