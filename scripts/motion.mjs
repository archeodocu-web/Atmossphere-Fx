// Angles follow the screen, with north at 0 and east at 90 degrees.
export const radians = degrees => (degrees-90)*Math.PI/180;
export function direction(degrees) {
  const a=radians(degrees);
  return {x:Math.cos(a),y:Math.sin(a)};
}
export function normalize(raw={}) {
  const state={sky:false,cloudOpacity:1,skyDensity:1,skySize:1,skyOpacity:.65,skySpeed:1,skyAngle:90,waterSpeed:1,waterSize:1,weather:"none",quality:"medium",water:false,waterStrength:.65,sun:false,
    darkness:0,mask:"",locks:"",wind:false,windStrength:.5,waterDensity:1,rayStrength:1,lightWash:.45,
    analysisClean:true,weatherShade:true,shadeStrength:.75,cast:false,shadowAngle:135,
    shadowLength:.018,weatherMotion:"wind",weatherAngle:180,weatherSpeed:1,
    windMotion:"straight",flashes:true,weatherDensity:1,weatherSize:1,weatherOpacity:1,
    windDensity:1,windSpeed:1,windOpacity:1,lightMode:"off",lightIntensity:.6,lightDirection:135,
    lightSpeed:1,lightDuration:0,lightStart:0,lightColor:"#ffcb78",lightFocus:.6,
    flashStrength:.31,flashInterval:17, ...raw};
  state.areas=structuredClone(raw.areas||[]);
  const caps={waterDensity:3,rayStrength:1,lightWash:1,weatherDensity:state.weather==="sand"?6:3,weatherSpeed:3,weatherOpacity:1,weatherSize:3,windDensity:3,windSpeed:3,
    windOpacity:1,lightIntensity:1,lightSpeed:3,lightFocus:1,lightDuration:600,flashStrength:.6,flashInterval:120};
  for(const [key,max] of Object.entries(caps))state[key]=Math.max(0,Math.min(max,Number(state[key])||0));
  state.flashInterval=Math.max(5,state.flashInterval);
  state.weatherSize=Math.max(.2,state.weatherSize);
  if(!/^#[a-f0-9]{6}$/i.test(state.lightColor))state.lightColor="#ffcb78";
  for(const a of state.areas)a.bleed=a.mode==="include"?Math.max(0,Math.min(.2,Number(a.bleed)||0)):0;
  state.windDirection=raw.windDirection??90;
  if(raw.schema!==2 && raw.windDirection!=null) state.windDirection=(Number(raw.windDirection)+90)%360;
  if(state.weather==="downpour"){
    state.weather="rain";
    if(state.bank)state.bank={...state.bank,rain:{...state.bank.rain,...state.bank.downpour,weatherDensity:state.weatherDensity}};
  }
  state.areas=state.areas.filter(a=>a.target!=="puddles");
  delete state.puddles;delete state.puddleStrength;
  state.schema=2;
  return state;
}
export function zones(areas,key,r) {
  const relevant=areas.filter(a=>a.mode==="include");
  let list=relevant.filter(a=>a.target===key);
  if(!list.length) list=relevant.filter(a=>!a.target || a.target==="all");
  if(!list.length)return [{x:r.w/2,y:r.h/2,w:r.w,h:r.h}];
  return list.map(a=>{
    const pad=2*(a.bleed||0)*Math.min(r.w,r.h);
    if(a.points?.length>=3) {
      const xs=a.points.map(p=>p.x*r.w),ys=a.points.map(p=>p.y*r.h);
      const x=Math.min(...xs),y=Math.min(...ys);
      const w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);
      return {x:x+w/2,y:y+h/2,w:w+pad,h:h+pad};
    }
    const size=Math.max(1,2*a.r*Math.min(r.w,r.h)+pad);
    return {x:a.x*r.w,y:a.y*r.h,w:size,h:size};
  });
}
export function advance(p,dt,mode,degrees,speed) {
  const z=p.zone;
  if(z.flow){
    mode=z.flow;
    if(p.distance==null){
     const x=p.x-z.x,y=p.y-z.y;
     p.bearing=Math.atan2(y,x);
     const inner=z.inner||0;
     p.distance=inner+(1-inner)*Math.min(.999,Math.hypot(x,y)/(z.w*.708));
     p.x=z.x+Math.cos(p.bearing)*p.distance*z.w*.5;
     p.y=z.y+Math.sin(p.bearing)*p.distance*z.h*.5;
    }
    if(mode==="radial"){
     const start=z.inner||0;
     p.distance=start+(p.distance-start+dt*speed*2/z.w)%(1-start);
     p.angle=p.bearing;
     p.x=z.x+Math.cos(p.angle)*p.distance*z.w*.5;
     p.y=z.y+Math.sin(p.angle)*p.distance*z.h*.5;
     return;
    }
  }
  if(mode==="still" || !speed)return;
  if(mode==="cw" || mode==="ccw") {
    const sign=mode==="cw"?1:-1;
    const a=sign*dt*speed/Math.max(1,Math.min(z.w,z.h)*.36);
    const u=(p.x-z.x)/z.w,v=(p.y-z.y)/z.h;
    const x=u*Math.cos(a)-v*Math.sin(a),y=u*Math.sin(a)+v*Math.cos(a);
    p.x=z.x+x*z.w;p.y=z.y+y*z.h;
    p.angle=Math.atan2(sign*x*z.h,-sign*y*z.w);
  } else {
    p.angle=radians(degrees);
    const wrap=(v,m)=>((v%m)+m)%m;
    p.x=z.x+wrap(p.x-z.x+z.w/2+dt*speed*Math.cos(p.angle),z.w)-z.w/2;
    p.y=z.y+wrap(p.y-z.y+z.h/2+dt*speed*Math.sin(p.angle),z.h)-z.h/2;
  }
}


export function clockMs() {
  const time=globalThis.game?.time?.serverTime;
  return Number.isFinite(time)?time:Date.now();
}
export function envelope(start,seconds,now) {
  if(!seconds)return 1;
  const t=(now-start)/1000;
  if(t<0||t>=seconds)return 0;
  const fade=Math.min(1.5,seconds/3);
  const x=Math.min(1,t/fade,(seconds-t)/fade);
  return x*x*(3-2*x);
}

export function fieldZones(state,key,target,r){
 const list=zones(state.areas,target,r),o=state.sources?.[key];
 if(!o?.mode||o.mode==="normal")return list;
 const dim=Math.min(r.w,r.h);
 return (o.placed?[{x:o.x*r.w,y:o.y*r.h,w:dim,h:dim}]:list).map(z=>{
  const radius=Math.max(1,o.radius*Math.min(dim,z.w,z.h));
  const inner=Math.min(.99,Math.max(0,(Number(o.inner)||0)/o.radius));
  return {x:z.x,y:z.y,w:2*radius,h:2*radius,flow:o.mode,inner};
 });
}
export function localScale(z,r){
 return Math.min(1,Math.sqrt(Math.min(z.w,z.h)/Math.min(r.w,r.h)));
}
export function localCount(list,r){
 return Math.min(1,Math.sqrt(list.reduce((v,z)=>v+z.w*z.h,0)/(r.w*r.h)));
}
