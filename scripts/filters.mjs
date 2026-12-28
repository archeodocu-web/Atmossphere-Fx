import {frostBorder} from "./frost.mjs";
import {foldPanel} from "./fold.mjs";
const id="atmosphere-fx";
export const temporary={};
export const effects={
 nightvision:["Nachtsicht","eye","Grün getönte, aufgehellte Ansicht ohne Änderung der Sichtregeln."],
 frost:["Frostrand","snowflake","Eiskristalle wachsen von den Rändern zur Mitte. Stärke regelt Länge und Deckkraft."],
 pulse:["Farbimpuls","circle-exclamation","Sanft wiederkehrender Alarm oder Magiepuls."],
 roll:["Kamerarolle","rotate","Die Kartenansicht schwankt um ihre Mitte."],
 vignette:["Vignette","circle-half-stroke","Farbige Abschattung am Bildrand."],
 rgb:["Farbversatz","clone","Versetzt rote und blaue Bildanteile gegeneinander."],
 noise:["Bildrauschen","tv","Feines Filmkorn oder Signalstörung."],
 blur:["Unschärfe","droplet","Weichzeichnung der Karte."],
 smear:["Nachziehbild","images","Versetzte, transparente Doppelbilder als Geschwindigkeitseindruck."],
 streak:["Bewegungslinien","forward","Gerichtete Lichtspuren für schnelle Fahrten."],
 mono:["Schwarzweiß","camera","Entsättigung für Rückblenden."],
 color:["Farbstimmung","palette","Legt einen einstellbaren Farbton über die Szene."],
 bloom:["Überstrahlung","sun","Helle Bereiche strahlen in die Umgebung."],
 neon:["Neon","lightbulb","Farbige Konturen entlang kontrastreicher Kanten."],
 glitch:["Bildstörung","bolt","Unregelmäßig verschobene Bildstreifen."],
 lightning:["Wetterleuchten","cloud-bolt","Einzelne helle Blitze ohne Niederschlag."],
 quake:["Erdbeben","house-crack","Kurze Erschütterungen in unregelmäßigem Rhythmus."],
 dive:["Unterwasser","water","Blaustich und wandernde Lichtbrechung über der Karte."],
 heat:["Hitzeflimmern","temperature-high","Aufsteigende Schlieren für Wüste und Lava."],
 film:["Alter Film · Sepia","film","Sepiatöne, Filmkorn und dunkle Bildränder."],
 dream:["Traum","cloud-moon","Sanfter Weichzeichner mit violettem Lichtsaum."],
 eclipse:["Sonnenfinsternis","moon","Kühle, entsättigte Landschaft mit kupferrotem Horizont."]};
let box,edit,clean;
const read=()=>({...Object.fromEntries(Object.keys(effects).map(k=>[k,{on:false,amount:.5}])),...structuredClone(canvas.scene?.getFlag(id,"filters")||{})});
export const snapshot=()=>structuredClone(edit??read());
export function stopFilters(){clean?.();clean=null;box?.remove();box=edit=null}
export function display(){
 clean?.();clean=null;
 const view=canvas.app?.canvas??canvas.app?.view;
 if(!view||!canvas.scene)return;
 const data={...snapshot(),...temporary},value=k=>data[k]?.on?Math.max(0,Math.min(1,Number(data[k].amount)||0)):0;
 const q=value("quake"),u=value("dive"),h=value("heat"),f=value("film"),d=value("dream"),e=value("eclipse");
 if(!Object.keys(effects).some(value))return;
 const speed=k=>Math.min(4,Math.max(.1,Number(data[k]?.speed)||1));
 const color=k=>/^#[0-9a-f]{6}$/i.test(data[k]?.color)?data[k].color:({pulse:"#ff4838",color:"#ebb775",neon:"#38f2de",vignette:"#000000"})[k];
 const motion=!canvas.photosensitiveMode&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
 const overlay=document.createElement("div");
 overlay.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:1;overflow:hidden";
 overlay.style.background=[
 'radial-gradient(ellipse,transparent 35%,rgba(28,10,3,'+f*.88+') 100%)',
 'linear-gradient(rgba(0,55,120,'+u*.44+'),rgba(0,125,155,'+u*.56+'))',
 'radial-gradient(ellipse,transparent,rgba(186,134,255,'+d*.66+'))',
 'linear-gradient(rgba(9,12,51,'+e*.72+') 50%,rgba(194,74,25,'+e*.47+'))'].join(",");
 document.body.append(overlay);
 const grain=Math.max(f,value("noise"));
 if(grain)overlay.innerHTML='<svg width="100%" height="100%" style="opacity:'+grain*.27+'"><filter id="afx-grain"><feTurbulence baseFrequency=".7" numOctaves="2"/></filter><rect width="100%" height="100%" filter="url(#afx-grain)"/></svg>';
 const animations=[],base=getComputedStyle(view).filter;
 let filter=(base==="none"?"":base)+" sepia("+f*.82+") saturate("+(1-f*.56-e*.4)+") blur("+d*1.7+"px) brightness("+(1+d*.17-e*.18)+")";
 const add=(bg,amount,frames,ms)=>{
  if(!amount)return;
  const layer=document.createElement("div");layer.style.cssText="position:absolute;inset:0;pointer-events:none";
  layer.style.background=bg;layer.style.opacity=amount;overlay.append(layer);
  if(frames&&motion)animations.push(layer.animate(frames,{duration:ms,iterations:Infinity}));
 };
 add("#50ff74",value("nightvision")*.24);
 const clearFrost=value("frost")?frostBorder(overlay,value("frost"),motion,speed("frost")):null;
 filter+=" brightness("+(1+value("nightvision")*.85)+")";
 add(color("color"),value("color")*.54);
 add("radial-gradient(ellipse,transparent 35%,"+color("vignette")+")",value("vignette"));
 add(color("pulse"),value("pulse")*.3,[{opacity:0},{opacity:value("pulse")*.44},{opacity:0}],Math.max(1200,2400/speed("pulse")));
 if(motion)add("#e3edff",value("lightning"),[{opacity:0},{offset:.06,opacity:value("lightning")*.55},{offset:.16,opacity:0},{opacity:0}],5600);
 add("repeating-linear-gradient(104deg,transparent 0 42px,#b6dafe66 44px,transparent 49px)",value("streak")*.48,[{backgroundPosition:"0px 0px"},{backgroundPosition:"505px 0px"}],850);
 filter+=" grayscale("+value("mono")+") blur("+value("blur")*6+"px)";
 const svg=(key,content)=>{
  overlay.insertAdjacentHTML("beforeend",'<svg width="0" height="0"><defs><filter id="afx-'+key+'" color-interpolation-filters="sRGB">'+content+'</filter></defs></svg>');
  filter+=" url(#afx-"+key+")";
 };
 if(value("rgb")){
 const x=value("rgb")*12;
 svg("rgb",`<feOffset dx="${x}" result="r"/><feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red"/><feOffset in="SourceGraphic" dx="-${x}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue"/><feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"/><feBlend in2="red" mode="screen"/><feBlend in2="blue" mode="screen"/>`);
 }
 if(value("smear"))svg("smear",`<feOffset dx="${value("smear")*27}"/><feGaussianBlur stdDeviation="6 0"/><feComposite in2="SourceGraphic" operator="arithmetic" k2=".36" k3=".64"/>`);
 if(value("bloom"))svg("bloom",`<feComponentTransfer>${["R","G","B"].map(c=>'<feFunc'+c+' type="gamma" amplitude="'+value("bloom")+'" exponent="3" offset="0"/>').join("")}</feComponentTransfer><feGaussianBlur stdDeviation="7"/><feBlend in2="SourceGraphic" mode="screen"/>`);
 if(value("neon"))svg("neon",`<feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true"/><feColorMatrix type="luminanceToAlpha" result="edge"/><feFlood flood-color="${color("neon")}" flood-opacity="${value("neon")}"/><feComposite in2="edge" operator="in"/><feBlend in2="SourceGraphic" mode="screen"/>`);
 if(motion&&value("glitch"))svg("glitch",`<feTurbulence type="fractalNoise" baseFrequency=".001 .08" result="noise"><animate attributeName="seed" values="2;7;9;14;2" calcMode="discrete" dur="${1.4/speed("glitch")}s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="noise" scale="${value("glitch")*48}" xChannelSelector="R" yChannelSelector="B"/>`);
 if(motion&&value("roll")){
 const angle=value("roll")*12;
 animations.push(view.animate([0,angle,0,-angle,0].map(a=>({rotate:a+"deg"})),{duration:4800/speed("roll"),iterations:Infinity}));
 }
 if(motion&&(u||h)){
 overlay.insertAdjacentHTML("beforeend",`<svg width="0" height="0"><defs><filter id="afx-wave" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".008 .03" numOctaves="1" result="flow">
 <animate attributeName="baseFrequency" dur="${h?3/speed("heat"):7/speed("dive")}s" values=".008 .03;.014 .019;.008 .03" repeatCount="indefinite"/></feTurbulence>
 <feDisplacementMap in="SourceGraphic" in2="flow" scale="${u*24+h*12}" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>`);
 filter+=" url(#afx-wave)";
 }
 animations.push(view.animate([{filter},{filter}],{duration:1000,iterations:Infinity}));
 if(q&&motion){
 const frames=Array.from({length:61},(_,i)=>{
 const a=q*13*(i<24?Math.sin(i*Math.PI/24):i>=36&&i<46?.48*Math.sin((i-36)*Math.PI/10):0);
 return {translate:Math.sin(i*12.23)*a+"px "+Math.cos(i*8)*a*.69+"px"}});
 animations.push(view.animate(frames,{duration:2480/speed("quake"),iterations:Infinity}));
 }
 clean=()=>{clearFrost?.();animations.forEach(a=>a.cancel());overlay.remove()};
}
export function syncFilters(){if(!box)display()}
export function openFilters(){
 if(box){box.style.zIndex=120;return}
 const scene=canvas.scene;
 edit=read();
 const win=box=document.createElement("section");win.className="atmosfx-panel afx-filters";
 win.innerHTML=`<header><h2>Filtereffekte</h2><button data-close>×</button></header><nav>Gesamte Karte · lokale Vorschau</nav><main>${Object.entries(effects).map(([k,[name,icon,info]])=>{
 const v=edit[k]??={on:false,amount:.5};
 return `<article data-key="${k}"><div class="head"><button class="fold" aria-expanded="false"><i class="fa-solid fa-${icon}"></i>${name}<span>⌄</span></button><button class="power" aria-label="${name}" aria-pressed="${!!v.on}"><i class="fa-solid fa-power-off"></i></button></div><div class="knobs" hidden><small>${info}</small><label>Stärke <output>${Math.round(v.amount*100)}%</output><input type="range" value="${Number(v.amount)*100}"></label>${["pulse","color","vignette","neon"].includes(k)?'<label>Farbe<input type="color" value="'+(/^#[0-9a-f]{6}$/i.test(v.color)?v.color:({pulse:"#ff4838",color:"#ebb775",neon:"#38f2de",vignette:"#000000"})[k])+'"></label>':""}</div></article>`
 }).join("")}<small>Bei reduzierter Bewegung bleiben Beben und Verzerrung aus.</small></main><div class="row actions"><button data-act="save">Für alle übernehmen</button><button data-cancel>Verwerfen</button></div>`;
 document.body.append(win);
 const head=win.querySelector("header");
 head.onpointerdown=ev=>{
 if(ev.target.closest("button"))return;
 const x=ev.clientX-win.offsetLeft,y=ev.clientY-win.offsetTop;
 head.setPointerCapture(ev.pointerId);
 head.onpointermove=m=>{win.style.right="auto";win.style.left=Math.max(0,Math.min(innerWidth-win.offsetWidth,m.clientX-x))+"px";win.style.top=Math.max(0,Math.min(innerHeight-win.offsetHeight,m.clientY-y))+"px"};
 head.onlostpointercapture=()=>head.onpointermove=null;
 };
 for(const a of win.querySelectorAll("article")){
 const v=edit[a.dataset.key],b=a.querySelector(".power"),fold=a.querySelector(".fold"),body=a.querySelector(".knobs");
 const pick=a.querySelector("input[type=color]");if(pick)pick.onchange=()=>{v.color=pick.value;if(v.on)display()};
 b.onclick=()=>{v.on=!v.on;b.setAttribute("aria-pressed",v.on);display()};
 fold.onclick=()=>{foldPanel(fold,body,fold.getAttribute("aria-expanded")!=="true")};
 a.querySelector("input").oninput=ev=>{v.amount=ev.target.value/100;a.querySelector("output").textContent=ev.target.value+"%";if(v.on)display()};
 }
 const close=()=>{if(win!==box)return;stopFilters();display()};
 win.querySelector("[data-close]").onclick=win.querySelector("[data-cancel]").onclick=close;
 win.querySelector("[data-act]").onclick=async()=>{win.inert=true;try{await scene.setFlag(id,"filters",snapshot());close()}catch(err){ui.notifications.error(err.message)}finally{win.inert=false}};
}
