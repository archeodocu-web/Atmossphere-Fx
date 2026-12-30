// Conservative colour heuristics. Labels are suggestions, not semantic recognition.
export const SIZE = 256;
export const TYPES = {unknown: 0, water: 1, sand: 2, roof: 3, vegetation: 4, dry: 5, stone: 6};
export function classify(r,g,b) {
  const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min;
  if (b > r*1.12 && g > r*1.10 && b > 65 && d > 22 && b < g*1.6) return TYPES.water;
  if (g > r*1.12 && g > b*1.12 && d > 20) return TYPES.vegetation;
  if (r > b*1.30 && g > b*1.13 && r > 100 && d > 22) return TYPES.sand;
  return TYPES.unknown;
}
export function encode(bytes) {
  let s="";
  for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
export function decode(s) {
  const a=new Uint8Array(SIZE*SIZE);
  if (!s) return a;
  const raw=atob(s);
  for(let i=0;i<Math.min(a.length,raw.length);i++) a[i]=raw.charCodeAt(i);
  return a;
}

// Remove isolated colour matches without changing the saved resolution.
export function cleanLabels(input) {
  const out=input.slice();
  for(let y=1;y<SIZE-1;y++) for(let x=1;x<SIZE-1;x++) {
    const i=y*SIZE+x, label=input[i];
    if(!label) continue;
    let same=0;
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++)
      if(input[i+dy*SIZE+dx]===label) same++;
    if(same<3) out[i]=0;
  }
  return out;
}

// Small isolated blue components are often rocks or decorations. Leave them
// unassigned for review. Large blue rocks can still be mistaken for water.
export function removeSmallWater(input, minSize=24) {
  const out=input.slice(), seen=new Uint8Array(input.length), queue=new Int32Array(input.length);
  for(let i=0;i<input.length;i++) {
    if(seen[i] || input[i]!==TYPES.water) continue;
    let head=0,tail=0;queue[tail++]=i;seen[i]=1;
    while(head<tail) {
      const k=queue[head++],x=k%SIZE,y=Math.floor(k/SIZE);
      for(const n of [x>0?k-1:-1,x<SIZE-1?k+1:-1,y>0?k-SIZE:-1,y<SIZE-1?k+SIZE:-1]) {
        if(n>=0 && !seen[n] && input[n]===TYPES.water) {seen[n]=1;queue[tail++]=n;}
      }
    }
    if(tail<minSize) for(let j=0;j<tail;j++) out[queue[j]]=TYPES.unknown;
  }
  return out;
}
// A zero lock means automatic. Other values encode the manually selected label + 1.
export function applyLocks(labels,locks) {
  const out=labels.slice();
  for(let i=0;i<out.length;i++) if(locks[i]) out[i]=locks[i]-1;
  return out;
}

// Look for bounded roof planes at several contrast levels. Adjacent slopes may
// form one component or two. The material underneath is retained on rejection.
export function analyzeMap(rgba,aspect=1){
  const n=SIZE*SIZE,labels=new Uint8Array(n),queue=new Int32Array(n);
  const opaque=i=>rgba[4*i+3]>64;
  const contrast=(a,b)=>Math.max(Math.abs(rgba[4*a]-rgba[4*b]),
    Math.abs(rgba[4*a+1]-rgba[4*b+1]),Math.abs(rgba[4*a+2]-rgba[4*b+2]));
  for(let i=0;i<n;i++)if(opaque(i))labels[i]=classify(rgba[i*4],rgba[i*4+1],rgba[i*4+2]);

  // A map is sampled into a square mask. Restore scene proportions when
  // measuring the orientation and the aspect ratio of rotated buildings.
  const scale=Number.isFinite(aspect)&&aspect>0?aspect:1;
  const axes=Array.from({length:18},(_,i)=>[Math.cos(i*Math.PI/36),Math.sin(i*Math.PI/36)]);
  for(const threshold of [24,48,72,96]){
    const seen=new Int32Array(n);
    for(let start=0;start<n;start++){
      if(seen[start]||!opaque(start))continue;
      let head=0,size=1,edges=0,strong=0,border=false;
      queue[0]=start;seen[start]=start+1;
      while(head<size){
        const i=queue[head++],x=i%SIZE;
        for(const j of [x?i-1:-1,x<SIZE-1?i+1:-1,i-SIZE,i+SIZE]){
          if(j<0||j>=n){border=true;continue;}
          const diff=opaque(j)?contrast(i,j):255;
          if(diff>=threshold)continue;
          if(!seen[j]){seen[j]=start+1;queue[size++]=j;}
        }
      }
      // Ignore map background, specks and narrow paths.
      if(border||size<20||size>n*.13)continue;
      // Count only the outer edges. Tile texture can create large contrasts
      // between pixels that are still connected around the other side.
      for(let k=0;k<size;k++){
        const i=queue[k];
        for(const j of [i-1,i+1,i-SIZE,i+SIZE]){
          if(seen[j]===start+1)continue;
          edges++;
          if(!opaque(j)||contrast(i,j)>=36)strong++;
        }
      }
      if(strong<edges*.45||edges>9*Math.sqrt(size))continue;
      let best=Infinity,ratio=0,short=0;
      for(const [c,s] of axes){
        let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
        for(let j=0;j<size;j++){
          const x=queue[j]%SIZE*scale,y=Math.floor(queue[j]/SIZE);
          const u=c*x+s*y,v=c*y-s*x;
          u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
        }
        const w=u1-u0+c*scale+s,h=v1-v0+c+s*scale;
        if(w*h<best){
          best=w*h;short=Math.min(w,h);ratio=Math.max(w,h)/short;
        }
      }
      if(short<3*Math.min(1,scale)||ratio>5||size*scale/best<.82)continue;
      for(let j=0;j<size;j++)labels[queue[j]]=TYPES.roof;
    }
  }
  // Close thin seams from ridge lines and small details inside a roof.
  const filled=labels.slice();
  for(let i=SIZE+1;i<n-SIZE-1;i++){
    if(i%SIZE===0||i%SIZE===SIZE-1||!opaque(i)||labels[i]===TYPES.roof)continue;
    let neighbors=0;
    for(const offset of [-SIZE-1,-SIZE,1-SIZE,-1,1,SIZE-1,SIZE,SIZE+1])
      if(labels[i+offset]===TYPES.roof)neighbors++;
    if(neighbors>=6)filled[i]=TYPES.roof;
  }
  return removeSmallWater(cleanLabels(filled));
}
