import {shows,show,audioFile,path} from "./show.mjs";
import {effects,temporary,display} from "./filters.mjs";
const channel="module.atmosphere-fx";
const types={token:"Token bewegen",tile:"Kachel bewegen",link:"Tokens verbinden"};
const jobs=new Map();
let panel;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||0));
const safeColor=c=>/^#[0-9a-f]{6}$/i.test(c)?c:"#65e2ff";
function stop(key){
 const item=jobs.get(key);if(!item)return;
 clearTimeout(item.timer);item.dispose();jobs.delete(key);status();
}
function status(){
 const out=panel?.querySelector(".afx-running");
 if(out)out.textContent="Aktiv · "+([...jobs.keys()].map(k=>types[k]||shows[k]||effects[k]?.[0]).join(", ")||"keine Live-Effekte");
}
export function disposeLive(){
 for(const key of [...jobs.keys()])stop(key);
 panel?.remove();panel=null;
}
function objects(msg){
 const isTile=msg.key==="tile",list=isTile?canvas.tiles:canvas.tokens;
 const targets=msg.ids.map(id=>list?.get(id)).filter(Boolean);
 const graph=msg.key==="link"?new PIXI.Graphics():null;
 if(graph){graph.eventMode="none";(canvas.environment??canvas.stage).addChild(graph)}
 const previous=new Map(),start=performance.now();
 function restore(){
  for(const [mesh,rec] of previous){
   if(mesh.destroyed)continue;
   for(const [k,[base,applied]] of Object.entries(rec))if(mesh[k]===applied)mesh[k]=base;
  }
  previous.clear();
 }
 function tick(){
  restore();graph?.clear();
  const t=(performance.now()-start)*.001*msg.speed,amp=msg.amount,unit=canvas.dimensions.size||100;
  const color=parseInt(msg.color.slice(1),16);
  for(const [i,obj] of targets.entries()){
   if(obj.destroyed||!obj.visible||(!game.user.isGM&&obj.document?.hidden))continue;
   if(graph){
    const from=targets[0];if(!i||!from?.visible||from.destroyed||(!game.user.isGM&&from.document?.hidden))continue;
    const a=from.center,b=obj.center,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
    const style=msg.style,w=Math.max(1,unit*(.01+.045*amp)),n=Math.min(120,Math.ceil(len/Math.max(4,w*2)));
    const point=u=>{
     const sag=style==="rope"||style==="chain"?len*.13*Math.sin(u*Math.PI):0;
     const offset=style==="arc"?Math.sin(Math.PI*u)*w*2.7*Math.sin(91*u+t*11)*Math.cos(44*u-t*6):0;
     return [a.x+u*dx-offset*dy/len,a.y+u*dy+offset*dx/len+sag];
    };
    for(const [size,alpha,c] of [[w*3,.16,color],[w,.92,color],[w*.32,.9,0xffffff]]){
     graph.lineStyle(size,c,alpha);graph.moveTo(a.x,a.y);
     for(let j=1;j<=n;j++)graph.lineTo(...point(j/n));
    }
    if(style==="chain"||style==="energy"){
     graph.lineStyle(w*.5,color,1);
     for(let j=0;j<n;j+=style==="chain"?2:6){
      const xy=point((j/n+(style==="chain"?0:t*.38))%1);
      if(style==="chain")graph.drawCircle(...xy,w);
      else graph.beginFill(0xffffff,.94).drawCircle(...xy,w*.85).endFill();
     }
    }
    continue;
   }
   const m=obj.mesh;if(!m||m.destroyed)continue;
   const wave=Math.sin(t*3+i*.55)*amp;
   const rec={};previous.set(m,rec);
   function add(k,d){const base=m[k];if(!Number.isFinite(base))return;m[k]=base+d;rec[k]=[base,m[k]]}
   if(msg.style==="sway")add("x",wave*unit*.12);
   else if(msg.style==="rock")add("rotation",wave*.24);
   else if(msg.style==="engine"){add("rotation",wave*.04);add("y",Math.sin(t*27)*amp*unit*.04)}
   else add("y",wave*unit*.13);
  }
 }
 canvas.app.ticker.add(tick);
 return ()=>{canvas.app.ticker.remove(tick);restore();if(graph&&!graph.destroyed){graph.parent?.removeChild(graph);graph.destroy()}};
}
export function receive(data){
 if(!data||data.scene!==canvas.scene?.id||!game.users?.get(data.user)?.isGM)return;
 const key=data.key;
 if(key==="all"){for(const k of [...jobs.keys()])stop(k);return}
 if(!Object.hasOwn(types,key)&&!Object.hasOwn(shows,key)&&!Object.hasOwn(effects,key))return;
 stop(key);if(data.stop)return;
 const duration=clamp(data.seconds,0,600),msg={key,style:data.style,color:safeColor(data.color),amount:clamp(data.amount,0,1),speed:clamp(data.speed,.1,4),ids:Array.isArray(data.ids)?data.ids.filter(x=>typeof x==="string").slice(0,40):[]};
 msg.files=Array.isArray(data.files)?data.files.slice(0,40).filter(v=>path(v)):[];
 msg.text=String(data.text??"").slice(0,120);msg.seconds=duration;
 let dispose;
 if(Object.hasOwn(types,key)){
  if(canvas.photosensitiveMode||globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches){
   if(key!=="link")return;
   msg.speed=0;
  }
  dispose=objects(msg);
 }else if(shows[key])dispose=show(msg);else{
  temporary[key]={...msg,on:true};display();
  dispose=()=>{delete temporary[key];display()};
 }
 const sound=audioFile(data.sound);
 const limit=duration||(key==="count"?10:key==="level"?5:0);
 jobs.set(key,{dispose:()=>{sound();dispose()},timer:limit?setTimeout(()=>stop(key),limit*1000):null});status();
}
export function liveTargets(key){
 const pool=key==="tile"?canvas.tiles:canvas.tokens;
 const objects=[...(pool?.controlled??[])];
 if(key==="link")objects.push(...(game.user.targets??[]));
 return [...new Map(objects.map(o=>[o.id,o])).values()];
}
export function play(options,local=false){
 if(!game.user.isGM||!canvas.scene)return;
 const msg={...options,scene:canvas.scene.id,user:game.user.id};
 if(msg.key==="media"&&!msg.stop&&!msg.files?.some(v=>path(v)))return ui.notifications.warn("Lokale Bild- oder Videodatei eintragen.");
 if(Object.hasOwn(types,msg.key)&&!msg.stop){
  msg.ids=liveTargets(msg.key).map(o=>o.id);
  if(msg.ids.length<(msg.key==="link"?2:1))return ui.notifications.warn(msg.key==="tile"?"Erst Kacheln auswählen.":msg.key==="link"?"Zwei Tokens auswählen oder ein Token und ein Ziel markieren.":"Erst Tokens auswählen.");
 }
 receive(msg);if(!local)game.socket.emit(channel,msg);
}
export function registerLive(){
 game.socket.on(channel,receive);
 game.modules.get("atmosphere-fx").api={play,stop:(key="all")=>play({key,stop:true})};
}
export function drag(win){
 const head=win.querySelector("header");
 head.onpointerdown=e=>{
 if(e.target.closest("button"))return;
 const x=e.clientX-win.offsetLeft,y=e.clientY-win.offsetTop;
 head.setPointerCapture(e.pointerId);
 head.onpointermove=m=>{win.style.right="auto";win.style.left=Math.max(0,Math.min(innerWidth-win.offsetWidth,m.clientX-x))+"px";win.style.top=Math.max(0,Math.min(innerHeight-win.offsetHeight,m.clientY-y))+"px"};
 head.onlostpointercapture=()=>head.onpointermove=null;
 };
}
export function openLive(){
 if(panel)return;
 const win=panel=document.createElement("section");win.className="atmosfx-panel afx-filters afx-live";
 const opts=o=>Object.entries(o).map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
 win.innerHTML=`<header><h2>Live-Effekte</h2><button>×</button></header><nav class="afx-targets" aria-live="polite"></nav><main>
 <h3>Schnellaktionen</h3><div class="afx-quick"></div><small>Ein Klick startet die lokale Vorschau. „Für alle starten“ zeigt die Aktion der Gruppe.</small>
 <label>Aktion<select name="key">${opts(types)}<optgroup label="Präsentation">${opts(shows)}</optgroup><optgroup label="Bildschirmfilter auf Zeit">${opts(Object.fromEntries(Object.entries(effects).map(([k,a])=>[k,a[0]])))}</optgroup></select></label>
 <label>Stil<select name="style"></select></label><small class="hint"></small>
 <label>Text oder Emoji<input name="text" maxlength="120" placeholder="Kapitel I"></label>
 <label>Medien · lokale Pfade, eine Datei je Zeile<textarea name="files" placeholder="worlds/meine-welt/bild.webp"></textarea></label>
 <button data-folder>Medienordner einlesen</button>
 <label>Ton · optionaler lokaler Pfad<input name="sound" placeholder="sounds/effekt.ogg"></label>
 <label>Stärke <output>50 %</output><input name="amount" type="range" min="0" max="100" value="50"></label>
 <label>Tempo <output>1 ×</output><input name="speed" type="range" min=".1" max="4" step=".1" value="1"></label>
 <label>Farbe<input name="color" type="color" value="#59d9ff"></label>
 <label>Dauer in Sekunden · 0 bis zum Stopp<input name="seconds" type="number" min="0" max="600" value="5"></label>
 <p class="afx-running"></p><div class="row"><button data-preview>Nur für mich</button><button data-macro>Live-Makro speichern</button></div>
 <small>Pro Aktion läuft eine Instanz. Ein erneuter Start ersetzt sie. Fenster schließen lässt die Aktion weiterlaufen.</small></main>
 <div class="row actions"><button data-act="save">Für alle starten</button><button data-stop>Stopp</button><button data-all>Alle Live-Effekte stoppen</button></div>`;
 document.body.append(win);drag(win);status();
 const el=k=>win.querySelector('[name="'+k+'"]');
 const targets=win.querySelector(".afx-targets");
 let signature;
 const sync=()=>{
  const key=el("key").value,items=liveTargets(key),tile=key==="tile";
  const names=items.map(o=>[o.name||o.document?.name||(tile?"Kachel":"Token"),o.id,o.document?.texture?.src]);
  const next=JSON.stringify([key,names]);if(signature===next)return;signature=next;
  targets.replaceChildren();
  const heading=document.createElement("strong");
  heading.textContent=(tile?"Kacheln":key==="link"?"Tokens und Ziele":"Tokens")+" · "+names.length+(types[key]?"":" · Aktion für die Szene");
  targets.append(heading);
  for(const [name,id,src] of names){
   const chip=document.createElement("span");chip.textContent=name+" · "+id.slice(-4);
   if(src&&/\.(webp|png|jpe?g|svg|gif|avif)$/i.test(src)){
    const img=document.createElement("img");img.src=src;img.alt="";img.onerror=()=>img.remove();chip.prepend(img);
   }
   targets.append(chip);
  }
  if(types[key]&&items.length<(key==="link"?2:1))targets.append(key==="link"?"Zwei Tokens oder Token und Ziel markieren.":tile?"Kachel markieren.":"Token markieren.");
 };
 const timer=setInterval(()=>{if(!win.isConnected)clearInterval(timer);else sync()},300);
 const change=()=>{
  sync();
  const k=el("key").value;
  el("style").parentElement.hidden=!types[k]&&!["rainText","title"].includes(k);
  win.querySelector("[data-folder]").hidden=k!=="media";
  el("amount").parentElement.hidden=["curtain","media","spin","level","count"].includes(k);
  el("files").parentElement.hidden=!["media","rainText"].includes(k);
  el("text").parentElement.hidden=!["title","rainText","level"].includes(k);
  el("style").innerHTML=opts(k==="rainText"?{down:"Von oben",up:"Von unten",right:"Von links",left:"Von rechts"}:k==="title"?{pulse:"Pulsieren",shake:"Zittern"}:k==="link"?{energy:"Energiefluss",laser:"Laser",rope:"Seil",chain:"Kette",arc:"Lichtbogen"}:{bob:"Schweben",rock:"Kippen",sway:"Pendeln",engine:"Motorvibration"});
  el("color").parentElement.hidden=!["rainText","level","count","border","title","link","pulse","color","vignette","neon"].includes(k);
  el("speed").parentElement.hidden=!types[k]&&!["pulse","roll","quake","glitch","dive","heat","bars","curtain","level","media","title","spin","heart","rainText","border"].includes(k);
  win.querySelector(".hint").textContent=effects[k]?.[2]??(shows[k]?"Präsentation über der Oberfläche. Mehrere Medien wechseln automatisch.":null)??(k==="link"?"Erstes Token mit weiteren ausgewählten Tokens oder Zielen verbinden.":"Auswahl auf der Karte vor dem Start markieren.");
 };
 el("key").onchange=change;change();
 for(const k of ["amount","speed"])el(k).oninput=e=>e.target.previousElementSibling.textContent=e.target.value+(k==="speed"?" ×":" %");
 const quickActions=[
 ["Rückblende","mono","",8,"#f7d8a1"],["Alarm","border","",6,"#ff4630"],["Vorhang","curtain","",4,"#770019"],["Sternenregen","rainText","✦",6,"#ffcf6a"],["Aufstieg","level","STUFENAUFSTIEG",5,"#5feaff"],["Startsignal","count","",5,"#eaffff"],["Traum","dream","",7,"#adb8ff"],["Kollision","quake","",1,"#ffffff"]];
 for(const [name,key,text,seconds,color] of quickActions){
  const button=document.createElement("button");button.textContent=name;win.querySelector(".afx-quick").append(button);
  button.onclick=()=>{el("key").value=key;change();el("text").value=text;el("color").value=color;el("seconds").value=seconds;el("files").value="";el("sound").value="";el("speed").value=1;el("amount").value=60;for(const k of ["speed","amount"])el(k).dispatchEvent(new Event("input"));play(config(),true)};
 }
 win.querySelector("[data-folder]").onclick=async()=>{
  const dir=prompt("Ordner relativ zu Foundry Data", "worlds/"+game.world.id+"/")?.trim();
  if(!dir||dir.includes("..")||dir.startsWith("/")||dir.includes(":"))return;
  try{
   const picker=foundry.applications.apps.FilePicker.implementation;
   const result=await picker.browse("data",dir);
   el("files").value=result.files.filter(v=>path(v)).sort().slice(0,40).join("\n");
   if(!el("files").value)ui.notifications.warn("Keine lokalen Bilder oder Videos gefunden.");
  }catch(e){ui.notifications.warn("Ordner konnte nicht gelesen werden. Bitte Dateipfade zeilenweise eintragen.")}
 };
 const config=()=>({text:el("text").value,files:el("files").parentElement.hidden?[]:el("files").value.split(/\n/).map(x=>x.trim()).filter(x=>path(x)),sound:el("sound").value,key:el("key").value,style:el("style").value,amount:el("amount").value/100,speed:+el("speed").value,seconds:+el("seconds").value,color:el("color").value});
 win.querySelector("header button").onclick=()=>{panel=null;win.remove()};
 win.querySelector("[data-preview]").onclick=()=>play(config(),true);
 win.querySelector("[data-act]").onclick=()=>play(config());
 win.querySelector("[data-stop]").onclick=()=>play({key:el("key").value,stop:true});
 win.querySelector("[data-all]").onclick=()=>play({key:"all"});
 win.querySelector("[data-macro]").onclick=async()=>{
 const name=prompt("Makroname",el("key").selectedOptions[0].textContent)?.trim();if(!name)return;
 try{await Macro.create({name,type:"script",img:"icons/svg/aura.svg",command:'game.modules.get("atmosphere-fx")?.api?.play('+JSON.stringify(config())+');'});ui.notifications.info("Live-Makro gespeichert")}catch(e){ui.notifications.error(e.message)}
 };
}
