// Local rendering preferences. These never enter scene flags.
export const PROFILES={
  eco:{fps:30,particles:180,maskScale:.5},
  balanced:{fps:60,particles:650,maskScale:.75},
  high:{fps:60,particles:2500,maskScale:1}
};
export function resolvePerformance(p={}) {
  const profile=["auto","eco","balanced","high","manual"].includes(p.profile)?p.profile:"auto";
  const backend=["auto","gpu","webgpu","webgl","cpu"].includes(p.backend)?p.backend:"auto";
  const preset=profile==="manual"?{
    fps:Math.max(15,Math.min(120,Number(p.fps)||60)),
    particles:Math.max(0,Math.min(5000,Math.round(Number.isFinite(Number(p.particles))?Number(p.particles):650))),
    maskScale:Math.max(.25,Math.min(1,Number(p.maskScale)||.75))
  }:PROFILES[profile==="auto"?"high":profile];
  return {profile,backend,...preset};
}
// Hysteresis avoids repeatedly rebuilding geometry during short frame spikes.
export class AdaptiveQuality {
  constructor(){this.tier=2;this.reset();}
  reset(){this.ms=0;this.frames=0;this.slow=0;this.fast=0;this.fps=0;}
  sample(ms,target=60) {
    if(!Number.isFinite(ms)||ms<=0||ms>500)return false;
    this.ms+=ms;this.frames++;
    if(this.ms<2000)return false;
    const frame=this.ms/this.frames;this.fps=1000/frame;
    this.ms=0;this.frames=0;
    this.slow=frame>1000/target*1.25?this.slow+1:0;
    this.fast=frame<1000/target*1.08?this.fast+1:0;
    if(this.slow>=2&&this.tier>0){this.tier--;this.slow=this.fast=0;return true;}
    if(this.fast>=5&&this.tier<2){this.tier++;this.slow=this.fast=0;return true;}
    return false;
  }
}
export function localPerformance() {
  const get=(key,defaultValue)=>{
    try{return globalThis.game?.settings?.get("atmosphere-fx",key)??defaultValue;}
    catch{return defaultValue;}
  };
  return resolvePerformance({profile:get("performanceProfile","auto"),backend:get("particleBackend","auto"),
    fps:get("targetFps",60),particles:get("particleBudget",650),maskScale:get("maskScale",.75)});
}
export function registerPerformanceSettings(onChange) {
  const settings=globalThis.game?.settings;if(!settings?.register)return;
  const defs=[
    ["performanceProfile",{name:"FX · Leistungsprofil",type:String,default:"auto",choices:{auto:"Automatisch",eco:"Sparsam",balanced:"Ausgeglichen",high:"Hoch",manual:"Manuell"}}],
    ["particleBackend",{name:"FX · Partikelberechnung",type:String,default:"auto",choices:{auto:"Automatisch",webgpu:"WebGPU (experimentell)",webgl:"WebGL",gpu:"WebGL (bisherig)",cpu:"CPU (Kompatibilität)"}}],
    ["targetFps",{name:"FX · Ziel-FPS für Automatik und Animation",type:Number,default:60,range:{min:15,max:120,step:5}}],
    ["particleBudget",{name:"FX · Partikelbudget (manuell)",type:Number,default:650,range:{min:0,max:5000,step:50}}],
    ["maskScale",{name:"FX · Maskenauflösung (manuell)",type:Number,default:.75,range:{min:.25,max:1,step:.25}}]
  ];
  for(const [key,def] of defs)settings.register("atmosphere-fx",key,{scope:"client",config:true,...def,onChange});
}
