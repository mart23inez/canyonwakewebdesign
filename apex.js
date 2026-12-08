'use strict';
const estimate=document.querySelector('#estimate');
const modal=document.querySelector('#apex-panel'), content=document.querySelector('#apex-content');
const selected=group=>document.querySelector('[name="'+group+'"]:checked');
const money=n=>'$'+n;
const signed=n=>(n<0?'−':'+')+money(Math.abs(n));
const services={
 65:{min:45,max:60,scope:'Hand wash, wheels, glass and a quick cabin vacuum.',why:'A good fit for a regularly cleaned car with light dirt.'},
 145:{min:90,max:150,scope:'Deep cabin vacuum, interior wipe-down, glass and light spot treatment.',why:'Focuses time on seats, mats and cabin surfaces.'},
 215:{min:150,max:240,scope:'Interior reset plus hand wash, door jambs and a spray sealant finish.',why:'Covers the cabin and exterior in one visit.'}
};
const extras={glass:['Windshield water repellent',15,10],cargo:['Clean out the cargo area',20,15],fabric:['Fabric spot extraction',30,25]};
let details,lastCalc=null;
function setPlan(v){const choice=document.querySelector('[name=package][value="'+v+'"]');if(choice){choice.checked=true;update();}}
function show(kind,title,body){
 modal.dataset.view=kind.includes('PACKAGE')?'package':'estimate';
 document.querySelector('#apex-label').textContent=kind;
 content.innerHTML='<h2 tabindex="-1" id="apex-title">'+title+'</h2>'+body;
 if(!modal.open)modal.showModal();
 document.querySelector('#apex-title').focus();
}
function update(){
 const vehicle=selected('vehicle'),plan=selected('package'),goal=selected('detail-goal'), old=estimate.value;
 const fabric=document.querySelector('[name=detail-extra][value=fabric]');
 fabric.disabled=(+plan.value===65);if(fabric.disabled)fabric.checked=false;
 const options=[...document.querySelectorAll('[name=detail-extra]:checked')].map(x=>extras[x.value]);
 const service=services[plan.value], adjustment=+vehicle.value;
 const total=+plan.value+adjustment+options.reduce((sum,x)=>sum+x[1],0), extraTime=options.reduce((sum,x)=>sum+x[2],0);
 const duration=(service.min+extraTime)+'–'+(service.max+extraTime)+' min';
 const special=document.querySelector('#condition-flag').checked;
 const rows=[[plan.dataset.label,money(plan.value)],['Vehicle size adjustment','+'+money(adjustment)],...options.map(x=>[x[0],'+'+money(x[1])])];
 const rec=document.querySelector('[name=package][value="'+goal.value+'"]');
 if(lastCalc){
  const deltas=[];
  if(lastCalc.plan!==plan.value)deltas.push('package '+signed(+plan.value-+lastCalc.plan));
  if(lastCalc.adjustment!==adjustment)deltas.push('vehicle size '+signed(adjustment-lastCalc.adjustment));
  const extraTotal=options.reduce((sum,x)=>sum+x[1],0);
  if(lastCalc.extraTotal!==extraTotal)deltas.push('extras '+signed(extraTotal-lastCalc.extraTotal));
  if(deltas.length)document.querySelector('#estimate-change').textContent='Price changed: '+deltas.join(' · ')+'.';
  else if(lastCalc.special!==special)document.querySelector('#estimate-change').textContent=special?'Condition flagged for review. No charge added.':'Condition flag removed. The price did not change.';
 }
 lastCalc={plan:plan.value,adjustment,special,extraTotal:options.reduce((sum,x)=>sum+x[1],0)};
 document.querySelector('#mobile-quote-price').textContent=money(total);
 document.querySelector('#mobile-quote-reason').textContent=plan.dataset.label+' · '+(special?'Condition review not priced':duration);
 details={vehicle:vehicle.dataset.label,duration,total,special,rows,scope:service.scope};
 document.querySelector('#recommendation').textContent='Suggested: '+rec.dataset.label+'. '+services[goal.value].why;
 document.querySelector('#use-recommendation').hidden=goal.value===plan.value;
 estimate.value=money(total);
 if(old!==estimate.value&&!matchMedia('(prefers-reduced-motion: reduce)').matches)estimate.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
 document.querySelector('#dash-vehicle').textContent=vehicle.dataset.label;
 document.querySelector('#dash-package').textContent=plan.dataset.label;
 document.querySelector('#base-price').textContent=money(plan.value);
 document.querySelector('#size-price').textContent='+'+money(adjustment);
 document.querySelector('#extras-tally').innerHTML=options.length?'<dl>'+options.map(x=>'<div><dt>'+x[0]+'</dt><dd>+'+money(x[1])+'</dd></div>').join('')+'</dl>':'';
 document.querySelector('#detail-included').textContent=service.scope;
 document.querySelector('#detail-duration').textContent='Allow approximately '+duration+'.';
 document.querySelector('#detail-condition').textContent=special?'Needs review: extra treatment isn’t included in this total.':'Final quote depends on vehicle condition and access.';
 document.querySelector('#snapshot-package').textContent=plan.dataset.label;
 document.querySelector('#snapshot-meta').textContent=vehicle.dataset.label+' · '+duration;
 document.querySelector('#snapshot-total').textContent='From '+money(total);
 const snap=document.querySelector('#snapshot-more');
 snap.hidden=!options.length&&!special;
 if(snap.hidden)snap.open=false;
 document.querySelector('#snapshot-label').textContent=[options.length?options.length+' '+(options.length===1?'extra':'extras'):'',special?'Condition review':''].filter(Boolean).join(' · ');
 document.querySelector('#snapshot-notes').textContent=[...options.map(x=>x[0]+' (+'+money(x[1])+')'),...(special?['Condition needs a separate quote.']:[])].join(' · ');
}
document.querySelector('.estimate-choices').addEventListener('change',update);
document.querySelector('#use-recommendation').addEventListener('click',()=>{
 setPlan(selected('detail-goal').value);selected('package').focus({preventScroll:true});
});
document.querySelector('.apex-inquiry form').addEventListener('submit',e=>{
 e.currentTarget.demoReviewRows=[
 ['Vehicle class',details.vehicle],...details.rows,
 ['Starting estimate',money(details.total)],['Estimated service time',details.duration],
 ...(details.special?[['Condition','Heavy pet hair, odor or set-in stains need a separate quote.']]:[])
 ];
},{capture:true});
document.querySelector('#review').addEventListener('click',()=>{
 const receipt=details.rows.map(([label,price])=>'<div><dt>'+label+'</dt><dd>'+price+'</dd></div>').join('');
 show('LAKEGLASS / ESTIMATE','Your service work order','<p>Starting estimate for <strong>'+details.vehicle+'</strong> · '+details.duration+'</p><p>'+details.scope+'</p><dl class="apex-receipt">'+receipt+'<div><dt>Estimated starting total</dt><dd>'+money(details.total)+'</dd></div></dl><p class="meter-note">'+(details.special?'Condition needs review; extra treatment is not priced here. ':'')+'Demo only. No request or payment was sent.</p><div class="estimate-actions"><button type="button" data-edit>Edit service plan</button> <a href="#inquiry" data-inquire>Use this plan in my quote</a></div>');
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-package],[data-package-detail],[data-use-package],[data-edit],[data-inquire]');if(!el)return;
 if(el.dataset.package)setPlan(el.dataset.package);
 if(el.dataset.packageDetail){
   const id=el.dataset.packageDetail, card=document.querySelector('[data-card="'+id+'"]'), text=card.querySelector('.package-content').cloneNode(true);
   const title=text.querySelector('h3').textContent;text.querySelector('h3').remove();text.querySelector('.package-actions').remove();
   show('LAKEGLASS / PACKAGE GUIDE',title,'<div class="apex-spec-sheet"><div class="detail-image">'+card.querySelector('.package-media img').outerHTML+'</div><div>'+text.innerHTML+'<button type="button" data-use-package="'+id+'">Use this package in my estimate</button></div></div>');
 }
 if(el.dataset.usePackage){setPlan(el.dataset.usePackage);modal.close();document.querySelector('#estimate-panel').scrollIntoView({block:'start'});selected('package').focus({preventScroll:true});}
 if('inquire' in el.dataset){
  e.preventDefault();
  if(modal.open)modal.close();
  const firstField=document.querySelector('#inquiry input');
  firstField.focus({preventScroll:true});
  firstField.scrollIntoView({block:'center'});
 }
 if('edit' in el.dataset){modal.close();selected('package').focus();}
});
update();

const rail=document.querySelector('#mobile-quote');
const estimateSection=document.querySelector('#estimate-panel');
const summaryPane=document.querySelector('#quote-price');
const narrow=matchMedia('(max-width: 900px)');
let scheduled=false;
function renderRail(){
 scheduled=false;
 const e=estimateSection.getBoundingClientRect(), p=summaryPane.getBoundingClientRect();
 rail.hidden=!(narrow.matches && e.top<=innerHeight*.55 && e.bottom>innerHeight*.48 && p.top>innerHeight*.70 && !modal.open);
}
function queueRail(){if(!scheduled){scheduled=true;requestAnimationFrame(renderRail);}}
for(const type of ['scroll','resize'])window.addEventListener(type,queueRail,{passive:true});
narrow.addEventListener('change',queueRail);
rail.querySelector('a').addEventListener('click',()=>{summaryPane.focus({preventScroll:true});});
queueRail();
