export const weather={rain:"Regen",storm:"Gewitter",fog:"Nebel",snow:"Schnee",sand:"Sandsturm"};
export const weatherFields=["weatherMotion","weatherAngle","weatherSpeed","weatherDensity","weatherOpacity","weatherSize","flashes","flashStrength","flashInterval"];
const counts={rain:650,storm:650,snow:520,fog:60,sand:1300};

// Older scenes store a single selection. Empty arrays explicitly mean all off.
export function selectedWeather(state){
  const list=Array.isArray(state.weatherEffects)?state.weatherEffects:
    state.weatherOn===false?[]:[state.weather];
  return Object.keys(weather).filter(key=>list.includes(key));
}

export function weatherLayers(state){
  return selectedWeather(state).map(key=>{
    const layer={weather:key};
    for(const field of weatherFields)layer[field]=state.bank?.[key]?.[field]??state[field];
    for(const [field,cap] of Object.entries({weatherDensity:key==="sand"?6:3,weatherOpacity:1,weatherSize:3,weatherSpeed:3,flashStrength:.6,flashInterval:120})){
      layer[field]=Math.min(cap,Math.max(field==="flashInterval"?5:field==="weatherSize"?.2:0,Number(layer[field])||0));
    }
    const density=key==="sand"?Math.min(1,layer.weatherDensity):layer.weatherDensity;
    const quality=state.quality==="low"?.45:state.quality==="high"?1.5:1;
    layer.count=Math.max(1,Math.round(counts[key]*quality*density));
    return layer;
  }).filter(layer=>layer.weatherDensity>0&&layer.weatherOpacity>0);
}

// Scale requested counts together, reserving one particle per effect if possible.
export function allocateWeather(requests,budget){
  let total=requests.reduce((sum,n)=>sum+n,0);
  return requests.map((n,i)=>{
    const remaining=requests.length-i-1;
    if(!n||budget<=0)return 0;
    const share=Math.max(1,Math.round(budget*n/total));
    const available=Math.max(1,budget-remaining);
    const count=Math.min(n,available,share);
    total-=n;
    budget-=count;
    return count;
  });
}
