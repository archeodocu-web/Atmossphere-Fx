import {names} from "./cards.mjs";
const tabs={weather:"Wetter & Tiere",terrain:"Landschaft",light:"Licht",zones:"Bereiche",map:"Analyse",layers:"Ebenen",performance:"Leistung",help:"Hilfe"};
export const nav='<nav aria-label="Atmosphere FX">'+Object.entries(tabs).map(([k,label])=>'<button data-tab="'+k+'">'+label+'</button>').join("")+'</nav>';
export function studio(panel,d){
 const rows=[];
 for(const catalog of panel.querySelectorAll(".afx-cols")){
  const sidebar=document.createElement("aside"),inspector=document.createElement("div");
  sidebar.className="fx-browser";inspector.className="fx-inspector";
  sidebar.innerHTML='<input type="search" placeholder="Effekt suchen …" aria-label="Effekte durchsuchen"><div class="fx-list"></div><small hidden>Kein Treffer</small>';
  const list=sidebar.querySelector(".fx-list"),search=sidebar.querySelector("input");
  let first,initial;
  for(const category of [...catalog.children]){
   const section=document.createElement("div"),title=document.createElement("strong");
   title.textContent=category.querySelector("summary").textContent;section.append(title);list.append(section);
   for(const a of category.querySelectorAll("article")){
    const k=a.dataset.effect,fold=a.querySelector(".fold"),power=a.querySelector(".power");
    const b=document.createElement("button");b.type="button";b.dataset.choose=k;
    b.append(fold.querySelector(".afx-art").cloneNode(true),document.createTextNode(names[k]),document.createElement("i"));
    section.append(b);inspector.append(a);
    const choose=()=>{
     for(const other of inspector.children)other.hidden=other!==a;
     for(const it of list.querySelectorAll("button"))it.setAttribute("aria-current",String(it===b));
     inspector.scrollTop=0;
    };
    fold.onclick=choose;fold.setAttribute("aria-expanded","true");
    b.onclick=choose;a.querySelector(".knobs").hidden=false;
    power.innerHTML='<span aria-hidden="true"></span>';
    a.hidden=true;first??=b;
    if(power.getAttribute("aria-pressed")==="true")initial??=b;
    rows.push({a,b,k,power});
   }
   category.remove();
  }
  catalog.append(sidebar,inspector);
  search.oninput=()=>{
   const q=search.value.toLocaleLowerCase().trim();
   for(const b of list.querySelectorAll("button"))b.hidden=!b.textContent.toLocaleLowerCase().includes(q);
   for(const group of list.children)group.hidden=!group.querySelector("button:not([hidden])");
   sidebar.querySelector("small").hidden=!!list.querySelector("button:not([hidden])");
  };
  search.onkeydown=e=>{if(e.key==="Enter")list.querySelector("button:not([hidden])")?.click()};
  (initial||first)?.click();
 }
 const zoneList=panel.querySelector("[data-painted]");
 const select=panel.querySelector('[name="brushTarget"]');
 panel.syncStudio=()=>{
  let total=0;
  for(const {a,b,k,power} of rows){
   const on=power.getAttribute("aria-pressed")==="true";if(on)total++;
   b.classList.toggle("running",on);b.classList.toggle("painted",!!d.brushes?.[k]);
   b.setAttribute("aria-label",names[k]+(on?", aktiv":"")+(d.brushes?.[k]?", mit Pinselbereich":""));
   const paint=a.querySelector(".fx-paint"),rule=d.brushes?.[k];
   paint.querySelector("strong").textContent=rule?"Pinselbereich aktiv":"Wirkfläche";
   paint.querySelector("small").textContent=rule?(rule.base?"Sperren auf der Karte":"Nur markierte Stellen"):"Freigeben oder sperren";
   paint.querySelector("button").textContent=rule?"Weiter malen":"Bereich malen";
  }
  panel.querySelector("[data-count]").textContent=total+" aktiv";
  zoneList.replaceChildren();
  for(const option of select.options){
   if(!d.brushes?.[option.value])continue;
   const b=document.createElement("button");b.textContent=option.textContent+" ›";
   b.onclick=()=>{select.value=option.value;panel.querySelector('[data-mark="choice"]').click()};
   zoneList.append(b);
  }
 };
 panel.syncStudio();
 const observer=new MutationObserver(()=>panel.syncStudio());
 for(const {power} of rows)observer.observe(power,{attributes:true,attributeFilter:["aria-pressed"]});
 panel.stopStudio=()=>observer.disconnect();
}
