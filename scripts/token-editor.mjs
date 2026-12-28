import {badge} from "./status-icons.mjs";
import {keys,styles,preset,defaults} from "./token-art.mjs";
export function editor(box,api){
 const main=box.querySelector("main"),nav=box.querySelector("nav"),footer=box.querySelector("footer"),config=api.config;
 let key="radiation",tab="look";
 const palette=["#b6fc46","#54e2b9","#59d7ff","#ba94ff","#f65394","#ff6826","#ffd883","#ffffff"];
 const values=Object.fromEntries(keys.map(k=>[k,defaults(k)])),active=new Set(api.demo?[key]:[]);
 const selection=()=>[...active].map(k=>({key:k,...values[k]}));
 let previewOn=!!api.demo,busy=false;
 const preview=()=>api.preview?.(previewOn&&tab==="look"?selection():[]);
 const refreshPreview=()=>{
  const b=footer.querySelector(".token-preview");
  if(b){b.setAttribute("aria-pressed",String(previewOn));b.textContent=previewOn?"Vorschau an":"Vorschau"}
  preview();
 };
 const editPreview=()=>{
  if(!active.has(key)){
   active.add(key);
   const button=main.querySelector(".token-name[aria-current=true]")?.nextElementSibling;
   if(button){button.textContent="✓";button.setAttribute("aria-pressed","true")}
   const summary=main.querySelector(".token-summary");
   if(summary)summary.textContent="Kombination · "+selection().map(e=>styles[e.key][0]).join(" + ");
  }
  preview();
 };
 const el=(parent,tag,text,cls)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!=null)a.textContent=text;parent.append(a);return a};
 const button=(parent,name,run,cls)=>{const b=el(parent,"button",name,cls);b.type="button";b.onclick=async()=>{try{await run()}catch(e){api.error(e)}};return b};
 const note=text=>{const target=main.querySelector(".token-note");if(target)target.textContent=text};
 const change=(k)=>{const y=main.scrollTop;key=k;active.add(k);preview();draw();main.scrollTop=y};
 const use=entries=>{active.clear();for(const e of entries)if(keys.includes(e.key)){values[e.key]=preset(e.key,e);active.add(e.key)}key=[...active][0]??"radiation";tab="look";preview();draw()};
 function draw(){
  main.replaceChildren();nav.replaceChildren();footer.replaceChildren();
  for(const [id,title] of [["look","Effekte"],["rules","Automatik"]]){
   const b=button(nav,title,()=>{tab=id;draw();preview()});b.setAttribute("aria-pressed",id===tab);
  }
  el(main,"small","","token-note");
  if(tab==="look"){
   const status=el(main,"div",api.status(),"token-status");

   if(api.read)button(main,"Vom ersten Token laden",()=>{const arr=api.read();if(arr.length)use(arr);else note("Keine manuellen Effekte gefunden.")});
   const area=el(main,"div",null,"token-work");
   const list=el(area,"div",null,"token-list");
   const detail=el(area,"div",null,"token-detail");
   for(const k of keys){
    const row=el(list,"div",null,"token-choice");row.style.setProperty("--tone",values[k].color);
    const select=button(row,styles[k][0],()=>change(k));select.className="token-name";select.setAttribute("aria-current",String(k===key));
    const status=config.links.find(l=>l.key===k)?.status??api.ids?.find(id=>api.suggested?.[id]===k);
    badge(select,k,api.icon?.(status),values[k].color);
    select.title=styles[k][2]+(status?" · "+status:"");
    const b=button(row,active.has(k)?"✓":"+",()=>{if(active.has(k)){active.delete(k);draw();preview()}else change(k)},"token-check");
    b.setAttribute("aria-pressed",active.has(k));b.setAttribute("aria-label",styles[k][0]+" kombinieren");
   }
   const v=values[key];el(detail,"h3",styles[key][0]);el(detail,"p",styles[key][2]);
   if(key==="invisible")el(detail,"small","Nur optische Tarnung. Für echte Unsichtbarkeit den Systemzustand anwenden.");
   const colors=el(detail,"div",null,"token-swatches");
   for(const color of palette){const b=button(colors,"",()=>{v.color=color;change(key)});b.style.background=color;b.title=color;b.setAttribute("aria-label",color)}
   const picker=el(colors,"input");picker.type="color";picker.value=v.color;picker.oninput=()=>{v.color=picker.value;editPreview()};picker.onchange=()=>change(key);
   for(const [name,title,min,max,step] of [["power","Leuchtkraft",0,1,.05],["width","Ringbreite",0,9,.5],["size","Radius",.55,1.25,.05],["speed","Tempo",0,3,.1],["density","Partikelmenge",0,2,.1],["alpha","Token-Deckkraft",0,1,.05]]){
    const label=el(detail,"label",title),out=el(label,"output"),input=el(label,"input");
    const show=()=>out.textContent=name==="width"?v[name]:name==="speed"?v[name]+"×":Math.round(v[name]*100)+" %";
    Object.assign(input,{type:"range",min,max,step,value:v[name]});show();input.oninput=()=>{v[name]=+input.value;show();editPreview()};
   }
   const duration=el(detail,"div",null,"token-duration");
   for(const [name,title,max] of [["seconds","Sekunden",86400],["rounds","Runden",100]]){
    const input=el(el(duration,"label",title),"input");Object.assign(input,{type:"number",min:0,max,value:v[name]});
    input.onchange=()=>{v[name]=Math.round(Math.max(0,Math.min(max,+input.value)));input.value=v[name]};
   }
   el(detail,"small","0 bedeutet unbegrenzt. Bei zwei Grenzen endet der Effekt mit der ersten.");
   const options=el(detail,"div",null,"row");
   button(options,"Zurücksetzen",()=>{values[key]=defaults(key);change(key)});
   button(options,"Nur diesen",()=>{active.clear();change(key)});
   el(main,"p","Kombination · "+(selection().map(e=>styles[e.key][0]).join(" + ")||"leer"),"token-summary");
   if(!api.demo){
    const power=button(detail,"",async()=>{
     if(busy)return;
     busy=true;power.disabled=true;
     try{
      const remove=api.savedState(key)==="all";
      await api.apply([{key,...values[key]}],remove?"remove":"add");
      previewOn=false;refreshPreview();syncState();
     }finally{busy=false;power.disabled=false}
    },"token-power");
    detail.querySelector("h3").after(power);
    const syncState=()=>{
     status.textContent=api.status();
     const saved=api.savedState(key);
     power.setAttribute("aria-pressed",String(saved==="all"));
     power.textContent=saved==="all"?"⏻  Am Token ausschalten":saved==="some"?"⏻  Für Auswahl einschalten":"⏻  Am Token einschalten";
     power.disabled=busy||saved==="noneSelected";
    };
    syncState();
    const timer=setInterval(()=>{if(!status.isConnected)return clearInterval(timer);syncState()},450);
   }
   const test=button(footer,"Vorschau",()=>{
    previewOn=!previewOn;
    if(previewOn&&!active.size)note("Vorschau aktiv. Wähle einen Effekt aus.");
    refreshPreview();
   },"token-preview");
   test.setAttribute("aria-pressed",String(previewOn));test.textContent=previewOn?"Vorschau an":"Vorschau";
   if(!api.demo)button(footer,"Makro",()=>api.macro(selection().length?selection():[{key,...values[key]}]));
  }else if(tab==="rules"){
   el(main,"h3","Zustände verknüpfen");
   el(main,"p","Die Automatik gilt für die gesamte Welt. Die Spielregeln bleiben beim System. Ein manueller Effekt hat bei gleichem Typ Vorrang.");
   const mode=el(main,"select");
   for(const [id,title] of [["manual","Nur manuell"],["add","Systemsymbole ergänzen"],["replace","Zugeordnete Symbole ersetzen"]])mode.add(new Option(title,id));
   mode.value=config.mode;
   el(main,"p","Beim Ersetzen bleiben die Symbole sichtbar, sobald ein aktiver Zustand ohne Zuordnung vorliegt.");
   const dl=el(main,"datalist");dl.id="afx-token-ids";
   for(const id of api.ids)dl.append(new Option(id,id));
   const table=el(main,"div",null,"token-rules");
   const links=structuredClone(config.links);
   function rows(){
    table.replaceChildren();
    for(const l of links){
     const row=el(table,"div",null,"token-rule"),input=el(row,"input");input.setAttribute("list",dl.id);input.value=l.status;input.placeholder="Status-ID oder Effektname";input.oninput=()=>l.status=input.value.trim();
     const choice=el(row,"select");for(const k of keys)choice.add(new Option(styles[k][0],k));choice.value=l.key;
     const renderIcon=()=>{row.querySelector(".afx-emblem")?.remove();badge(row,l.key,api.icon?.(l.status),styles[l.key]?.[1])};
     renderIcon();input.addEventListener("input",renderIcon);
     choice.onchange=()=>{Object.assign(l,values[choice.value]);l.key=choice.value;renderIcon()};
     button(row,"×",()=>{links.splice(links.indexOf(l),1);rows()});
    }
   }
   rows();
   button(main,"Zuordnung hinzufügen",()=>{links.push({status:"",key,...values[key]});rows()});
   button(main,"Bekannte IDs ergänzen",()=>{for(const id of api.ids){const k=api.suggested[id.toLowerCase()];if(keys.includes(k)&&!links.some(l=>l.status===id))links.push({status:id,key:k,...values[k]})}rows()});
   el(main,"p","Eine neue Zuordnung übernimmt die aktuellen Farb- und Animationswerte des gewählten Effekts. Ihre Dauer steuert der Systemzustand.");
   button(main,"Automatik speichern",async()=>{
    if(links.some(l=>!l.status)||new Set(links.map(l=>l.status.toLowerCase())).size!==links.length)return note("Bitte leere oder doppelte Zustände korrigieren.");
    config.links=links;config.mode=mode.value;await api.save();note(api.demo?"Nur in dieser Demo gespeichert.":"Automatik für diese Welt gespeichert.");
   },"token-primary");
  }
 }
 draw();preview();
}
