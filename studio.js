'use strict';
const form=document.querySelector('#mockup-form');
document.querySelectorAll('[data-plan]').forEach(link=>link.addEventListener('click',()=>{form.elements.plan.value=link.dataset.plan;}));

const examples={
 barber:['ORTEGA STREET BARBERS','Good cuts.\nGood company.','Find your barber','Pick a barber, choose a service, then try the booking cart.','barber-work','barber'],
 apex:['LAKEGLASS MOBILE DETAILING','Skip the\ncar wash.','Build your detail','Choose a package and extras, then turn the estimate into a quote request.','apex-polish','detailing'],
 field:['FIELDSTONE OUTDOOR','A yard you’ll\nactually use.','Explore the garden','Read project journals or prepare a yard-visit brief.','fieldstone-path','landscaping'],
 venue:['JUNIPER HOUSE','Close enough\nto feel it.','Pick your seats','Try a 96-seat map, find a pair, and review a demo reservation.','juniper-stage','venue']
};
document.querySelectorAll('[data-bench]').forEach(button=>button.addEventListener('click',()=>{
 const key=button.dataset.bench, [name,title,action,feature,img,href]=examples[key];
 document.querySelectorAll('[data-bench]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 const display=document.querySelector('.bench-display');
 display.dataset.market=key;
 for(const [id,value] of Object.entries({'bench-brand':name,'bench-title':title,'bench-action':action,'bench-feature':feature})){
  document.getElementById(id).textContent=value;
 }
 document.querySelector('#bench-mobile').srcset='img/'+img+'-mobile.webp';
 document.querySelector('#bench-photo').src='img/'+img+'.webp';
 document.querySelector('#bench-action').href=href+'.html'+({barber:'#team',apex:'#estimate-panel',field:'#projects',venue:'#box-office'}[key]);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)display.animate([{opacity:.68,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});
}));
document.querySelectorAll('[data-studio-goal]').forEach(link=>link.addEventListener('click',()=>{
 const goal=document.querySelector('#mockup-form select[name=action]');
 goal.value=link.dataset.studioGoal;
}));
