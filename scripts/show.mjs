export const shows={rainText:"Text-, Emoji- und Bildregen",breakGlass:"Glassprung",curtain:"Theatervorhang",bars:"Kinobalken",media:"Bild, Video oder Diashow",title:"Großtext",border:"Pulsierender Rand",count:"Countdown",spin:"Drehung",heart:"Herzschlag",level:"Aufstieg · Hologramm"};
export function path(v,ext=/\.(png|webp|jpg|jpeg|gif|avif|mp4|webm)$/i){
 return typeof v==="string"&&v.length<500&&!/[\\:#?\x00-\x1f]/.test(v)&&!v.startsWith("/")&&!v.includes("..")&&ext.test(v)?v:"";
}
export function audioFile(file,volume=.4,loop=false){
 if(typeof file==="string"&&file.includes("|")){
  const tracks=file.split("|").slice(0,5).map(f=>audioFile(f.trim(),volume,loop));
  return ()=>tracks.forEach(end=>end());
 }
 const src=path(file,/\.(wav|ogg|mp3|flac|m4a|webm)$/i);
 if(!src)return ()=>{};
 const a=new Audio(src);a.volume=Math.max(0,Math.min(1,Number(volume)||0));a.loop=loop;a.play().catch(()=>{});
 return ()=>{a.pause();a.removeAttribute("src");a.load()};
}
export function show(m){
 const root=document.createElement("div"),name=m.key,amp=m.amount,c=m.color;
 const motion=!canvas.photosensitiveMode&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
 const ms=1000/m.speed,txt=m.text||"✦";
 const view=canvas.app.canvas??canvas.app.view;
 const animations=[],timers=[];
 const add=(css,tag="div",parent=root)=>{
  const item=document.createElement(tag);item.style.cssText="position:absolute;"+css;parent.append(item);return item;
 };
 const animate=(el,frames,duration,iterations=Infinity,delay=0)=>{
  if(motion)animations.push(el.animate(frames,{duration,iterations,delay,fill:"both",easing:"ease-in-out"}));
 };
 root.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden";
 document.body.append(root);
 const files=m.files.filter(v=>path(v));
 if(name==="bars"||name==="curtain"){
  for(const sign of [-1,1]){
   const curtain=name==="curtain",side=sign===1,axis=curtain?"X":"Y";
   const el=add(curtain?"top:0;bottom:0;"+(side?"right":"left")+":0;width:50.1%;background:repeating-linear-gradient(90deg,#360813,#91112a 6%,#290410 12%)":"left:0;right:0;"+(side?"bottom":"top")+":0;height:"+(3+amp*20)+"%;background:black");
   animate(el,[{transform:"translate"+axis+"("+sign*100+"%)"},{transform:"none"}],ms,1);
  }
 }else if(name==="heart"||name==="spin"){
  animate(view,name==="heart"?[1,1+.12*amp,1,1+.06*amp,1,1].map(s=>({scale:String(s)})):[{rotate:"0deg"},{rotate:"360deg"}],ms*(name==="heart"?1.5:4));
 }else if(name==="border"){
  const b=add("inset:0;box-shadow:inset 0 0 "+(30+amp*150)+"px "+c);
  animate(b,[{opacity:.15},{opacity:1},{opacity:.15}],Math.max(1200,ms*2));
 }else if(name==="rainText"){
  for(let i=0;i<Math.round(10+amp*70);i++){
   const vertical=["down","up"].includes(m.style),sign=["up","left"].includes(m.style)?-1:1;
   const el=add("color:"+c+";font:bold "+(16+Math.random()*38)+"px system-ui;top:"+(vertical?50:Math.random()*98)+"%;left:"+(vertical?Math.random()*98:50)+"%;max-width:70px",files.length?"img":"div");
   if(files.length)el.src=files[i%files.length];else el.textContent=txt;
   const duration=ms*(3+Math.random()*4);
   animate(el,[-1,1].map(t=>({transform:"translate"+(vertical?"Y":"X")+"("+t*sign*72+(vertical?"vh":"vw")+") rotate("+t*25+"deg)"})),duration,Infinity,-Math.random()*duration);
  }
 }else if(name==="media"){
  let i=0;
  const next=()=>{
   const src=files[i++%files.length];if(!src)return;
   root.querySelector("video")?.pause();root.replaceChildren();
   const el=add("inset:0;width:100%;height:100%;object-fit:contain;background:#000",/\.(webm|mp4)$/i.test(src)?"video":"img");
   el.src=src;if(el.tagName==="VIDEO"){el.muted=true;el.loop=true;el.play().catch(()=>{})}
   animate(el,[{opacity:0},{opacity:1}],400,1);
  };
  next();if(files.length>1)timers.push(setInterval(next,Math.max(1000,ms*4)));
 }else if(name==="breakGlass"){
  const b=add("inset:0;width:100%;height:100%","canvas");b.width=innerWidth;b.height=innerHeight;
  const x=b.getContext("2d");x.translate(innerWidth*.48,innerHeight*.45);x.strokeStyle="#e8faff";x.shadowColor="black";x.shadowBlur=3;
  for(let i=0;i<19;i++){x.rotate(.33);let y=0;x.beginPath();x.moveTo(0,0);
   for(let j=1;j<=20;j++){y+=(Math.random()-.5)*36;x.lineTo(j*60,y);if(Math.random()<.35){x.lineTo(j*60+32,y+51);x.moveTo(j*60,y)}}
   x.globalAlpha=.25+.7*amp;x.stroke()}
  animate(b,[{opacity:0},{opacity:1}],160,1);
 }else{
  const title=add("inset:0;display:grid;place-items:center;overflow-wrap:anywhere;text-align:center;font:900 clamp(32px,9vw,180px) system-ui;color:"+c+";text-shadow:0 0 26px "+c+",0 4px 10px #000");
  title.textContent=m.text||(name==="level"?"LEVEL UP":"✦");
  if(name==="count"){
   const deadline=Date.now()+1000*(m.seconds||10);
   const count=()=>title.textContent=String(Math.max(0,Math.ceil((deadline-Date.now())/1000)));
   count();timers.push(setInterval(count,100));
  }else if(name==="level"){
   title.style.background="repeating-linear-gradient(0deg,#00131a44 0 2px,transparent 2px 6px)";
   animate(title,[{transform:"perspective(700px) rotateX(80deg) scale(.4)",opacity:0},{transform:"none",opacity:1},{transform:"scale(1.05)",opacity:1},{opacity:0}],ms*3,1);
   if(motion)for(let i=0;i<120;i++){
    const dot=add("left:50%;top:50%;width:4px;height:4px;background:"+c+";box-shadow:0 0 8px "+c);
    const a=i*2.4;animate(dot,[{opacity:0},{opacity:1},{transform:"translate("+Math.cos(a)*57+"vw,"+Math.sin(a)*55+"vh)",opacity:0}],ms*1.3,1,ms*2);
   }
  }else animate(title,(m.style==="shake"?[-1,1,-1]:[0,1,0]).map(n=>({transform:m.style==="shake"?"translateX("+n*amp*15+"px)":"scale("+(1+n*amp*.18)+")"})),m.style==="shake"?160:ms*2);
 }
 return ()=>{animations.forEach(a=>a.cancel());timers.forEach(clearInterval);root.querySelector("video")?.pause();root.remove()};
}
