// Local vector symbols for effects without a matching system status.
const marks={
 radiation:'<circle cx="12" cy="12" r="2"/><path fill="currentColor" d="M3 11a9 9 0 0 1 4-7l3 5-1 2zm12 0-1-2 3-5a9 9 0 0 1 4 7zm-4 5h2l3 5H8z"/>',
 invisible:'<path d="M3 3l18 18M9 6q7-2 13 6l-3 3M5 8l-3 4q6 8 14 6M10 10a3 3 0 0 0 4 4"/>',
 fire:'<path d="M11 2q2 6-4 10l-1-4Q0 21 12 22q13-1 6-16l-2 5Q15 5 11 2ZM12 14q-6 7 0 8 5-1 0-8Z"/>',
 frost:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M17 19l-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1"/>',
 shock:'<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-13h-7z"/>',
 shield:'<path d="M12 2 3 6q0 12 9 16 9-4 9-16zM12 6v11M7 10h10"/>',
 poison:'<path d="M8 3h8M10 3v6L4 18q-1 3 2 3h12q3 0 2-3l-6-9V3M7 14q3-2 5 0t5 0"/><circle cx="11" cy="17" r="1"/>',
 bleed:'<path d="M12 2Q5 12 5 15a7 7 0 0 0 14 0q0-3-7-13ZM8 15q0 3 3 4"/>',
 stone:'<path d="M3 9 8 3h8l5 8-3 10H6L3 9l8 3 10-1M8 3l3 9-1 9"/>',
 curse:'<path d="M12 3 2 10l4 10h12l4-10zM5 10h14L8 18l4-12 4 12z"/>',
 bless:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M12 10l2 4 5 1-5 2-2 5-2-5-5-2 5-1z"/>',
 heal:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
 faint:'<path d="M3 16q4 5 8 0M14 16q4 5 7 0M7 4h6l-6 7h6M16 3h4l-4 5h4"/>',
 spirit:'<path d="M4 21V10a8 8 0 1 1 16 0v11l-4-3-4 3-4-3zM9 10v2m6-2v2"/>',
 rage:'<path d="M4 11 2 3l6 4h8l6-4-2 8-3 9H7zM7 11l3 2m4 0 3-2M9 17h6"/>',
 toxin:'<circle cx="12" cy="12" r="3"/><path d="M8 2a5 5 0 1 0 8 0M3 11a5 5 0 1 1 7 8M21 11a5 5 0 1 0-7 8"/>',
 warp:'<ellipse cx="15" cy="12" rx="5" ry="10"/><path d="M2 12h14l-4-4m4 4-4 4M3 6h4m-4 12h4"/>',
 dead:'<path d="M8 21v-4a8 8 0 1 1 8 0v4zM11 21v-3m2 3v-3"/><circle cx="9" cy="11" r="1.5"/><circle cx="15" cy="11" r="1.5"/>'
};
export function badge(parent,k,src,color){
 const node=document.createElement("span");
 node.className="afx-emblem";node.style.color=color;
 node.setAttribute("aria-hidden","true");parent.prepend(node);
 const vector=()=>node.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+marks[k]+'</svg>';
 if(!src)return vector();
 const img=document.createElement("img");img.alt="";img.onerror=vector;node.append(img);img.src=src;
}
