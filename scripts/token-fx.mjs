import {paint,appearance,keys,styles,preset} from "./token-art.mjs";
import {drag} from "./live.mjs";
import {editor} from "./token-editor.mjs";
const ID="atmosphere-fx",field="tokenFX",setting="tokenRules";
const suggested={invisible:"invisible",dead:"dead",burning:"fire",poisoned:"poison",bleeding:"bleed",petrified:"stone",unconscious:"faint",blessed:"bless",cursed:"curse",radioactive:"radiation",radioactivity:"radiation",frozen:"frost"};
const now=()=>game.time?.serverTime??Date.now();
const rules=()=>game.settings.get(ID,setting);
export const allowed=t=>!!t&&!t.destroyed&&t.visible!==false&&t.renderable!==false&&t.isVisible!==false&&!t.mesh?.destroyed&&!!t.mesh&&(game.user.isGM||(!t.document.hidden&&!t.detectionFilter&&t.mesh.visible!==false&&t.mesh.renderable!==false));
function valid(e,ms){
 return e&&keys.includes(e.key)&&(!e.until||ms<e.until)&&(!e.combat||(e.combat===game.combat?.id&&game.combat.round<e.end));
}
export function resolve(t,config,ms){
 const manual=t.document.getFlag(ID,field)??[];
 const stack=new Map(),ids=new Set(t.actor?.statuses??[]),linked=new Set();
 const applied=Array.from(t.actor?.appliedEffects??[]).filter(e=>!e.disabled&&!e.isSuppressed&&e.active!==false&&!e.isExpired);
 const matches=e=>[...(e.statuses??[]),e.name].filter(Boolean).map(s=>String(s).trim().toLowerCase());
 const table=new Map((config.links??[]).map(l=>[l.status.trim().toLowerCase(),l]));
 const mark=(id)=>{
  const link=table.get(String(id).trim().toLowerCase());
  if(!link||!keys.includes(link.key))return false;
  stack.set(link.key,preset(link.key,link));linked.add(link.key);return true;
 };
 if(config.mode!=="manual"){
  for(const id of ids)mark(id);
  for(const e of applied)for(const id of matches(e))mark(id);
 }
 if(Array.isArray(manual))for(const e of manual)if(valid(e,ms))stack.set(e.key,preset(e.key,e));
 // Only suppress the icon container if all active statuses and effects have mappings.
 const replace=config.mode==="replace"&&linked.size>0&&[...ids].every(id=>table.has(String(id).toLowerCase()))&&applied.every(e=>matches(e).some(id=>table.has(id)));
 return {stack:[...stack.entries()],replace};
}
const records=new Map();
let ticker,win,last=0;
let preview=null;
function clearPreview(){
 preview=null;last=-Infinity;
}
const renderErrors=new WeakSet();
export function localPreview(entries,targets){
 preview=entries.length?{entries,targets}:null;
 last=-Infinity;
}

function restore(o){
 if(!o)return;
 for(const [obj,k,original,after] of o.changes)if(!obj.destroyed&&obj[k]===after)obj[k]=original;
 o.changes=[];
}
function remove(t){
 const o=records.get(t);if(!o)return;
 restore(o);
 if(!o.sprite.destroyed){o.sprite.parent?.removeChild(o.sprite);o.sprite.destroy({texture:false,baseTexture:false})}
 if(!o.texture.destroyed)o.texture.destroy(true);records.delete(t);
}
function make(t){
 const c=document.createElement("canvas");c.width=c.height=320;
 const texture=PIXI.Texture.from(c),sprite=new PIXI.Sprite(texture);
 sprite.anchor.set(.5);sprite.eventMode="none";sprite.name="Atmosphere Token FX";
 // Place the FX above the token art. Keep the token as parent for Foundry visibility.
 if(t.addChild)t.addChild(sprite);else t.addChildAt(sprite,0);
 const o={sprite,texture,ctx:c.getContext("2d"),changes:[]};records.set(t,o);return o;
}
function set(o,obj,key,value){
 if(obj&&obj[key]!==value){const base=obj[key];obj[key]=value;o.changes.push([obj,key,base,obj[key]])}
}
function frame(){
 const ms=now(),clock=performance.now();
 const refresh=Math.abs(ms-last)>60||clock-(frame.local??0)>60;
 if(refresh)frame.local=clock;
 if(refresh)last=ms;
 const list=canvas.tokens?.placeables??[];
 const live=new Set(list);
 for(const [t,o] of records){
  if(t.destroyed||!live.has(t)){remove(t);continue}
  o.sprite.visible=allowed(t);if(!o.sprite.visible)restore(o);
 }
 if(!refresh)return;
 const config=rules(),time=canvas.photosensitiveMode||globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches?0:clock*.001;
 const targets=new Set(game.user.isGM&&preview?preview.targets():[]);
 for(const t of list){
  try {
  const pending=targets.has(t)?preview.entries:null;
  if(!pending&&!records.has(t)&&config.mode==="manual"&&!t.document?.getFlag(ID,field)?.length)continue;
  if(!allowed(t))continue;
  const saved=resolve(t,config,ms),replace=saved.replace;
  const merged=new Map(saved.stack);
  for(const entry of pending??[])if(keys.includes(entry.key))merged.set(entry.key,preset(entry.key,entry));
  const stack=[...merged];
  if(!stack.length){remove(t);continue}
  let o=records.get(t);if(o?.sprite.destroyed){remove(t);o=null}
  o??=make(t);restore(o);
  if(!o.sprite.parent&&t.addChild)t.addChild(o.sprite);
  o.sprite.visible=true;
  o.sprite.position.set(t.w/2,t.h/2);o.sprite.width=t.w*1.76;o.sprite.height=t.h*1.76;
  paint(o.ctx,stack,time);(o.texture.source??o.texture.baseTexture)?.update?.();
  const a=appearance(stack,time);
  if(a.alpha<1)set(o,t.mesh,"alpha",t.mesh.alpha*a.alpha);
  if(a.tint!==0xffffff)set(o,t.mesh,"tint",a.tint);
  if(replace&&t.effects)set(o,t.effects,"renderable",false);
  renderErrors.delete(t);
  }catch(error){
   if(!renderErrors.has(t)){
    console.error(ID,"Token FX",t.id,error);
    if(game.user.isGM)ui.notifications.warn("Token FX konnte einen Token nicht zeichnen. Details in der Konsole.");
    renderErrors.add(t);
   }
   remove(t);
  }
 }
}
function tick(){
 try{frame()}catch(e){stop();console.error(ID,"Token FX pausiert",e);if(game.user.isGM)ui.notifications.warn("Token FX pausiert. Bitte Konsole prüfen.")}
}
function stop(){
 clearPreview();
 ticker?.remove(tick);ticker=null;
 for(const t of [...records.keys()])remove(t);
 win?.remove();win=null;
}
export function registerTokens(){
 Hooks.once("init",()=>game.settings.register(ID,setting,{scope:"world",config:false,type:Object,default:{mode:"manual",links:[],saved:[]}}));
 Hooks.on("canvasReady",()=>{stop();ticker=canvas.app.ticker;ticker.add(tick)});
 Hooks.on("canvasTearDown",stop);
 Hooks.on("destroyToken",t=>remove(t));
 Hooks.once("ready",()=>{
  const api=game.modules.get(ID).api??={};api.tokenFX=apply;
 });
}
export async function apply(entries,action="add",selected){
 if(!game.user.isGM||!canvas.scene)return;
 const targets=selected??canvas.tokens.controlled;
 if(!targets.length)return ui.notifications.warn("Bitte zuerst mindestens einen Token markieren.");
 const ms=now(),items=entries.filter(e=>keys.includes(e.key));
 if(action==="add"&&items.some(e=>e.rounds>0)&&!game.combat?.started)return ui.notifications.warn("Für eine Rundendauer muss ein Kampf laufen.");
 const updates=targets.map(t=>{
  const list=t.document.getFlag(ID,field)??[];
  const result=new Map((Array.isArray(list)?list:[]).filter(e=>valid(e,ms)).map(e=>[e.key,e]));
  if(action==="clear")result.clear();
  else for(const e of items){
   if(action==="remove"){result.delete(e.key);continue}
   const v=preset(e.key,e);
   result.set(e.key,{key:e.key,...v,until:v.seconds?ms+1000*v.seconds:0,...(v.rounds?{combat:game.combat.id,end:game.combat.round+v.rounds}:{})});
  }
  return {_id:t.id,["flags."+ID+"."+field]:[...result.values()]};
 });
 const scene=canvas.scene;
 await scene.updateEmbeddedDocuments("Token",updates);
 if(canvas.scene!==scene)return;
 const failed=updates.filter(u=>{
  const token=scene.tokens?.get?.(u._id)??targets.find(t=>t.id===u._id)?.document;
  const saved=token?.getFlag(ID,field)??[];
  const wanted=u["flags."+ID+"."+field];
  return saved.length!==wanted.length||wanted.some(e=>!saved.some(v=>v.key===e.key));
 });
 if(failed.length)throw Error("Token FX wurde nicht gespeichert. Bitte Token-Auswahl und Berechtigung prüfen.");
 clearPreview();
 console.info("Atmosphere FX | Token FX",action,"Ziele",targets.length,"Effekte",items.map(i=>i.key));
 if(ticker)tick();
 if(ticker&&action==="add"&&items.length&&targets.some(t=>!records.get(t)?.sprite?.visible)){
  ui.notifications.warn("Token FX gespeichert. Mindestens ein Token ist aktuell nicht sichtbar. Prüfe Sichtbarkeit und Ziel.");
  return;
 }
 ui.notifications.info("Token FX · "+updates.length+" aktualisiert");
}
export function openTokens(){
 if(!game.user.isGM||!canvas.scene)return;
 if(win?.isConnected){win.style.zIndex=155;return}
 clearPreview();
 const box=win=document.createElement("section");box.className="atmosfx-panel afx-token";
 box.innerHTML='<header><h2>Token-Effekte</h2><button aria-label="Schließen">×</button></header><nav></nav><main></main><footer class="row actions"></footer>';
 document.body.append(box);drag(box);
 box.querySelector("header button").onclick=()=>{clearPreview();box.remove();win=null};
 const config=structuredClone(rules());
 const statuses=Array.from(CONFIG.statusEffects??[]);
 const ids=statuses.map(s=>s.id).filter(Boolean);
 const selected=()=>{
  const list=canvas.tokens?.placeables??[];
  if(picker.value)return list.filter(t=>!t.destroyed&&t.id===picker.value);
  return (canvas.tokens?.controlled??[]).filter(t=>!t.destroyed&&list.includes(t));
 };
 const bar=document.createElement("div");bar.className="afx-token-picker";
 const picker=document.createElement("select");picker.setAttribute("aria-label","Ziel der Token-Effekte");
 const fill=()=>{
  const old=picker.value;
  picker.replaceChildren(new Option("Aktuelle Kartenauswahl",""));
  for(const t of canvas.tokens?.placeables??[])picker.add(new Option(t.name+" · "+t.id.slice(-4),t.id));
  if(old&&Array.from(picker.options).some(o=>o.value===old))picker.value=old;
 };
 fill();picker.onfocus=fill;
 const state=document.createElement("small");
 bar.append(picker,state);box.querySelector("nav").after(bar);
 const showTargets=()=>{
  const list=selected();
  if(!list.length){state.textContent="Kein Ziel · Token auf der Karte oder oben in der Liste auswählen.";return}
  const pending=preview?.entries?.map(v=>styles[v.key][0]).join(" + ");
  const rendered=list.filter(t=>records.get(t)?.sprite?.visible).length;
  state.textContent=(pending?"Vorschau · "+pending:"Auswahl")+" · "+list.length+" Token"+(pending?" · "+rendered+" sichtbar":"");
 };
 const interval=setInterval(()=>{
  if(!box.isConnected){clearInterval(interval);return}
  const list=canvas.tokens?.placeables??[];
  if(picker.options.length!==list.length+1||list.some((t,i)=>picker.options[i+1]?.value!==t.id))fill();
  showTargets();
 },350);
 picker.onchange=()=>{last=-Infinity;showTargets()};
 showTargets();
 console.info("Atmosphere FX | Token FX geöffnet · Auswahl",selected().length);
 editor(box,{
  config,ids,suggested,icon:id=>{const effect=statuses.find(v=>v.id===id);return effect?.img||effect?.icon},
  savedState:key=>{
   const list=selected();
   if(!list.length)return "noneSelected";
   const n=list.filter(t=>(t.document.getFlag(ID,field)??[]).some(e=>e.key===key&&valid(e,now()))).length;
   return n===list.length?"all":n?"some":"none";
  },
  apply:(entries,action)=>apply(entries,action,selected()),
  preview:entries=>{localPreview(entries,selected);showTargets()},
  read:()=>{const t=selected()[0];if(!t)return [];return (t.document.getFlag(ID,field)??[]).filter(e=>valid(e,now()))},
  status:()=>selected().length?selected().map(t=>t.name+" · "+(resolve(t,rules(),now()).stack.map(([k])=>styles[k][0]).join(", ")||"ohne gespeicherte FX")).join(" / "):"Wähle zuerst ein Ziel.",
  save:()=>game.settings.set(ID,setting,structuredClone(config)),
  macro:async entries=>{
   const name=prompt("Name des Token-Makros",entries.map(e=>styles[e.key][0]).join(" + "))?.trim();if(!name)return;
   await Macro.create({name,type:"script",img:"icons/svg/aura.svg",command:'await game.modules.get("atmosphere-fx")?.api?.tokenFX('+JSON.stringify(entries)+');'});
   ui.notifications.info("Token-Makro gespeichert.");
  },error:e=>ui.notifications.error(e.message)
 });
}
