import {radians} from "./motion.mjs";

// Static quad attributes are uploaded once. Motion is evaluated in the vertex
// shader using a single time uniform per batch.
export const VERTEX=`
precision highp float;
attribute vec2 aVertexPosition;
attribute vec3 aSeed;
attribute vec4 aZone;
attribute vec3 aStyle;
uniform mat3 projectionMatrix;
uniform mat3 translationMatrix;
uniform float uTime;
uniform float uFactor;
uniform float uMode;
uniform vec2 uDir;
uniform float uAlign;
varying mediump vec2 vUV;
varying mediump float vAlpha;
void main(){
  vec2 q=aSeed.xy;
  float angle=0.0;
  if(uMode>0.5 && uMode<2.5){
    float signum=uMode<1.5?1.0:-1.0;
    float a=signum*uTime*aSeed.z*uFactor/max(1.0,min(aZone.z,aZone.w)*0.36);
    float c=cos(a), s=sin(a);
    q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
    vec2 tangent=vec2(-signum*q.y*aZone.z,signum*q.x*aZone.w);
    if(length(tangent)>0.00001) angle=atan(tangent.y,tangent.x);
  } else {
    if(uMode<0.5) q=fract(q+0.5+uDir*uTime*aSeed.z*uFactor/aZone.zw)-0.5;
    angle=atan(uDir.y,uDir.x);
  }
  float rot=uAlign<0.5?0.0:(uAlign<1.5?angle-1.57079632679:angle);
  float c=cos(rot), s=sin(rot);
  vec2 offset=aVertexPosition*aStyle.xy;
  offset=vec2(c*offset.x-s*offset.y,s*offset.x+c*offset.y);
  vec2 pos=aZone.xy+q*aZone.zw+offset;
  if(uAlign>2.5 && uMode<2.5)pos+=vec2(-s,c)*aStyle.x*0.13*sin(uTime*uFactor*4.0+aSeed.x*31.0);
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(pos,1.0)).xy,0.0,1.0);
  vUV=aVertexPosition+0.5;
  vAlpha=aStyle.z;
}`;
export const FRAGMENT=`
precision mediump float;
uniform sampler2D uSampler;
uniform vec3 uTint;
uniform float uWorldAlpha;
varying mediump vec2 vUV;
varying mediump float vAlpha;
void main(){
  vec4 col=texture2D(uSampler,vUV);
  gl_FragColor=vec4(col.rgb*uTint,col.a)*(vAlpha*uWorldAlpha);
}`;
const supported=new WeakMap();
export function supportsParticles(gl) {
  if(!gl||gl.isContextLost?.())return false;
  if(supported.has(gl))return supported.get(gl);
  let vs,fs,program,ok=false;
  try {
    if(gl.getParameter(gl.MAX_VERTEX_ATTRIBS)<4)return false;
    const compile=(type,source)=>{
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);throw Error("Shader");}
      return shader;
    };
    vs=compile(gl.VERTEX_SHADER,VERTEX);fs=compile(gl.FRAGMENT_SHADER,FRAGMENT);
    program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    ok=!!gl.getProgramParameter(program,gl.LINK_STATUS);
  } catch(_) {ok=false;}
  finally {if(program)gl.deleteProgram(program);if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
  supported.set(gl,ok);return ok;
}
export function movementUniforms(m) {
  const a=radians(m.deg);
  return {mode:({straight:0,cw:1,ccw:2,still:3})[m.mode]??0,
    dir:[Math.cos(a),Math.sin(a)],factor:m.factor||0};
}
export function particleGeometry(records) {
  const n=records.length;
  const corner=new Float32Array(n*8),seed=new Float32Array(n*12),zone=new Float32Array(n*16),style=new Float32Array(n*12);
  const index=new Uint16Array(n*6);
  for(let i=0;i<n;i++){
    const {p,s,velocity}=records[i],z=p.zone;
    const u=(p.x-z.x)/z.w,v=(p.y-z.y)/z.h;
    for(let j=0;j<4;j++){
      const k=i*4+j;
      corner.set([j===1||j===2?.5:-.5,j>=2?.5:-.5],k*2);
      seed.set([u,v,velocity],k*3);
      zone.set([z.x,z.y,z.w,z.h],k*4);
      style.set([s.width,s.height,s.alpha],k*3);
    }
    const b=i*4;index.set([b,b+1,b+2,b,b+2,b+3],i*6);
  }
  return {corner,seed,zone,style,index};
}
export function createParticleMesh(records,texture,tint,rect,align) {
  if(records.length>16383)throw Error("Zu viele Partikel für einen Batch");
  const a=particleGeometry(records);
  const geometry=new PIXI.Geometry()
    .addAttribute("aVertexPosition",a.corner,2)
    .addAttribute("aSeed",a.seed,3)
    .addAttribute("aZone",a.zone,4)
    .addAttribute("aStyle",a.style,3).addIndex(a.index);
  const shader=PIXI.Shader.from(VERTEX,FRAGMENT,{
    uSampler:texture,uTint:new Float32Array([(tint>>16&255)/255,(tint>>8&255)/255,(tint&255)/255]),
    uTime:0,uFactor:1,uMode:0,uDir:new Float32Array([0,1]),uAlign:Number(align)||0,uWorldAlpha:1
  });
  // Pixi's normal mesh bounds use the vertex positions. The shader expands
  // these vertices to scene space, so supply conservative bounds for masks.
  class ParticleMesh extends PIXI.Mesh {
    calculateBounds(){this._bounds.addFrame(this.transform,0,0,rect.w,rect.h);}
    _render(renderer){this.shader.uniforms.uWorldAlpha=this.worldAlpha;super._render(renderer);}
  }
  const mesh=new ParticleMesh(geometry,shader);
  mesh.position.set(rect.x,rect.y);mesh.eventMode="none";
  return mesh;
}
export function disposeParticleMesh(mesh) {
  const shader=mesh.shader;
  mesh.destroy({children:true,texture:false,baseTexture:false});
  shader.destroy();
}
