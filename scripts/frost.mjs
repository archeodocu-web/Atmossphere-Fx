// Fixed geometry keeps every ice needle anchored while its tip grows.
export function crystals(w,h,amount){
 const branches=[],short=Math.min(w,h);
 let seed=38129;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function arm(x,y,angle,length,start,depth){
  const dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;
  const duration=.046+length/short*1.35;
  branches.push({x,y,dx,dy,start,duration,width:Math.max(.5,length*.024),depth});
  if(!depth||length<8)return;
  for(let i=1;i<=4;i++)for(const side of [-1,1]){
   const f=.17*i+rand()*.05;
   arm(x+dx*f,y+dy*f,angle+side*1.047,length*(.53-f*.48)*(.72+rand()*.32),start+duration*f,depth-1);
  }
 }
 for(let side=0;side<4;side++){
  const span=side%2?h:w,n=Math.ceil(span/short*(6+amount*6));
  for(let j=0;j<n;j++){
   const pos=(j+rand())/n;
   const x=[pos*w,w,pos*w,0][side],y=[0,pos*h,h,pos*h][side];
   const start=rand()*.4,size=short*(.07+.19*amount)*(.46+rand()*.54);
   const az=(side+1)*Math.PI/2+(rand()-.5)*.8;
   for(let i=-1;i<=1;i++)arm(x,y,az+i*Math.PI/3,size*(i?.69:1),start,2);
  }
 }
 return branches;
}
export function drawFrost(ctx,branches,t,amount){
 ctx.clearRect(0,0,ctx.canvas?.width??innerWidth,ctx.canvas?.height??innerHeight);
 ctx.lineCap="round";
 for(const [color,scale] of [["#6fbce866",3.3],["#e2faff",1]]){
  ctx.strokeStyle=color;
  for(const depth of [2,1,0]){
   ctx.beginPath();ctx.lineWidth=(.68+depth*.46)*scale;
   ctx.globalAlpha=Math.min(1,amount*1.55)*(.65+.17*depth);
   for(const b of branches){
    if(depth!==b.depth||t<=b.start)continue;
    const f=Math.min(1,(t-b.start)/b.duration);
    ctx.moveTo(b.x,b.y);ctx.lineTo(b.x+b.dx*f,b.y+b.dy*f);
   }
   ctx.stroke();
  }
 }
}
export function frostBorder(overlay,amount,motion,speed){
 const c=document.createElement("canvas");c.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
 overlay.append(c);
 const ctx=c.getContext("2d");let timer;
 const start=performance.now();
 function resize(){
  clearTimeout(timer);
  const factor=Math.min(1,1700/Math.max(innerWidth,innerHeight));
  c.width=Math.max(2,Math.round(innerWidth*factor));c.height=Math.max(2,Math.round(innerHeight*factor));
  const branches=crystals(c.width,c.height,amount);
  function frame(){
   const t=motion?(performance.now()-start)*speed/4600:1.4;
   drawFrost(ctx,branches,t,amount);
   if(t<1.4)timer=setTimeout(frame,50);
  }
  frame();
 }
 resize();globalThis.addEventListener?.("resize",resize);
 return ()=>{clearTimeout(timer);globalThis.removeEventListener?.("resize",resize)};
}
