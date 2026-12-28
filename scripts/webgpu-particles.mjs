// WebGPU is isolated from Foundry's Pixi/WebGL renderer. Each effect group
// renders into a bounded canvas which Pixi samples as a texture.
import {radians} from "./motion.mjs";
const COMMON=`
struct Params { motion: vec4<f32>, view: vec4<f32>, }
struct Particle {
  seed: vec4<f32>, zone: vec4<f32>, style: vec4<f32>, tint: vec4<f32>,
}
@group(0) @binding(0) var<uniform> p: Params;
@group(0) @binding(1) var<storage, read> particles: array<Particle>;
`;
export const COMPUTE=COMMON+`
@group(0) @binding(2) var<storage, read_write> positions: array<vec4<f32>>;
@compute @workgroup_size(64)
fn updateParticles(@builtin(global_invocation_id) id: vec3<u32>) {
  let i=id.x;
  if (i>=u32(p.motion.w)) { return; }
  let a=particles[i];
  var q=a.seed.xy;
  let mode=p.motion.z;
  var angle=atan2(p.view.y,p.view.x);
  if (mode>0.5 && mode<2.5) {
    let signum=select(-1.0,1.0,mode<1.5);
    let t=signum*p.motion.x*a.seed.z*p.motion.y/max(1.0,min(a.zone.z,a.zone.w)*0.36);
    let c=cos(t); let s=sin(t);
    q=vec2<f32>(c*q.x-s*q.y,s*q.x+c*q.y);
    let tangent=vec2<f32>(-signum*q.y*a.zone.z,signum*q.x*a.zone.w);
    if (length(tangent)>0.00001) { angle=atan2(tangent.y,tangent.x); }
  } else if (mode<0.5) {
    q=fract(q+vec2<f32>(0.5)+p.view.xy*p.motion.x*a.seed.z*p.motion.y/a.zone.zw)-vec2<f32>(0.5);
  }
  var rot=0.0;
  if (a.seed.w>0.5) {
    rot=angle;
    if (a.seed.w<1.5) { rot=angle-1.57079632679; }
  }
  var xy=a.zone.xy+q*a.zone.zw;
  if(a.seed.w>2.5 && mode<2.5){xy+=vec2<f32>(-sin(rot),cos(rot))*a.style.x*0.13*sin(p.motion.x*p.motion.y*4.0+a.seed.x*31.0);}
  positions[i]=vec4<f32>(xy,cos(rot),sin(rot));
}`;
export const DRAW=COMMON+`
@group(0) @binding(2) var<storage, read> positions: array<vec4<f32>>;
struct Output {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) color: vec4<f32>,
  @location(2) @interpolate(flat) kind: f32,
}
@vertex
fn vertexMain(@builtin(vertex_index) v:u32,@builtin(instance_index) i:u32) -> Output {
  var corners=array<vec2<f32>,6>(
    vec2<f32>(-0.5,-0.5),vec2<f32>(0.5,-0.5),vec2<f32>(0.5,0.5),
    vec2<f32>(-0.5,-0.5),vec2<f32>(0.5,0.5),vec2<f32>(-0.5,0.5));
  let a=particles[i];let pos=positions[i];let corner=corners[v];
  let d=corner*a.style.xy;
  let xy=pos.xy+vec2<f32>(pos.z*d.x-pos.w*d.y,pos.w*d.x+pos.z*d.y);
  var o:Output;
  o.pos=vec4<f32>(xy.x/p.view.z*2.0-1.0,1.0-xy.y/p.view.w*2.0,0.0,1.0);
  o.uv=corner+vec2<f32>(0.5);o.color=vec4<f32>(a.tint.xyz,a.style.z);o.kind=a.style.w;
  return o;
}
@fragment
fn fragmentMain(i:Output) -> @location(0) vec4<f32> {
  let uv=i.uv;let q=uv*2.0-vec2<f32>(1.0);
  var alpha=0.0;
  if (i.kind<0.5) {
    let d=length(q);
    alpha=(1.0-smoothstep(0.0,0.98,d))*0.55;
  } else if (i.kind<1.5) {
    alpha=(1.0-smoothstep(0.025,0.08,abs(q.x)))*smoothstep(0.0,1.0,uv.y)*0.85;
  } else if (i.kind<2.5) {
    alpha=(1.0-smoothstep(0.42,0.96,length(q)));
  } else {
    let curve=0.18*sin(uv.x*3.14159265)-0.07;
    alpha=(1.0-smoothstep(0.02,0.12,abs(q.y-curve)))*sin(uv.x*3.14159265)*0.55;
  }
  let a=alpha*i.color.a;
  return vec4<f32>(i.color.rgb*a,a);
}`;

export function packParticles(records) {
  const data=new Float32Array(records.length*16);
  records.forEach(({p,s,velocity,textureIndex,tint,align},i)=>{
    const z=p.zone,k=i*16;
    data.set([(p.x-z.x)/z.w,(p.y-z.y)/z.h,velocity,Number(align)||0,
      z.x,z.y,z.w,z.h,s.width,s.height,s.alpha,textureIndex,
      (tint>>16&255)/255,(tint>>8&255)/255,(tint&255)/255,0],k);
  });
  return data;
}
export function webgpuAvailable() {
  return globalThis.isSecureContext===true && !!globalThis.navigator?.gpu;
}
export class WebGPUParticles {
  static async create(onLost) {
    if(!webgpuAvailable())throw Error("WebGPU benötigt einen sicheren Kontext und einen unterstützten Browser.");
    const adapter=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});
    if(!adapter)throw Error("Kein WebGPU-Adapter verfügbar.");
    if(adapter.info?.isFallbackAdapter||adapter.isFallbackAdapter)throw Error("Software-WebGPU-Adapter wird übersprungen.");
    const device=await adapter.requestDevice();
    const instance=new WebGPUParticles(device,adapter.info?.vendor||"GPU");
    device.lost.then(info=>{if(!instance.closed)onLost(info.message||"WebGPU-Gerät verloren");});
    device.addEventListener?.("uncapturederror",e=>{
      if(!instance.closed)onLost(e.error?.message||"WebGPU-Fehler");
    });
    try {
      const compute=device.createShaderModule({code:COMPUTE});
      const draw=device.createShaderModule({code:DRAW});
      const format=navigator.gpu.getPreferredCanvasFormat();instance.format=format;
      [instance.compute,instance.draw]=await Promise.all([
        device.createComputePipelineAsync({layout:"auto",compute:{module:compute,entryPoint:"updateParticles"}}),
        device.createRenderPipelineAsync({layout:"auto",vertex:{module:draw,entryPoint:"vertexMain"},
          fragment:{module:draw,entryPoint:"fragmentMain",targets:[{format,blend:{
            color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
            alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},
          primitive:{topology:"triangle-list"}})
      ]);
      if(instance.closed)throw Error("WebGPU wurde beendet.");
      return instance;
    } catch(err){instance.destroy();throw err;}
  }
  constructor(device,vendor){this.device=device;this.vendor=vendor;this.closed=false;}
  batch(records,rect,scale) {
    if(this.closed||!records.length)throw Error("WebGPU nicht bereit.");
    const device=this.device,usage=GPUBufferUsage,n=records.length;
    const max=Math.min(2048,device.limits.maxTextureDimension2D);
    const ratio=Math.min(1,max*scale/Math.max(rect.w,rect.h));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(rect.w*ratio));canvas.height=Math.max(1,Math.round(rect.h*ratio));
    const ctx=canvas.getContext("webgpu");
    if(!ctx)throw Error("WebGPU-Canvas nicht verfügbar.");
    let input,output,uniform;
    try {
      ctx.configure({device,format:this.format,alphaMode:"premultiplied"});
      input=device.createBuffer({size:n*64,usage:usage.STORAGE|usage.COPY_DST});
      output=device.createBuffer({size:n*16,usage:usage.STORAGE});
      uniform=device.createBuffer({size:32,usage:usage.UNIFORM|usage.COPY_DST});
      device.queue.writeBuffer(input,0,packParticles(records));
      const entries=[{binding:0,resource:{buffer:uniform}},{binding:1,resource:{buffer:input}},
        {binding:2,resource:{buffer:output}}];
      const computeGroup=device.createBindGroup({layout:this.compute.getBindGroupLayout(0),entries});
      const drawGroup=device.createBindGroup({layout:this.draw.getBindGroupLayout(0),entries});
      const params=new Float32Array(8);let closed=false,lastMotion=null,lastTime=null;
      return {canvas,update:(time,motion)=>{
        if(closed||this.closed)return false;
        const signature=motion.mode+"/"+motion.deg+"/"+motion.factor;
        const sampleTime=motion.mode==="still"||!motion.factor?0:time;
        if(signature===lastMotion&&sampleTime===lastTime)return false;
        lastMotion=signature;lastTime=sampleTime;
        const a=radians(motion.deg);
        params.set([time,motion.factor||0,({straight:0,cw:1,ccw:2,still:3})[motion.mode]??0,n,
          Math.cos(a),Math.sin(a),rect.w,rect.h]);
        device.queue.writeBuffer(uniform,0,params);
        const encoder=device.createCommandEncoder();
        const c=encoder.beginComputePass();c.setPipeline(this.compute);c.setBindGroup(0,computeGroup);
        c.dispatchWorkgroups(Math.ceil(n/64));c.end();
        const pass=encoder.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),
          clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});
        pass.setPipeline(this.draw);pass.setBindGroup(0,drawGroup);pass.draw(6,n);pass.end();
        device.queue.submit([encoder.finish()]);
        return true;
      },destroy:()=>{
        if(closed)return;closed=true;ctx.unconfigure();input.destroy();output.destroy();uniform.destroy();
      }};
    } catch(err) {
      ctx.unconfigure?.();input?.destroy();output?.destroy();uniform?.destroy();throw err;
    }
  }
  destroy(){if(this.closed)return;this.closed=true;this.device.destroy();}
}
