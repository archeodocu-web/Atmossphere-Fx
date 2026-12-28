export function foldPanel(button,body,open){
 button.setAttribute("aria-expanded",String(open));
 body.getAnimations?.().forEach(a=>a.cancel());
 if(!body.animate||globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches){body.hidden=!open;return}
 body.hidden=false;
 const frames=[{height:"0px",opacity:0,overflow:"hidden"},{height:body.scrollHeight+"px",opacity:1,overflow:"hidden"}];
 const animation=body.animate(open?frames:frames.reverse(),{duration:open?210:145,easing:"ease-out"});
 animation.onfinish=()=>{body.hidden=button.getAttribute("aria-expanded")!=="true"};
}
