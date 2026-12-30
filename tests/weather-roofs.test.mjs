import {test} from "node:test";
import assert from "node:assert/strict";
import {prepare,active,toggle,pages} from "../scripts/cards.mjs";
import {normalize} from "../scripts/motion.mjs";
import {weather,weatherLayers,allocateWeather} from "../scripts/weather.mjs";
import {analyzeMap,SIZE,TYPES,applyLocks} from "../scripts/analysis.mjs";

test("Old single-weather scenes and new combinations survive saving",()=>{
  const state=prepare(normalize({weather:"rain",weatherDensity:2,blueRoofs:true}));
  assert.equal(active(state,"rain"),true);
  assert.doesNotMatch(pages(state),/data-roof|blueRoofs|wechseln einander ab/);
  state.bank.fog.weatherSpeed=.45;
  toggle(state,"fog");
  const saved=prepare(normalize(JSON.parse(JSON.stringify(state))));
  assert.deepEqual(weatherLayers(saved).map(w=>[w.weather,w.weatherDensity,w.weatherSpeed]),[["rain",2,1],["fog",1,.45]]);
  toggle(saved,"rain");
  assert.deepEqual(saved.weatherEffects,["fog"]);
  toggle(saved,"fog");
  assert.deepEqual(weatherLayers(saved),[]);
  assert.deepEqual(weatherLayers(normalize({weather:"fog",weatherOn:false})),[]);
  assert.equal(weatherLayers(normalize({weather:"downpour"}))[0].weather,"rain");
});

test("Every pair shares even the eco budget, with independent switches",()=>{
  for(const a of Object.keys(weather))for(const b of Object.keys(weather)){
    if(a===b)continue;
    const state=prepare(normalize());
    toggle(state,a);toggle(state,b);
    const layers=weatherLayers(state);
    assert.equal(layers.length,2);
    for(const budget of [0,1,2,180,650,2500]){
      const counts=allocateWeather(layers.map(l=>l.count),budget);
      assert.equal(counts[0]+counts[1],Math.min(budget,layers[0].count+layers[1].count));
      if(budget>=2)assert.ok(counts.every(n=>n>0));
    }
    toggle(state,b);
    assert.equal(active(state,a),true);
  }
});

const at=(x,y)=>x+y*SIZE;
function map(pixel){
  const rgba=new Uint8ClampedArray(SIZE*SIZE*4);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    rgba.set([...pixel(x,y),255],4*at(x,y));
  }
  return analyzeMap(rgba);
}
test("A roof is identified by its footprint across hues and brightness",()=>{
  const colors=[[36,72,115],[166,63,41],[106,68,31],[109,111,113],[28,28,28],[69,116,43],[225,227,229],[195,147,51]];
  const mask=map((x,y)=>{
    if(y>=50&&y<66&&x%32>=4&&x%32<28){
      const texture=(x*3+y*7)%13;
      return colors[x>>5].map(v=>v+texture);
    }
    if(Math.abs(y-168-20*Math.sin(x/22))<10)return colors[0];
    return [161,173,114];
  });
  for(let i=0;i<colors.length;i++)assert.equal(mask[at(i*32+15,55)],TYPES.roof);
  assert.equal(mask.filter(v=>v===TYPES.roof).length,8*16*24);
  assert.equal(mask[at(1,168)],TYPES.water);
  const locks=new Uint8Array(mask.length);
  locks[at(15,55)]=TYPES.water+1;
  locks[at(1,168)]=TYPES.roof+1;
  const fixed=applyLocks(mask,locks);
  assert.equal(fixed[at(15,55)],TYPES.water);
  assert.equal(fixed[at(1,168)],TYPES.roof);
});
test("A rotated roof with a ridge, a path and a pond",()=>{
  const mask=map((x,y)=>{
    if(Math.abs(x+y-120)<25&&Math.abs(x-y)<15)
      return x===y?[22,26,30]:x>y?[80,78,82]:[125,119,124];
    if(Math.hypot(x-140,y-130)<28)return [42,108,149];
    if(y>210&&y<218&&x>30&&x<210)return [95,90,90];
    return [180,176,154];
  });
  assert.equal(mask[at(60,60)],TYPES.roof);
  assert.equal(mask[at(60,67)],TYPES.roof);
  assert.equal(mask[at(140,130)],TYPES.water);
  assert.notEqual(mask[at(90,214)],TYPES.roof);
});

test("Contrasting tile rows remain one roof",()=>{
  const mask=map((x,y)=>{
    if(x>=60&&x<94&&y>=60&&y<86){
      // Thin dark bands run across the lighter roof.
      return y%2&&x>60&&x<93?[38,40,44]:[119,120,121];
    }
    return [232,229,212];
  });
  assert.equal(mask.filter(v=>v===TYPES.roof).length,34*26);
});
