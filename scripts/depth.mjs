export const levels={fish:0,ice:0,lava:0,eagle:2,aurora:2,fireworks:2,water:0,ripples:0,caustic:0,cast:0,clouds:0,rat:0,lizard:0,frog:0,spider:0,dark:1,weatherShade:1,light:1,glow:1,wind:1,weather:1,bat:2,bird:2,raven:2,sky:2,stars:0};
export const title=["Unten","Mitte","Oben"];
export function arrange(fx){
 const s=fx.state;
 const dark=canvas.environment?.darknessLevel??canvas.darknessLevel??canvas.scene?.environment?.darknessLevel??0;
 fx.root.sortableChildren=true;
 for(const [name,g] of Object.entries(fx.groups)){
 const key=({sun:"clouds",cover:"weatherShade",darkness:"dark",light:s.lightMode,weather:s.weather,ripples:"water"})[name]||name;
 const depth=s.depth?.[key]??"auto";
 g.zIndex=depth==="auto"?(levels[key]??levels[name]??1):Number(depth);
 g.visible=!s.night?.[key]||dark>=(s.threshold?.[key]??.6);
 g.zIndex+=(s.rank?.[key]||0)/100;
 const current=canvas.level?.id??canvas.level?._id;
 const allowed=k=>!s.levels?.[k]||s.levels[k]===current;
 g.visible&&=allowed(key);
 if(name==="sun")g.visible&&=allowed("sky");
 if(name==="cover"||name==="ripples")g.visible&&=allowed(s.weather);
 g.nightAllowed=g.visible;
 if(name==="cover"||name==="ripples")g.visible&&=!s.night?.[s.weather]||dark>=(s.threshold?.[s.weather]??.6);
 if(name==="sun")g.visible&&=!s.night?.sky||dark>=(s.threshold?.sky??.6);
 }
 fx.root.sortChildren();
}
