// Conservative colour heuristics. Labels are suggestions, not semantic recognition.
export const SIZE = 256;
export const TYPES = {unknown: 0, water: 1, sand: 2, roof: 3, vegetation: 4, dry: 5, stone: 6};
export function classify(r,g,b,blueRoofs=false) {
  if(blueRoofs&&b>64&&b>g*1.105&&b>r*1.24&&g>r&&g<186&&b-r>22)return TYPES.roof;
  const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min;
  if (b > r*1.12 && g > r*1.10 && b > 65 && d > 22 && b < g*1.6) return TYPES.water;
  if (g > r*1.12 && g > b*1.12 && d > 20) return TYPES.vegetation;
  if (r > g*1.35 && g > b*1.12 && r > 90 && d > 30) return TYPES.roof;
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
