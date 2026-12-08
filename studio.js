'use strict';
const form=document.querySelector('#mockup-form');
document.querySelectorAll('[data-plan]').forEach(link=>link.addEventListener('click',()=>{form.elements.plan.value=link.dataset.plan;}));

const switcher=document.querySelector('.bench-tabs');
const previews=[...switcher.querySelectorAll('[data-bench]')];
const photo=document.querySelector('#bench-photo');
const business=document.querySelector('#bench-brand');
const action=document.querySelector('#bench-action');
const twoColumns=matchMedia('(max-width: 640px)');

function showPreview(button){
 if(button.getAttribute('aria-pressed')==='true')return;
 for(const preview of previews)preview.setAttribute('aria-pressed',String(preview===button));
 photo.removeAttribute('fetchpriority');
 photo.src='img/demo-preview-'+button.dataset.bench+'.webp';
 photo.alt=button.dataset.business+' website homepage';
 business.textContent=button.dataset.business;
 action.textContent=button.dataset.action;
 action.href=button.dataset.link;
}

switcher.addEventListener('click',event=>{
 const button=event.target.closest('[data-bench]');
 if(button)showPreview(button);
});

switcher.addEventListener('keydown',event=>{
 const current=previews.indexOf(event.target);
 if(current===-1||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 const last=previews.length-1;
 const vertical=twoColumns.matches?2:0;
 const positions={
  ArrowLeft:current-1,ArrowRight:current+1,
  ArrowUp:vertical?current-vertical:null,ArrowDown:vertical?current+vertical:null,
  Home:0,End:last
 };
 const next=positions[event.key];
 if(next==null)return;
 event.preventDefault();
 const button=previews[(next+previews.length)%previews.length];
 button.focus();
 showPreview(button);
});

switcher.hidden=false;
document.querySelectorAll('[data-studio-goal]').forEach(link=>link.addEventListener('click',()=>{
 const goal=document.querySelector('#mockup-form select[name=action]');
 goal.value=link.dataset.studioGoal;
}));
