'use strict';
const $=s=>document.querySelector(s);
const byId=id=>document.getElementById(id);
const money=n=>'$'+n;
const rowNames='ABCDEFGH', fee=3, limit=4;
const today=new Date(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())+'T12:00:00');
const nextFriday=5-today.getDay()<=0?12-today.getDay():5-today.getDay();
const dateFor=offset=>{
 const d=new Date(today);d.setDate(d.getDate()+nextFriday+offset);
 return {day:new Intl.DateTimeFormat('en-US',{weekday:'short'}).format(d),num:d.getDate(),month:new Intl.DateTimeFormat('en-US',{month:'short'}).format(d),full:new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric'}).format(d)};
};
const shows=[
 {key:'blue',name:'The Blue Hour Quartet',genre:'LATE-NIGHT JAZZ',desc:'Brush drums, warm bass and a horn line that hangs in the room.',offset:0,time:'7:30 PM',prices:[48,36,28],taken:['A1','A2','A5','A9','B4','B5','C2','C7','C8','D6','D7','E3','F6','G5']},
 {key:'ridge',name:'Songs from the Ridge',genre:'ACOUSTIC DOUBLE BILL',desc:'Two songwriters, quiet guitars and the stories between songs.',offset:1,time:'7:00 PM',prices:[42,32,24],taken:['A4','A5','A6','B2','B8','B9','C5','D1','D8','E1','F3','F4','G6','H1','H2']},
 {key:'orchard',name:'Night Orchard',genre:'INDIE SOUL',desc:'Late-night grooves from a keys-led five-piece.',offset:7,time:'8:00 PM',prices:[54,40,30],taken:['A3','A4','A10','B1','B2','C10','D3','D9','E4','E5','F8','G11','H10']}
].map(s=>({...s,date:dateFor(s.offset),unavailable:new Set(s.taken),cart:new Set()}));
let show=shows[0], cursor=0, seatView='map', listLimit=12;
const dialog=byId('ticket-dialog');
const seatGrid=byId('seat-grid');
const filter=byId('seat-filter');
const gridSeats=Array.from({length:96},(_,index)=>{
 const row=Math.floor(index/12),num=index%12+1;
 const kind=row===7&&[1,12].includes(num)?'W':row===7&&[2,11].includes(num)?'C':'';
 return {index,row,num,kind,id:rowNames[row]+num,zone:row<3?0:row<6?1:2};
});
const seatById=new Map(gridSeats.map(s=>[s.id,s]));
const zoneNames=['Front','Center','Rear'];
const seatPrice=s=>show.prices[s.zone];
const selectedSeats=()=>[...show.cart].map(id=>seatById.get(id)).sort((a,b)=>a.index-b.index);
const subtotal=()=>selectedSeats().reduce((sum,s)=>sum+seatPrice(s),0);
const info=()=>show.date.full+' · '+show.time+' Pacific';
const matches=s=>filter.value==='all'||(filter.value==='value'&&s.zone===2&&!s.kind)||(filter.value==='accessible'&&!!s.kind);
const available=s=>!show.unavailable.has(s.id)&&matches(s);
const announce=text=>{byId('seat-status').textContent=text;};
function element(tag,text,cls){
 const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;
}
byId('show-list').innerHTML=shows.map(s=>'<article class="show-card" data-show-card="'+s.key+'"><div class="date-ticket"><span>'+s.date.month+'</span><strong>'+s.date.num+'</strong><span>'+s.date.day+'</span></div><div class="show-copy"><p class="rubric">'+s.genre+'</p><h3>'+s.name+'</h3><p>'+s.desc+'</p></div><div class="show-cta"><span>'+s.time+' Pacific <b>·</b> From '+money(s.prices[2])+' + fee</span><button type="button" class="jh-button jh-outline" data-show="'+s.key+'">Find seats <span class="visually-hidden">for '+s.name+'</span></button></div></article>').join('');
byId('show-select').innerHTML=shows.map(s=>'<option value="'+s.key+'">'+s.name+'</option>').join('');
for(let row=0;row<8;row++){
 const line=element('div',null,'seat-row');line.setAttribute('role','row');
 const tag=element('span',rowNames[row],'row-tag');tag.setAttribute('role','rowheader');line.append(tag);
 for(const seat of gridSeats.slice(row*12,row*12+12)){
  const cell=element('span',null,'seat-cell');cell.setAttribute('role','gridcell');
  const button=element('button',String(seat.num),'seat');button.type='button';button.dataset.index=seat.index;
  cell.append(button);line.append(cell);
 }
 seatGrid.append(line);
}
const buttons=[...seatGrid.querySelectorAll('button')];
function syncGrid(){
 for(const s of gridSeats){
  const button=buttons[s.index], chosen=show.cart.has(s.id), taken=show.unavailable.has(s.id), barred=!available(s)&&!chosen;
  button.className='seat zone-'+s.zone+(taken?' is-taken':'')+(chosen?' is-selected':'')+(!taken&&!chosen&&barred?' is-filtered':'')+(s.kind?' is-access':'');
  button.textContent=chosen?'✓':taken?'×':s.kind||String(s.num);
  const kind=s.kind==='W'?', wheelchair space':s.kind==='C'?', companion seat':'';
  button.setAttribute('aria-label','Row '+rowNames[s.row]+', seat '+s.num+kind+(taken?', unavailable':', '+money(seatPrice(s))+(barred?', outside current filter':'')));
  button.setAttribute('aria-pressed',String(chosen));
  button.setAttribute('aria-disabled',String(barred));
  button.tabIndex=s.index===cursor?0:-1;
 }
}
function renderSeatList(focus=null){
 if(seatView!=='list')return;
 const row=byId('list-row').value;
 const items=gridSeats.filter(seat=>available(seat)&&(row==='all'||row===rowNames[seat.row]));
 if(byId('list-sort').value==='price')items.sort((a,b)=>seatPrice(a)-seatPrice(b)||a.index-b.index);
 const holder=byId('seat-list-items');
 holder.replaceChildren();
 for(const seat of items.slice(0,listLimit)){
  const chosen=show.cart.has(seat.id), item=element('li',null,'list-seat'), info=element('div');
  info.append(element('b','Seat '+seat.id),element('small',seat.kind==='W'?'Wheelchair space':seat.kind==='C'?'Companion seat':zoneNames[seat.zone]+' section'));
  const price=element('strong',money(seatPrice(seat)));
  const pick=element('button',chosen?'Remove':'Add seat','jh-button jh-outline');
  pick.type='button';pick.dataset.listSeat=seat.id;pick.setAttribute('aria-label',(chosen?'Remove ':'Add ')+'seat '+seat.id+', '+money(seatPrice(seat)));pick.setAttribute('aria-pressed',String(chosen));
  item.append(info,price,pick);holder.append(item);
 }
 byId('seat-list-count').textContent=items.length?'Showing '+Math.min(listLimit,items.length)+' of '+items.length+' available seats. Fee is $3 per seat.':'No seats in this row match the filters. Try another row or select All seats.';
 byId('list-more').hidden=items.length<=listLimit;
 if(focus)holder.querySelector('[data-list-seat="'+focus+'"]')?.focus({preventScroll:true});
}
document.querySelectorAll('[data-seat-view]').forEach(button=>button.addEventListener('click',()=>{
 seatView=button.dataset.seatView;
 document.querySelectorAll('[data-seat-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 byId('map-view').hidden=seatView!=='map';byId('list-view').hidden=seatView!=='list';
 renderSeatList();announce(seatView==='list'?'List view selected. Your cart is unchanged.':'Seat map selected. Your cart is unchanged.');
}));
for(const id of ['list-row','list-sort'])byId(id).addEventListener('change',()=>{listLimit=12;renderSeatList();});
byId('seat-list-items').addEventListener('click',e=>{const button=e.target.closest('[data-list-seat]');if(!button)return;selectSeat(seatById.get(button.dataset.listSeat),button.dataset.listSeat);});
byId('list-more').addEventListener('click',()=>{
 const old=listLimit;listLimit+=12;renderSeatList();byId('seat-list-items').querySelectorAll('button')[old]?.focus();
});
function renderOrder(focusRemove=false,listFocus=null){
 const list=byId('order-seats'), chosen=selectedSeats(), count=chosen.length;
 list.replaceChildren();
 for(const s of chosen){
  const item=element('li',null,'order-seat');
  const name=element('span',s.id+' · '+(s.kind==='W'?'Wheelchair space':s.kind==='C'?'Companion':zoneNames[s.zone]));
  const value=element('b',money(seatPrice(s)));
  const remove=element('button','Remove','text-button');remove.type='button';remove.dataset.remove=s.id;remove.setAttribute('aria-label','Remove '+s.id);
  item.append(name,value,remove);list.append(item);
 }
 byId('empty-order').hidden=count>0;byId('clear-seats').hidden=count===0;
 byId('seat-count').textContent=count;
 byId('order-base').textContent=money(subtotal());byId('order-fee').textContent=money(count*fee);byId('order-total').textContent=money(subtotal()+count*fee);
 byId('review-seats').disabled=count===0;
 byId('review-selection').hidden=count===0;
 renderSeatList(listFocus);
 if(focusRemove)(list.querySelector('button')||byId('find-pair')).focus();
}
function renderShow(){
 byId('show-select').value=show.key;byId('map-title').textContent=show.name;byId('map-date').textContent=info();
 byId('order-show').textContent=show.name+' · '+show.date.month+' '+show.date.num;
 document.querySelectorAll('[data-show-card]').forEach(card=>card.classList.toggle('current-show',card.dataset.showCard===show.key));
 byId('price-tiers').replaceChildren(...show.prices.map((n,i)=>{
  const item=element('span',null,'tier-label');item.append(element('i',null,'zone-'+i));item.append(zoneNames[i]+' '+money(n));return item;
 }));
 if(!matches(gridSeats[cursor])||show.unavailable.has(gridSeats[cursor].id))cursor=gridSeats.find(s=>available(s))?.index??0;
 syncGrid();renderOrder();
}
function setShow(key){
 const next=shows.find(s=>s.key===key);if(!next)return;
 if(show!==next){show=next;cursor=0;filter.value='all';byId('list-row').value='all';listLimit=12;}
 renderShow();announce(show.name+' selected. '+show.cart.size+' seats in this selection.');
}
function selectSeat(s,listFocus=null){
 if(show.cart.delete(s.id))announce(s.id+' removed.');
 else{
  if(!available(s)){announce(s.id+' is not available under the current filter.');return;}
  if(show.cart.size>=limit){announce('Maximum of four seats per performance. Remove a seat first.');return;}
  show.cart.add(s.id);announce(s.id+' added to your selection.');
 }
 syncGrid();renderOrder(false,listFocus);
}
seatGrid.addEventListener('focusin',e=>{
 const next=e.target.dataset.index;if(next===undefined)return;
 buttons[cursor].tabIndex=-1;cursor=+next;buttons[cursor].tabIndex=0;
});
seatGrid.addEventListener('click',e=>{
 const next=e.target.closest('[data-index]');if(next)selectSeat(gridSeats[+next.dataset.index]);
});
seatGrid.addEventListener('keydown',e=>{
 const button=e.target.closest('[data-index]');if(!button)return;
 const next=+button.dataset.index,r=Math.floor(next/12),c=next%12;
 const destination={ArrowUp:r>0?next-12:next,ArrowDown:r<7?next+12:next,ArrowLeft:c>0?next-1:next,ArrowRight:c<11?next+1:next,Home:e.ctrlKey?0:r*12,End:e.ctrlKey?95:r*12+11}[e.key];
 if(destination===undefined)return;e.preventDefault();buttons[destination].focus();
});
byId('show-list').addEventListener('click',e=>{const b=e.target.closest('[data-show]');if(!b)return;setShow(b.dataset.show);byId('box-office').scrollIntoView({block:'start'});byId('map-title').focus({preventScroll:true});});
byId('show-select').addEventListener('change',e=>setShow(e.target.value));
filter.addEventListener('change',()=>{
 const count=gridSeats.filter(s=>available(s)).length;
 if(!available(gridSeats[cursor]))cursor=gridSeats.find(s=>available(s))?.index??cursor;
 listLimit=12;syncGrid();renderSeatList();announce(count+' available '+(count===1?'seat matches':'seats match')+' the filter. Existing selections stay in your cart.');
});
byId('find-pair').addEventListener('click',()=>{
 if(show.cart.size>limit-2){announce('Remove a seat before adding another pair.');return;}
 const row=seatView==='list'?byId('list-row').value:'all';
 const pairs=gridSeats.flatMap((s,i)=>{
  const b=gridSeats[i+1];if((row!=='all'&&row!==rowNames[s.row])||!b||s.row!==b.row||s.num===6||!available(s)||!available(b)||show.cart.has(s.id)||show.cart.has(b.id))return [];
  if(filter.value==='accessible'&&!(s.kind&&b.kind))return [];
  if(filter.value!=='accessible'&&(s.kind||b.kind))return [];
  return [[s,b]];
 }).sort((a,b)=>((seatView==='list'&&byId('list-sort').value==='price')?seatPrice(a[0])-seatPrice(b[0]):a[0].zone-b[0].zone)||Math.abs((a[0].num%6)-3)-Math.abs((b[0].num%6)-3)||a[0].index-b[0].index);
 if(!pairs.length){announce('No available pair matches this filter. Try switching the filter or selecting individual seats.');return;}
 const [a,b]=pairs[0];show.cart.add(a.id);show.cart.add(b.id);cursor=a.index;
 syncGrid();renderOrder();announce('Seats '+a.id+' and '+b.id+' added together.');
});
byId('order-seats').addEventListener('click',e=>{const b=e.target.closest('[data-remove]');if(!b)return;show.cart.delete(b.dataset.remove);syncGrid();renderOrder(true);announce(b.dataset.remove+' removed.');});
byId('clear-seats').addEventListener('click',()=>{show.cart.clear();syncGrid();renderOrder();announce('Selection cleared.');byId('find-pair').focus();});
function renderTicket(done, record){
 const out=byId('ticket-content');out.replaceChildren();
 const label=element('p',done?'DEMO CONFIRMATION':'RESERVATION REVIEW','rubric');
 const h=element('h2',done?'Seats reserved in the demo.':'Check your tickets.');h.id='receipt-title';h.tabIndex=-1;
 const heading=element('p',record.name+' · '+record.info);
 const seats=element('p','Seats '+record.seats.join(', '),'ticket-seat-label');
 const amounts=element('dl',null,'order-totals');
 for(const [label,amount] of [['Tickets',record.base],['Booking fee',record.fees],['Total',record.base+record.fees]]){
  const line=element('div');line.append(element('dt',label),element('dd',money(amount)));amounts.append(line);
 }
 const note=element('p',done?'This is not a ticket. No payment was taken and nothing was sent.':'This is a demo. Confirming won’t take a payment or create a real reservation.','venue-small');
 const button=element('button',done?'Back to box office':'Confirm demo reservation','jh-button jh-light');button.type='button';
 button.addEventListener('click',()=>{
  if(done){dialog.close();byId('show-select').focus();return;}
  for(const id of record.seats)show.unavailable.add(id);
  show.cart.clear();syncGrid();renderOrder();announce('Demo reservation complete. Those seats are now unavailable for this performance.');
  renderTicket(true,record);
 });
 out.append(label,h,heading,seats,amounts,note,button);
 if(!dialog.open)dialog.showModal();
 h.focus();
}
byId('review-selection').addEventListener('click',event=>{
 event.preventDefault();
 const orderTitle=byId('order-title');
 orderTitle.focus({preventScroll:true});
 orderTitle.scrollIntoView({block:'center'});
});
byId('review-seats').addEventListener('click',()=>{
 if(!show.cart.size)return;
 renderTicket(false,{name:show.name,info:info(),seats:selectedSeats().map(s=>s.id),base:subtotal(),fees:show.cart.size*fee});
});
dialog.addEventListener('close',()=>{if(byId('review-seats').disabled)byId('show-select').focus({preventScroll:true});});
renderShow();
function openVisitAnchor(){if(location.hash==='#seating-access')byId('seating-access').open=true;}
window.addEventListener('hashchange',openVisitAnchor);
openVisitAnchor();
