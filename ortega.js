const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const cuts = [
 {key:'fade', group:'Fades', name:'Textured fade', img:'cut-fade', alt:'Textured fade in side profile', copy:'Keep movement on top and blend the sides close.', ask:'Ask for a mid fade that blends into a textured top. Bring a side photo so you can agree on where the blend starts.', service:'fade'},
 {key:'short', group:'Short cuts', name:'Clean, short finish', img:'cut-classic', alt:'Short textured haircut worn by a person in a white T-shirt', copy:'A tidy outline with just enough length to style.', ask:'Ask for a clean neckline and enough length on top to style without much product.', service:'classic'},
 {key:'short', group:'Short cuts', name:'All-over buzz', img:'cut-buzz', alt:'Close-cropped blond buzz cut', copy:'A close, even shape with almost no morning styling.', ask:'Ask to start a guard longer than you think you want; you can always go shorter. Check the neckline before you leave.', service:'buzz'},
 {key:'scissor', group:'Scissor cuts', name:'Natural curls', img:'cut-curls', alt:'Curly hair with length and volume left on top', copy:'Keep the curl pattern and take weight out where it builds up.', ask:'Ask for shape and controlled bulk rather than taking the same amount off everywhere. Discuss shrinkage before choosing a length.', service:'scissor'}
];
const menu = {
 classic:['Classic cut','A length consultation, scissor or clipper shaping, neckline cleanup and a quick styled finish.'],
 fade:['Skin fade','Choose a low, mid or high blend from skin into longer hair. Includes top shaping and edge work around the ears.'],
 beard:['Beard trim','Take down bulk, trim the mustache and define the cheek and neck lines. Finished with a little beard oil.'],
 kids:['Kids’ cut','For ages 12 and under. Agree on length with a caregiver, take breaks as needed and finish with simple styling.'],
 buzz:['Buzz cut','Choose a guard length, clip the hair evenly and clean up around the ears and neckline.'],
 taper:['Taper fade','Blend the sideburns and neckline close while keeping more length through the sides. Includes top shaping and neckline cleanup.'],
 scissor:['Scissor cut','Discuss length, growth pattern and styling. Shape with scissors to preserve movement or curls, then check how it falls.']
};
const barbers = {
 mateo:{name:'Mateo Ruiz', initials:'MR', tag:'Fades & beard shaping', bio:'Mateo keeps transitions tight and explains where a fade will sit before reaching for the clippers. A good match if you want a defined silhouette or a haircut that flows into the beard.', hours:'Tuesday–Saturday', services:[['fade',40,45],['classic',34,35],['beard',18,20],['buzz',26,25]], times:['10:30 AM','1:00 PM','3:30 PM','5:00 PM'], posts:[0,2]},
 jordan:{name:'Jordan Ellis', initials:'JE', tag:'Scissor cuts & kids’ cuts', bio:'Jordan works with cowlicks, curls and longer shapes. For a first haircut, Jordan talks through the tools first and leaves time for breaks.', hours:'Wednesday–Sunday', services:[['scissor',38,45],['classic',30,35],['kids',24,30]], times:['11:00 AM','2:00 PM','4:30 PM','5:15 PM'], posts:[1,3]},
 alex:{name:'Alex Rivera', initials:'AR', tag:'Classic cuts & taper fades', bio:'Alex specializes in softer tapers and easy-to-style classic cuts. Ask Alex to keep weight where your hair sticks up, and to show you how the neckline will grow out.', hours:'Thursday–Sunday', services:[['taper',36,40],['classic',32,35],['buzz',24,25]], times:['9:30 AM','12:30 PM','4:00 PM','5:10 PM'], posts:[1,2]}
};
let group='all', index=0, shown=cuts;
const panel=$('#ortega-dialog'), content=$('#panel-content'), label=$('#panel-label');
const title = t => '<h2 id="panel-title">'+t+'</h2>';
function open(kind,html,focus=true){
 panel.dataset.stage=kind.includes('BOOKING')?'booking':kind.includes('STYLE')?'style':'profile'; label.textContent=kind; content.innerHTML=html; panel.scrollTop=0;
 if(!panel.open)panel.showModal();
 if(focus){const h=$('#panel-title');h.tabIndex=-1;h.focus();}
}
panel.addEventListener('close',()=>{content.innerHTML='';});
function turn(d,animate=true){
 index=(index+d+shown.length)%shown.length;
 const cut=shown[index], img=$('#cut-image');
 if(cut.img==='cut-fade'){img.setAttribute('width','1000');img.setAttribute('height','667');}else{img.removeAttribute('width');img.removeAttribute('height');}
 img.src='img/'+cut.img+'.webp'; img.alt=cut.alt;
 if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.62,transform:'translateX('+((d||1)*12)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:330,easing:'ease-out'});
 $('#cut-category').textContent=cut.group; $('#cut-name').textContent=cut.name; $('#cut-note').textContent=cut.copy;
 $('#cut-page').textContent=(index+1)+' of '+shown.length;
 $('#cut-prev').disabled=$('#cut-next').disabled=shown.length<2;
}
$$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{
 group=b.dataset.filter; shown=group==='all'?cuts:cuts.filter(c=>c.key===group); index=0;
 $$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b))); turn(0,false);
for(const card of $$('[data-opening-for]'))card.innerHTML=openingCard(card.dataset.openingFor);
}));
$('#cut-prev').addEventListener('click',()=>turn(-1));
$('#cut-next').addEventListener('click',()=>turn(1));
const frame=$('#cut-frame');
frame.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1);}});
let swipe;
frame.addEventListener('pointerdown',e=>{swipe=e.pointerType==='touch'||e.pointerType==='pen'?[e.clientX,e.clientY]:null;});
frame.addEventListener('pointercancel',()=>swipe=null);
frame.addEventListener('pointerup',e=>{if(!swipe)return;const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;if(Math.abs(dx)>45&&Math.abs(dx)>1.3*Math.abs(dy))turn(dx<0?1:-1);});
$('#cut-open').addEventListener('click',()=>{
 const c=shown[index];open('STYLE CARD / '+c.group,title(c.name)+'<img class="panel-image" src="img/'+c.img+'.webp"'+(c.img==='cut-fade'?' width="1000" height="667"':'')+' alt="'+c.alt+'"><p>'+c.copy+'</p><p><b>What to ask for:</b> '+c.ask+'</p><button class="btn" type="button" data-style="'+c.service+'">Find a barber for this style</button>');
});
const first = key => barbers[key].name.split(' ')[0];
const barberMark=key=>'<span class="barber-monogram monogram-'+key+'" aria-hidden="true">'+barbers[key].initials+'</span>';
function profile(key, social){
 const b=barbers[key];
 const pic=barberMark(key);
 let inside='';
 if(social){
   inside='<p>This is a sample '+social+' feed, not a live account. The images illustrate styles, not this barber’s client work.</p><div class="mini-feed">'+b.posts.map(i=>'<figure><img src="img/'+cuts[i].img+'.webp"'+(cuts[i].img==='cut-fade'?' width="1000" height="667"':'')+' alt="'+cuts[i].alt+'"><figcaption>'+cuts[i].name+'</figcaption></figure>').join('')+'</div><button class="quiet-button" type="button" data-profile="'+key+'">Back to '+first(key)+'’s profile</button>';
 }else{
   inside='<div class="profile-panel">'+pic+'<div><p><b>'+b.tag+'</b></p><p>'+b.bio+'</p><p><b>Usual days:</b> '+b.hours+'</p></div></div><div class="socials"><button type="button" data-social="Instagram" data-who="'+key+'">Instagram preview</button><button type="button" data-social="TikTok" data-who="'+key+'">TikTok preview</button></div><button class="btn" type="button" data-book="'+key+'">See '+first(key)+'’s services</button>';
 }
 open(social?'SAMPLE SOCIAL FEED':'BARBER PROFILE',title(social?first(key)+' on '+social:b.name)+inside);
}
let preferred='';
const track = current => '<ol class="booking-track" aria-label="Booking progress">'+['Barber','Service','Date & time','Cart'].map((step,i)=>'<li '+(i===current?'aria-current="step"':'')+'><span>'+(i+1)+'</span>'+step+'</li>').join('')+'</ol>';
function chooseBarber(){
 const choices=Object.keys(barbers);
 open('ORTEGA STREET / BOOKING DEMO',track(0)+title('Choose your barber')+'<p>Pick a chair to see that barber’s cuts, prices and openings.</p><div class="chair-options">'+choices.map(k=>{const b=barbers[k];const fits=!preferred||b.services.some(x=>x[0]===preferred);return '<button type="button" data-menu="'+k+'">'+barberMark(k)+'<span class="chair-info"><strong>'+b.name+'</strong><small>'+b.tag+'</small><small>'+b.hours+'</small>'+(preferred?'<small>'+(fits?'Offers '+menu[preferred][0]:'See other services')+'</small>':'')+'<span class="chair-action">View menu</span></span></button>';}).join('')+'</div><p class="fine">Fictional profiles.</p>');
}
function serviceList(key){
 const b=barbers[key];
 const rows=b.services.map(([id,price,min])=>'<article'+(id===preferred?' class="recommended"':'')+'><div class="service-meta"><h3>'+menu[id][0]+'</h3><strong>$'+price+'</strong></div><span class="duration">'+min+' min</span><p>'+menu[id][1]+'</p><button type="button" class="btn" data-time="'+id+'" data-who="'+key+'">Choose '+menu[id][0].toLowerCase()+'</button></article>').join('');
 open('ORTEGA STREET / BOOKING DEMO',track(1)+title(first(key)+'’s services')+'<div class="service-barber">'+barberMark(key)+'<div><strong>'+b.name+'</strong><br><small>'+b.tag+' · '+b.hours+'</small></div><button class="quiet-button" type="button" data-switch>Change barber</button></div><div class="panel-services">'+rows+'</div>');
}
const localISO=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const parseISO=s=>new Date(s+'T12:00:00');
const dayName=s=>new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric'}).format(parseISO(s));
const today=new Date(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())+'T12:00:00');
const horizon=new Date(today);horizon.setDate(horizon.getDate()+60);
const ptDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
const ptClock=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const shortDay=new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric'});
function nextOpening(key,id){
 const d=new Date(today);
 while(d<=horizon){
  const slot=openings(key,id,d)[0];
  if(slot)return {key,id,date:localISO(d),slot,offset:(d.getFullYear()-today.getFullYear())*12+d.getMonth()-today.getMonth()};
  d.setDate(d.getDate()+1);
 }
 return null;
}
function openingCard(key){
 const id=barbers[key].services[0][0], next=nextOpening(key,id);
 if(!next)return '<p>No sample openings for '+menu[id][0]+' right now.</p>';
 return '<p><strong>Next demo opening</strong><span>'+menu[id][0]+' · '+shortDay.format(parseISO(next.date))+' · '+next.slot+' PT</span></p><button type="button" class="quiet-button" data-next-opening="'+key+'" data-next-date="'+next.date+'" data-next-slot="'+next.slot+'" aria-label="Use this time: '+menu[id][0].toLowerCase()+' with '+barbers[key].name+' at '+next.slot+' Pacific">Use this time</button>';
}
const minutes=t=>{const m=t.match(/(\d+):(\d+) (AM|PM)/);return (Number(m[1])%12+(m[3]==='PM'?12:0))*60+Number(m[2]);};
function openings(key,id,date){
 const b=barbers[key], day=date.getDay(), n=date.getDate(), min=b.services.find(x=>x[0]===id)[2];
 const now=new Date(), local=localISO(date), datePT=ptDate.format(now), clock=ptClock.format(now).split(':').map(Number), cutoff=clock[0]*60+clock[1];
 if(local<datePT)return [];
 const works={mateo:[2,3,4,5,6],jordan:[3,4,5,6,0],alex:[4,5,6,0]};
 if(date<today||date>horizon||!works[key].includes(day)||n%7===0)return [];
 return b.times.filter((t,i)=>{
   const start=minutes(t);
   return (local!==datePT||start>cutoff)&&start>=(day===0?600:540)&&start+min<=(day===0?900:1080)&&(n+i)%4!==0&&!(min>=40&&(n+i)%5===0);
 });
}
let calendar, cart=null;
function renderSlots(slots,key,id){
 return [['Morning',0,720],['Afternoon',720,1020],['Evening',1020,1440]].map(([name,min,max])=>{
  const list=slots.filter(slot=>minutes(slot)>=min&&minutes(slot)<max);
  return '<section class="time-group"><h4>'+name+'</h4>'+(list.length?'<div class="slot-list">'+list.map(t=>'<button type="button" aria-label="'+t+', add to booking cart" data-summary="'+id+'" data-who="'+key+'" data-slot="'+t+'">'+t+'</button>').join('')+'</div>':'<small>No openings</small>')+'</section>';
 }).join('');
}
function setCart(item){
 cart=item;
 const trigger=$('[data-cart]');
 $('#cart-count').textContent=item?'1':'0';
 trigger.setAttribute('aria-label','Booking cart: '+(item?'1 appointment':'0 appointments'));
}
function showCart(){
 if(!cart){open('BOOKING DEMO / CART',title('Your booking cart')+'<div class="cart-empty"><h3>Your cart is empty.</h3><p>Choose a barber, service and time to add one appointment.</p><button class="btn" type="button" data-book>Choose a barber</button></div>');return;}
 const {key,id,date,slot}=cart, person=barbers[key], item=person.services.find(row=>row[0]===id);
 open('BOOKING DEMO / CART',track(3)+title('Your booking cart')+'<div class="cart-layout"><article class="cart-line">'+barberMark(key)+'<div><p class="label">1 APPOINTMENT</p><h3>'+menu[id][0]+'</h3><p>With '+person.name+' · '+item[2]+' min</p><p><strong>'+dayName(date)+' at '+slot+' Pacific</strong></p><div class="cart-actions"><button class="quiet-button" type="button" data-change-time>Change date or time</button><button class="quiet-button" type="button" data-edit-service>Change service</button><button class="quiet-button" type="button" data-remove>Remove</button></div></div></article><aside class="cart-total"><p class="label">APPOINTMENT SUMMARY</p><dl><div><dt>Service</dt><dd>$'+item[1]+'</dd></div><div><dt>Estimated total</dt><dd>$'+item[1]+'</dd></div></dl><button class="btn" type="button" data-demo-confirm>Confirm demo booking</button><p>No payment. No real appointment.</p></aside></div>');
}

function timeList(key,id,date='',offset=0,focus=''){
 const b=barbers[key], x=b.services.find(x=>x[0]===id);
 calendar={key,id,date,offset};
 const month=new Date(today.getFullYear(),today.getMonth()+offset,1,12);
 const last=new Date(month.getFullYear(),month.getMonth()+1,0,12).getDate();
 const max=(horizon.getFullYear()-today.getFullYear())*12+horizon.getMonth()-today.getMonth();
 const titleMonth=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'}).format(month);
 const slots=date?openings(key,id,parseISO(date)):[];
 let days='<span aria-hidden="true"></span>'.repeat(month.getDay());
 for(let n=1;n<=last;n++){
  const d=new Date(month.getFullYear(),month.getMonth(),n,12), iso=localISO(d), avail=openings(key,id,d).length;
  days+='<button type="button" data-day="'+iso+'" aria-label="'+dayName(iso)+(avail?'':' (unavailable)')+'" aria-pressed="'+(iso===date)+'" '+(avail?'':'disabled')+'>'+n+'</button>';
 }
 open('ORTEGA STREET / BOOKING DEMO',track(2)+title('Pick a date and time')+'<p class="appointment-line"><strong>'+menu[id][0]+'</strong> with '+b.name+' <span>$'+x[1]+' · '+x[2]+' min</span></p><div class="calendar-layout"><section class="calendar"><div class="month"><button type="button" class="quiet-button" data-month="-1" aria-label="Previous month" '+(offset===0?'disabled':'')+'>‹</button><b>'+titleMonth+'</b><button type="button" class="quiet-button" data-month="1" aria-label="Next month" '+(offset===max?'disabled':'')+'>›</button></div><div class="calendar-grid">'+['Su','Mo','Tu','We','Th','Fr','Sa'].map(a=>'<b aria-hidden="true">'+a+'</b>').join('')+days+'</div><small>Grey dates are closed or have no openings in this demo.</small></section><section class="availability" aria-label="Available sample times"><p class="label">AVAILABLE TIMES · PACIFIC</p>'+(date?'<h3>'+dayName(date)+'</h3><p class="slot-hint">Pick a time to add this appointment.</p>'+renderSlots(slots,key,id):'<h3>Choose a day first.</h3><p>Only open times for this service will appear here.</p>')+'</section></div><button class="quiet-button calendar-back" type="button" data-menu="'+key+'">Back to services</button>');
 if(focus==='day')document.querySelector('[data-day="'+date+'"]')?.focus();
 if(focus==='month')document.querySelector('[data-month]:not(:disabled)')?.focus();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button'); if(!b)return; const d=b.dataset;
 if(d.nextOpening){
   const key=d.nextOpening,id=barbers[key].services[0][0], date=d.nextDate, slot=d.nextSlot, current=parseISO(date);
   const offset=(current.getFullYear()-today.getFullYear())*12+current.getMonth()-today.getMonth();
   if(openings(key,id,current).includes(slot)){
    setCart({key,id,date,slot,offset});showCart();
   }else{
    document.querySelector('[data-opening-for="'+key+'"]').innerHTML=openingCard(key);
    timeList(key,id,'',offset);
   }
 }
 else if('cart' in d)showCart();
 else if('remove' in d){setCart(null);showCart();}
 else if('editService' in d&&cart){preferred=cart.id;serviceList(cart.key);}
 else if('demoConfirm' in d&&cart){const b=barbers[cart.key], when=dayName(cart.date)+' at '+cart.slot+' Pacific';setCart(null);open('BOOKING DEMO / COMPLETE',title('Demo booking complete')+'<div class="cart-empty"><p>'+b.name+' · '+when+'</p><p><strong>No appointment was reserved and no payment was taken.</strong></p><button class="btn" type="button" data-finish>Done</button></div>');}
 else if('finish' in d)panel.close();
 else if('book' in d){preferred='';if(d.book)serviceList(d.book);else chooseBarber();}
 else if(d.profile)profile(d.profile);
 else if(d.social)profile(d.who,d.social);
 else if(d.style){preferred=d.style;chooseBarber();}
 else if('switch' in d)chooseBarber();
 else if(d.menu)serviceList(d.menu);
 else if(d.time)timeList(d.who,d.time);
 else if('changeTime' in d&&cart)timeList(cart.key,cart.id,cart.date,cart.offset);
 else if(d.month)timeList(calendar.key,calendar.id,'',calendar.offset+Number(d.month),'month');
 else if(d.day)timeList(calendar.key,calendar.id,d.day,calendar.offset,'day');
 else if(d.summary){
   setCart({key:d.who,id:d.summary,date:calendar.date,slot:d.slot,offset:calendar.offset});showCart();
 }
});
turn(0,false);
for(const card of $$('[data-opening-for]'))card.innerHTML=openingCard(card.dataset.openingFor);

const noteToggle=$('#shop-note-toggle'), note=$('#shop-note');
noteToggle.addEventListener('click',()=>{
 note.hidden=!note.hidden;
 noteToggle.setAttribute('aria-expanded',String(!note.hidden));
 noteToggle.textContent=note.hidden?'Leave a note for the shop':'Hide shop note';
 if(!note.hidden){note.querySelector('input').focus({preventScroll:true});note.scrollIntoView({block:'nearest'});}
});
