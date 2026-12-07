'use strict';
for(const form of document.querySelectorAll('[data-demo-inquiry]')){
 const button=form.querySelector('[type=submit]');
 const dialog=document.createElement('dialog');
 dialog.className='inquiry-review';
 dialog.setAttribute('aria-labelledby','inquiry-review-title');
 dialog.innerHTML='<div class="review-body"><p class="review-kicker">DEMO / REVIEW</p><h2 id="inquiry-review-title" tabindex="-1"></h2><p>Nothing was sent. This is what the inquiry would contain.</p><dl></dl><form method="dialog"><button type="submit">Back to the form</button></form></div>';
 document.body.append(dialog);
 const heading=dialog.querySelector('h2');
 heading.textContent=form.dataset.title;
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const summary=dialog.querySelector('dl');
  summary.replaceChildren();
  for(const [label,value] of form.demoReviewRows||[]){
   const dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=label;dd.textContent=value;summary.append(dt,dd);
  }
  for(const control of form.querySelectorAll('input, textarea, select')){
   if((['radio','checkbox'].includes(control.type)&&!control.checked)||!control.value.trim())continue;
   const dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=control.type==='radio'?control.closest('fieldset').querySelector('legend').textContent:control.parentElement.firstChild.textContent.trim();
   dd.textContent=control.type==='radio'?(control.name==='package-choice'?control.value:control.nextElementSibling.firstChild.textContent.trim()):control.value.trim();summary.append(dt,dd);
  }
  dialog.showModal();heading.focus();
 });
 button.disabled=false;
}
