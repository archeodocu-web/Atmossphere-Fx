import {loadArt} from "./art.mjs";
import {registerTokens,openTokens} from "./token-fx.mjs";
import {regionAreas} from "./regions.mjs";
import {openLive,registerLive,disposeLive,play} from "./live.mjs";
import {openFilters,stopFilters,syncFilters,snapshot} from "./filters.mjs";
import {prepare,pages,bindCards,layerList} from "./cards.mjs";
import {loadAnimals,animals,extras,labels,defaults} from "./ambient.mjs";
import {SIZE,TYPES,classify,encode,decode,cleanLabels,removeSmallWater,applyLocks} from "./analysis.mjs";
import {normalize,clockMs} from "./motion.mjs";
import {AtmosRenderer} from "./render.mjs";
import {registerPerformanceSettings} from "./performance.mjs";

const ID="atmosphere-fx";
const board=()=>{
 const view=document.createElement("div");
 view.id="atmosfx-drawing";document.body.appendChild(view);
 return view;
};
function worldPoint(e){
 const app=canvas.app,rect=(app.canvas??app.view).getBoundingClientRect();
 const screen=app.renderer.screen??app.screen;
 return layer.toLocal(new PIXI.Point((e.clientX-rect.left)*screen.width/rect.width,(e.clientY-rect.top)*screen.height/rect.height));
}
function restartLight(){
  armed=true;draft.lightStart=clockMs();draft.lightEpoch=Date.now();
}
let position;
let feather=.25,bleed=0,armed=false,lastSection="weather";
let layer=null, panel=null, draft=null, editing=null, detachPaint=null, areaGuide=null, selectedTarget="all", originalView=false;
function readState(scene=canvas.scene) {
  return normalize(structuredClone(scene?.getFlag(ID,"config")||{}));
}
function refresh(preview=false) {
  if(panel) {
    panel.dataset.preview=preview?"yes":"no";
    for(const b of panel.querySelectorAll('[data-act="preview"]'))b.textContent=preview?"Zurück zu FX":"Masken anzeigen";
  }
  const fx=layer?.fx;if(!fx)return;
  fx.rebuild(draft||readState(),preview);fx.root.visible=!originalView;fx.syncAudio();
  showMissing();
}
function showMissing(){
 const status=panel?.querySelector("[data-cast-status]");
 if(status&&draft){
  const mask=decode(draft.mask);
  status.textContent=!mask.includes(TYPES.roof)?(mask.includes(TYPES.vegetation)?"Nur Vegetation erkannt. Für Gebäude bitte Dächer markieren oder die Karte neu analysieren.":"Bitte zuerst die Karte analysieren oder Dächer einzeichnen."):!draft.shadowLength||!draft.castStrength?"Länge und Stärke müssen größer als null sein.":"Dachflächen vorhanden. Prüfe die Markierungen mit „Masken anzeigen“.";
 }
 const box=panel?.querySelector(".missing"),list=layer?.fx?.missing;
 if(box)box.textContent=list?.length?"Passende Fläche fehlt für "+list.join(", ")+". Karte analysieren oder Bereich zeichnen.":"";
}
function closePanel() {panel?.remove();panel=null;clearGuide();}
function clearGuide() {areaGuide?.parent?.removeChild(areaGuide);areaGuide?.destroy();areaGuide=null;}
function error(err) {console.error(ID,err);ui.notifications?.error("Atmosphere FX: "+(err.message||err));}
function stopPainting() {
  detachPaint?.();document.querySelector("#atmosfx-drawing")?.remove();detachPaint=null;editing=null;
  document.querySelector(".atmosfx-paintbar")?.remove();
}
function resetEditor() {stopPainting();closePanel();draft=null;originalView=false;armed=false;feather=.25;bleed=0;lastSection="weather";selectedTarget="all";}
let performanceTimer;
Hooks.once("init",()=>{
  registerPerformanceSettings(()=>{
    clearTimeout(performanceTimer);
    performanceTimer=setTimeout(()=>layer?.fx?.applyPerformance(),100);
  });
});
function releaseLayer(){
 const previous=layer;layer=null;
 if(!previous)return;
 try{previous.fx?.destroy()}catch(e){console.warn(ID,e)}
 if(!previous.destroyed){previous.parent?.removeChild(previous);previous.destroy({children:true})}
}
function attach(){
 releaseLayer();
 const host=canvas.environment??canvas.effects;
 if(!host?.addChild||!canvas.app?.ticker||!canvas.scene)return;
 try{
  layer=new PIXI.Container();layer.eventMode="none";layer.name="Atmosphere FX";
  layer.zIndex=(canvas.effects?.zIndex??0)+1;
  host.addChild(layer);
  layer.fx=new AtmosRenderer(layer);layer.fx.rebuild(draft||readState());
 }catch(e){releaseLayer();error(e)}
}
async function tool(key){
 if(!game.user.isGM||!canvas.scene||detachPaint||panel?.inert)return;
 try{
 if(key==="tokens")return openTokens();
 if(key==="live")return openLive();
 if(key==="stop")return play({key:"all"});
 if(key==="filters")return openFilters();
 if(key==="macro"){
 const name=prompt("Effektmakro für diese Szene speichern",canvas.scene.name+" – Atmosphäre")?.trim();
 if(!name)return;
 const {mask,locks,...config}=structuredClone(draft??prepare(readState()));
 const command=`if(!game.user.isGM || canvas.scene?.id!==${JSON.stringify(canvas.scene.id)})return ui.notifications.warn("Nur für die Spielleitung in der Ursprungsszene.");
 if(document.querySelector(".atmosfx-panel, #atmosfx-drawing"))return ui.notifications.warn("Zuerst die FX-Vorschau schließen.");
 const config=JSON.parse(${JSON.stringify(JSON.stringify(config))});
 config.lightStart=game.time.serverTime??Date.now(); config.lightEpoch=Date.now();
 await canvas.scene.update({"flags.atmosphere-fx.config":config,"flags.atmosphere-fx.filters":JSON.parse(${JSON.stringify(JSON.stringify(snapshot()))})});`;
 await Macro.create({name,type:"script",img:"icons/svg/aura.svg",command});
 ui.notifications.info("Makro gespeichert – "+name);return;
 }
 if(key==="trash"){
 if(!confirm("Partikel, Wetter, Wasseroberfläche und Tiere abschalten? Andere Flächeneffekte, Licht, Filter und Bereiche bleiben erhalten."))return;
 const clear=d=>{
 d.weatherOn=d.water=d.wind=d.sky=d.sun=false;
 for(const k of Object.keys(labels).filter(k=>!["glow","caustic","lava","fire","ice","electric","shadow","dust","aurora","bolt","fireworks"].includes(k)))d.ambient[k].on=false;
 return d;
 };
 const scene=canvas.scene;
 await scene.setFlag(ID,"config",clear(prepare(readState())));
 if(scene!==canvas.scene)return;
 if(draft){clear(draft);closePanel();openPanel()}
 refresh();return;
 }
 lastSection=key;
 if(panel)panel.showSection(key);else openPanel();
 }catch(err){error(err)}
}
const entries=[
 ["weather","Partikeleffekte","cloud-rain"],["filters","Filtereffekte","filter"],["light","Lichteffekte","lightbulb"],
 ["tokens","Token-Effekte","circle-user"],["terrain","Flächen und Wasser","water"],["live","Live-Effekte","clapperboard"],["layers","Ebenen verwalten","layer-group"],
 ["zones","Bereiche","draw-polygon"],["map","Kartenanalyse","map"],["performance","Leistung","gauge-high"],["macro","Szenenmakro speichern","floppy-disk"],
 ["help","Tutorial","circle-info"],["stop","Live-Effekte stoppen","stop"],["trash","Partikel entfernen","trash-can"]];
Hooks.once("ready",registerLive);
Hooks.on("getSceneControlButtons",controls=>{
  if(!game.user?.isGM)return;
  // All tools are immediate buttons. Selecting the parent only reveals Foundry's tool column.
  const tools=Object.fromEntries(entries.map(([name,title,icon],order)=>[name,{
    name,title,icon:"fa-solid fa-"+icon,order,button:true,visible:true,
    onChange:()=>tool(name)
  }]));
  controls.atmosphereFX={
    name:"atmosphereFX",title:"Atmosphere FX · Wetter und Effekte",
    icon:"fa-solid fa-cloud-sun-rain",order:Object.keys(controls).length,visible:true,tools
  };
});
Hooks.on("canvasReady",()=>{
  attach();syncFilters();
  const current=layer;
  Promise.all([loadAnimals(),loadArt()]).then(()=>{
    if(layer===current&&(layer?.fx?.ambient?.length||layer?.fx?.sky?.length))refresh(layer.fx.preview);
  });
  if(!layer?.fx&&game.user.isGM)ui.notifications.warn("Atmosphere FX konnte die Effektebene nicht initialisieren.");
});
Hooks.on("canvasTearDown",()=>{disposeLive();stopFilters();clearTimeout(wallTimer);resetEditor();releaseLayer();});
let wallTimer;
for(const hook of ["createWall","updateWall","deleteWall"]) Hooks.on(hook,()=>{
  clearTimeout(wallTimer);wallTimer=setTimeout(()=>layer?.fx?.updateArea(),150);
});
Hooks.on("lightingRefresh",()=>layer?.fx?.updateDark());
Hooks.on("updateScene",(scene,changes)=>{
  if(scene.id!==canvas.scene?.id) return;
  if(changes.flags?.[ID]?.filters)syncFilters();
  layer?.fx?.updateDark();
  if(changes.flags?.[ID]?.config && !draft) refresh();
});
function field(name,value) {
  if(["sun","water","wind","analysisClean"].includes(name)) return value?"checked":"";
  return String(value);
}
function options(values,current) {
  return values.map(([v,l])=>`<option value="${v}" ${v===current?"selected":""}>${l}</option>`).join("");
}
function openPanel() {
  if(!game.user.isGM || !canvas.scene || detachPaint || panel) return;
  closePanel();
  if(!layer?.fx)attach();
  if(!draft) draft=prepare(readState());
  panel=document.createElement("section");panel.className="atmosfx-panel afx-main";
  panel.innerHTML=`
<header><div><small>ATMOSPHERE FX</small><h2></h2></div><button data-act="close" aria-label="Schließen">×</button></header>
<main><p class="missing"></p>${pages(draft)}
<section data-page="zones"><h3>Effektbereiche</h3>
    <label>Effekt<select name="areaTarget">${options([["all","Alle Effekte"],["weather","Wetter"],["light","Licht"],["water","Wasser"],["sky","Wolken und Wolkenschatten"],["wind","Wind"],["sun","Objektschatten"],["darkness","Dunkelheit"],...Object.entries(labels)],selectedTarget)}</select></label>
    <small>Ohne Bereich gilt die ganze Szene. Grün zeigt den Effekt nur innen. Rot spart die Fläche aus. Wetter umfasst auch Regen und Gewitter. Einzelne Effekte werden zusätzlich auf die gemeinsamen Bereiche begrenzt.</small>
    <label>Art<select name="areaMode">${options([["include","Nur innerhalb zeigen"],["exclude","Hier aussparen"]],"include")}</select></label>
    <label>Foundry-Region übernehmen<select name="regionChoice"></select></label><button data-import>Als Bereich kopieren</button><small>Einmalige Kopie in das gewählte Effektziel. Änderungen an der Region werden nicht automatisch nachgeführt.</small>
    <label>Weicher Rand innen<output data-unit="%">${Math.round(feather*100)}%</output><input type="range" name="feather" min="0" max="1" step=".05" value="${feather}"></label>
    <small>25 % blendet im äußeren Viertel des Radius aus. Für einen Effekt nur innerhalb des Bereichs den Auslauf außen auf null lassen.</small>
    <label>Zusätzlicher Auslauf nach außen<output data-unit="%">${Math.round(bleed*100)}%</output><input type="range" name="bleed" min="0" max=".2" step=".01" value="${bleed}"></label>
    <small> Der Auslauf reicht bis zu 20 % der kürzeren Kartenseite nach außen. Ausschlüsse bleiben frei.</small>
    <label><input type="checkbox" name="areaWalls"> Kreis an lichtblockierenden Wänden begrenzen</label>
    <div class="row"><button data-act="circle">Kreis ziehen</button><button data-act="polygon">Vieleck</button><button data-act="free">Freihand</button><button data-act="guides">Umrisse an/aus</button></div>
    <div class="area-list"></div>
    </section><section data-page="map"><h3>Flächen</h3>
    <label><input type="checkbox" name="analysisClean" ${field("analysisClean",draft.analysisClean)}> Eigene FX in Maskenvorschau ausblenden</label>
    <small>Die Analyse liest das Hintergrundbild direkt. Manuelle Korrekturen bleiben bei erneuter Analyse erhalten.</small>
    <label><input name="blueRoofs" type="checkbox" ${draft.blueRoofs?"checked":""}> Dunkelblaue Dächer erkennen</label>
    <div class="row"><button data-act="analyze">Karte analysieren</button><button data-act="preview">Masken anzeigen</button><button data-act="original">Eigene FX aus/an</button></div>
    <label>Malwerkzeug<select name="brush">${options([["1","Wasser"],["2","Sand"],["3","Dach"],["4","Vegetation"],["5","Trockenfläche"],["6","Stein"],["0","Keine Zuordnung"],["7","Automatisch neu zulassen"]],"1")}</select></label>
    <label>Pinselgröße <input type="range" name="radius" min="1" max="24" value="4"></label>
    <button data-act="paint">Fläche bearbeiten</button>
    <small>Blau = Wasser, Gelb = Sand, Rot = Dach, Grün = Vegetation, Braun = Trockenfläche, Grau = Stein. Trockenflächen sperren Wetter.</small>
    <small>Analyse schätzt Flächen anhand ihrer Farben, erkennt keine Gebäudeformen. Flächen bei Bedarf korrigieren.</small>
    </section><section data-page="performance"><h3>Lokale Leistung</h3>
    <small>Diese Einstellungen gelten nur für diesen Browser. Die Szene bleibt für alle gleich. Spieler finden die Regler auch in den Foundry-Moduleinstellungen.</small>
    <label>Profil<select name="localProfile"></select></label>
    <label>Partikelberechnung<select name="localBackend"></select></label>
    <label>Ziel-FPS für Automatik und manuelle Animation<input name="localFps" type="number" min="15" max="120" step="5"></label>
    <label>Partikelbudget (manuell)<input name="localBudget" type="number" min="0" max="5000" step="50"></label>
    <label>Maskenauflösung (manuell)<select name="localScale"></select></label>
    <button data-act="applyPerf">Lokal anwenden</button>
    <button data-act="perfStatus">Diagnose aktualisieren</button>
    <p class="perf-status"></p>
    <small>Die Automatik passt das Budget und die Maskenauflösung an die Bildrate an. Foundry rendert die Szene weiterhin mit seiner eigenen Bildrate.</small>
    </section>
    </main><div class="row actions"><button data-act="save">Für alle übernehmen</button><button data-act="cancel">Verwerfen</button></div>`;
  document.body.appendChild(panel);
  const local=(name)=>panel.querySelector(`[name="${name}"]`);
  const setting=(key)=>game.settings.get(ID,key);
  local("localProfile").innerHTML=options([["auto","Automatisch"],["eco","Sparsam"],["balanced","Ausgeglichen"],["high","Hoch"],["manual","Manuell"]],setting("performanceProfile"));
  local("localBackend").innerHTML=options([["auto","Automatisch"],["webgpu","WebGPU (experimentell)"],["webgl","WebGL"],["gpu","WebGL (bisherig)"],["cpu","CPU"]],setting("particleBackend"));
  local("localScale").innerHTML=options([["0.25","25 %"],["0.5","50 %"],["0.75","75 %"],["1","100 %"]],String(setting("maskScale")));
  local("localFps").value=setting("targetFps");local("localBudget").value=setting("particleBudget");
  function showPerformance() {
    const d=layer?.fx?.diagnostics();
    panel.querySelector(".perf-status").textContent=d
      ? `Backend: ${d.backend} · Partikel: ${d.particles}/${d.budget} · Animation: ${d.targetFps} FPS · Szene: ${d.frameFps||"noch keine Messung"} FPS · Masken: ${d.maskWidth} × ${d.maskHeight} · WebGL-Batches: ${d.batches} · WebGPU-Batches: ${d.webgpuBatches} · ${d.webgpuStatus} · CPU-Update: ${d.cpuMs} ms · Partikel-CPU: ${d.particleCpuMs} ms`
      : "Keine aktive Effektebene.";
  }
  showPerformance();
  renderAreaList();
  function switchTab(section) {
    if(section==="tokens")return openTokens();
    if(section==="live")return openLive();
    if(section==="filters")return openFilters();
    if(section==="layers")layerList(panel,draft,()=>refresh());
    if(section!=="map" && panel.dataset.preview==="yes"){originalView=false;refresh(false);}
    lastSection=section;
    for(const page of panel.querySelectorAll("[data-page]"))page.hidden=page.dataset.page!==section;
    panel.dataset.sectionName=section;
    panel.querySelector(".actions").hidden=section==="help";
    panel.querySelector("header h2").textContent=entries.find(([id])=>id===section)?.[1]??"Atmosphere FX";
    panel.querySelector("main").scrollTop=0;
  }
  panel.showSection=switchTab;
  switchTab(lastSection);showMissing();
  const roof=panel.querySelector("[data-roof]");
  roof.checked=!!draft.blueRoofs;
  roof.onchange=()=>draft.blueRoofs=local("blueRoofs").checked=roof.checked;
  local("blueRoofs").onchange=()=>draft.blueRoofs=roof.checked=local("blueRoofs").checked;
  bindCards(panel,draft,()=>{originalView=false;refresh()},restartLight);
  const win=panel,head=win.querySelector("header"),scene=canvas.scene;
  function place(x,y){
    x=Math.max(0,Math.min(innerWidth-win.offsetWidth,x));y=Math.max(0,Math.min(innerHeight-win.offsetHeight,y));
    win.style.left=x+"px";win.style.top=y+"px";position={x,y};
  }
  place(position?.x??112,position?.y??30);
  if(typeof ResizeObserver!=="undefined"){
    const resizeObserver=new ResizeObserver(()=>{
      if(win.isConnected)place(win.offsetLeft,win.offsetTop);else resizeObserver.disconnect();
    });
    resizeObserver.observe(win);
  }
  head.onpointerdown=e=>{
    if(e.target.closest("button"))return;
    const dx=e.clientX-win.offsetLeft,dy=e.clientY-win.offsetTop;
    head.setPointerCapture(e.pointerId);
    head.onpointermove=m=>place(m.clientX-dx,m.clientY-dy);
    head.onlostpointercapture=()=>head.onpointermove=null;
  };
  for(const b of panel.querySelectorAll("[data-draw]"))b.onclick=()=>{
    selectedTarget=b.dataset.draw;lastSection="zones";
    if(selectedTarget==="weather"){
      const power=b.closest("article").querySelector(".power");
      if(power.getAttribute("aria-pressed")!=="true")power.click();
      bleed=0;
    }
    startCircle(b.hasAttribute("data-cut")?"exclude":"include",false,selectedTarget);
  };
  for(const b of panel.querySelectorAll("[data-zone]"))b.onclick=()=>{
    selectedTarget=b.dataset.zone;local("areaTarget").value=selectedTarget;switchTab("zones");
  };
  const regions=Array.from(scene.regions?.contents??[]);
  for(const reg of regions)local("regionChoice").add(new Option(reg.name,reg.id));
  const importer=win.querySelector("[data-import]");importer.disabled=!regions.length;
  importer.onclick=()=>{
   const region=regions.find(r=>r.id===local("regionChoice").value);if(!region)return;
   const list=regionAreas(region,canvas.dimensions,selectedTarget,feather,local("areaMode").value);
   if(!list.length)return ui.notifications.warn("Keine unterstützte Fläche in dieser Region.");
   for(const a of list)if(!draft.areas.some(b=>JSON.stringify(a)===JSON.stringify(b)))draft.areas.push(a);
   renderAreaList();refresh();showGuides();
  };
  win.querySelector("[data-river]").onclick=()=>{
   if(!layer?.fx)return;
   const overlay=board(),path=[],line=new PIXI.Graphics();layer.addChild(line);win.hidden=true;
   const dims=canvas.dimensions;
   const finish=save=>{
    stopPainting();win.hidden=false;
    if(save&&path.length>1){
     draft.waterPath=path;draft.waterMode="flow";
     win.querySelector('[data-prop="waterMode"]').value="flow";
     const power=win.querySelector('[data-effect="water"] .power');
     if(!draft.water)power.click();else refresh();
    }
   };
   const esc=e=>{if(e.key==="Escape")finish(false)};
   window.addEventListener("keydown",esc);
   detachPaint=()=>{window.removeEventListener("keydown",esc);line.parent?.removeChild(line);line.destroy()};
   overlay.onpointerdown=e=>{
    if(e.button!==0)return finish(false);
    overlay.setPointerCapture(e.pointerId);line.lineStyle(3,0x55ddee,1);
    const start=worldPoint(e);line.moveTo(start.x,start.y);
    const add=ev=>{
     const p=worldPoint(ev),x=(p.x-dims.sceneX)/dims.sceneWidth,y=(p.y-dims.sceneY)/dims.sceneHeight,last=path.at(-1);
     if(x<0||x>1||y<0||y>1||path.length>=600)return;
     if(last&&Math.hypot(last.x-x,last.y-y)<.003)return;
     path.push({x,y});line.lineTo(p.x,p.y);
    };
    add(e);overlay.onpointermove=add;overlay.onpointerup=ev=>{add(ev);finish(true)};
    overlay.onpointercancel=()=>finish(false);
   };
   ui.notifications.info("Flusslauf in Fließrichtung ziehen · Esc bricht ab");
  };
  local("quality").onchange=e=>{draft.quality=e.target.value;refresh()};
  local("analysisClean").onchange=e=>{draft.analysisClean=e.target.checked;refresh(panel.dataset.preview==="yes")};
  panel.addEventListener("input",e=>{
    const out=e.target.closest("label")?.querySelector("output");
    if(out) {
      const unit=out.dataset.unit??(e.target.name==="weatherSpeed"?"×":"°");
      out.textContent=(unit==="%"?Math.round(e.target.value*100):e.target.value)+unit;
    }
  });
  local("feather").oninput=e=>feather=Number(e.target.value);
  panel.querySelector('[name="bleed"]').addEventListener("input",e=>{bleed=Number(e.target.value);});
  panel.querySelector('[name="areaTarget"]').addEventListener("change",e=>{selectedTarget=e.target.value;if(areaGuide)showGuides();});
  panel.addEventListener("click",async e=>{
    const act=e.target.closest("[data-act]")?.dataset.act;if(!act)return;
    try {
      if(act==="perfStatus"){showPerformance();return;}
      if(act==="applyPerf") {
        const owner=panel;owner.inert=true;
        try {
          const values=[["performanceProfile",local("localProfile").value],["particleBackend",local("localBackend").value],
            ["targetFps",Math.max(15,Math.min(120,Number(local("localFps").value)||60))],
            ["particleBudget",Math.max(0,Math.min(5000,Number(local("localBudget").value)||0))],
            ["maskScale",Number(local("localScale").value)]];
          for(const [key,value] of values)await game.settings.set(ID,key,value);
          layer?.fx?.applyPerformance();if(panel===owner)showPerformance();
        } finally {owner.inert=false;}
        return;
      }
      if(["shadowMap","waterBrush","dryBrush"].includes(act)){
        startPainting(({shadowMap:3,waterBrush:1,dryBrush:0})[act],2);return;
      }
      if(act==="close"||act==="cancel") {resetEditor();refresh();return;}
      if(act==="original") {
        originalView=!originalView;
        if(layer?.fx){layer.fx.root.visible=!originalView;layer.fx.syncAudio()}
        ui.notifications.info(originalView?"Eigene FX-Vorschau ausgeblendet.":"Eigene FX-Vorschau eingeblendet.");return;
      }
      if(act==="polygon" || act==="free") {
        startPolygon(panel.querySelector('[name="areaMode"]').value,selectedTarget,act==="free");return;
      }
      if(act==="circle") {
        const mode=panel.querySelector('[name="areaMode"]').value;
        const walls=panel.querySelector('[name="areaWalls"]').checked;
        startCircle(mode,walls,selectedTarget);return;
      }
      if(act==="guides") {if(areaGuide)clearGuide();else showGuides();return;}
      if(act==="removeArea") {
        const index=Number(e.target.closest("[data-index]").dataset.index);
        draft.areas.splice(index,1);renderAreaList();refresh();showGuides();return;
      }
      if(act==="preview") {originalView=false;const was=panel.dataset.preview==="yes";panel.dataset.preview=was?"no":"yes";refresh(!was);return;}
      if(act==="analyze"||act==="shadowAnalyze") {
        const scene=canvas.scene, targetPanel=panel;
        const bg=canvas.primary?.backgroundSource;
        const src=canvas.level?.background?.src || scene.background?.src || bg?.resource?.source || bg?.resource || bg;
        if(!src) throw new Error("Die Szene hat kein Hintergrundbild.");
        draft.blueRoofs=local("blueRoofs").checked;
        const bytes=await analyze(src,draft.blueRoofs);
        if(canvas.scene!==scene || !draft || panel!==targetPanel) return;
        originalView=false;
        draft.mask=encode(applyLocks(bytes,decode(draft.locks)));
        if(!panel)return;
        if(act==="shadowAnalyze"){
          refresh(false);
          if(bytes.includes(TYPES.roof)){
            if(!draft.cast)panel.querySelector('[data-effect="cast"] .power').click();
            ui.notifications.info("Dachflächen erkannt. Prüfe die Schatten in der Vorschau.");
          }else ui.notifications.warn("Keine Dachflächen erkannt. Bitte Dächer einzeichnen.");
          return;
        }
        panel.dataset.preview="yes";refresh(true);
        ui.notifications.info("Farbvorschläge erstellt. Prüfen und bei Bedarf bearbeiten.");return;
      }
      if(act==="paint") {
        const brush=Number(panel.querySelector('[name="brush"]').value);
        const radius=Number(panel.querySelector('[name="radius"]').value);
        startPainting(brush,radius);return;
      }
      if(act==="save") {
        const owner=panel;owner.inert=true;
        if(armed)restartLight();
        try {await canvas.scene.setFlag(ID,"config",structuredClone(draft));}
        finally {owner.inert=false;}
        if(panel!==owner)return;
        resetEditor();refresh();ui.notifications.info("FX-Einstellungen gespeichert.");
      }
    } catch(err) {error(err);}
  });
}
async function analyze(src,blueRoofs) {
  let img=src;
  if(typeof src==="string") {
  img=new Image();img.crossOrigin="anonymous";
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("Bild konnte nicht lokal gelesen werden."));img.src=src;});
  }
  const c=document.createElement("canvas");c.width=c.height=SIZE;
  const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,SIZE,SIZE);
  const rgba=ctx.getImageData(0,0,SIZE,SIZE).data, out=new Uint8Array(SIZE*SIZE);
  for(let i=0;i<out.length;i++) if(rgba[i*4+3]>64)out[i]=classify(rgba[i*4],rgba[i*4+1],rgba[i*4+2],blueRoofs);
  return removeSmallWater(cleanLabels(out));
}
function startPainting(kind,radius) {
  if(!canvas.ready||!layer) return;
  originalView=false;stopPainting();editing=decode(draft.mask);const locks=decode(draft.locks);closePanel();refresh(true);
  const bar=document.createElement("div");bar.className="atmosfx-panel atmosfx-paintbar";
  bar.style.cssText="top:15px;left:50%;transform:translateX(-50%);width:auto";
  bar.innerHTML='<select aria-label="Pinsel">'+options(["Keine Zuordnung","Wasser","Sand","Dach","Vegetation","Trockenfläche","Stein","Automatisch neu zulassen"].map((n,i)=>[String(i),n]),String(kind))+'</select><label>Radius <input aria-label="Pinselradius" type="range" min="1" max="24" value="'+radius+'"></label><button data-undo disabled>Rückgängig</button> <button data-p="done">Fertig</button> <button data-p="cancel">Abbrechen</button>';
  document.body.appendChild(bar);
  const undo=bar.querySelector("[data-undo]"),history=[];
  bar.querySelector("select").onchange=e=>kind=Number(e.target.value);
  bar.querySelector("input").oninput=e=>radius=Number(e.target.value);
  undo.onclick=()=>{
    if(!history.length)return;
    const [mask,marks]=history.pop();editing.set(mask);locks.set(marks);
    draft.mask=encode(editing);refresh(true);undo.disabled=!history.length;
  };
  const view=board();let down=false,last=0,previous=null;
  const outline=document.createElement("div");view.append(outline);
  outline.style.cssText="position:absolute;pointer-events:none;border:1px solid white;box-shadow:0 0 2px 1px #000b;border-radius:50%;transform:translate(-50%,-50%);display:none";
  view.onpointermove=e=>{
    const d=canvas.dimensions,app=canvas.app,rect=(app.canvas??app.view).getBoundingClientRect(),screen=app.renderer.screen??app.screen;
    const zoom=canvas.stage.scale.x;
    Object.assign(outline.style,{display:"block",left:e.clientX+"px",top:e.clientY+"px",
     width:2*radius*d.sceneWidth/SIZE*zoom*rect.width/screen.width+"px",
     height:2*radius*d.sceneHeight/SIZE*zoom*rect.height/screen.height+"px"});
  };
  view.onpointerleave=()=>outline.style.display="none";
  function paint(e) {
    const p=worldPoint(e);
    const d=canvas.dimensions;
    const x=(p.x-d.sceneX)/d.sceneWidth*SIZE,y=(p.y-d.sceneY)/d.sceneHeight*SIZE;
    const steps=previous?Math.ceil(Math.hypot(x-previous.x,y-previous.y)/radius):1;
    for(let step=1;step<=Math.max(1,steps);step++) {
      const f=step/Math.max(1,steps);
      stamp(previous?previous.x+(x-previous.x)*f:x,previous?previous.y+(y-previous.y)*f:y);
    }
    previous={x,y};
    if(performance.now()-last>100) {draft.mask=encode(editing);refresh(true);last=performance.now();}
  }
  function stamp(x,y) {
    for(let j=Math.max(0,Math.floor(y-radius));j<Math.min(SIZE,Math.ceil(y+radius));j++)
      for(let i=Math.max(0,Math.floor(x-radius));i<Math.min(SIZE,Math.ceil(x+radius));i++)
        if((i-x)**2+(j-y)**2<=radius**2) {
          editing[j*SIZE+i]=kind===7?0:kind;
          locks[j*SIZE+i]=kind===7?0:kind+1;
        }
  }
  function pointer(e) {
    if(e.type==="pointerdown"&&e.button===0) {
      history.push([editing.slice(),locks.slice()]);if(history.length>25)history.shift();undo.disabled=false;
      down=true;view.setPointerCapture?.(e.pointerId);
    }
    if(!down)return;
    if(e.type==="pointermove")view.onpointermove(e);
    e.preventDefault();e.stopImmediatePropagation();
    if(e.type==="pointerup"||e.type==="pointercancel") {if(e.type==="pointerup")paint(e);previous=null;down=false;draft.mask=encode(editing);refresh(true);}
    else paint(e);
  }
  const oldMask=draft.mask;
  function finish(cancel) {
    if(!cancel) {draft.mask=encode(editing);draft.locks=encode(locks);} else draft.mask=oldMask;
    stopPainting();openPanel();refresh(lastSection==="map");
    if(lastSection==="light"){
      panel.querySelector('[data-effect="cast"] .fold').click();
      if(!cancel&&!draft.cast&&decode(draft.mask).includes(TYPES.roof))panel.querySelector('[data-effect="cast"] .power').click();
    }
  }
  bar.addEventListener("click",e=>{const p=e.target.dataset.p;if(p)finish(p==="cancel");});
  const key=e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();finish(true);}};
  for(const t of ["pointerdown","pointermove","pointerup","pointercancel"]) view.addEventListener(t,pointer,true);
  window.addEventListener("keydown",key,true);
  detachPaint=()=>{
    for(const t of ["pointerdown","pointermove","pointerup","pointercancel"]) view.removeEventListener(t,pointer,true);
    window.removeEventListener("keydown",key,true);
  };
}

function renderAreaList() {
  const box=panel?.querySelector(".area-list");if(!box)return;
  box.innerHTML="";
  (draft.areas||[]).forEach((a,i)=>{
    const row=document.createElement("div");
    row.textContent=`${({...labels,all:"Alle",weather:"Wetter",light:"Licht",water:"Wasser",sky:"Wolken und Wolkenschatten",wind:"Wind",sun:"Objektschatten",darkness:"Dunkelheit"})[a.target||"all"]} · ${a.free?"Freihand":a.points?"Vieleck":"Kreis"} ${i+1} · ${a.mode==="include"?"Nur innerhalb zeigen":"Hier aussparen"}${a.walls?" · Wände":""} `;
    const edge=document.createElement("label");
    edge.innerHTML=`Weicher Rand innen <output data-unit="%">${Math.round(100*(a.feather??.25))}%</output><input type="range" min="0" max="1" step=".05" value="${Number(a.feather??.25)}">`;
    edge.querySelector("input").onchange=e=>{a.feather=Number(e.target.value);originalView=false;refresh()};
    row.append(edge);
    if(a.mode==="include"){
      const label=document.createElement("label");
      label.innerHTML=`Auslauf <output data-unit="%">${Math.round(100*(a.bleed||0))}%</output><input aria-label="Auslauf Bereich ${i+1}" type="range" min="0" max=".2" step=".01" value="${Number(a.bleed||0)}">`;
      label.querySelector("input").addEventListener("change",e=>{a.bleed=Number(e.target.value);originalView=false;refresh();});
      row.appendChild(label);
    }
    const b=document.createElement("button");b.textContent="Entfernen";b.dataset.act="removeArea";b.dataset.index=String(i);
    row.appendChild(b);box.appendChild(row);
  });
}
function areaGeometry(a) {
  const d=canvas.dimensions;
  return {x:d.sceneX+a.x*d.sceneWidth,y:d.sceneY+a.y*d.sceneHeight,r:a.r*Math.min(d.sceneWidth,d.sceneHeight)};
}
function outline(graphic,color,trace){
  const zoom=Math.max(.01,Math.abs(canvas.stage.scale.x));
  for(const [width,tint] of [[10,0x08111b],[6,color]]){
    graphic.lineStyle(width/zoom,tint,1);
    trace(graphic);
  }
}
function showGuides() {
  clearGuide();if(!layer)return;
  areaGuide=new PIXI.Graphics();areaGuide.eventMode="none";
  for(const a of draft.areas||[]) {
    const color=a.mode==="include"?0x55ff99:0xff6666;
    if(selectedTarget!=="all" && a.target && a.target!=="all" && selectedTarget!==a.target)continue;
    if(a.points?.length>=3) {
      const d=canvas.dimensions;
      const coords=a.points.flatMap(p=>[d.sceneX+p.x*d.sceneWidth,d.sceneY+p.y*d.sceneHeight]);
      outline(areaGuide,color,g=>g.drawPolygon(coords));
    } else {
      const p=areaGeometry(a);
      outline(areaGuide,color,g=>g.drawCircle(p.x,p.y,p.r));
    }
  }
  layer.addChild(areaGuide);
}
function startCircle(mode,walls,target) {
  if(!layer?.fx)return ui.notifications.warn("Keine aktive FX-Ebene. Bitte Szene öffnen.");
  originalView=false;stopPainting();closePanel();refresh();
  const bar=document.createElement("div");bar.className="atmosfx-panel atmosfx-paintbar";
  bar.style.cssText="top:15px;left:50%;transform:translateX(-50%);width:auto";
  bar.innerHTML='<span>Mitte anklicken und Kreis aufziehen</span> <button data-p="cancel">Abbrechen</button>';
  document.body.appendChild(bar);
  const view=board();
  let origin=null;
  const graphic=new PIXI.Graphics();graphic.eventMode="none";layer.addChild(graphic);areaGuide=graphic;
  function point(e) {return worldPoint(e);}
  function finish() {stopPainting();openPanel();showGuides();}
  function handle(e) {
    if(e.type==="pointerdown" && e.button===0) {
      const p=point(e),d=canvas.dimensions;
      if(p.x<d.sceneX || p.y<d.sceneY || p.x>d.sceneX+d.sceneWidth || p.y>d.sceneY+d.sceneHeight) return;
      origin=p;view.setPointerCapture?.(e.pointerId);
    }
    if(!origin)return;
    e.preventDefault();e.stopImmediatePropagation();
    const p=point(e),rad=Math.hypot(p.x-origin.x,p.y-origin.y);
    graphic.clear();
    outline(graphic,mode==="include"?0x55ff99:0xff6666,g=>g.drawCircle(origin.x,origin.y,Math.max(1,rad)));
    if(e.type==="pointerup") {
      if(rad<=2){ui.notifications.warn("Zum Zeichnen die Maustaste gedrückt halten und ziehen.");origin=null;return;}
      const d=canvas.dimensions;
      if(rad>2) {
        draft.areas??=[];
        draft.areas.push({x:(origin.x-d.sceneX)/d.sceneWidth,y:(origin.y-d.sceneY)/d.sceneHeight,
          r:rad/Math.min(d.sceneWidth,d.sceneHeight),mode,walls,target,feather,bleed:mode==="include"?bleed:0});
      }
      finish();refresh();
    } else if(e.type==="pointercancel") finish();
  }
  const key=e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();finish();}};
  for(const t of ["pointerdown","pointermove","pointerup","pointercancel"]) view.addEventListener(t,handle,true);
  window.addEventListener("keydown",key,true);
  bar.querySelector("button").addEventListener("click",finish);
  detachPaint=()=>{
    for(const t of ["pointerdown","pointermove","pointerup","pointercancel"]) view.removeEventListener(t,handle,true);
    window.removeEventListener("keydown",key,true);
    clearGuide();
  };
}

function startPolygon(mode,target,free=false) {
  if(!layer?.fx)return ui.notifications.warn("Keine aktive FX-Ebene. Bitte Szene öffnen.");
  originalView=false;stopPainting();closePanel();refresh();
  const bar=document.createElement("div");bar.className="atmosfx-panel atmosfx-paintbar";
  bar.style.cssText="top:15px;left:50%;transform:translateX(-50%);width:auto";
  bar.innerHTML='<span>Eckpunkte anklicken</span> <button data-p="done">Fertig</button> <button data-p="cancel">Abbrechen</button>';
  let pen=null,last=null;
  if(free)bar.innerHTML='<span>Umriss ziehen und loslassen · Esc zum Abbrechen</span> <button data-p="cancel">Abbrechen</button>';
  else {
    const back=document.createElement("button");back.textContent="Letzten Punkt löschen";
    back.onclick=()=>{points.pop();draw();};bar.appendChild(back);
  }
  document.body.appendChild(bar);
  const view=board(), points=[], graphic=new PIXI.Graphics();
  graphic.eventMode="none";layer.addChild(graphic);areaGuide=graphic;
  function draw() {
    graphic.clear();
    const d=canvas.dimensions;
    const coords=points.flatMap(p=>[d.sceneX+p.x*d.sceneWidth,d.sceneY+p.y*d.sceneHeight]);
    const color=mode==="include"?0x55ff99:0xff6666;
    if(coords.length>=4) {
      outline(graphic,color,g=>{
        g.moveTo(coords[0],coords[1]);
        for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
        if(coords.length>=6)g.closePath();
      });
    }
    graphic.lineStyle(0);
    if(!free)for(let i=0;i<coords.length;i+=2) graphic.beginFill(color).drawCircle(coords[i],coords[i+1],5).endFill();
  }
  function handle(e) {
    e.preventDefault();e.stopImmediatePropagation();
    if(free){
      if(e.type==="pointerdown"&&e.button===0&&pen===null){
        pen=e.pointerId;points.length=0;last=null;graphic.clear();
        try{view.setPointerCapture?.(pen)}catch{}
      }
      if(pen!==e.pointerId)return;
      if(e.type==="pointercancel"){pen=null;points.length=0;graphic.clear();return}
      if(e.type==="pointermove")for(const sample of e.getCoalescedEvents?.()??[])record(sample);
      record(e,e.type==="pointerup");
      if(e.type==="pointerup"){pen=null;finish(true);return}
      draw();return;
    }
    if(e.type==="pointerdown"&&e.button===0){record(e);draw()}
  }
  function record(e,end=false){
    if(free&&last&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<(end?.5:3))return;
    const p=worldPoint(e),d=canvas.dimensions;
    let x=(p.x-d.sceneX)/d.sceneWidth,y=(p.y-d.sceneY)/d.sceneHeight;
    if(x<0||x>1||y<0||y>1){
      if(!free||!points.length)return;
      x=Math.max(0,Math.min(1,x));y=Math.max(0,Math.min(1,y));
    }
    if(free&&points.length>=1024){
      for(let i=1;i<512;i++)points[i]=points[2*i];
      points.length=512;
    }
    last={x:e.clientX,y:e.clientY};points.push({x,y});
  }
  function finish(save) {
    if(save && points.length<3) {ui.notifications.warn(free?"Bitte mit gedrückter Taste einen größeren Umriss ziehen.":"Mindestens drei Eckpunkte setzen.");return;}
    if(save && Math.abs(points.reduce((sum,p,i)=>{
      const q=points[(i+1)%points.length];return sum+p.x*q.y-q.x*p.y;
    },0))<1e-8){ui.notifications.warn("Bitte eine Fläche mit erkennbarem Umriss zeichnen.");return;}
    if(save) {draft.areas??=[];draft.areas.push({mode,points,target,free,feather,bleed:mode==="include"?bleed:0});}
    stopPainting();openPanel();showGuides();refresh();
  }
  bar.addEventListener("click",e=>{if(e.target.dataset.p)finish(e.target.dataset.p==="done");});
  const key=e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();finish(false);}};
  for(const t of ["pointerdown","pointerup","pointermove","pointercancel"]) view.addEventListener(t,handle,true);
  window.addEventListener("keydown",key,true);
  detachPaint=()=>{
    for(const t of ["pointerdown","pointerup","pointermove","pointercancel"]) view.removeEventListener(t,handle,true);
    window.removeEventListener("keydown",key,true);clearGuide();
  };
}
registerTokens();
