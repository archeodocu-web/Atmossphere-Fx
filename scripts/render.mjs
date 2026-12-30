import {weatherLayers,allocateWeather} from "./weather.mjs";
import {audioFile} from "./show.mjs";
import {buildSurface} from "./surfaces.mjs";
import {arrange} from "./depth.mjs";
import {grains,vapor,buildSky,tickSky} from "./sky.mjs";
import {populate,animate} from "./ambient.mjs";
import {advance,zones,fieldZones,localCount,localScale,direction,clockMs,envelope,radians} from "./motion.mjs";
import {SIZE,TYPES,decode} from "./analysis.mjs";
import {localPerformance,AdaptiveQuality,PROFILES} from "./performance.mjs";
import {supportsParticles,createParticleMesh,disposeParticleMesh,movementUniforms} from "./gpu-particles.mjs";
import {WebGPUParticles,webgpuAvailable} from "./webgpu-particles.mjs";

function surface(w,h) {
  const c=document.createElement("canvas"); c.width=w; c.height=h; return c;
}
function texture(c) { return PIXI.Texture.from(c); }
function makeSoft() {
  const c=surface(128,128), x=c.getContext("2d");
  const g=x.createRadialGradient(64,64,0,64,64,62);
  g.addColorStop(0,"rgba(255,255,255,.55)");
  g.addColorStop(.55,"rgba(255,255,255,.18)"); g.addColorStop(1,"rgba(255,255,255,0)");
  x.fillStyle=g; x.fillRect(0,0,128,128); return texture(c);
}
function makeRain() {
  const c=surface(32,64), x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,0,64);
  g.addColorStop(0,"rgba(210,230,255,0)");g.addColorStop(1,"rgba(210,230,255,.85)");
  x.strokeStyle=g; x.lineWidth=2; x.beginPath();x.moveTo(16,2);x.lineTo(16,62);x.stroke();
  return texture(c);
}
function makeSnow() {
  const c=surface(32,32), x=c.getContext("2d");
  const g=x.createRadialGradient(16,16,1,16,16,15);
  g.addColorStop(0,"white");g.addColorStop(.45,"rgba(255,255,255,.9)");g.addColorStop(1,"rgba(255,255,255,0)");
  x.fillStyle=g;x.fillRect(0,0,32,32);return texture(c);
}
function glint(seed){
 const c=surface(256,256),ctx=c.getContext("2d");
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<40;i++){
   const x=10+236*rand(),y=6+244*rand(),w=3+7*rand();
   const g=ctx.createLinearGradient(x-w,y,x+w,y);
   g.addColorStop(0,"rgba(163,230,255,0)");g.addColorStop(.5,"white");g.addColorStop(1,"rgba(163,230,255,0)");
   ctx.fillStyle=g;ctx.fillRect(x-w,y-w*.12,w*2,1.8+w*.15);
   if(i%5===0){ctx.fillStyle="rgba(255,255,255,.8)";ctx.fillRect(x-.65,y-3,1.3,6)}
 }
 return texture(c);
}
function makeRings() {
  const c=surface(256,256), x=c.getContext("2d");
  x.strokeStyle="rgba(220,244,255,.55)";x.lineWidth=1.5;
  for(let i=0;i<32;i++) {
    const px=12+(i*73)%232, py=12+(i*47)%232, r=3+(i*5)%7;
    x.beginPath();x.ellipse(px,py,r,r*.48,0,0,Math.PI*2);x.stroke();
  }
  return texture(c);
}
function makeWind() {
  const c=surface(192,96),x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,192,0);
  g.addColorStop(0,"rgba(230,239,255,0)");g.addColorStop(.42,"rgba(244,251,255,.98)");
  g.addColorStop(.82,"rgba(216,244,255,.82)");g.addColorStop(1,"rgba(230,239,255,0)");
  x.strokeStyle=g;x.lineCap="round";
  for(let i=0;i<3;i++){
    x.lineWidth=4.8-i*.92;x.globalAlpha=1-i*.17;
    x.beginPath();x.moveTo(0,48+i*7);
    x.bezierCurveTo(55,48+i*7,87,18+i*6,127,33+i*5);
    x.bezierCurveTo(180,56+i*3,130,86+i*2,119,57+i*3);
    x.stroke();
  }
  return texture(c);
}
function tiled(t,w,h) {
  return new PIXI.TilingSprite(t,w,h);
}
// One reusable, softly banded shaft texture. The directional falloff makes
// opposite light angles distinguishable even with an orthographic camera.
function rays() {
  const c=surface(512,512),ctx=c.getContext("2d");
  const stop=ctx.createLinearGradient(0,0,512,0);
  stop.addColorStop(0,"#fff");stop.addColorStop(.55,"rgba(255,255,255,.85)");
  stop.addColorStop(1,"rgba(255,255,255,.12)");
  ctx.fillStyle=stop;
  for(let i=0;i<27;i++){
    const y=(i-13)*17+6*Math.sin(i*7.7),w=2+8*Math.sin(i*2.7)**4;
    for(let j=12;j>0;j--){
      const h=w*j/9;
      ctx.globalAlpha=.095+.08*Math.cos(i*3)**2;
      ctx.beginPath();ctx.moveTo(0,256+.42*y-h*.4);ctx.lineTo(512,256+1.6*y-h*1.6);
      ctx.lineTo(512,256+1.6*y+h*1.6);ctx.lineTo(0,256+.42*y+h*.4);ctx.fill();
    }
  }
  return texture(c);
}
const profiles={
  none:[0,0,1],rain:[.09,.16,.42],downpour:[.17,.23,.22],
  storm:[.24,.32,.13],snow:[.05,.08,.28],fog:[.04,.04,.12],sand:[.1,.19,.3]
};
function visibleWeather(state){
  const level=canvas.level?.id??canvas.level?._id;
  const dark=canvas.environment?.darknessLevel??canvas.darknessLevel??canvas.scene?.environment?.darknessLevel??0;
  return weatherLayers(state).filter(({weather:key})=>
    (!state.levels?.[key]||state.levels[key]===level)&&
    (!state.night?.[key]||dark>=(state.threshold?.[key]??.6)));
}
function combine(c,other,op="destination-in"){
  const ctx=c.getContext("2d");ctx.save();ctx.globalCompositeOperation=op;
  ctx.drawImage(other,0,0,c.width,c.height);ctx.restore();return c;
}
export function ringMask(zones,rect,w,h){
 const result=surface(w,h),ctx=result.getContext("2d");
 ctx.scale(w/rect.w,h/rect.h);
 for(const z of zones){
  const radius=z.w/2,inner=z.inner||0,soft=Math.min(.09,(1-inner)*.35);
  const g=ctx.createRadialGradient(z.x,z.y,0,z.x,z.y,radius);
  if(inner>0)g.addColorStop(inner,"rgba(255,255,255,0)");
  g.addColorStop(inner?inner+soft:0,"white");g.addColorStop(1-soft,"white");g.addColorStop(1,"rgba(255,255,255,0)");
  ctx.fillStyle=g;ctx.fillRect(z.x-radius,z.y-radius,z.w,z.w);
 }
 return result;
}
function maskFrom(data,labels) {
  const c=surface(SIZE,SIZE),ctx=c.getContext("2d"),im=ctx.createImageData(SIZE,SIZE);
  const bytes=new Uint32Array(im.data.buffer);
  for(let i=0;i<data.length;i++) if(labels.includes(data[i]))bytes[i]=0xffffffff;
  ctx.putImageData(im,0,0);return c;
}
function fillShape(ctx,pts) {
  ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
  ctx.closePath();ctx.fill();
}
export class AtmosRenderer {
  constructor(layer) {
    this.layer=layer;this.root=new PIXI.Container();this.root.eventMode="none";layer.addChild(this.root);
    this.textures=[makeSoft(),makeRain(),makeSnow(),glint(71),makeRings(),glint(253),makeWind(),glint(991),rays(),vapor(5),vapor(29),vapor(77),grains(),grains(72),grains(108),grains(144),grains(180),grains(216)];
    this.ticker=canvas.app.ticker;this.tick=this.tick.bind(this);
    this.elapsed=0;this.adaptive=new AdaptiveQuality();this.pendingTime=0;
    this.gpuBatches=[];this.webgpuBatches=[];this.webgpuStatus="Noch nicht gestartet";
    this.performance=localPerformance();this.destroyed=false;
    this.groups={};this.owned=[];this.ticker.add(this.tick);
    this.view=canvas.app.view??canvas.app.canvas;
    this.onRestored=()=>{
      clearTimeout(this.restoreTimer);
      this.restoreTimer=setTimeout(()=>{if(!this.destroyed&&this.state)this.rebuild(this.original,this.preview);},100);
    };
    this.view?.addEventListener?.("webglcontextrestored",this.onRestored);
  }
  clear() {
    for(const {batch} of this.webgpuBatches??[])batch.destroy();
    this.surfaces=[];this.spotMasks=[];this.sky=[];this.glints=[];this.ambient=[];this.missing=[];this.webgpuBatches=[];
    for(const {mesh} of this.gpuBatches??[]) {mesh.parent?.removeChild(mesh);disposeParticleMesh(mesh);}
    this.gpuBatches=[];this.spawned=0;
    for(const g of Object.values(this.groups))g.mask=null;
    for(const child of this.root.removeChildren())child.destroy({children:true,texture:false,baseTexture:false});
    for(const t of this.owned)t.destroy(true);
    this.owned=[];this.groups={};this.particles=[];this.clouds=[];this.windLines=[];
    this.lightSignature=null;this.beams=[];this.ripples=[];this.lightMasks=[];this.water=this.flash=this.dark=this.cast=null;
    this.areaCache=new Map();this.lightSignature=null;
  }
  image(group,c) {
    const t=texture(c); this.owned.push(t);
    const s=new PIXI.Sprite(t);s.position.set(this.rect.x,this.rect.y);
    s.width=this.rect.w;s.height=this.rect.h;group.addChild(s);return s;
  }
  tile(group,index,alpha) {
    const r=this.rect, s=tiled(this.textures[index],r.w,r.h);
    s.position.set(r.x,r.y);s.alpha=alpha;group.addChild(s);return s;
  }
  overlay(group,color,alpha) {
    const c=surface(2,2),ctx=c.getContext("2d");ctx.fillStyle=color;ctx.fillRect(0,0,2,2);
    const s=this.image(group,c);s.alpha=alpha;return s;
  }
  rebuild(state,preview=false) {
    this.clear();this.original=state;state={...state};if(state.lightOn===false)state.lightMode="off";this.state=state;this.preview=preview;
    const d=canvas.dimensions;if(!d)return;
    const r=this.rect={x:d.sceneX,y:d.sceneY,w:d.sceneWidth,h:d.sceneHeight};
    this.performance=localPerformance();
    const perf=this.performance;
    const preset=perf.profile==="auto"?[PROFILES.eco,PROFILES.balanced,PROFILES.high][this.adaptive.tier]:perf;
    const layers=visibleWeather(state);
    this.weather=new Map(layers.map(layer=>[layer.weather,layer]));
    // Shared effects are drawn once, using the strongest visible weather.
    const dominant=layers.reduce((key,w)=>profiles[w.weather][0]>profiles[key][0]?w.weather:key,"none");
    const wetness=w=>w.weatherOpacity*Math.min(1,w.weatherDensity);
    this.rain=layers.filter(w=>["rain","storm"].includes(w.weather)).sort((a,b)=>wetness(b)-wetness(a))[0];
    this.weatherSource={cover:dominant,ripples:this.rain?.weather};
    // Leave room for weather even when other emitters exhaust a small budget.
    const reserve=layers.length?Math.min(Math.ceil(preset.particles*.25),layers.reduce((sum,w)=>sum+w.count,0)):0;
    this.budget=preset.particles-reserve;
    this.updateFps=perf.profile==="auto"?Math.max(15,Math.min(120,Number(this.targetFps())||60)):preset.fps;
    this.maskResolution=preset.maskScale;
    const gl=canvas.app?.renderer?.gl;
    this.gpu=perf.backend!=="cpu" && supportsParticles(gl) && typeof PIXI.Mesh==="function";
    this.backend=this.gpu?"WebGL":"CPU";
    this.webgpuActive=false;
    const wantsWebGPU=["webgpu"].includes(perf.backend);
    if(wantsWebGPU && this.gpu && !preview &&
      (layers.some(w=>w.weather!=="fog"&&w.weather!=="sand")||state.wind)) {
      if(this.webgpuDevice&&!this.webgpuDevice.closed) {
        this.webgpuActive=true;this.backend="WebGPU";
      } else this.ensureWebGPU();
    }
    this.started=this.elapsed;this.pendingTime=0;
    const scale=Math.min(1,(state.quality==="low"?512:1024)*this.maskResolution/Math.max(r.w,r.h));
    this.w=Math.max(1,Math.round(r.w*scale));this.h=Math.max(1,Math.round(r.h*scale));
    const data=this.data=decode(state.mask);
    const [ambient]=profiles[dominant];
    this.clean=preview && state.analysisClean!==false;
    if(!this.clean) {
      this.dry=data.includes(TYPES.dry)?maskFrom(data,[TYPES.dry]):null;
      if(state.water && state.waterStrength>0 && (data.includes(TYPES.water)||state.areas.some(a=>a.target==="water"&&a.mode==="include"))){
        const waterMask=state.areas.some(a=>a.target==="water"&&a.mode==="include")?null:maskFrom(data,[TYPES.water]);
        const g=this.group("water",["water"],waterMask);
        if(["flow","waves","vortex"].includes(state.waterMode))buildSurface(this,"water",g,state);
        else {this.shimmer(g,state.waterStrength,state.waterSpeed,state.waterSize,state.waterDensity);this.water=this.glints[0].tile;}
        if(this.rain)this.ripples.push(this.tile(this.group("ripples",["weather","water"],waterMask),4,.2));
      }
      else if(state.water&&state.waterStrength>0)this.missing.push("Wasserglitzern");
      if(state.darkOn!==false&&state.darkness>0) {
        this.dark=this.overlay(this.group("darkness",["darkness"],null,true),"#050818",state.darkness);
      }
      if(state.cast && state.shadowLength>0 && (data.includes(TYPES.roof)||data.includes(TYPES.vegetation))) {
        this.cast=this.image(this.group("cast",["sun"]),this.project());
      }
      if(state.cast&&!this.cast&&state.shadowLength>0)this.missing.push("Objektschatten (Dächer oder Vegetation)");
      this.randomSeed=20261227;
      buildSky(this);
      if(state.weatherShade && ambient && state.shadeStrength>0) {
        const g=this.group("cover",["weather"],null,true);
        this.overlay(g,dominant==="sand"?"#51341c":"#172339",ambient*state.shadeStrength);
        
      }
      if(state.lightMode!=="off"&&state.lightIntensity>0)this.illuminate();
      populate(this,maskFrom);
      if(state.wind&&state.windStrength>0&&state.windDensity>0)this.spawn("wind",Math.ceil(state.windDensity*50),"wind",this.group("wind",["wind"]));
      this.budget=preset.particles;
      const regions=layers.map(w=>fieldZones(state,w.weather,"weather",r));
      const requests=layers.map((w,i)=>Math.ceil(w.count*localCount(regions[i],r)));
      const counts=allocateWeather(requests,this.budget-this.spawned);
      for(const [i,layer] of layers.entries()){
        const key=layer.weather,g=this.group(key,["weather"]);
        this.spawn(key,counts[i],key,g,regions[i]);
        if(key==="storm"&&layer.flashes&&!canvas.photosensitiveMode)this.flash=this.overlay(g,"#deedff",0);
      }
      const colorGroups={sky:"sky",sun:"clouds",water:"water",light:state.lightMode,cast:"cast",darkness:"dark",cover:"weatherShade",...Object.fromEntries(Object.keys(state.ambient||{}).map(k=>[k,k]))};
      for(const [group,key] of Object.entries(colorGroups)){
        const hex=state.colors?.[key],container=this.groups[group];
        if(!container||!/^#[0-9a-f]{6}$/i.test(hex||""))continue;
        const tint=parseInt(hex.slice(1),16);
        const apply=obj=>{if(obj instanceof PIXI.Sprite||obj instanceof PIXI.TilingSprite)obj.tint=tint;else for(const child of obj.children||[])apply(child)};
        for(const child of container.children)apply(child);
      }
      // Keep material, wall and area masks in place inside the moving aperture.
      for(const [name,key] of Object.entries({water:"water",ripples:"water",darkness:"dark",cast:"cast",cover:"weatherShade",sun:"clouds",lava:"lava",ice:"ice",aurora:"aurora",electric:"electric",bolt:"bolt",shadow:"shadow",dust:"dust",fireworks:"fireworks",fire:"fire"})){
        const src=state.sources?.[key],group=this.groups[name];
        if(!group||!src?.mode||src.mode==="normal"||src.inner>0&&src.mode==="radial")continue;
        const wrap=new PIXI.Container();wrap.eventMode="none";this.root.addChild(wrap);wrap.addChild(group);
        const mask=new PIXI.Sprite(this.textures[0]);mask.anchor.set(.5);this.root.addChild(mask);wrap.mask=mask;
        this.groups[name]=wrap;
        const target=({dark:"darkness",cast:"sun",clouds:"sky",weatherShade:"weather"})[key]??key;
        const z=fieldZones(state,key,target,r)[0];
        this.spotMasks.push({mask,z});
      }
      this.areaCache.clear();this.updateDark();this.tick(0);
    }
    this.syncAudio();
    if(preview) {
      const c=surface(SIZE,SIZE),ctx=c.getContext("2d"),im=ctx.createImageData(SIZE,SIZE);
      const colors=[[0,0,0,0],[45,185,255,140],[235,190,75,140],[230,70,80,150],[70,215,100,140],[190,140,95,160],[155,155,165,170]];
      for(let i=0;i<data.length;i++) im.data.set(colors[data[i]]||colors[0],i*4);
      ctx.putImageData(im,0,0);this.image(this.root,c);
    }
  }
  ensureWebGPU() {
    if(this.webgpuPending||this.webgpuFailed||this.destroyed)return;
    if(!webgpuAvailable()){this.webgpuFailed=true;this.webgpuStatus="WebGPU nicht verfügbar";return;}
    this.webgpuStatus="WebGPU wird gestartet";
    this.webgpuPending=WebGPUParticles.create(message=>this.failWebGPU(message)).then(device=>{
      if(this.destroyed||this.webgpuFailed||!["webgpu"].includes(localPerformance().backend)) {
        device.destroy();return;
      }
      this.webgpuDevice=device;this.webgpuStatus="WebGPU bereit · "+device.vendor;
      if(["webgpu"].includes(localPerformance().backend)&&this.state)
        this.rebuild(this.original,this.preview);
    }).catch(err=>{this.failWebGPU(err.message);}).finally(()=>{this.webgpuPending=null;});
  }
  failWebGPU(message) {
    if(this.destroyed||this.webgpuFailed)return;
    this.webgpuFailed=true;this.webgpuStatus="WebGL-Rückfall · "+message;
    // Defer teardown until outside a GPU validation callback.
    clearTimeout(this.webgpuFallbackTimer);
    this.webgpuFallbackTimer=setTimeout(()=>{
      if(this.destroyed)return;
      this.webgpuDevice?.destroy();this.webgpuDevice=null;
      if(this.state)this.rebuild(this.original,this.preview);
    },0);
  }
  targetFps() {
    try{return game.settings.get("atmosphere-fx","targetFps");}catch{return 60;}
  }
  applyPerformance() {
    const backend=localPerformance().backend;
    clearTimeout(this.webgpuFallbackTimer);
    if(!["webgpu"].includes(backend)) {
      this.webgpuDevice?.destroy();this.webgpuDevice=null;this.webgpuStatus="Lokal deaktiviert";
    } else if(this.webgpuFailed) {
      this.webgpuFailed=false;this.webgpuStatus="Erneuter Versuch vorbereitet";
    }
    this.adaptive=new AdaptiveQuality();
    if(this.state&&!this.destroyed)this.rebuild(this.original,this.preview);
  }
  diagnostics() {
    return {backend:this.backend??"–",particles:this.spawned??0,budget:this.budget??0,
      targetFps:this.updateFps??60,frameFps:Math.round(this.adaptive.fps||0),
      maskWidth:this.w??0,maskHeight:this.h??0,batches:this.gpuBatches.length,
      profile:this.performance.profile,webgpuStatus:this.webgpuStatus,webgpuBatches:this.webgpuBatches.length,cpuMs:Number((this.cpuMs||0).toFixed(2)),
      particleCpuMs:Number((this.particleCpuMs||0).toFixed(2))};
  }
  shimmer(group,alpha,speed=1,size=1,density=1){
    const scale=Math.max(.55,Math.min(this.rect.w,this.rect.h)/1500)*size/Math.sqrt(Math.max(.1,density));
    for(const [i,index] of [3,5,7].entries()){
      const tile=this.tile(group,index,0);tile.tileScale.set(scale*(1+i*.12));
      this.glints.push({tile,alpha,speed,phase:i*2.094,rate:1.55+i*.52});
    }
  }
  illuminate() {
    const s=this.state,g=this.group("light",["light"]);
    const tint=({sun:0xffd692,moon:0x9cccff,dusk:0xff915c,magic:parseInt(s.lightColor.slice(1),16)})[s.lightMode]??0xffd692;
    const r=this.rect,theta=radians(s.lightDirection);
    const source=s.sources?.[s.lightMode];
    if(source?.mode&&source.mode!=="normal"){
     const c=surface(512,512),x=c.getContext("2d");x.translate(256,256);
     const glow=x.createRadialGradient(0,0,0,0,0,256);
     for(const [offset,alpha] of [[0,1],[.28,1],[.32,.94],[.34,.57],[.52,.23],[.8,.05],[1,0]])glow.addColorStop(offset,"rgba(255,255,255,"+alpha+")");
     x.fillStyle=glow;x.fillRect(-256,-256,512,512);
     x.globalCompositeOperation="lighter";
     for(let i=0;i<64;i++){
      x.rotate(Math.PI/32);x.fillStyle="rgba(255,255,255,"+(.19*s.rayStrength)+")";
      x.beginPath();x.moveTo(72,-4);x.lineTo(120+107*this.random(),0);x.lineTo(72,4);x.fill();
     }
     const tex=texture(c);this.owned.push(tex);
     for(const z of fieldZones(s,s.lightMode,"light",r)){
      const orb=new PIXI.Sprite(tex);orb.anchor.set(.5);orb.tint=tint;g.addChild(orb);
      orb.blendMode=PIXI.BLEND_MODES?.ADD??0;
      this.beams.push({orb,x:r.x+z.x,y:r.y+z.y,size:z.w,flow:z.flow,inner:z.inner,theta});
     }
     return;
    }
    this.overlay(g,"#ffffff",.4*s.lightWash).tint=tint;
    for(const z of zones(s.areas,"light",r)) {
      const length=Math.hypot(z.w,z.h);
      const beam=new PIXI.Sprite(this.textures[8]),spot=new PIXI.Sprite(this.textures[0]);
      for(const obj of [beam,spot]){
        obj.tint=tint;obj.anchor.set(.5);obj.rotation=theta;g.addChild(obj);
      }
      beam.blendMode=PIXI.BLEND_MODES?.ADD??0;beam.width=length*1.14;beam.height=length*(1.55-.94*s.lightFocus);
      spot.width=length*(1.15-.48*s.lightFocus);spot.height=spot.width*.7;
      this.beams.push({beam,spot,x:r.x+z.x,y:r.y+z.y,theta,length});
    }
  }
  animateLight() {
    const s=this.state,g=this.groups.light;
    if(!g)return;
    // Foundry resets its server clock on world restart. An old timed cue
    // must not play a second time when the new uptime reaches its start.
    const expired=s.lightDuration && s.lightEpoch && Date.now()>s.lightEpoch+s.lightDuration*1000+30000;
    const fade=expired?0:envelope(s.lightStart,s.lightDuration,clockMs());
    g.visible=fade>0&&g.nightAllowed!==false;
    if(!g.visible)return;
    const t=this.elapsed*s.lightSpeed,phase=Math.sin(t*.63);
    g.alpha=s.lightIntensity*fade*(.91+.09*phase);
    for(const {beam,spot,x,y,theta,length,orb,size,flow,inner} of this.beams) {
      if(orb){
       const a=theta+t*.55*(flow==="ccw"?-1:1),dist=flow==="radial"?0:size*(inner ? .25*(1+inner):.34);
       orb.position.set(x+dist*Math.cos(a),y+dist*Math.sin(a));
       orb.width=orb.height=size*(dist?(inner ? .5*(1-inner):.32):1)*(1+.035*phase);orb.rotation=a;
       continue;
      }
      const drift=length*.042*Math.sin(t*.42);
      const dx=Math.cos(theta),dy=Math.sin(theta);
      beam.position.set(x-drift*dy,y+drift*dx);
      beam.alpha=s.rayStrength*(.85+.15*s.lightFocus);
      const offset=length*(.15+.04*Math.cos(t*.71));
      spot.position.set(x-offset*dx-drift*dy,y-offset*dy+drift*dx);
      spot.alpha=s.lightWash*(.7+.14*phase);
    }
  }
  // Estimate shadows from the supplied footprints. Keep the direction fixed in wind.
  project() {
    const c=surface(this.w,this.h),ctx=c.getContext("2d"),r=this.rect;
    const v=direction(this.state.shadowAngle), len=Math.min(.16,this.state.shadowLength)*Math.min(r.w,r.h);
    const dx=v.x*len*this.w/r.w,dy=v.y*len*this.h/r.h;
    const base=maskFrom(this.data,[TYPES.roof,TYPES.vegetation]);
    for(const label of [TYPES.roof,TYPES.vegetation]) {
      if(!this.data.includes(label))continue;
      const source=maskFrom(this.data,[label]), factor=label===TYPES.roof?1:.8;
      // Start at the footprint. A step never skips a mask pixel, even at full length.
      const stride=Math.max(1,Math.min(this.w,this.h)/SIZE);
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)*factor/stride));
      for(let i=0;i<=steps;i++)ctx.drawImage(source,dx*factor*i/steps,dy*factor*i/steps,this.w,this.h);
    }
    const result=surface(this.w,this.h),out=result.getContext("2d");
    out.filter="blur("+Math.max(0,Math.min(this.w,this.h)*(this.state.castBlur??.0015))+"px)";out.drawImage(c,0,0);out.filter="none";
    out.globalCompositeOperation="source-in";out.fillStyle="#10182b";out.fillRect(0,0,this.w,this.h);
    out.globalCompositeOperation="source-over";combine(result,base,"destination-out");
    const factor=Math.min(1,...Array.from(this.weather.keys(),key=>profiles[key][2]));
    if(factor<1 && this.state.weatherShade) {
      out.globalAlpha=.42*(1-factor)*this.state.shadeStrength;
      combine(result,this.area("weather"),"destination-out");out.globalAlpha=1;
    }
    return result;
  }
  random() {
    this.randomSeed=(Math.imul(this.randomSeed,1664525)+1013904223)>>>0;
    return this.randomSeed/4294967296;
  }
  spawn(kind,count,key,group,regions=null) {
    const layer=this.weather.get(key),draw=()=>this.random();
    if(!regions){
      regions=fieldZones(this.state,key,key,this.rect);
      count=Math.ceil(count*localCount(regions,this.rect));
    }
    count=Math.max(0,Math.min(count,this.budget-this.spawned));
    this.spawned+=count;
    if(!count)return;
    const records=[];
    const useGPU=this.gpu && key!=="wind"&&!regions[0].flow;

    const isCloud=kind==="cover"||kind==="sun", wind=kind==="wind";
    const dim=Math.min(this.rect.w,this.rect.h);
    const mode=key==="sun"?(this.state.wind?this.state.windMotion:"straight"):this.movement(key).mode;
    // Distribute emitters by area. A tiny second circle must not steal
    // half the rain from a large one.
    const total=regions.reduce((v,z)=>v+z.w*z.h,0);
    let at=0,bound=regions[0].w*regions[0].h;
    for(let i=0;i<count;i++){
      while(at+1<regions.length && total*(i+.5)/count>bound) {
        at++;bound+=regions[at].w*regions[at].h;
      }
      const zone=regions[at];
      const soft=kind==="fog";
      const flake=kind==="sand"||kind==="snow";
      // Increase grains per sprite even after reaching the local sprite budget.
      const packets=Math.min(6,Math.max(1,layer?.weatherDensity??1));
      const textureIndex=kind==="sand"?11+Math.floor(packets)+(i%20<Math.round((packets%1)*20)?1:0):soft?9+i%3:wind?6:flake?2:1;
      const s=useGPU?{alpha:1,tint:0xffffff,width:0,height:0}:new PIXI.Sprite(this.textures[textureIndex]);
      if(!useGPU){s.anchor.set(.5);group.addChild(s);}
      let u=draw()-.5,v=draw()-.5;
      if(mode==="cw"||mode==="ccw") {
        const angle=draw()*Math.PI*2,dist=.5*Math.sqrt(draw());
        u=Math.cos(angle)*dist;v=Math.sin(angle)*dist;
      }
      const p={s,key,kind,soft,zone,x:zone.x+u*zone.w,y:zone.y+v*zone.h,z:.6+draw()*.8,angle:0};
      if(!wind&&!isCloud&&layer.weatherMotion==="straight")p.angle=radians(layer.weatherAngle);
      if(soft) {
        s.width=zone.w*(.24+.07*(i%3))*p.z;s.height=zone.h*.23*p.z;
        s.tint=[0xc0ced9,0x99acbf,0xe6eef4][i%3];
        s.alpha=.36;
      } else if(wind) {
        s.width=Math.max(26,dim*.093)*p.z;s.height=s.width*.32;s.alpha=.72+draw()*.28;
      } else if(flake) {
        s.width=Math.max(4,dim/300)*p.z;s.height=s.width;
        if(kind==="sand"){s.width=Math.max(22,dim/24)*p.z;s.height=s.width*.88;s.tint=[0x936537,0xe8c280,0xb68746][i%3];}
        s.alpha=.8;
      } else {
        s.width=Math.max(12,dim/80)*p.z;s.height=Math.max(15,dim/40)*p.z;s.alpha=.72;
      }
      if(!soft){const scale=localScale(zone,this.rect);s.width*=scale;s.height*=scale}
      if(wind)s.alpha*=this.state.windOpacity;
      else if(!isCloud) {
        s.alpha*=layer.weatherOpacity;
        s.width*=layer.weatherSize;s.height*=layer.weatherSize;
      }
      p.alpha=s.alpha;
      const hex=this.state.colors?.[key];
      if(/^#[0-9a-f]{6}$/i.test(hex||""))s.tint=parseInt(hex.slice(1),16);
      if(useGPU) {
        const velocity=(wind?.32:soft?.024:kind==="sand"?.32:kind==="snow"?.09:.52)*Math.min(dim,zone.w,zone.h)*p.z;
        records.push({p,s,velocity,textureIndex,tint:s.tint,align:soft?0:wind?3:flake?2:1});
      } else {
        s.position.set(this.rect.x+p.x,this.rect.y+p.y);
        (wind?this.windLines:isCloud?this.clouds:this.particles).push(p);
      }
    }
    if(useGPU) {
      if(this.webgpuActive && kind!=="fog" && kind!=="sand") {
        let batch;
        try {
          batch=this.webgpuDevice.batch(records,this.rect,this.maskResolution);
          const tex=texture(batch.canvas);this.owned.push(tex);
          // Some browser/driver combinations reject cross-API canvas uploads.
          const resource=tex.baseTexture.resource;
          if(resource?.upload) {
            const upload=resource.upload;
            resource.upload=(renderer,base,glTexture)=>{
              try{return upload.call(resource,renderer,base,glTexture);}
              catch(err) {
                this.failWebGPU("Canvas-Übertragung: "+err.message);
                const gl=renderer.gl;
                gl.texImage2D(base.target,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
                return true;
              }
            };
          }
          const sprite=new PIXI.Sprite(tex);sprite.position.set(this.rect.x,this.rect.y);
          sprite.width=this.rect.w;sprite.height=this.rect.h;group.addChild(sprite);
          this.webgpuBatches.push({batch,texture:tex,key});
          return;
        } catch(err) {
          batch?.destroy();this.webgpuActive=false;this.failWebGPU(err.message);
          this.backend=this.webgpuBatches.length?"WebGPU + WebGL":"WebGL";
        }
      }
      const batches=new Map();
      for(const rec of records) {
        const k=[rec.textureIndex,rec.tint,rec.align].join("/");
        if(!batches.has(k))batches.set(k,[]);
        batches.get(k).push(rec);
      }
      try {
        for(const list of batches.values()) {
          const first=list[0],mesh=createParticleMesh(list,this.textures[first.textureIndex],first.tint,this.rect,first.align);
          group.addChild(mesh);this.gpuBatches.push({mesh,key,kind});
        }
      } catch(err) {
        console.warn("Atmosphere FX: GPU-Partikel nicht verfügbar, CPU-Fallback",err);
        // Keep previously created batches. Convert this spawn's records only.
        for(const batch of this.gpuBatches.filter(b=>b.mesh.parent===group)) {
          group.removeChild(batch.mesh);disposeParticleMesh(batch.mesh);
        }
        this.gpuBatches=this.gpuBatches.filter(b=>b.mesh.parent!==group && !b.mesh.destroyed);
        this.gpu=false;this.backend=this.gpuBatches.length?"GPU + CPU":"CPU";
        for(const rec of records) {
          const {p,textureIndex,tint}=rec,s=new PIXI.Sprite(this.textures[textureIndex]);
          s.anchor.set(.5);s.width=rec.s.width;s.height=rec.s.height;s.alpha=rec.s.alpha;s.tint=tint;
          s.position.set(this.rect.x+p.x,this.rect.y+p.y);p.s=s;group.addChild(s);
          (wind?this.windLines:isCloud?this.clouds:this.particles).push(p);
        }
      }
    }
  }
  movement(key) {
    const s=this.state, active=s.wind && s.windStrength>0;
    if(key==="wind")return {mode:s.windMotion,deg:s.windDirection,factor:s.windStrength*s.windSpeed};
    const w=this.weather.get(key);
    if(w.weatherMotion==="wind") {
      if(active)return {mode:s.windMotion,deg:s.windDirection,factor:w.weatherSpeed*(.5+s.windStrength)*s.windSpeed};
      return {mode:"straight",deg:["fog","sand"].includes(key)?90:180,factor:w.weatherSpeed};
    }
    return {mode:w.weatherMotion,deg:w.weatherAngle,factor:w.weatherSpeed};
  }
  areaSurface(areas,w,h) {
    const r=this.rect,c=surface(w,h),ctx=c.getContext("2d");
    ctx.scale(w/r.w,h/r.h);ctx.translate(-r.x,-r.y);ctx.fillStyle="white";
    if(!areas.some(a=>a.mode==="include")) ctx.fillRect(r.x,r.y,r.w,r.h);
    for(const mode of ["include","exclude"]) {
      ctx.globalCompositeOperation=mode==="include"?"source-over":"destination-out";
      for(const a of areas.filter(a=>a.mode===mode)) {
        const edge=Math.max(0,Math.min(1,a.feather??.25));
        ctx.fillStyle="white";
        ctx.beginPath();
        if(a.points?.length>=3) {
          a.points.forEach((p,i)=>{
            const x=r.x+p.x*r.w,y=r.y+p.y*r.h;
            if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
          });
          ctx.closePath();
        } else {
          const x=r.x+a.x*r.w,y=r.y+a.y*r.h,rad=a.r*Math.min(r.w,r.h);
          if(!Number.isFinite(rad)||rad<=0)continue;
          if(a.walls) {
            try {
              const pts=CONFIG.Canvas.polygonBackends.light.create({x,y},{type:"light",radius:rad+(a.bleed||0)*Math.min(r.w,r.h),angle:360}).points;
              if(!pts||pts.length<6)continue;
              ctx.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
              ctx.closePath();
              ctx.save();ctx.clip();ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);
            } catch(err) {console.warn("Atmosphere FX: Wandbegrenzung fehlgeschlagen",err);continue;}
          } else ctx.arc(x,y,rad,0,Math.PI*2);
        }
        const unit=Math.min(r.w,r.h),outside=mode==="include"?(a.bleed||0)*unit:0;
        if(!a.points?.length){
          const x=r.x+a.x*r.w,y=r.y+a.y*r.h,rad=a.r*unit;
          if(edge||outside){
            const grad=ctx.createRadialGradient(x,y,rad*(1-edge),x,y,rad+outside);
            for(let i=0;i<=12;i++){
              const t=i/12;
              grad.addColorStop(t,"rgba(255,255,255,"+(1-t*t*(3-2*t))+")");
            }
            ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,rad+outside,0,Math.PI*2);
          }
          ctx.fill();
        }else if(edge||outside){
          // Fade each polygon separately so overlapping inclusions form a union.
          const xs=a.points.map(p=>p.x*w),ys=a.points.map(p=>p.y*h);
          const width=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*edge*.5;
          const pad=outside*w/r.w;
          const tmp=surface(w,h),t=tmp.getContext("2d");
          t.fillStyle=t.strokeStyle="white";t.lineJoin="round";
          xs.forEach((v,i)=>i?t.lineTo(v,ys[i]):t.moveTo(v,ys[i]));t.closePath();t.fill();
          if(width){
            t.save();t.clip();t.globalCompositeOperation="destination-out";
            for(let j=24;j>0;j--){
              t.globalAlpha=1/(j+24*pad/width);
              t.lineWidth=2*width*j/24;t.stroke();
            }
            t.restore();
          }
          if(pad){
            // Draw only the outside half of each stroke.
            t.save();t.beginPath();t.rect(0,0,w,h);
            xs.forEach((v,i)=>i?t.lineTo(v,ys[i]):t.moveTo(v,ys[i]));t.closePath();
            t.clip("evenodd");t.beginPath();
            xs.forEach((v,i)=>i?t.lineTo(v,ys[i]):t.moveTo(v,ys[i]));t.closePath();
            for(let j=24;j>0;j--){
              t.globalAlpha=1/(j+24*width/pad);t.lineWidth=2*pad*j/24;t.stroke();
            }
            t.restore();
          }
          ctx.save();ctx.resetTransform();ctx.drawImage(tmp,0,0);ctx.restore();
        }else ctx.fill();
        if(a.walls&&!a.points?.length)ctx.restore();
      }
    }
    ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation="source-over";return c;
  }
  area(key) {
    if(this.areaCache.has(key))return this.areaCache.get(key);
    const common=this.state.areas.filter(a=>!a.target||a.target==="all");
    const specific=this.state.areas.filter(a=>a.target===key);
    const c=this.areaSurface(common,this.w,this.h);
    if(specific.length)combine(c,this.areaSurface(specific,this.w,this.h));
    if(this.dry && key==="weather")combine(c,this.dry,"destination-out");
    this.areaCache.set(key,c);return c;
  }
  group(name,keys,material=null,lights=false) {
    const group=this.groups[name]=new PIXI.Container();group.eventMode="none";this.root.addChild(group);
    // Hard single circles use a stencil, including for GPU particle meshes.
    if(this.weather.has(name)&&!this.dry&&!this.state.sources?.[name]?.inner){
      const areas=this.state.areas.filter(a=>!a.target||["all","weather"].includes(a.target));
      const a=areas[0],r=this.rect;
      if(areas.length===1&&!a.points?.length&&!a.walls&&!a.bleed&&a.feather===0&&a.r>0){
        const x=r.x+r.w*a.x,y=r.y+r.h*a.y,rad=a.r*Math.min(r.w,r.h);
        if(rad<=Math.min(x-r.x,r.x+r.w-x,y-r.y,r.y+r.h-y)){
          const shape=new PIXI.Graphics();shape.beginFill(0xffffff);
          if(a.mode==="exclude")shape.drawRect(r.x,r.y,r.w,r.h).beginHole();
          shape.drawCircle(x,y,rad);
          if(a.mode==="exclude")shape.endHole();
          shape.endFill();this.root.addChild(shape);group.mask=shape;return group;
        }
      }
    }
    // Avoid a full-screen alpha-filter pass on unbounded particles.
    const key=({light:this.state.lightMode,cover:"weatherShade",sun:"clouds",darkness:"dark",ripples:"water"})[name]||name;
    const rings=[];
    for(const effect of new Set([key,...(name==="sun"?["sky"]:this.weatherSource[name]?[this.weatherSource[name]]:[])])){
      const src=this.state.sources?.[effect];
      if(!src?.mode||src.mode==="normal")continue;
      if(src.inner>0||["cyclone","reverseStorm","sandSpin","sandReverse"].includes(src.mode)){
        const target=this.weather.has(effect)?"weather":effect==="clouds"?"sky":effect==="water"?"water":keys[0];
        rings.push(fieldZones(this.state,effect,target,this.rect));
      }
    }
    const scoped=rings.length>0||this.state.areas.some(a=>!a.target||a.target==="all"||keys.includes(a.target));
    if(!lights&&!material&&!scoped&&!(this.dry && keys.includes("weather"))) {
      const r=this.rect,box=new PIXI.Graphics();
      box.beginFill(0xffffff).drawRect(r.x,r.y,r.w,r.h).endFill();
      this.root.addChild(box);group.mask=box;return group;
    }
    const c=surface(this.w,this.h),ctx=c.getContext("2d");
    ctx.drawImage(this.area(keys[0]),0,0);
    for(const key of keys.slice(1))combine(c,this.area(key));
    if(material)combine(c,material);
    for(const zones of rings)combine(c,ringMask(zones,this.rect,this.w,this.h));
    const live=lights?surface(this.w,this.h):c;
    const mask=this.image(this.root,live);group.mask=mask;
    if(lights)this.lightMasks.push({base:c,live,mask});
    return group;
  }
  updateArea() {
    if(this.state?.areas?.some(a=>a.walls))this.rebuild(this.original,this.preview);
  }
  syncAudio(){
    const playing=this.sounds??=new Map(),s=this.state;
    const active=new Set();
    if(!this.clean&&this.root.visible)for(const [name,group] of Object.entries(this.groups)){
      const key=({light:s.lightMode,sun:"clouds",cover:"weatherShade",darkness:"dark"})[name]||name;
      const cfg=s.sounds?.[key];if(!group.visible||!cfg?.file)continue;
      const id=JSON.stringify([key,cfg]);active.add(id);
      if(!playing.has(id))playing.set(id,audioFile(cfg.file,cfg.volume,true));
    }
    for(const [id,end] of playing)if(!active.has(id)){end();playing.delete(id)}
  }
  updateDark() {
    if(!this.state||!this.weather)return;
    const visible=visibleWeather(this.state);
    if(visible.length!==this.weather.size||visible.some(w=>!this.weather.has(w.weather))){
      this.rebuild(this.original,this.preview);
      return;
    }
    arrange(this);
    if(!this.lightMasks.length)return;
    const r=this.rect;
    const polygons=[];
    for(const src of canvas.effects?.lightSources?.values()??[]) {
      if(!src.active||src===canvas.environment?.globalLightSource||src.constructor?.name==="GlobalLightSource")continue;
      const pts=src.shape?.points;
      if(pts?.length>=6)polygons.push(pts);
    }
    const signature=JSON.stringify(polygons.map(p=>Array.from(p)));
    if(signature===this.lightSignature)return;
    this.lightSignature=signature;
    for(const {base,live,mask} of this.lightMasks) {
      const ctx=live.getContext("2d");ctx.clearRect(0,0,this.w,this.h);ctx.drawImage(base,0,0);
      ctx.save();ctx.globalCompositeOperation="destination-out";ctx.fillStyle="#fff";
      ctx.scale(this.w/r.w,this.h/r.h);ctx.translate(-r.x,-r.y);
      for(const pts of polygons)fillShape(ctx,pts);
      ctx.restore();mask.texture.baseTexture.update();
    }
  }
  tick(delta) {
    if(!this.state||!this.rect||this.clean||!this.root.visible||!this.root.children.length)return;
    const frameMs=this.ticker.elapsedMS??this.ticker.deltaMS??16.67;
    if(delta!==0 && this.performance.profile==="auto" && this.adaptive.sample(frameMs,this.updateFps) && !this.rebuildTimer) {
      this.rebuildTimer=setTimeout(()=>{
        this.rebuildTimer=null;
        if(!this.destroyed&&this.root.visible&&this.state)this.rebuild(this.original,this.preview);
      },0);
    }
    const dt=delta===0?0:Math.min(.08,frameMs/1000);
    this.elapsed+=dt;this.pendingTime+=dt;
    // Limit FX animation updates locally. Foundry still renders its own canvas.
    if(delta!==0 && this.pendingTime+0.0005<1/this.updateFps)return;
    const step=this.pendingTime;this.pendingTime=0;
    const measure=(this.measureCount=(this.measureCount||0)+1)%30===0;
    const started=measure?performance.now():0;
    this.animateLight();if(measure)this.syncAudio();animate(this,step);
    const s=this.state,r=this.rect,dim=Math.min(r.w,r.h);
    for(const {mask,z} of this.spotMasks){
      const a=this.elapsed*(z.flow==="ccw"?-.6:.6);
      const distance=z.flow==="radial"?0:z.w*(z.inner ? .25*(1+z.inner):.28);
      mask.width=mask.height=z.w*(distance ? .5*(1-z.inner):1);
      mask.position.set(r.x+z.x+distance*Math.cos(a),r.y+z.y+distance*Math.sin(a));
    }
    for(const {frame,sprite} of this.surfaces)if(frame(this.elapsed)!==false)sprite.texture.baseTexture.update();
    tickSky(this,step);
    for(const {tile,alpha,speed,phase,rate} of this.glints)
      tile.alpha=alpha*(.16+.84*(.5+.5*Math.sin(this.elapsed*speed*rate+phase))**2);
    for(const ring of this.ripples) {

      ring.alpha=this.rain.weatherOpacity*Math.min(1,this.rain.weatherDensity)*(.44+.25*Math.sin(this.elapsed*3.1))*s.waterStrength;
    }
    const wind=this.movement("wind");
    for(const [key,layer] of this.weather)layer.motion=this.movement(key);
    const day=s.wind&&s.windStrength>0?wind:{mode:"straight",deg:90,factor:.6};
    const particleStart=measure?performance.now():0;
    for(const {batch,texture,key} of this.webgpuBatches) {
      if(this.webgpuFailed)break;
      try {
        const changed=batch.update(this.elapsed-this.started,key==="wind"?wind:key==="sun"?day:this.weather.get(key).motion);
        // Pixi imports the canvas into its WebGL texture on the next render.
        if(changed)texture.baseTexture.update();
      } catch(err){this.failWebGPU(err.message);}
    }
    for(const {mesh,key,kind} of this.gpuBatches) {
      const motion=key==="wind"?wind:key==="sun"?day:this.weather.get(key).motion;
      const u=movementUniforms(motion),uniforms=mesh.shader.uniforms;
      uniforms.uTime=this.elapsed-this.started;
      uniforms.uMode=u.mode;uniforms.uFactor=u.factor;
      uniforms.uDir[0]=u.dir[0];uniforms.uDir[1]=u.dir[1];
    }
    for(const list of [this.particles,this.windLines,this.clouds])for(const p of list) {
      const motion=p.key==="wind"?wind:p.key==="sun"?day:this.weather.get(p.key).motion;
      const speed=p.kind==="wind"?.32:p.soft?.024:p.kind==="sand"?.32:p.kind==="snow"?.09:.52;
      const unit=Math.min(dim,p.zone.w,p.zone.h);
      advance(p,step,motion.mode,motion.deg,speed*unit*motion.factor*p.z);
      if(p.zone.flow==="radial")p.s.alpha=p.alpha*Math.min(1,(1-p.distance)*6);
      if(!p.soft)p.s.rotation=p.angle-(p.kind==="wind"||p.kind==="sand"||p.kind==="snow"?0:Math.PI/2);
      let wobble=0;
      if(p.kind==="wind"&&motion.mode!=="still"){
        const t=this.elapsed*motion.factor,phase=p.z*31;
        wobble=Math.sin(t*2+phase)*p.s.width*.3;
        const swirl=Math.sin(t*.8+phase*.7);
        p.s.rotation=p.angle+swirl*.65;
      }
      p.s.position.set(r.x+p.x-Math.sin(p.angle)*wobble,r.y+p.y+Math.cos(p.angle)*wobble);
    }
    if(measure)this.particleCpuMs=performance.now()-particleStart;
    const night=Math.max(0,Math.min(1,canvas.darknessLevel??0));
    if(this.cast)this.cast.alpha=(s.castStrength??.72)*(1-.58*night);
    if(this.groups.sun)this.groups.sun.alpha=(1-night)*(s.cloudOpacity??1);
    if(this.groups.cover)this.groups.cover.alpha=1-.6*night;
    if(this.flash) {
      const storm=this.weather.get("storm"),t=(clockMs()/1000)%storm.flashInterval;
      this.flash.alpha=canvas.photosensitiveMode?0:Math.max(0,1-t/.48)*storm.flashStrength;
      if(this.groups.cover)this.groups.cover.alpha*=Math.max(0,1-this.flash.alpha*2.7);
    }
    if(measure)this.cpuMs=performance.now()-started;
  }
  destroy() {
    for(const end of this.sounds?.values()??[])end();this.sounds?.clear();
    this.destroyed=true;clearTimeout(this.rebuildTimer);clearTimeout(this.restoreTimer);
    clearTimeout(this.webgpuFallbackTimer);this.webgpuDevice?.destroy();this.webgpuDevice=null;
    this.view?.removeEventListener?.("webglcontextrestored",this.onRestored);
    this.ticker.remove(this.tick);this.clear();
    this.root.parent?.removeChild(this.root);this.root.destroy();
    for(const t of this.textures)t.destroy(true);
  }
}
