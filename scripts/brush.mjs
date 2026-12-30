import {SIZE as N,decode,TYPES} from "./analysis.mjs";
const count=N*N;
// Store spans, not an array of 65,536 numbers. Zero means "inherit".
export function pack(cells,base,soft){
 const bytes=[];
 for(let i=0;i<count;){
  const v=cells[i];let j=i+1;
  while(j<count&&cells[j]===v&&j-i<16383)j++;
  const span=((j-i)<<2)|v;bytes.push(span>>8,span&255);i=j;
 }
 let str="";
 for(let i=0;i<bytes.length;i+=4096)str+=String.fromCharCode(...bytes.slice(i,i+4096));
 return {runs:btoa(str),base,soft};
}
export function unpack(rule){
 const out=new Uint8Array(count);
 if(!rule?.runs)return out;
 const str=atob(rule.runs);
 for(let i=0,p=0;i+1<str.length&&p<count;i+=2){
  const a=str.charCodeAt(i)*256+str.charCodeAt(i+1);
  out.fill(a&3,p,p+(a>>2));p+=a>>2;
 }
 return out;
}
export function hasInclusion(s,k){const rule=s.brushes?.[k];return rule?.base===false}
export function targets(name,state){
 const k=({sun:"clouds",cover:"weatherShade",darkness:"dark",light:state.lightMode,weather:state.weather,ripples:"water"})[name]||name;
 const list=["all",k];
 if(["weather","cover","ripples"].includes(name))list.push("weather",state.weather);
 if(name==="light")list.push("light");
 if(name==="sun")list.push("sky");
 return [...new Set(list)].filter(t=>state.brushes?.[t]);
}
// Inside distance, in cells of the shorter map axis. A forbidden cell stays zero.
export function opacity(cells,base,soft,ratio=1){
 const dst=new Float32Array(count),out=new Uint8Array(count);
 const dx=Math.max(1,ratio),dy=Math.max(1,1/ratio),diag=Math.hypot(dx,dy);
 const width=Math.max(0,Math.min(24,Number(soft)||0));
 for(let i=0;i<count;i++)dst[i]=(cells[i]===1||(!cells[i]&&base))?10000:0;
 if(width){
  for(let i=0;i<count;i++){
   const x=i%N;
   if(x)dst[i]=Math.min(dst[i],dst[i-1]+dx);
   if(i>=N)dst[i]=Math.min(dst[i],dst[i-N]+dy,x?dst[i-N-1]+diag:Infinity,x<N-1?dst[i-N+1]+diag:Infinity);
  }
  for(let i=count-1;i>=0;i--){
   const x=i%N;
   if(x<N-1)dst[i]=Math.min(dst[i],dst[i+1]+dx);
   if(i<count-N)dst[i]=Math.min(dst[i],dst[i+N]+dy,x?dst[i+N-1]+diag:Infinity,x<N-1?dst[i+N+1]+diag:Infinity);
  }
 }
 for(let i=0;i<count;i++){
  const t=Math.min(1,dst[i]/(width+.5));out[i]=Math.round(255*t*t*(3-2*t));
 }
 return out;
}
export function brushCanvas(rule,r){
 const alpha=opacity(unpack(rule),rule.base,rule.soft,r.w/r.h);
 const c=document.createElement("canvas");c.width=c.height=N;
 const ctx=c.getContext("2d"),im=ctx.createImageData(N,N);
 im.data.fill(255);
 for(let i=0;i<count;i++)im.data[4*i+3]=alpha[i];
 ctx.putImageData(im,0,0);return c;
}
export function fillRoof(data,cells,start,val){
 if(data[start]!==TYPES.roof)return false;
 const seen=new Uint8Array(count),stack=[start];
 while(stack.length){
  const i=stack.pop();if(seen[i]||data[i]!==TYPES.roof)continue;
  seen[i]=1;cells[i]=val;
  if(i%N)stack.push(i-1);if(i%N<N-1)stack.push(i+1);
  stack.push(i-N,i+N);
 }
 return true;
}
export function stroke(cells,prev,end,r,ratio,val){
 const [x,y]=end,[a,b]=prev||end;
 const rx=Math.max(.76,r/Math.max(1,ratio)),ry=Math.max(.76,r/Math.max(1,1/ratio));
 const steps=Math.max(1,Math.min(2048,Math.ceil(Math.hypot((x-a)/rx,(y-b)/ry)*2)));
 for(let t=1;t<=steps;t++){
  const u=a+(x-a)*t/steps,v=b+(y-b)*t/steps;
  for(let j=Math.max(0,Math.floor(v-ry));j<Math.min(N,v+ry);j++)
   for(let i=Math.max(0,Math.floor(u-rx));i<Math.min(N,u+rx);i++)
    if(((i+.5-u)/rx)**2+((j+.5-v)/ry)**2<=1)cells[j*N+i]=val;
 }
}
export function editMarks(key,title,s,layer,view,worldPoint,done){
 const data=decode(s.mask),saved=s.brushes?.[key],cells=unpack(saved),past=[],future=[];
 const d=canvas.dimensions,ratio=d.sceneWidth/d.sceneHeight;
 let base=saved?.base??null;
 const c=document.createElement("canvas");c.width=c.height=N;
 const ctx=c.getContext("2d"),im=ctx.createImageData(N,N);
 const texture=PIXI.Texture.from(c),sprite=new PIXI.Sprite(texture);
 sprite.position.set(d.sceneX,d.sceneY);sprite.width=d.sceneWidth;sprite.height=d.sceneHeight;
 sprite.eventMode="none";layer.addChild(sprite);
 const bar=document.createElement("div");bar.className="atmosfx-panel atmosfx-paintbar afx-brushbar";
 bar.innerHTML=`<div class="brush-top"><strong></strong><button data-dock title="Leiste versetzen">Seite wechseln</button><button data-cancel>Abbrechen</button><button data-done>Fertig</button></div>
 <div class="brush-tools"><button data-mode="1">＋ Freigeben</button><button data-mode="2">− Sperren</button><button data-mode="0">Radieren</button></div>
 <label>Werkzeug<select data-tool><option>Pinsel</option><option>Dach anklicken</option></select></label>
 <label>Größe <output></output><input data-size type="range" min="1" max="40" value="10"></label>
 <label>Weicher Rand <output></output><input data-soft type="range" min="0" max="16" value="4"></label>
 <label>Ungemalte Fläche<select data-base><option value="auto">Erster Strich entscheidet</option><option value="yes">Freigegeben</option><option value="no">Gesperrt</option></select></label>
 <button data-invert>Freigaben und Sperren tauschen</button><small data-info></small><div class="brush-tools"><button data-undo>Zurück</button><button data-redo>Vor</button><button data-clear>Leeren</button></div>`;
 document.body.append(bar);
 const q=attr=>bar.querySelector("[data-"+attr+"]"),tool=q("tool"),radius=q("size"),soft=q("soft"),bg=q("base");
 bar.querySelector("strong").textContent=title;
 q("dock").onclick=()=>bar.classList.toggle("other-side");
 soft.value=saved?.soft??4;
 const cursor=document.createElement("div");cursor.hidden=true;cursor.className="afx-tip";view.append(cursor);
 let mode=1,prev=null,id=null;
 const choose=n=>{mode=n;for(const b of bar.querySelectorAll("[data-mode]"))b.setAttribute("aria-pressed",String(+b.dataset.mode===mode));cursor.style.borderColor=["white","#56ffbb","#ff706b"][mode]};
 for(const b of bar.querySelectorAll("[data-mode]"))b.onclick=()=>choose(+b.dataset.mode);
 choose(saved?.base?2:1);
 const redraw=()=>{
  bg.value=base===null?"auto":base?"yes":"no";
  const alpha=opacity(cells,base??true,+soft.value,ratio);
  for(let i=0;i<count;i++){
   const j=i*4,a=alpha[i]/255;
   if(tool.selectedIndex===1&&data[i]===3&&!cells[i]){im.data.set([191,140,255,170],j);continue}
   im.data[j]=Math.round(249-207*a);im.data[j+1]=Math.round(80+147*a);im.data[j+2]=Math.round(83+87*a);
   im.data[j+3]=cells[i]?154:base===null?0:Math.round(80-52*a);
  }
  ctx.putImageData(im,0,0);texture.baseTexture.update();
  q("undo").disabled=!past.length;q("redo").disabled=!future.length;
  soft.previousElementSibling.textContent=+soft.value===0?"Hart":Math.round(+soft.value/16*100)+" %";
  radius.previousElementSibling.textContent=radius.value;
  q("info").textContent=base===false&&!cells.includes(1)?"Keine Stelle freigegeben. Mit Leeren entfernst du die Einschränkung.":(tool.selectedIndex===1?"Violett zeigt erkannte Dächer. ":"")+(base===null?"Freigeben wirkt nur auf bemalten Stellen. Sperren lässt die übrige Karte frei.":base?"Ungemalte Stellen bleiben frei.":"Nur grüne Stellen sind freigegeben.");
 };
 const snapshot=()=>({cells:cells.slice(),base,soft:soft.value});
 const remember=()=>{past.push(snapshot());if(past.length>30)past.shift();future.length=0};
 const restore=(from,to)=>{if(!from.length)return;to.push(snapshot());const v=from.pop();cells.set(v.cells);base=v.base;soft.value=v.soft;redraw()};
 q("undo").onclick=()=>restore(past,future);q("redo").onclick=()=>restore(future,past);
 q("invert").onclick=()=>{remember();base=!(base??true);for(let i=0;i<count;i++)if(cells[i])cells[i]=3-cells[i];redraw()};
 q("clear").onclick=()=>{remember();cells.fill(0);base=null;redraw()};
 bg.onchange=()=>{remember();if(bg.value==="auto"&&cells.some(Boolean))base=!cells.includes(1);else base=bg.value==="auto"?null:bg.value==="yes";redraw()};
 tool.onchange=()=>{radius.disabled=tool.selectedIndex===1;cursor.hidden=true;redraw()};
 radius.oninput=()=>radius.previousElementSibling.textContent=radius.value;soft.oninput=redraw;
 const point=e=>{const p=worldPoint(e);return [(p.x-d.sceneX)*N/d.sceneWidth,(p.y-d.sceneY)*N/d.sceneHeight]};
 const draw=e=>{const p=point(e);stroke(cells,prev,p,+radius.value,ratio,mode);prev=p;redraw()};
 view.onpointerdown=e=>{
  if(e.button!==0||id!==null)return;
  const [x,y]=point(e);if(x<0||y<0||x>=N||y>=N)return;
  const start=Math.floor(y)*N+Math.floor(x);
  if(tool.selectedIndex===1&&data[start]!==3){ui.notifications.warn("Kein Dach erkannt. Nutze den Pinsel oder analysiere die Karte.");return}
  remember();if(base===null&&mode)base=mode===2;
  if(tool.selectedIndex===1){fillRoof(data,cells,start,mode);redraw();return}
  id=e.pointerId;view.setPointerCapture?.(id);draw(e);
 };
 view.onpointermove=e=>{
  const [x,y]=point(e),[a,b]=point({clientX:e.clientX+1,clientY:e.clientY});
  const scale=Math.hypot((a-x)*d.sceneWidth,(b-y)*d.sceneHeight);
  const diam=2*+radius.value*Math.min(d.sceneWidth,d.sceneHeight)/scale;
  cursor.hidden=tool.selectedIndex===1;
  Object.assign(cursor.style,{left:e.clientX+"px",top:e.clientY+"px",width:diam+"px",height:diam+"px"});
  if(id===e.pointerId)draw(e);
 };
 view.onpointercancel=view.onpointerup=e=>{if(id===e.pointerId){if(e.type==="pointerup")draw(e);prev=id=null}};
 q("done").onclick=()=>{
  s.brushes??={};
  s.brushes[key]=base===null||base&&!cells.includes(2)?null:pack(cells,base,+soft.value);
  done(true);
 };
 q("cancel").onclick=()=>done(false);
 const esc=e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();done(false)}
 else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();q(e.shiftKey?"redo":"undo").click()}};
 window.addEventListener("keydown",esc,true);redraw();
 return ()=>{window.removeEventListener("keydown",esc,true);bar.remove();sprite.parent?.removeChild(sprite);sprite.destroy();texture.destroy(true)};
}

// Give small, disconnected painted islands their own particle sources.
// The final pixel mask still applies to every source and to all movement.
export function paintedZones(rule,rect){
 if(!rule||rule.base)return null;
 const cells=unpack(rule),zones=[];
 for(let start=0;start<count;start++){
  if(cells[start]!==1)continue;
  const stack=[start];cells[start]=0;
  let left=N,right=0,top=N,bottom=0,n=0;
  while(stack.length){
   const i=stack.pop(),x=i%N,y=i>>8;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);n++;
   for(const j of [x?i-1:-1,x<N-1?i+1:-1,i-N,i+N])if(cells[j]===1){cells[j]=0;stack.push(j)}
  }
  zones.push({x:(left+right+1)*rect.w/(2*N),y:(top+bottom+1)*rect.h/(2*N),w:Math.max(1,(right-left+1)*rect.w/N),h:Math.max(1,(bottom-top+1)*rect.h/N),n});
 }
 if(zones.length>64)return null;
 return zones.length?zones:null;
}
