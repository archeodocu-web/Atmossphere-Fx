import {species,iconPosition} from "./wildlife.mjs";
import {foldPanel} from "./fold.mjs";
import {tutorial} from "./tutorial.mjs";
import {decode,TYPES} from "./analysis.mjs";
import {surfaces} from "./surfaces.mjs";
import {normalize} from "./motion.mjs";
import {animals,extras,defaults,directions} from "./ambient.mjs";
import {weather,weatherFields,selectedWeather} from "./weather.mjs";
const light={sun:"Sonnenstrahlen",moon:"Mondschein",dusk:"Abendlicht",magic:"Farblicht"};
const icons={eagle:"feather",fish:"fish",custom:"image",summer:"leaf",petal:"seedling",crystal:"gem",ghost:"ghost",fire:"fire",fireworks:"burst",ice:"icicles",aurora:"rainbow",shadow:"ghost",electric:"plug",dust:"smog",lava:"volcano",bolt:"bolt",butterfly:"leaf",rat:"paw",lizard:"dragon",raven:"feather",rain:"cloud-rain",storm:"cloud-bolt",fog:"smog",snow:"snowflake",sand:"tornado",sun:"sun",moon:"moon",magic:"wand-magic-sparkles",dusk:"cloud-sun",bird:"dove",frog:"frog",spider:"spider",bat:"feather",wind:"wind",water:"water",sky:"cloud",spark:"star",glow:"lightbulb",caustic:"water",cast:"house",weatherShade:"cloud",clouds:"cloud-sun",dark:"circle-half-stroke"};
const names={...weather,...light,...animals,...extras,wind:"Wind",water:"Wasseroberfläche",sky:"Wolken",cast:"Objektschatten",clouds:"Wolkenschatten",dark:"Karte abdunkeln",weatherShade:"Wetterabdunklung"};
const base=normalize();
const modes={straight:"Geradeaus",cw:"Im Uhrzeigersinn",ccw:"Gegen den Uhrzeigersinn",still:"Am Ort"};
const props={weather:weatherFields,lightMode:["lightDirection","lightIntensity","lightFocus","lightSpeed","lightDuration","lightColor","rayStrength","lightWash"]};
export function prepare(d){
 if(!d.sky)d.sun=false;
 d.castStrength??=.72;d.castBlur??=.0015;d.skyLayers??=3;d.waterMode??="glint";d.waterAngle??=90;d.waterPath??=[];d.sounds??={};d.sources??={};d.colors??={};d.night??={};d.threshold??={};d.depth??={};d.levels??={};d.rank??={};
 delete d.blueRoofs;d.weatherEffects=selectedWeather(d);d.bank??={};d.ambient??={};
 for(const [field,list] of [["weather",weather],["lightMode",light]])for(const key of Object.keys(list)){
  const src=d[field]===key?d:base;
  d.bank[key]??=Object.fromEntries(props[field].map(k=>[k,src[k]]));
  for(const k of props[field])d.bank[key][k]??=src[k];
 }
 for(const k of Object.keys({...animals,...extras}))d.ambient[k]={...defaults,angle:directions[k]??({petal:154,summer:138}[k]??90),...d.ambient[k]};
 for(const k of ["bolt","electric"])d.ambient[k].size=Math.max(.05,Math.min(1,d.ambient[k].size));
 d.darkOn??=d.darkness>0;
 if(!d.darkness)d.darkness=.45;
 return d;
}
export function active(d,k){
 if(weather[k])return d.weatherEffects.includes(k);
 if(light[k])return d.lightMode===k&&d.lightOn!==false;
 if(animals[k]||extras[k])return d.ambient[k].on;
 return d[({clouds:"sun",dark:"darkOn"})[k]||k];
}
export function toggle(d,k){
 if(k==="clouds"&&!d.sky)return;
 const on=!active(d,k);
 if(k==="sky"&&!on)d.sun=false;
 if(weather[k]){
  d.weatherEffects=on?[...d.weatherEffects,k]:d.weatherEffects.filter(key=>key!==k);
  // Mirror the last active card for clients that only understand one effect.
  d.weather=d.weatherEffects.at(-1)??"none";
  d.weatherOn=!!d.weatherEffects.length;
  if(d.weatherOn)Object.assign(d,d.bank[d.weather]);
 }else if(light[k]){
  d.lightMode=k;d.lightOn=on;Object.assign(d,d.bank[k]);
 }else if(animals[k]||extras[k])d.ambient[k].on=on;
 else d[({clouds:"sun",dark:"darkOn"})[k]||k]=on;
}
import {levels,title} from "./depth.mjs";
const atlas="rain storm snow fog sand sky wind water leaves spark bubbles stars hail blizzard firefly sun".split(" ");
function icon(k,mode){
 if(species[k])return `<b class="afx-art afx-wildlife" style="background-position:${iconPosition(k,mode)}"></b>`;
 const i=atlas.indexOf(k),j="bird bat frog spider butterfly raven rat lizard".split(" ").indexOf(k);
 if(i>=0)return `<b class="afx-art" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></b>`;
 if(j>=0)return `<b class="afx-art" style="background:url(modules/atmosphere-fx/fauna/${j}.webp) center/contain no-repeat"></b>`;
 const n="eagle fish custom moon dusk magic glow clouds weatherShade cast dark caustic ice lava fire dust electric bolt aurora fireworks shadow".split(" ").indexOf(k);
 if(n>=0)return `<b class="afx-art afx-pictures" style="background-position:${n%5*25}% ${Math.floor(n/5)*25}%"></b>`;
 const row=["summer","petal","ghost","crystal"].indexOf(k);
 return `<b class="afx-art afx-variants" style="background-position:${row===3?66.6667:0}% ${row*100/3}%"></b>`;
}
function card(d,k){
 const amb=animals[k]||extras[k],o=amb?d.ambient[k]:d.bank[k]||d;
 const range=(key,title,max=1,min=0,step=.05,unit="%")=>`<label>${title}<output data-unit="${unit}">${unit==="%"?Math.round(o[key]*1000)/10:Number(o[key])}${unit}</output><input data-prop="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${Number(o[key])}"></label>`;
 const select=(key,title,values)=>`<label>${title}<select data-prop="${key}">${Object.entries(values).map(([v,t])=>`<option value="${v}" ${String(o[key])===v?"selected":""}>${t}</option>`).join("")}</select></label>`;
 const angle=key=>range(key,"Zielrichtung · 0° Nord, 90° Ost",359,0,1,"°");
 const speed=key=>range(key,"Tempo",3,0,.05,"×");
 let body="",target=k;
 if(surfaces[k]){
 body=range("density","Dichte",3)+range("opacity","Deckkraft")+speed("speed")+(["electric","bolt"].includes(k)?range("size","Größe",1,.05,.01):range("size","Größe",3,.2));
 if(k==="lava")body+='<small>Ohne Bereich entsteht ein kleiner Lavasee. Zeichne einen Bereich für eine eigene Form.</small>';
 if(["lava","dust"].includes(k))body+=angle("angle");
 }else if(k==="sky"){
  body='<button type="button" data-cyclone><i class="fa-solid fa-hurricane"></i> Wolkensturm</button><button type="button" data-sandspin><i class="fa-solid fa-wind"></i> Sandsturm</button>'+select("skyLayers","Wolkenschichten",{1:"Eine",2:"Zwei",3:"Drei"})+angle("skyAngle")+range("skyOpacity","Deckkraft")+range("skyDensity","Dichte",3)+speed("skySpeed")+range("skySize","Größe",2,.2);
 }else if(k==="caustic"){
  body=select("placement","Platzierung",{auto:"Wasser oder gezeichneter Bereich",free:"Frei im Bereich",1:"Nur Wasser"})+range("opacity","Leuchtkraft")+range("density","Dichte",3)+speed("speed")+(["electric","bolt"].includes(k)?range("size","Größe",1,.05,.01):range("size","Größe",3,.2));
 if(k==="lava")body+='<small>Ohne Bereich entsteht ein kleiner Lavasee. Zeichne einen Bereich für eine eigene Form.</small>';
 }else if(weather[k]||amb||k==="wind"){
 const w=weather[k],prefix=w?"weather":amb?"":"wind",prop=p=>prefix?prefix+p[0].toUpperCase()+p.slice(1):p;
 if(species[k])body+=select("species",k==="fish"?"Fischart":"Vogelart",species[k]);
 if(amb)body+=select("placement","Platzierung",{auto:"Automatisch",free:"Frei im Bereich",1:"Wasser",2:"Sand",3:"Dach",4:"Vegetation",6:"Stein"});
 body+=select(amb?"mode":prop("motion"),"Bewegung",w?{wind:"Dem Wind folgen",...modes}:modes)+angle(k==="wind"?"windDirection":prop("angle"))+range(prop("density"),"Dichte",k==="sand"?6:3)+range(prop("opacity"),"Deckkraft")+speed(prop("speed"))+(k==="wind"?range("windStrength","Windstärke"):range(prop("size"),"Größe",3,.2));
 if(w)target="weather";
 if(k==="storm")body+=`<label><input type="checkbox" data-prop="flashes" ${o.flashes?"checked":""}> Blitze</label>`+range("flashStrength","Blitzstärke",.6)+range("flashInterval","Abstand",120,5,1," s");
 }else if(light[k]){
 target="light";body=angle("lightDirection")+range("lightIntensity","Intensität")+range("lightWash","Flächenlicht")+range("rayStrength","Strahlenstärke")+range("lightFocus","Bündelung")+speed("lightSpeed")+select("lightDuration","Dauer",{0:"Dauerlicht",5:"5 s",15:"15 s",30:"30 s",60:"1 min",180:"3 min"});
 body+='<button data-repeat>Neu starten</button>';
 }else if(k==="cast"){body=`<div class="afx-cast"><small data-cast-status></small><button data-act="shadowAnalyze">Karte analysieren</button><button data-act="shadowMap">Dach malen</button><button data-act="preview">Masken anzeigen</button></div>`+range("castStrength","Schattenstärke")+angle("shadowAngle")+range("shadowLength","Länge",.16,0,.001)+range("castBlur","Kantenweichheit",.008,0,.0005,"");target="sun"}
 else if(k==="clouds"){body=range("cloudOpacity","Deckkraft")+'<small>Nur bei sichtbaren Wolken unter Wetter aktiv.</small>';target="sky"}
 else if(k==="weatherShade"){body=range("shadeStrength","Stärke");target="weather"}
 else if(k==="dark"){body='<small>Verdunkelt die Karte außerhalb von Lichtquellen. Ohne Bereich gilt die ganze Szene. Die Tokensicht bleibt unverändert.</small>'+range("darkness","Dunkelheit",.85);target="darkness"}
 else body=select("waterMode","Wasserbewegung",{glint:"Dezentes Glitzern",flow:"Strömung",waves:"Wellen",vortex:"Strudel"})+angle("waterAngle")+`<label><input type="checkbox" data-prop="waterReverse" ${d.waterReverse?"checked":""}> Strudel umkehren</label><label><input type="checkbox" data-prop="waterFollow" ${d.waterFollow?"checked":""}> Erstem Wasserpolygon folgen</label><button data-river>Flusslauf zeichnen</button><button data-erase>Flusslauf entfernen</button><small>Wasserbereich einzeichnen oder analysieren. Der gezeichnete Flusslauf ersetzt bei Strömung die Richtung.</small>`+range("waterStrength","Stärke")+range("waterDensity","Dichte",3,.1)+speed("waterSpeed")+range("waterSize","Größe",3,.2);
 if(k==="custom")body+='<label>Lokale Bildpfade · mit | trennen<input data-files placeholder="worlds/meine-welt/blatt.webp"></label>';
 const color=k==="magic"?o.lightColor:d.colors?.[k]||"#ffffff";
 body+=`<div class="compact-color"><label>Lichtfarbe <input type="color" data-pick value="${/^#[0-9a-f]{6}$/i.test(color)?color:"#ffffff"}"></label><div class="palette">${["#ff5522","#ffc85e","#49ffad","#40cfff","#986aff","#ff549e","#ffffff"].map(c=>`<button type="button" data-color="${c}" title="${c}" aria-label="Lichtfarbe ${c}" style="background:${c}"></button>`).join("")}</div></div>`;
 {
 const src=d.sources[k]??={mode:"normal",radius:light[k]?.10:.35,x:.5,y:.5,placed:false};
 src.inner??=0;
 const fixed=["water","cast","clouds","dark","weatherShade"].includes(k)||!!surfaces[k];
 const modes=fixed?{normal:"Gesamte Fläche",radial:"Weicher Lichtkreis",cw:"Kreis im Orbit ↻",ccw:"Kreis im Orbit ↺"}:light[k]?{normal:"Seitliche Strahlen",radial:"Sonnenkugel",cw:"Kugel im Orbit ↻",ccw:"Kugel im Orbit ↺"}:{normal:"Standardbewegung",radial:"Vom Punkt nach außen",cw:"Orbit ↻",ccw:"Orbit ↺"};
 if(k==="sky")Object.assign(modes,{cyclone:"Wolkensturm ↻",reverseStorm:"Wolkensturm ↺",sandSpin:"Sandsturm ↻",sandReverse:"Sandsturm ↺"});
 body+=`<details class="afx-sub"><summary>${light[k]?"Lichtform und Mittelpunkt":"Mittelpunkt und Orbit"}</summary><label>${light[k]?"Lichtform":"Punktbewegung"}<select data-flow>${Object.entries(modes).map(([v,n])=>'<option value="'+v+'" '+(src.mode===v?'selected':'')+'>'+n+'</option>').join("")}</select></label>
 <label>Innenradius <output data-unit="%">${Math.round(src.inner*100)}%</output><input type="range" min="0" max=".74" step=".01" data-inner value="${Number(src.inner)}"></label>
 <label>Außenradius <output data-unit="%">${Math.round(src.radius*100)}%</output><input type="range" min=".01" max=".75" step=".01" data-radius value="${Number(src.radius)}"></label>
 <button data-point>Mittelpunkt setzen</button><button data-center>Bereichsmitte nutzen</button>
 <small data-origin></small><small>Beide Radien beziehen sich auf die kürzere Seite. Der Innenradius hält die Mitte frei. Die Standardbewegung ignoriert beide Radien. Punktbewegung ersetzt die normale Richtung.</small></details>`;
 }
 body+='<details class="afx-sub"><summary>Ton zum Effekt</summary><label>Bis zu fünf lokale Tondateien · mit | trennen<input data-sound placeholder="sounds/regen.ogg"></label><label>Lautstärke<input data-volume type="range" min="0" max="1" step=".05"></label></details>';
 body+=`<details class="afx-sub"><summary>Tageszeit</summary><label><input type="checkbox" data-night ${d.night[k]?"checked":""}> Nur nachts</label><label data-limit ${d.night[k]?"":"hidden"}>Ab Szenendunkelheit <output data-unit="%">${Math.round((d.threshold[k]??.6)*100)}%</output><input type="range" min="0" max="1" step=".05" data-threshold value="${Number(d.threshold[k]??.6)}"><small>0 % ist Tag, 100 % tiefste Nacht. Verändert die Szene selbst nicht.</small></label></details>`;
 return `<article data-effect="${k}"><div class="head"><button class="fold" aria-expanded="false">${icon(k,o.species)}${names[k]}<span>⌄</span></button><button class="power" aria-label="${names[k]} umschalten" aria-pressed="${!!active(d,k)}"><i class="fa-solid fa-power-off"></i></button></div><div class="knobs" hidden>${body}<details class="afx-sub"><summary>Bereich festlegen</summary><button data-zone="${target}">Bereiche bearbeiten</button><button data-draw="${target}">${weather[k]?"Nur im Kreis":"Kreis direkt ziehen"}</button>${weather[k]?'<button data-draw="weather" data-cut>Im Kreis aussparen</button><small>Gilt für alle Wetterlagen. Mehrere grüne Flächen werden zusammengefügt. Rote bleiben frei.</small>':""}</details></div></article>`;
}
export function pages(d){
 d.cloudOpacity??=1;
 const list=items=>Object.keys(items).map(k=>card(d,k)).join("");
 const column=(name,items)=>`<details open><summary>${name}</summary>${list(items)}</details>`;
 return `<section data-page="weather"><div class="afx-cols">
 ${column("Wetter",{...weather,hail:1,blizzard:1,sky:1,wind:1})}
 ${column("Umgebung",{leaves:1,spark:1,bubbles:1,stars:1,firefly:1,summer:1,petal:1,ghost:1,crystal:1,custom:1})}
 ${column("Tiere",animals)}</div><small>Schalte mehrere Wettereffekte gleichzeitig ein, etwa Regen und Nebel. Jeder Effekt hat eigene Regler. Wetterbereiche gelten gemeinsam.</small><label>Wetterqualität<select name="quality">${["low","medium","high"].map((v,i)=>'<option value="'+v+'" '+(v===d.quality?'selected':'')+'>'+["Niedrig","Mittel","Hoch"][i]+'</option>').join("")}</select></label></section>
 <section data-page="terrain"><div class="afx-brush"><strong>Ufer korrigieren</strong><button data-act="analyze">Karte analysieren</button><button data-act="preview">Masken anzeigen</button><button data-act="waterBrush">Wasser malen</button><button data-act="dryBrush">Wasser entfernen</button><button data-act="shadowMap">Dach malen</button></div><small>Male über fehlende Flussstücke oder falsch erkanntes Blau. Fertig beendet das Zeichnen. Für alle übernehmen speichert die Korrektur. Ein eigener Wasserbereich hat Vorrang vor der Analyse.</small><div class="afx-cols">${column("Wasser und Eis",{water:1,caustic:1,ice:1})}${column("Elemente",{lava:1,fire:1,dust:1,electric:1,bolt:1})}${column("Himmel und Magie",{aurora:1,fireworks:1,shadow:1})}</div></section>
 <section data-page="light"><div class="afx-cols afx-light-cols">${column("Licht",{...light,glow:1})}${column("Schatten",{cast:1,clouds:1,weatherShade:1,dark:1})}</div></section>
 <section data-page="layers"></section>
 <section data-page="help">${tutorial}</section>`;
}
export function layerList(panel,d,refresh){
 const page=panel.querySelector('[data-page="layers"]');
 const keys=Object.keys(names).filter(k=>active(d,k));
 const auto=k=>levels[k]??1;
 page.innerHTML='<h3>Ebenen der eingeschalteten Effekte</h3><small>Oben liegt vor Mitte und Unten. Reihenfolge je Ebene von −49 bis 49, höhere Werte liegen vorn. Token und Foundry-Ebenen bleiben unverändert.</small>'+
 keys.map(k=>`<label>${names[k]}<select data-layer="${k}"><option value="auto">Automatisch · ${title[auto(k)]}</option>${title.map((n,i)=>`<option value="${i}">${n}</option>`).join("")}</select></label>`).join("")+'<button>Automatik für alle</button>';
 for(const el of page.querySelectorAll("select")){
 const k=el.dataset.layer;
 const level=document.createElement("select");level.add(new Option("Alle Szenenebenen",""));
 for(const l of canvas.scene?.levels?.contents??[])level.add(new Option(l.name,l.id));
 if(level.options.length>1){
  el.parentElement.append(level);level.value=d.levels[k]??"";level.onchange=()=>{d.levels[k]=level.value;refresh()};
 }
 const rank=document.createElement("input");rank.type="number";rank.min=-49;rank.max=49;rank.value=d.rank[k]??0;rank.title="Reihenfolge innerhalb der Ebene · größer liegt vorn";rank.style.width="78px";
 rank.onchange=()=>{d.rank[k]=Math.max(-49,Math.min(49,+rank.value));rank.value=d.rank[k];refresh()};el.parentElement.append(rank);
 el.value=d.depth[k]??"auto";el.onchange=()=>{d.depth[k]=el.value;refresh()};
 }
 page.querySelector("button").onclick=()=>{for(const k of Object.keys(names)){d.depth[k]="auto";d.rank[k]=0}layerList(panel,d,refresh);refresh()};
}
export function bindCards(panel,d,refresh,restart){
 const paint=()=>panel.querySelectorAll("[data-effect]").forEach(a=>{const b=a.querySelector(".power");b.disabled=a.dataset.effect==="clouds"&&!d.sky;b.title=b.disabled?"Zuerst Wolken einschalten":"";b.setAttribute("aria-pressed",!!active(d,a.dataset.effect))});
 paint();
 for(const a of panel.querySelectorAll("[data-effect]")){
 const k=a.dataset.effect,fold=a.querySelector(".fold"),box=a.querySelector(".knobs");
 const audio=a.querySelector("[data-sound]"),vol=a.querySelector("[data-volume]");
 audio.value=d.sounds[k]?.file||"";vol.value=d.sounds[k]?.volume??.35;
 audio.onchange=vol.onchange=()=>{d.sounds[k]={file:audio.value.trim(),volume:+vol.value};refresh()};
 if(k==="custom"){
  const files=a.querySelector("[data-files]"),thumb=a.querySelector(".afx-art");
  const showFile=()=>{
   thumb.style.backgroundImage="";thumb.style.backgroundSize="";
   const src=files.value.split("|")[0].trim();
   if(/^[a-zA-Z0-9_ .%/-]+\.(png|webp|jpg|gif|avif)$/i.test(src)&&!src.startsWith("/")&&!src.includes("..")){
    thumb.style.backgroundImage='url("'+new URL(src,document.baseURI).href+'")';thumb.style.backgroundSize="contain";thumb.style.backgroundPosition="center";
   }else thumb.style.backgroundPosition="50% 0%";
  };
  files.value=d.ambient.custom.files||"";showFile();files.onchange=()=>{d.ambient.custom.files=files.value;showFile();refresh()};
 }
 if(k==="water")a.querySelector("[data-erase]").onclick=()=>{d.waterPath=[];refresh()};
 const flow=a.querySelector("[data-flow]");
 if(flow){
 const src=d.sources[k];
 const update=()=>{a.querySelector("[data-origin]").textContent=src.placed?"Kartenpunkt · "+Math.round(src.x*100)+" % / "+Math.round(src.y*100)+" %":"Mitte des Bereichs oder der Karte"};
 update();
 const outer=a.querySelector("[data-radius]"),inner=a.querySelector("[data-inner]");
 const syncRadius=()=>{
  for(const [input,n] of [[inner,src.inner],[outer,src.radius]]){
   input.value=n;input.previousElementSibling.textContent=Math.round(n*100)+"%";
  }
 };
 flow.onchange=()=>{src.mode=flow.value;if(light[k])restart();refresh()};
 outer.onchange=inner.onchange=e=>{
  const lo=Math.round(Number(inner.value)*100),hi=Math.round(Number(outer.value)*100);
  src.inner=(e.target===outer?Math.min(lo,hi-1):lo)/100;
  src.radius=(e.target===inner?Math.max(hi,lo+1):hi)/100;
  if(src.mode==="normal")src.mode=flow.value="radial";
  syncRadius();if(light[k])restart();refresh();
 };
 for(const cyclone of a.querySelectorAll("[data-cyclone],[data-sandspin]"))cyclone.onclick=()=>{
  src.mode=flow.value=cyclone.hasAttribute("data-sandspin")?"sandSpin":"cyclone";
  if(!src.inner){src.radius=Math.max(.35,src.radius);src.inner=.12}
  syncRadius();flow.closest("details").open=true;
  if(!active(d,k)){toggle(d,k);paint()}
  refresh();flow.scrollIntoView?.({block:"nearest"});
 };
 a.querySelector("[data-center]").onclick=()=>{src.placed=false;update();refresh()};
 a.querySelector("[data-point]").onclick=()=>{
 const board=document.createElement("div");board.id="atmosfx-drawing";board.style.cursor="crosshair";
 const hint=document.createElement("div");hint.className="atmosfx-panel atmosfx-paintbar";hint.style.cssText="top:12px;left:25%;pointer-events:none";hint.textContent="Mittelpunkt anklicken · Esc zum Abbrechen";board.append(hint);
 const scene=canvas.scene;panel.hidden=true;document.body.append(board);
 const end=()=>{panel.hidden=false;board.remove();window.removeEventListener("keydown",esc,true);Hooks.off?.("canvasTearDown",hook)};
 const esc=e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();end()}};
 const hook=Hooks.on("canvasTearDown",end);window.addEventListener("keydown",esc,true);
 board.onpointerdown=e=>{
 if(scene!==canvas.scene||e.button!==0)return end();
 const app=canvas.app,rect=(app.canvas??app.view).getBoundingClientRect(),screen=app.renderer.screen??app.screen;
 const pt=canvas.stage.toLocal(new PIXI.Point((e.clientX-rect.left)*screen.width/rect.width,(e.clientY-rect.top)*screen.height/rect.height));
 const r=canvas.dimensions,x=(pt.x-r.sceneX)/r.sceneWidth,y=(pt.y-r.sceneY)/r.sceneHeight;
 if(x<0||x>1||y<0||y>1)return;
 Object.assign(src,{placed:true,x,y});if(src.mode==="normal")src.mode=flow.value="radial";
 end();update();if(!active(d,k)){toggle(d,k);paint()}if(light[k])restart();refresh();
 };
 };
 }
 const night=a.querySelector("[data-night]"),limit=a.querySelector("[data-limit]");
 night.onchange=()=>{limit.hidden=!night.checked;d.night[k]=night.checked;refresh()};
 a.querySelector("[data-threshold]").onchange=e=>{d.threshold[k]=Number(e.target.value);refresh()};
 fold.onclick=()=>{
  if(fold.getAttribute("aria-expanded")!=="true")for(const other of a.parentElement.querySelectorAll(".fold[aria-expanded=true]")){
   foldPanel(other,other.closest("article").querySelector(".knobs"),false);
  }
  foldPanel(fold,box,fold.getAttribute("aria-expanded")!=="true");
  if(!box.hidden)a.querySelector(".head").scrollIntoView?.({block:"nearest"});
 };
 a.querySelector(".power").onclick=()=>{if(k==="cast"&&!d.cast&&!decode(d.mask).includes(TYPES.roof)){
  if(box.hidden)fold.click();
  const trees=decode(d.mask).includes(TYPES.vegetation);
  ui.notifications.warn(trees?"Nur Vegetation erkannt. Für Gebäudeschatten bitte Dachflächen ergänzen.":"Bitte zuerst die Karte analysieren oder Dächer einzeichnen.");
  if(!trees)return;
 }
 toggle(d,k);if(light[k]&&active(d,k))restart();paint();refresh()};
 {
  const picker=a.querySelector("[data-pick]");
  const saveColor=()=>{
   if(k==="magic"){
    d.bank.magic.lightColor=picker.value;
    if(active(d,k)){d.lightColor=picker.value;restart()}
   }else d.colors[k]=picker.value;
   if(active(d,k))refresh();
  };
  picker.onchange=saveColor;
  for(const b of a.querySelectorAll("[data-color]"))b.onclick=()=>{picker.value=b.dataset.color;saveColor()};
 }
 const replay=a.querySelector("[data-repeat]");
 if(replay)replay.onclick=()=>{if(!active(d,k))toggle(d,k);restart();paint();refresh()};
 const mode=a.querySelector("select[data-prop$='Motion'],select[data-prop='mode']");
 function sync(){if(mode)a.querySelector("input[data-prop$='Angle'],input[data-prop='angle'],input[data-prop='windDirection']").disabled=mode.value!=="straight"}
 sync();
 for(const el of a.querySelectorAll("[data-prop]"))el.onchange=()=>{
 const key=el.dataset.prop,v=el.type==="range"||key==="lightDuration"||key==="skyLayers"?Number(el.value):el.type==="checkbox"?el.checked:el.value;
 const o=d.bank[k]||d.ambient[k]||d;o[key]=v;
 if(key==="species")a.querySelector(".afx-art").style.backgroundPosition=iconPosition(k,v);
 if(d.bank[k]&&active(d,k)&&(!weather[k]||k===d.weather)){d[key]=v;if(light[k])restart()}
 sync();if(active(d,k))refresh();
 };
 }
}
