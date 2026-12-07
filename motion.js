'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const root=document.documentElement;
const hero=document.querySelector('.studio-hero,.ortega-site .hero-band,.apex-site .lead,.fieldstone-site .field-hero');
if(hero){
 const effect=document.createElement('div');
 effect.className='ambient-effect';effect.setAttribute('aria-hidden','true');
 hero.prepend(effect);
 if(document.body.matches('.studio-site')){
  effect.innerHTML='<svg viewBox="0 0 1000 320" preserveAspectRatio="xMidYMid slice" focusable="false"><path class="wake-contour" pathLength="1000" d="M-100 300C130 284 190 219 322 226S554 283 707 125S903 29 1100 12"/><path class="wake-contour echo" pathLength="1000" d="M-100 319C132 314 210 289 326 266S567 297 728 149S919 59 1100 35"/></svg>';
 }
 const progress=document.createElement('div');progress.className='reading-bar';progress.setAttribute('aria-hidden','true');document.body.prepend(progress);
 let raf=0;
 function draw(){
  raf=0;
  const max=root.scrollHeight-root.clientHeight;
  const ratio=max>0?Math.max(0,Math.min(1,scrollY/max)):0;
  progress.style.transform='scaleX('+ratio+')';
 }
 function request(){if(!raf&&!reduced.matches)raf=requestAnimationFrame(draw);}
 function sync(){
  root.dataset.ambient=reduced.matches?'off':'on';
  request();
 }
 reduced.addEventListener('change',sync);
 window.addEventListener('scroll',request,{passive:true});window.addEventListener('resize',request,{passive:true});sync();
}
if('IntersectionObserver' in window){
 const selectors=[
  '.project','.plan','.section-head','.process-route','.question-group',
  '.barber-grid article','.shop figure','.heading','.counter-intro',
  '.package-card','.run-stages li','.run-layout figure','.compare > h2','.pit-header',
  '.idea-grid article','.design-steps article','.scope-grid article','.field-observation','.garden-letter > header'
 ];
 const watched=[...document.querySelectorAll(selectors.join(','))];
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   observer.unobserve(e.target);
   if(!reduced.matches)e.target.classList.add('motion-arrived');
  }
 },{threshold:.16});
 watched.forEach(el=>observer.observe(el));
}
