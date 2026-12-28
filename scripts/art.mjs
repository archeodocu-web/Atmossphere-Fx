// Each cell is an independent sprite, not a frame of an animation.
export const variants={},banks=[];
let ready;
function cell(image,n,col,row,side,cloud=false){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=side;
 const ctx=canvas.getContext("2d"),w=image.width/n,h=image.height/n;
 ctx.drawImage(image,w*col,h*row,w,h,0,0,side,side);
 if(cloud){
  // Remove stray wisps at cell boundaries while preserving the original contours.
  ctx.globalCompositeOperation="destination-in";
  for(const [x,y] of [[side,0],[0,side]]){
   const f=ctx.createLinearGradient(0,0,x,y);
   for(const [t,a] of [[0,0],[.045,1],[.955,1],[1,0]])f.addColorStop(t,"rgba(255,255,255,"+a+")");
   ctx.fillStyle=f;ctx.fillRect(0,0,side,side);
  }
 }
 return canvas;
}
export function unpack(img,cloud){
 if(cloud){
  for(let i=0;i<9;i++){
   const c=cell(img,3,i%3,Math.floor(i/3),384,true);
   const sh=document.createElement("canvas");sh.width=sh.height=144;
   const ctx=sh.getContext("2d");ctx.filter="blur(3px)";ctx.drawImage(c,4,4,136,136);
   banks[i]={body:PIXI.Texture.from(c),shade:PIXI.Texture.from(sh)};
  }
 }else{
  ["summer","petal","ghost","crystal"].forEach((key,row)=>{
   variants[key]=Array.from({length:4},(_,j)=>PIXI.Texture.from(cell(img,4,j,row,240)));
  });
 }
}
export function loadArt(){
 if(typeof Image==="undefined")return;
 return ready??=Promise.all(["particles","clouds"].map(async key=>{
  try{
   const img=new Image();img.src=new URL("../art/"+key+".png",import.meta.url).href;
   await img.decode();unpack(img,key==="clouds");
  }catch(e){console.warn("Atmosphere FX · Ersatzgrafik",key,e)}
 }));
}
