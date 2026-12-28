export const species={
 bird:{mixed:"Gemischt",gull:"Möwen",swallow:"Schwalben",pigeon:"Tauben",raven:"Raben",golden:"Steinadler",bald:"Weißkopfseeadler"},
 eagle:{mixed:"Gemischt",golden:"Steinadler",bald:"Weißkopfseeadler"},
 fish:{mixed:"Gemischt",trout:"Forellen",koi:"Koi",herring:"Heringe"}
};
const atlas=["golden","bald","raven","gull","swallow","pigeon","trout","koi","herring"];
const textures=new Map();
export function loadWildlife(img){
 const size=img.width/3;
 atlas.forEach((name,i)=>{
  const c=document.createElement("canvas");c.width=c.height=256;
  const ctx=c.getContext("2d");
  ctx.drawImage(img,(i%3)*size,Math.floor(i/3)*size,size,size,0,0,256,256);
  textures.set(name,PIXI.Texture.from(c));
 });
}
export function animalKind(key,mode,i){
 if(!species[key])return null;
 if(mode!=="mixed"&&Object.hasOwn(species[key],mode))return mode;
 const kinds=Object.keys(species[key]).slice(1);
 return kinds[i%kinds.length];
}
export const animalTexture=name=>textures.get(name);
export function iconPosition(key,mode){
 const n=atlas.indexOf(animalKind(key,mode,0));
 return (n%3*50)+"% "+(Math.floor(n/3)*50)+"%";
}
export function glide(p,t){
 const {s,kind,size,key,angle}=p;
 const fish=key==="fish",eagle=kind==="golden"||kind==="bald";
 const phase=fish?t*1.65:t*(eagle?.31:.62);
 const sway=Math.sin(phase)*size*(fish?.095:.29);
 s.x-=Math.sin(angle)*sway;s.y+=Math.cos(angle)*sway;
 s.rotation=angle+Math.PI/2+Math.cos(phase)*(fish?.21:.12);
 if(!fish){
  const cycle=(.5+.5*Math.sin(t*(kind==="swallow"?4:2.1)))**2;
  s.width*=1-cycle*(eagle?.03:.17);
 }
}
