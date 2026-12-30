// Deterministic, locally generated landscape overlays.
export function landscapeTexture(kind, density, size, detail, reflection) {
 const n=512,c=document.createElement("canvas");c.width=c.height=n;
 const ctx=c.getContext("2d"),im=ctx.createImageData(n,n);
 let seed=kind==="winter"?7231:1947;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const grids=[5,13,37,97].map(base=>{
  const k=Math.max(2,Math.round(base/(.55+size*1.6)));
  return {k,v:Float32Array.from({length:(k+1)*(k+1)},rand)};
 });
 function noise(g,x,y){
  const u=x*g.k,v=y*g.k,i=Math.min(g.k-1,Math.floor(u)),j=Math.min(g.k-1,Math.floor(v));
  let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
  const p=j*(g.k+1)+i,s=g.k+1;
  return (g.v[p]*(1-a)+g.v[p+1]*a)*(1-b)+(g.v[p+s]*(1-a)+g.v[p+s+1]*a)*b;
 }
 const clamp=x=>Math.max(0,Math.min(1,x));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,f=noise(grids[0],u,v)*.53+noise(grids[1],u,v)*.26+noise(grids[2],u,v)*.14+noise(grids[3],u,v)*.07;
  const edge=density<=0?0:density>=1?1:clamp((f-(.73-density*.48))* (kind==="winter"?9:26));
  const i=(y*n+x)*4,grain=rand();
  if(kind==="winter"){
   const shade=225+22*f+(grain-.5)*18*detail;
   im.data[i]=shade-7;im.data[i+1]=shade;im.data[i+2]=Math.min(255,shade+9);
   im.data[i+3]=255*edge*(1-.35*detail*grain);
  }else{
   const shine=clamp(.5+.32*Math.sin(y*.19+f*16)+.18*Math.sin(y*.51+x*.04));
   im.data[i]=36+shine*reflection*120;im.data[i+1]=57+shine*reflection*130;im.data[i+2]=70+shine*reflection*145;
   im.data[i+3]=255*edge*(.38+.48*reflection);
  }
 }
 ctx.putImageData(im,0,0);return c;
}
