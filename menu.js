'use strict';
for(const nav of document.querySelectorAll('.site-menu')){
 const groups=[...nav.querySelectorAll('.menu-group')];
 const hover=matchMedia('(hover:hover) and (pointer:fine)');
 let pinned=null, lastInput='keyboard';
 const timers=new Map();
 function clear(g){clearTimeout(timers.get(g));timers.delete(g);}
 function close(g){clear(g);g.open=false;if(pinned===g)pinned=null;}
 function open(g){for(const other of groups)if(other!==g)close(other);clear(g);g.open=true;}
 function closeAll(){groups.forEach(close);}
 document.addEventListener('pointerdown',e=>{lastInput='pointer';if(!nav.contains(e.target))closeAll();});
 document.addEventListener('keydown',()=>{lastInput='keyboard';},true);
 for(const group of groups){
  const summary=group.querySelector('summary');
  group.addEventListener('pointerenter',e=>{
   if(!hover.matches||e.pointerType==='touch'||(pinned&&pinned!==group))return;
   if(nav.contains(document.activeElement)&&!group.contains(document.activeElement)&&lastInput==='keyboard')return;
   open(group);
  });
  group.addEventListener('pointerleave',()=>{
   if(!hover.matches||group===pinned||group.querySelector('.site-submenu').contains(document.activeElement))return;
   timers.set(group,setTimeout(()=>close(group),150));
  });
  summary.addEventListener('click',e=>{
   e.preventDefault();
   if(group.open&&(pinned===group||lastInput==='keyboard'))close(group);
   else{open(group);pinned=group;}
  });
  summary.addEventListener('keydown',e=>{
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();open(group);pinned=group;
    const links=group.querySelectorAll('a');links[e.key==='ArrowDown'?0:links.length-1].focus();
   }
  });
  group.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&group.open){
    e.preventDefault();close(group);summary.focus();
   }
  });
  group.addEventListener('focusin',()=>clear(group));
  group.addEventListener('focusout',e=>{if(!group.contains(e.relatedTarget)&&!(hover.matches&&group.matches(':hover')&&lastInput==='pointer'))close(group);});
  group.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
   close(group);
   const href=a.getAttribute('href');
   if(href.startsWith('#')){
    const target=document.getElementById(href.slice(1));
    if(target){if(!target.hasAttribute('tabindex'))target.tabIndex=-1;target.focus({preventScroll:true});}
   }
  }));
 }
}
