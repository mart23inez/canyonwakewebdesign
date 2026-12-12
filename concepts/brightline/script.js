// before/after: a real range input drives the split (keyboard and touch friendly)
[].forEach.call(document.querySelectorAll('.ba'), function(ba){
  var r=ba.querySelector('input');
  function set(v){ ba.style.setProperty('--pos', v+'%'); }
  r.addEventListener('input', function(){ set(r.value); });
  set(r.value);
});
// scroll reveal
(function(){
  var els=[].slice.call(document.querySelectorAll('.rv'));
  if(!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches){ els.forEach(function(e){e.classList.add('in')}); return; }
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }); },{rootMargin:'0px 0px -8% 0px'});
  els.forEach(function(e,i){ e.style.transitionDelay=(i%4)*70+'ms'; io.observe(e); });
})();

// videos play only while on screen
(function(){
  var vs=[].slice.call(document.querySelectorAll('video[data-inview]'));
  if(!vs.length||!('IntersectionObserver' in window)) return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.play().catch(function(){}); } else { e.target.pause(); } }); },{threshold:.3});
  vs.forEach(function(v){ io.observe(v); });
})();
// study form: never sends anything
(function(){
  var f=document.getElementById('quote'); if(!f) return;
  f.addEventListener('submit', function(e){ e.preventDefault(); var s=f.querySelector('.form-status');
    if(!f.checkValidity()){ f.reportValidity(); return; }
    s.textContent='Study page: this form is not connected, so nothing was sent.'; });
})();

// phone menu: opens and closes with the same motion, reversed
(function(){
  var b=document.querySelector('.burger'), m=document.getElementById('menu'), h=document.querySelector('.hdr'); if(!b||!m) return;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)'), timer;
  function open(){ clearTimeout(timer); m.classList.remove('closing');
    document.documentElement.style.setProperty('--hdr-h', h.getBoundingClientRect().bottom+'px');
    m.hidden=false; b.setAttribute('aria-expanded','true'); b.setAttribute('aria-label','Close menu'); document.body.classList.add('menu-open');
    var a=m.querySelector('a'); a&&a.focus({preventScroll:true}); }
  function close(then){ if(m.hidden) return; b.setAttribute('aria-expanded','false'); b.setAttribute('aria-label','Menu');
    var done=function(){ m.hidden=true; m.classList.remove('closing'); document.body.classList.remove('menu-open'); if(then) then(); };
    if(reduce.matches){ done(); return; } m.classList.add('closing'); timer=setTimeout(done,340); }
  b.addEventListener('click',function(){ m.hidden?open():close(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!m.hidden){ close(); b.focus(); } });
  m.addEventListener('click',function(e){
    var a=e.target.closest('a');
    if(!a){ close(); return; }                       // tap on empty space closes it
    var href=a.getAttribute('href');
    if(href&&href.indexOf('tel:')!==0&&href.indexOf('sms:')!==0){ e.preventDefault(); close(function(){ location.href=href; }); }
    else close();
  });
  matchMedia('(min-width:1081px)').addEventListener('change',function(e){ if(e.matches&&!m.hidden){ m.hidden=true; document.body.classList.remove('menu-open'); b.setAttribute('aria-expanded','false'); } });
})();
// photo picker: show thumbnails of chosen photos
(function(){
  var i=document.getElementById('f-photos'); if(!i) return;
  var box=document.querySelector('.thumbs'), btn=document.getElementById('ph-b');
  i.addEventListener('change',function(){
    box.innerHTML=''; var files=[].slice.call(i.files,0,6);
    files.forEach(function(f){ var im=document.createElement('img'); im.alt=f.name; im.src=URL.createObjectURL(f); box.appendChild(im); });
    if(files.length){ var p=document.createElement('p'); p.textContent=files.length+(files.length>1?' photos added':' photo added')+(i.files.length>6?' (first 6 kept)':''); box.appendChild(p); }
    btn.textContent=files.length?'Change photos':'Add photos';
  });
})();
