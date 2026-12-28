// Capture geometry as editable Atmosphere areas without changing the source region.
export function regionAreas(region,d,target,feather,mode){
 const shapes=region.toObject?.().shapes??region.shapes??[];
 const out=[];
 for(const a of shapes){
  const opts={mode:a.hole?"exclude":mode,target,feather,bleed:0};
  const pt=(x,y)=>({x:(x-d.sceneX)/d.sceneWidth,y:(y-d.sceneY)/d.sceneHeight});
  if(a.type==="circle"&&a.radius>0){
   out.push({...opts,...pt(a.x,a.y),r:a.radius/Math.min(d.sceneWidth,d.sceneHeight)});continue;
  }
  let points=[];
  if(a.type==="polygon"&&a.points?.length>=6){
   for(let j=0;j<a.points.length-1;j+=2)points.push(pt(a.points[j],a.points[j+1]));
  }else if(a.type==="rectangle"||a.type==="ellipse"){
   const rect=a.type==="rectangle",rx=rect?a.width/2:a.radiusX,ry=rect?a.height/2:a.radiusY;
   const cx=a.x+(rect?rx:0),cy=a.y+(rect?ry:0),r=(a.rotation||0)*Math.PI/180;
   const local=rect?[[-1,-1],[1,-1],[1,1],[-1,1]]:Array.from({length:48},(_,j)=>[Math.cos(j*Math.PI/24),Math.sin(j*Math.PI/24)]);
   points=local.map(([x,y])=>pt(cx+x*rx*Math.cos(r)-y*ry*Math.sin(r),cy+x*rx*Math.sin(r)+y*ry*Math.cos(r)));
  }
  if(points.length>=3&&points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))out.push({...opts,points});
 }
 return out.some(a=>a.mode===mode)?out:[];
}
// Sample the longest wet interval across each slice perpendicular to the current.
export function riverAxis(points,w,h,angle){
 const c=Math.cos(angle),s=Math.sin(angle);
 const shape=points.map(({x,y})=>[x*w*c+y*h*s,y*h*c-x*w*s]);
 const u=shape.map(p=>p[0]),start=Math.min(...u),end=Math.max(...u),axis=[];
 for(let j=0;j<90;j++){
  const x=start+(end-start)*(j+.5)/90,ys=[];
  for(let i=0;i<shape.length;i++){
   const a=shape[i],b=shape[(i+1)%shape.length];
   if((a[0]>x)===(b[0]>x))continue;
   ys.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));
  }
  ys.sort((a,b)=>a-b);
  let y=0,best=0;
  for(let i=1;i<ys.length;i+=2)if(ys[i]-ys[i-1]>best){best=ys[i]-ys[i-1];y=(ys[i]+ys[i-1])/2}
  if(best>0)axis.push([x*c-y*s,x*s+y*c,best]);
 }
 return axis;
}
