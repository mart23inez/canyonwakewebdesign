const ideas={
 entry:{name:'The dry entry',img:'fieldstone-entry',alt:'A gravel path flanked by agave and a pale wall',lede:'A front walk that tells you where the door is before you have to look for it.',fit:'Narrow, sunny front entry',goal:'Make the approach clearer without taking more room from the planting beds.',reason:'Firm paving keeps the main route even; gravel can dress the beds without making the walk loose underfoot. Sculptural plants repeat along the approach without crowding it.',result:'A route visitors can read from the street, with enough room beside it for planting at mature size.',blocks:[['The route','Use a direct line from the gate or drive. Keep the main walking surface firm and even; reserve loose gravel for the planting side if it makes the walk harder to use.'],['The planting','Repeat a few drought-tolerant forms to give the entry rhythm. Keep pointed leaves away from the clear walking edge, allowing room at mature size.'],['The handoff','A walk-through would settle the usable width, door swing, drainage and where nighttime lighting would be useful.']],palette:['Firm paving','Gravel mulch','Sculptural planting'],priority:'path'},
 yard:{name:'The quiet backyard',img:'fieldstone-path',alt:'A gravel path winding through grasses and flowering plants',lede:'A little more shade, a short walk through the planting, and a place you’ll actually use at the end of it.',fit:'An unused backyard corner',goal:'Make the corner worth walking out to without turning the whole yard into a patio.',reason:'Use a firm path where people walk, and let softer grasses and seasonal color mark the edges. Set the seat after checking afternoon shade.',result:'A short route to a shady pause point that still leaves most of the garden planted.',blocks:[['The route','Follow a short, gently curved path to a small sitting area. Set the seat where it catches a view back across the garden, rather than facing a blank wall.'],['The planting','Layer airy grasses and lower flowering plants so the path stays visible. Choose the palette after checking afternoon sun, soil and existing watering.'],['The handoff','Check where rain collects, when the seat gets shade and how much upkeep feels realistic. Start with the route and seating before adding more planting.']],palette:['Permeable path','Layered grasses','Seasonal color'],priority:'shade'}
};
const prep={
 shade:['Photograph the corner in the afternoon.','Notice where shade already falls and where you’d like to sit.','Flag sprinkler heads or utilities near the seating area.'],
 upkeep:['Photograph the beds that take the most time.','Note how often you water and what you want to keep.','Check which areas get afternoon sun.'],
 path:['Photograph the route from the gate or driveway to the door.','Note steps, bottlenecks and spots that collect water.','Tell us if a firm, continuous walking surface is a priority.']
};
const panel=document.querySelector('.field-dialog');
const result=document.querySelector('#brief-result');
const priority=document.querySelector('#yard-brief');
const prompts={shade:'When is the yard too hot to use, and where would you want to sit?',upkeep:'What takes the most work now: watering, pruning, or keeping beds tidy?',path:'Where does the walk feel awkward, narrow, or hard to follow?'};
function letter(key){
 const goal=document.querySelector('[name=garden-goal][value='+key+']');
 if(goal){goal.checked=true;document.querySelector('#letter-prompt').textContent=prompts[key];}
}
document.querySelectorAll('[name=garden-goal]').forEach(goal=>goal.addEventListener('change',()=>letter(goal.value)));
function startVisit(key){
 const choice=priority.querySelector('[value='+key+']');
 choice.checked=true;
 renderBrief(key);
 choice.focus({preventScroll:true});
 choice.scrollIntoView({block:'center'});
}
function renderBrief(key){
 if(!prep[key])return;
 letter(key);
 result.innerHTML='<h3>Bring to your walk-through</h3><ul>'+prep[key].map(s=>'<li>'+s+'</li>').join('')+'</ul>';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)result.animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:430,easing:'ease-out'});
}
priority.addEventListener('submit',e=>{e.preventDefault();renderBrief(new FormData(priority).get('priority'));});
priority.addEventListener('change',()=>{renderBrief(new FormData(priority).get('priority'));});
document.querySelectorAll('[data-idea]').forEach(el=>el.addEventListener('click',()=>{
 const idea=ideas[el.dataset.idea];
 document.querySelector('#field-content').innerHTML='<div class="journal-spread"><figure><img src="img/'+idea.img+'.webp" alt="'+idea.alt+'"><figcaption>ILLUSTRATIVE STOCK PHOTO · NOT CLIENT WORK</figcaption></figure><div class="journal-sheet"><header class="journal-heading"><p class="label">LANDSCAPE CONCEPT / DESIGN NOTES</p><h2 tabindex="-1" id="field-title">'+idea.name+'</h2><p>'+idea.lede+'</p></header><div class="journal-brief"><b>'+idea.fit+'</b><p>'+idea.goal+'</p><ul>'+idea.palette.map(s=>'<li>'+s+'</li>').join('')+'</ul><p class="material-why"><b>Why these materials</b><br>'+idea.reason+'</p></div><div class="journal-notes">'+idea.blocks.map(([heading,body])=>'<article><h3>'+heading+'</h3><p>'+body+'</p></article>').join('')+'<article><h3>Intended result</h3><p>'+idea.result+'</p></article></div><div class="journal-foot"><a class="field-open field-primary" href="#visit" id="field-visit-link">Build a visit checklist for this idea</a><span>Fictional concept. No request is sent.</span></div></div></div>';
 panel.showModal();panel.scrollTop=0;document.querySelector('#field-title').focus();
 document.querySelector('#field-visit-link').addEventListener('click',e=>{
  e.preventDefault();
  panel.close();
  document.querySelector('#visit details').open=true;
  startVisit(idea.priority);
 });
}));

const siteLenses={
 sun:['See the yard in the afternoon.','Where does the heat make a patio hard to use? Existing shade may give us a better starting point for a seat than the spot nearest the door.'],
 water:['Look at where water goes.','Note where water pools and which areas dry first. Group plants with similar water needs and check whether the existing system can serve those groups separately.'],
 route:['Walk the route you use every day.','Start at the gate or driveway and move like you normally would. Mark bottlenecks, steps, and where a firmer or wider surface would help.']
};
document.querySelectorAll('[data-lens]').forEach(button=>button.addEventListener('click',()=>{
 const choice=button.dataset.lens;
 document.querySelectorAll('[data-lens]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));
 const note=document.querySelector('#lens-note');
 note.replaceChildren();
 const h=document.createElement('h3'),p=document.createElement('p');
 [h.textContent,p.textContent]=siteLenses[choice];note.append(h,p);
 const photoNotes={
  sun:['fieldstone-path','A winding garden path with taller planting on both sides','Look for the places you already linger.','Photograph a possible seating spot at the time you’d use it.'],
  water:['fieldstone-agave','Long pointed agave leaves in a garden bed','Read the beds separately.','Show which areas dry out first and where water tends to collect after rain.'],
  route:['fieldstone-entry','Agaves bordering a light-colored path','Follow the everyday walk.','Photograph the walk from the street to the door, including steps or narrow turns.']
 };
 const [img,alt,title,caption]=photoNotes[choice];
 const photo=document.querySelector('#field-note-photo');
 photo.src='img/'+img+'.webp';photo.alt=alt;
 document.querySelector('#field-note-title').textContent=title;
 document.querySelector('#field-note-caption').textContent=caption;
 document.querySelector('.field-observation').dataset.noteView=choice;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)note.animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:330,easing:'ease-out'});
}));
document.querySelectorAll('[data-goal]').forEach(a=>a.addEventListener('click',e=>{
 e.preventDefault();
 startVisit(a.dataset.goal);
}));
