export const styles={
 radiation:["Radioaktivität","#acff38","Strahlender Ring mit aufsteigenden Funken"],
 invisible:["Unsichtbarkeit","#99edff","Durchscheinende Silhouette und flimmernde Kontur"],
 fire:["Brennend","#ff752b","Flammen und fliegende Glut"],
 frost:["Eingefroren","#87dfff","Eiskristalle und kalter Schleier"],
 shock:["Elektrisiert","#94b4ff","Wandernde Lichtbögen"],
 shield:["Magischer Schild","#56ddff","Gewölbte Schutzhülle und rotierende Segmente"],
 poison:["Vergiftet","#bd68fa","Violetter Dunst mit Giftblasen"],
 bleed:["Blutend","#e13947","Fallende Bluttropfen"],
 stone:["Versteinert","#bac0bf","Steinfarbe mit feinen Rissen"],
 curse:["Verflucht","#a373f2","Dunkle, kreisende Schattenranken"],
 bless:["Gesegnet","#ffda72","Goldene Strahlen und Heiligenschein"],
 heal:["Regeneration","#57f4b0","Aufsteigende Heilzeichen"],
 faint:["Bewusstlos","#8394b2","Abgedunkeltes Bild und ruhige Wellen"],
 spirit:["Geisterhaft","#73baff","Transparenz mit nachlaufenden Bögen"],
 rage:["Berserker","#ff343b","Pulsierende Spitzen am Rand"],
 toxin:["Kontaminiert","#c3d646","Wandernde Schlieren"],
 warp:["Teleportation","#d197ff","Kreisende Splitter und pulsierende Transparenz"],
 dead:["Tot","#a8a6ac","Entsättigte Tönung und gebrochener Ring"]
};
export const keys=Object.keys(styles);
export const defaults=k=>({color:styles[k][1],power:.85,speed:1,size:1,width:3,density:1,alpha:({invisible:.27,spirit:.58,warp:.7})[k]??1,seconds:0,rounds:0});
export function preset(k,raw={}){
 const v=defaults(k);
 if(/^#[a-f0-9]{6}$/i.test(raw.color))v.color=raw.color;
 for(const [name,max] of Object.entries({power:1,speed:3,size:1.25,width:9,density:2,alpha:1,seconds:86400,rounds:100})){
  if(Number.isFinite(raw[name]))v[name]=Math.min(max,Math.max(name==="size"?.55:0,raw[name]));
 }
 return v;
}
const tau=2*Math.PI;
function rand(i){const v=Math.sin(i*31.814+78.233)*43758.5453;return v-Math.floor(v)}
export function appearance(stack,t){
 let alpha=1,tint=0xffffff;
 for(const [k,v] of stack){
  alpha=Math.min(alpha,v.alpha*(k==="warp"?.62+.38*Math.cos(t*v.speed*3):1));
  if(k==="stone")tint=0xb3ada2;
  if(k==="faint")tint=0x757b91;
  if(k==="dead")tint=0x737379;
 }
 return {alpha,tint};
}
// One transparent drawing in token-local space. One token diameter is 200 units.
export function paint(ctx,stack,seconds){
 const {width:w,height:h}=ctx.canvas;
 ctx.clearRect(0,0,w,h);
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(w/352,h/352);ctx.lineCap="round";
 stack.forEach(([key,p],layer)=>{
  if(!styles[key]||!p.power)return;
  ctx.save();
  const t=seconds*p.speed,c=p.color,shine=.76+.24*Math.sin(t*2.7),r=100*p.size+Math.min(layer,3)*3;
  const glow=(x,y,radius,color,opacity)=>{
   const g=ctx.createRadialGradient(x,y,0,x,y,radius);
   g.addColorStop(0,color);g.addColorStop(1,color+"00");
   ctx.fillStyle=g;ctx.globalAlpha=p.power*opacity;ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
  };
  const arc=(radius,from,to,color,width,a)=>{
   ctx.globalAlpha=p.power*a;ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();ctx.arc(0,0,radius,from,to);ctx.stroke();
  };
  const line=(pts,color,width,a)=>{
   ctx.globalAlpha=p.power*a;ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  };
  const point=(a,d)=>[d*Math.cos(a),d*Math.sin(a)];
  const count=Math.ceil(30*p.density);
  const band=ctx.createRadialGradient(0,0,r*.66,0,0,r*1.29);
  for(const [x,a] of [[0,"00"],[.42,"20"],[.54,"b0"],[.70,"30"],[1,"00"]])band.addColorStop(x,c+a);
  ctx.globalAlpha=p.power*shine;ctx.fillStyle=band;ctx.fillRect(-170,-170,340,340);
  if(!["dead","invisible","bleed","spirit"].includes(key))arc(r,0,tau,c,p.width,shine);
  if(key==="radiation"||key==="shield"||key==="bless"){
   arc(r,0,tau,"#ffffff",Math.max(.5,p.width*.33),.91);
   for(let j=0;j<3;j++){
    const a=t*.3+j*tau/3;
    arc(r+6,a,a+1.3,c,1.3,.82);glow(...point(a,r+6),8,c,.93);
   }
  }
  if(key==="shield"){
   const g=ctx.createRadialGradient(-r*.34,-r*.48,2,0,0,r);
   g.addColorStop(0,"#ffffff94");g.addColorStop(.28,c+"14");g.addColorStop(.74,c+"07");g.addColorStop(1,c+"65");
   ctx.globalAlpha=p.power;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
   arc(r*.91,3.8,4.52,"#ffffff",2.4,.74);
  }
  if(key==="stone"||key==="dead"||key==="faint"||key==="frost"){
   ctx.globalAlpha=p.power*(key==="frost"?.19:.36);ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
   if(key==="dead")for(let j=0;j<8;j++)arc(r,j*tau/8,j*tau/8+.61,c,p.width,.72);
   if(key==="faint")for(let j=0;j<3;j++)arc(r+6+j*4,4,5.45,c,1.5,.5+.3*Math.sin(t*2+j));
  }
  if(key==="shock")for(let i=0;i<4;i++){
   const a=t*1.8+i*1.57;
   const pts=Array.from({length:24},(_,j)=>point(a+j*.055,r+6+9*Math.sin(13*i+j*14.37+t*11)*Math.cos(j*2.7+t*3)));
   line(pts,c,p.width+3,.44);line(pts,"#f4fcff",1.65,.98);
  }
  if(key==="invisible"||key==="spirit")for(let j=0;j<7;j++){
   const a=t*(j%2?1:-1)*.52+j*1.3;
   line(Array.from({length:25},(_,l)=>point(a+l*.055,r+3*Math.sin(l*.55+t*3+j)+j*1.1)),c,1.65,.27+.22*Math.sin(t+j));
  }
  for(let i=0;i<count;i++){
   const u=rand(i+1),v=rand(i+67),a=i*2.39996,life=(v+t*(.15+.22*u))%1,f=Math.sin(life*Math.PI);
   let [x,y]=point(a,r);
   if(key==="radiation"||key==="heal"||key==="poison"||key==="bleed"){
    x+=5*Math.sin(t*2+i);y+=(key==="bleed"?1:-1)*life*46;
    glow(x,y,4+u*6,c,.63*f);
    if(key==="heal"){line([[x-3,y],[x+3,y]],c,2,f);line([[x,y-3],[x,y+3]],c,2,f)}
    if(key==="radiation")glow(x,y,1.5+u*2,"#f6ffcf",f);
    if(key==="bleed")line([[x,y-5],[x,y]],c,1.4+u*2,f);
    if(key==="poison"){glow(x,y,18,c,.24*f);ctx.save();ctx.translate(x,y);arc(1+u*4,0,tau,c,1,f);ctx.restore()}
   }else if(key==="fire"){
    const b=y-f*(17+22*u);
    glow(x,b,15,c,.78*f);glow(x,y,13,"#ffb524",.68);
    line([[x,y],[x+Math.sin(i+t*6)*4,b],[x+6*Math.cos(t*3+i),b-9]],c,2+u*4,.65*f);
    glow(x,b-19*life,2.4,"#fff499",f);
   }else if(key==="frost"||key==="rage"||key==="bless"){
    const d=r+(key==="rage"?shine*25:20)*(.2+u);
    line([point(a-.043,r-3),point(a,d),point(a+.033,r)],c,2,.9);
    line([point(a,r-2),point(a,d)],"#ffffff",1,.77);
    if(key==="frost")line([point(a,r+5),point(a+.055,d-4)],c,1.3,.87);
   }else if(key==="stone"&&i%3===0)line([[x,y],point(a+.06,r*.86),point(a-.03,r*.8),point(a+.08,r*(.5+.23*u))],"#272836",1.6,.68);
   else if(key==="curse"||key==="toxin"){
    const pts=Array.from({length:20},(_,j)=>point(a+t*.35+j*.024,r+Math.sin(j*.33+t*3+i)*(6+11*u)));
    line(pts,key==="curse"?"#170e2f":c,6,.47);line(pts,c,1.1,.65);
   }else if(key==="warp"){
    const [dx,dy]=point(a+life*3,r*(.45+life));
    ctx.globalAlpha=f*p.power;ctx.fillStyle=c;ctx.fillRect(dx,dy,2+u*5,2+u*5);
   }
  }
  ctx.restore();
 });
 ctx.restore();
}
