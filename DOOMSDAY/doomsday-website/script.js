// Phase 18: reset the two missions once when opening this fresh-start edition.
// Afterwards, gameplay saves normally, including across page reloads.
// The edition marker stops repeat resets after the player begins again.
(function initializeFreshStart(){
  const marker='doomsday-phase18-fresh-start-initialized';
  try {
    if (localStorage.getItem(marker)==='1') return;
    ['doomsday-campsite','doomsday-tasks','doomsday-waterwise-m2-rebuilt-v1'].forEach(key=>localStorage.removeItem(key));
    localStorage.setItem(marker,'1');
    // Return to the selection screen on initial launch without losing other settings.
    if (location.hash && location.hash!=='#home') history.replaceState(null,'',location.pathname+location.search+'#home');
  } catch (error) { console.warn('Local save reset could not be completed:',error); }
})();

const locationArtwork={'supermarket':'location-supermarket.png','garden':'location-garden.png','garden-shed':'location-garden-shed.png','campsite':'location-campsite.png','ruins':'location-ruins.png','pond':'location-pond.png','abandoned-house':'location-abandoned-house.png'};
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const music=$('#music'), clickAudio=$('#clickSound'), ratAudio=$('#ratSound');
let selected=localStorage.getItem('doomsday-character')||'', musicEnabled=true, musicStarted=false, ratTimer=null, selectionTimer=null;
const places={'supermarket':['Super Market','Search the shelves for supplies before they are gone.','🛒'],'pharmacy':['Pharmacy','Find medical supplies and prepare for emergencies.','✚'],'garden':['Garden','Learn to grow food and build a sustainable future.','♧'],'campsite':['Campsite','Night is approaching. You need warmth. Search the campsite and build a fire.','△'],'ruins':['Ruins','Explore the remains of the old world. Be careful what you disturb.','⌂'],'pond':['Pond','Find water, but remember: clear water is not always safe.','≈'],'abandoned-house':['Abandoned House','Search the empty house for useful materials and clues.','⌂']};
function clickSfx(){try{const s=clickAudio.cloneNode();s.volume=.65;s.play().catch(()=>{});s.onended=()=>s.remove()}catch(e){}}
document.addEventListener('click',e=>{if(e.target.closest('button,input[type=checkbox]'))clickSfx()});
function fadeMusic(){if(musicStarted||!musicEnabled)return;music.volume=0;music.play().then(()=>{musicStarted=true;let v=0;const timer=setInterval(()=>{if(!musicEnabled){clearInterval(timer);return}v=Math.min(.42,v+.014);music.volume=v;if(v>=.42)clearInterval(timer)},100)}).catch(()=>{})}
setTimeout(fadeMusic,5000);document.addEventListener('pointerdown',()=>{if(!musicStarted)setTimeout(fadeMusic,80)},{passive:true});
$('#soundBtn').addEventListener('click',()=>{musicEnabled=!musicEnabled;$('#soundBtn').textContent=musicEnabled?'♫ ON':'♫ OFF';if(musicEnabled){musicStarted=false;fadeMusic()}else{music.pause();musicStarted=false}});
function updateCharacter(){ $$('.character').forEach(el=>{const active=el.dataset.character===selected;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',active?'true':'false')});const img=$('#chosenImage');if(img){img.src='assets/'+(selected||'meg')+'.png';img.alt=selected==='derek'?'Derek':'Meg'}}
$$('.character').forEach(el=>el.addEventListener('click',()=>{selected=el.dataset.character;localStorage.setItem('doomsday-character',selected);clearTimeout(selectionTimer);$$('.character').forEach(c=>{c.classList.remove('selected');void c.offsetWidth});updateCharacter();selectionTimer=setTimeout(()=>navigate('game'),4000)}));
function closeOverlays(){ $$('.overlay').forEach(el=>el.hidden=true);document.body.style.overflow=''}
function openOverlay(id){closeOverlays();$(id).hidden=false;document.body.style.overflow='hidden'}
$('#missionBtn').onclick=()=>openOverlay('#missionOverlay');$('#mapBtn').onclick=()=>openOverlay('#mapOverlay');$$('[data-close]').forEach(b=>b.onclick=closeOverlays);$$('.overlay').forEach(el=>el.addEventListener('click',e=>{if(e.target===el)closeOverlays()}));document.addEventListener('keydown',e=>{if(e.key==='Escape')closeOverlays()});
const checked=JSON.parse(localStorage.getItem('doomsday-tasks')||'[false,false,false,false]');function renderTasks(){$$('[data-task]').forEach((el,i)=>el.checked=!!checked[i]);$('#taskProgress').textContent=checked.filter(Boolean).length+' / 4 COMPLETE'}$$('[data-task]').forEach(el=>el.onchange=()=>{checked[Number(el.dataset.task)]=el.checked;localStorage.setItem('doomsday-tasks',JSON.stringify(checked));renderTasks()});renderTasks();
function navigate(hash){location.hash=hash;renderRoute()}
$('#brand').onclick=()=>navigate('home');$$('[data-location]').forEach(el=>el.onclick=()=>navigate(el.dataset.location));
function setupFaceZones(){const c=$('#storyCharacter');if(!c)return;/* Story reveals are only part of Mission 1's introduction. */if(firstMissionComplete()){c.querySelector('.story')?.remove();c.querySelectorAll('.face-zone').forEach(z=>z.remove());c.removeAttribute('data-active-zone');c.removeAttribute('aria-label');return;}c.querySelectorAll('[data-zone]').forEach(z=>{z.addEventListener('click',e=>{e.stopPropagation();c.dataset.activeZone=c.dataset.activeZone===z.dataset.zone?'':z.dataset.zone});z.addEventListener('pointerleave',()=>{if(matchMedia('(hover:hover)').matches)c.dataset.activeZone=''})});document.addEventListener('pointerdown',e=>{if(!e.target.closest('.face-zone')&&c.isConnected)c.dataset.activeZone=''})}
function renderRoute(){syncMissionGlow();if(typeof pondCleanup==='function'&&pondCleanup){pondCleanup();pondCleanup=null}if(typeof boilCleanup==='function'&&boilCleanup){boilCleanup();boilCleanup=null}if(typeof soapPondCleanup==='function'&&soapPondCleanup){soapPondCleanup();soapPondCleanup=null}closeOverlays();const route=decodeURIComponent(location.hash.slice(1))||'home';$('#home').classList.toggle('active',route==='home');$('#game').classList.toggle('active',route!=='home');if(route==='home')return;const content=$('#gameContent');if(route==='campsite'){if(waterState.clothFiltered && firstMissionComplete()){content.innerHTML=boilingMarkup();setupBoiling();}else{content.innerHTML=campsiteMarkup();setupCampsite();}}else if(route==='pond' && soapPondUnlocked()){content.innerHTML=soapPondMarkup();setupSoapPond();}else if(route==='abandoned-house'||route==='pond'){content.innerHTML=waterMarkup(route);setupWater(route);}else if(route==='supermarket'){content.innerHTML=supermarketEntranceMarkup();setupSupermarketEntrance();}else if(route==='supermarket-shop'){content.innerHTML=supermarketShopMarkup();setupSupermarketShop();}else if(route==='game'||!places[route]){content.innerHTML=`<h2 id="gameTitle">THE WORLD WENT QUIET</h2><div class="story-layout"><div class="story-character" id="storyCharacter" aria-label="Explore the survivor's face to uncover the story"><img id="chosenImage" src="assets/${selected||'meg'}.png" alt="Your survivor"><div class="story"><p>First came the warnings. Then the power went out. The streets emptied, the phones fell silent, and the world you knew disappeared overnight.</p><p>You made it through the first day. But the sun is setting, the temperature is dropping, and surviving until morning is now your only priority.</p><p>Find the campsite. Build a fire. Stay alive.</p></div><button class="face-zone zone-one" data-zone="1" aria-label="Reveal the first part of the story"></button><button class="face-zone zone-two" data-zone="2" aria-label="Reveal the second part of the story"></button><button class="face-zone zone-three" data-zone="3" aria-label="Reveal the final part of the story"></button></div></div><div class="hint">EXPLORE THE MAP TO FIND YOUR NEXT DESTINATION</div>`;setupFaceZones()}else{const [name,desc,icon]=places[route];content.innerHTML=`<div class="location-page permanent-location"><h2>${name}</h2><p>${desc}</p>${locationArtwork[route]?`<img class="permanent-location-art" src="assets/${locationArtwork[route]}" alt="${name} illustration">`:`<p class="pharmacy-placeholder">Pharmacy illustration coming soon.</p>`}<p>More gameplay coming in the next chapter.</p><button class="outline-btn" id="locationMap">OPEN MAP</button></div>`;$('#locationMap').onclick=()=>openOverlay('#mapOverlay');if(route==='campsite')$('#locationMission').onclick=()=>openOverlay('#missionOverlay')}window.scrollTo(0,0)}
window.addEventListener('hashchange',renderRoute);
const rat=$('#rat');let rx=window.innerWidth-100,ry=window.innerHeight-110,lastFlee=0;
function moveRat(x,y){const pad=8,size=rat.getBoundingClientRect().width;rx=Math.max(pad,Math.min(window.innerWidth-size-pad,x));ry=Math.max(pad,Math.min(window.innerHeight-size-pad,y));rat.style.left=rx+'px';rat.style.top=ry+'px'}
function squeak(){clearTimeout(ratTimer);ratAudio.pause();ratAudio.currentTime=0;ratAudio.play().catch(()=>{});ratTimer=setTimeout(()=>{ratAudio.pause();ratAudio.currentTime=0},4000)}
function flee(x,y){const size=rat.getBoundingClientRect().width,cx=rx+size/2,cy=ry+size/2;let dx=cx-x,dy=cy-y,d=Math.hypot(dx,dy)||1;let nx=rx+(dx/d)*Math.max(135,window.innerWidth*.18)+(Math.random()-.5)*130,ny=ry+(dy/d)*Math.max(110,window.innerHeight*.16)+(Math.random()-.5)*110;const angle=Math.atan2(ny-ry,nx-rx)*180/Math.PI+90;rat.style.transform=`rotate(${angle}deg)`;moveRat(nx,ny);squeak()}
rat.addEventListener('pointerenter',e=>{lastFlee=Date.now();flee(e.clientX,e.clientY)});rat.addEventListener('click',e=>{e.preventDefault();lastFlee=Date.now();flee(e.clientX,e.clientY)});document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const size=rat.getBoundingClientRect().width,d=Math.hypot(e.clientX-(rx+size/2),e.clientY-(ry+size/2));if(d<size*.85&&Date.now()-lastFlee>260){lastFlee=Date.now();flee(e.clientX,e.clientY)}},{passive:true});window.addEventListener('resize',()=>moveRat(rx,ry));

// Fit the introduction headline using its real rendered width, including font load and browser zoom.
(function(){
  const heading=document.getElementById('gameTitle');
  const content=document.getElementById('gameContent');
  if(!heading||!content)return;
  function fitHeading(){
    const available=content.clientWidth-4;
    if(available<=0)return;
    const initial=Math.min(34,Math.max(9,window.innerWidth*0.0255));
    heading.style.fontSize=initial+'px';
    const measured=heading.scrollWidth;
    if(measured>available)heading.style.fontSize=Math.max(10,initial*available/measured*.985)+'px';
  }
  window.addEventListener('resize',fitHeading,{passive:true});
  if(document.fonts?.ready)document.fonts.ready.then(fitHeading);
  new MutationObserver(fitHeading).observe(document.getElementById('game'),{attributes:true,attributeFilter:['class']});
  fitHeading();
})();


// Mission 01 is isolated from the locked Phase 6 home, intro, map and navbar.
const missionParts=[
 {id:'tinder',name:'TINDER',src:'tinder.png',where:'Near the tree'},
 {id:'kindling',name:'KINDLING',src:'kindling.png',where:'Beside the crate'},
 {id:'logs',name:'LOGS',src:'logs.png',where:'Near the shelter'},
 {id:'starter',name:'FIRE STARTER',src:'toolbox.png',where:'Inside the toolbox'}
];
let campsiteState=null;
function campsiteMarkup(){return `<section class="camp-page" aria-label="Campsite fire mission">
 <div class="camp-heading"><h2>Build the Fire</h2><p id="campInstruction" class="camp-screen-reader" aria-live="polite"></p></div>
 <div class="camp-scene" id="campScene">
  <img class="camp-tent" src="assets/location-campsite.png" alt="Hand-drawn campsite shelter">
  <button class="camp-pickup camp-tinder" data-pickup="tinder" aria-label="Collect tinder"><img src="assets/tinder.png" alt=""><span>TINDER</span></button>
  <button class="camp-pickup camp-kindling" data-pickup="kindling" aria-label="Collect kindling"><img src="assets/kindling.png" alt=""><span>KINDLING</span></button>
  <button class="camp-pickup camp-logs" data-pickup="logs" aria-label="Collect logs"><img src="assets/logs.png" alt=""><span>LOGS</span></button>
  <button class="camp-pickup camp-toolbox" data-pickup="starter" aria-label="Collect the fire starter from the toolbox"><img src="assets/toolbox.png" alt=""><span>TOOLBOX</span></button>
  <div class="camp-pit" id="campPit" role="region" aria-label="Fire pit, drop collected items here"><img id="campPitImage" src="assets/pit-tinder.png" alt="Unlit fire pit"><div id="campFireGlow" aria-hidden="true"></div></div>
 </div>
 <div class="camp-inventory"><div class="camp-inventory-title">YOUR SUPPLIES <span id="campCount">0 / 4 FOUND</span></div><div class="camp-slots" id="campSlots">${missionParts.map(x=>`<button class="camp-slot" data-item="${x.id}" disabled draggable="false" aria-label="${x.name}: not collected"><img src="assets/${x.src}" alt=""><span>${x.name}</span></button>`).join('')}</div><div class="camp-help" id="campHelp">Click the supplies to collect them. Then drag them to the fire pit or tap them in order.</div></div>
 </section>`}
function setupCampsite(){
 const scene=$('#campScene');if(!scene)return;
 let state;try{state=JSON.parse(localStorage.getItem('doomsday-campsite')||'null')}catch(e){}
 if(!state||!Array.isArray(state.found)||!Number.isInteger(state.step))state={found:[],step:0};
 campsiteState=state;
 const save=()=>localStorage.setItem('doomsday-campsite',JSON.stringify(state));
 const message=t=>{const el=$('#campInstruction');if(el)el.textContent=t;};
 const names=['tinder','kindling','logs','starter'];
 const instructions=['Drag TINDER into the fire pit.','Now add KINDLING to the fire pit.','Place the larger LOGS above the kindling.','Use the FIRE STARTER to light your fire.'];
 function sync(){
  scene.querySelectorAll('[data-pickup]').forEach(b=>b.classList.toggle('collected',state.found.includes(b.dataset.pickup)));
  scene.parentElement.querySelectorAll('.camp-slot').forEach(b=>{let found=state.found.includes(b.dataset.item);b.disabled=!found||state.step>names.indexOf(b.dataset.item);b.classList.toggle('available',found&&state.step<=names.indexOf(b.dataset.item));b.classList.toggle('used',state.step>names.indexOf(b.dataset.item));b.setAttribute('aria-label',b.dataset.item+(found?', collected':', not collected'));b.draggable=found&&state.step===names.indexOf(b.dataset.item)});
  $('#campCount').textContent=state.found.length+' / 4 FOUND';
  const pic=$('#campPitImage');pic.src='assets/'+(state.step>=4?'big-flame.png':state.step===3?'pit-logs.png':'pit-tinder.png');
  $('#campPit').classList.toggle('pit-small',state.step===4);$('#campPit').classList.toggle('pit-big',state.step>=5);
  $('#campFireGlow').style.opacity='0';
  syncMissionGlow();
  if(state.step>=5)message('You built the fire! The flames grow brighter.');
  else if(state.found.length<4)message('Search the campsite. Collect tinder, kindling, logs, and a fire starter.');
  else message(instructions[state.step]);
  const complete=Math.min(state.step,4);for(let i=0;i<4;i++)checked[i]=i<complete;
  localStorage.setItem('doomsday-tasks',JSON.stringify(checked));renderTasks();
 }
 function collect(id){if(state.found.includes(id))return;state.found.push(id);save();sync();message(id==='starter'?'Toolbox opened! Fire starter collected.':id.toUpperCase()+' collected! '+(state.found.length===4?'Now build the fire.':'Keep searching.'))}
 function place(id){if(!state.found.includes(id)){message('Find and collect '+id+' first.');return}if(state.step>=5)return;
  const expected=names[state.step];if(id!==expected){message('Not yet! '+instructions[state.step]);$('#campPit').classList.remove('wrong');void $('#campPit').offsetWidth;$('#campPit').classList.add('wrong');return}
  state.step++;save();sync();if(state.step===4){message('A small flame appears... watch it grow!');setTimeout(()=>{if(state.step===4&&document.querySelector('#campScene')===scene){state.step=5;save();sync()}},1300)}
 }
 scene.querySelectorAll('[data-pickup]').forEach(b=>b.onclick=()=>collect(b.dataset.pickup));
 scene.parentElement.querySelectorAll('.camp-slot').forEach(b=>{
  b.onclick=()=>place(b.dataset.item);
  b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',b.dataset.item);e.dataTransfer.effectAllowed='move'});
  // Pointer-driven drag also works on iPad and phones.
  b.addEventListener('pointerdown',e=>{if(b.disabled||e.pointerType==='mouse')return;let startX=e.clientX,startY=e.clientY,dragging=false,ghost=null;
   const move=ev=>{if(Math.hypot(ev.clientX-startX,ev.clientY-startY)<12&&!dragging)return;if(!dragging){dragging=true;ghost=b.querySelector('img').cloneNode();ghost.className='camp-drag-ghost';document.body.appendChild(ghost)}ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px'};
   const up=ev=>{document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);if(ghost)ghost.remove();if(dragging){const r=$('#campPit').getBoundingClientRect();if(ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom){place(b.dataset.item)}else message('Drop your supplies onto the fire pit.')}};
   document.addEventListener('pointermove',move);document.addEventListener('pointerup',up,{once:true});document.addEventListener('pointercancel',up,{once:true});
  });
 });
 const pit=$('#campPit');pit.addEventListener('dragover',e=>{e.preventDefault();pit.classList.add('drop-ready')});pit.addEventListener('dragleave',()=>pit.classList.remove('drop-ready'));pit.addEventListener('drop',e=>{e.preventDefault();pit.classList.remove('drop-ready');place(e.dataTransfer.getData('text/plain'))});
 sync();
 if(state.step===4)setTimeout(()=>{if(state.step===4&&document.querySelector('#campScene')===scene){state.step=5;save();sync()}},1300);
}

// Mission 02: isolated extension. Mission 01 and all approved layouts remain unchanged.
// MISSION 02 — rebuilt as one consistent, predictable state machine.
// This new version intentionally does not import the broken Phase 8–12 save.
// Existing character selection, Mission 01 progress, and the map remain untouched.
const waterItems = [
  {id:'pot',file:'metal pot.png',name:'Metal pot'},
  {id:'cloth',file:'filtering cloth.png',name:'Filtering cloth'},
  {id:'bottle',file:'bottle.png',name:'Storage bottle'}
];
const WATER_SAVE_KEY='doomsday-waterwise-m2-rebuilt-v1';
const WATER_ITEM_IDS=waterItems.map(item=>item.id);
function freshWaterState(){return {collected:[],unpackedAtPond:false,bagViewed:false,potFilled:false,clothFiltered:false,boiled:false,cooled:false,transferred:false}}
function readWaterState(){
  try{
    const saved=JSON.parse(localStorage.getItem(WATER_SAVE_KEY));
    if(!saved || !Array.isArray(saved.collected))return freshWaterState();
    const collected=[...new Set(saved.collected)].filter(id=>WATER_ITEM_IDS.includes(id));
    return {collected,unpackedAtPond:collected.length===3 && saved.unpackedAtPond===true,bagViewed:saved.bagViewed===true,potFilled:saved.potFilled===true,clothFiltered:saved.potFilled===true && saved.clothFiltered===true,boiled:saved.boiled===true,cooled:saved.cooled===true,transferred:saved.transferred===true};
  }catch{return freshWaterState()}
}
let waterState=readWaterState();
if(new URLSearchParams(location.search).get('reset-water')==='1'){
  localStorage.removeItem(WATER_SAVE_KEY);
  waterState=freshWaterState();
  history.replaceState(null,'',location.pathname+location.hash);
}
function waterSave(){localStorage.setItem(WATER_SAVE_KEY,JSON.stringify(waterState));waterSync()}
function waterComplete(){return waterState.collected.length===waterItems.length}
function waterSync(){
  const bagButton=$('#waterBagBtn');
  bagButton.classList.toggle('bag-ready',waterComplete() && (!waterState.unpackedAtPond || waterState.transferred));
  bagButton.setAttribute('aria-label',waterComplete()?(waterState.transferred?'Bag: three supplies returned after completing Water Wise':waterState.unpackedAtPond?'Supplies are in use for Water Wise':'Bag: all three supplies collected'):`Bag: ${waterState.collected.length} of 3 supplies collected`);
  const bagGrid=$('#waterBagContents');
  if(bagGrid){
    const inBag=waterItems.filter(item=>waterState.collected.includes(item.id) && (!waterState.unpackedAtPond || waterState.transferred));
    bagGrid.innerHTML=inBag.map(item=>`<div class="water-bag-item"><img src="assets/${item.file}" alt="${item.name}"><span>${item.name}</span></div>`).join('')+shopBagMarkup();
  }
  const hint=$('#waterBagHint');
  if(hint)hint.textContent=shopState.collected.length?`${shopState.collected.length} supermarket item${shopState.collected.length===1?'':'s'} saved in your bag. `+(waterState.transferred?'Water Wise supplies are also stored here.':'You can return to the supermarket for more.') :waterState.transferred?'Water Wise complete — all three supplies are back in your bag!':waterState.cooled?'The pot has cooled. Pour the water into the bottle.':waterState.boiled?'Allow the boiled water to cool.':waterState.clothFiltered?'Visible debris has been strained. The next step is boiling at the campsite.':waterState.potFilled?'The pot is filled. Place the filtering cloth over it.':waterState.unpackedAtPond?'The supplies are beside the pond. Drag the pot onto the water.':waterComplete()?'All three supplies are safely in your bag. Visit the pond when ready.':`Collected ${waterState.collected.length} of 3 supplies. Find the rest at the abandoned house.`;
  const checklist=$('#waterChecklist');
  if(checklist)checklist.innerHTML=`<div class="water-check">${waterComplete()?'☑':'☐'} Collect the metal pot, filtering cloth and bottle</div><div class="water-check">${waterState.unpackedAtPond?'☑':'☐'} Take the collected supplies to the pond</div><div class="water-check">${waterState.potFilled?'☑':'☐'} Hold the metal pot over the pond for five seconds</div><div class="water-check">${waterState.clothFiltered?'☑':'☐'} Place filtering cloth over the filled pot</div><div class="water-check">${waterState.boiled?'☑':'☐'} Boil water using the campsite fire</div><div class="water-check">${waterState.cooled?'☑':'☐'} Let the water cool</div><div class="water-check">${waterState.transferred?'☑':'☐'} Pour the treated water into the bottle</div>`;
  const progress=$('#waterProgress');if(progress)progress.textContent=`${Number(waterComplete())+Number(waterState.unpackedAtPond)+Number(waterState.potFilled)+Number(waterState.clothFiltered)+Number(waterState.boiled)+Number(waterState.cooled)+Number(waterState.transferred)} / 7 COMPLETE`;
}
// Mission dossier remains on its original icon; only water-specific content switches.
function firstMissionComplete(){try{return JSON.parse(localStorage.getItem('doomsday-campsite')||'{}').step>=5}catch{return false}}
function syncMissionGlow(){const icon=$('#missionBtn');if(icon)icon.classList.toggle('mission-ready',firstMissionComplete())}

$('#missionBtn').onclick=()=>{waterSync();soapSync();openOverlay(waterState.transferred?'#soapOverlay':firstMissionComplete()?'#waterOverlay':'#missionOverlay')};
function showBag(){waterSync();openOverlay('#bagOverlay')}
function unpackAtPond(){
  if(!waterComplete() || waterState.clothFiltered){showBag();return}
  if(!waterState.unpackedAtPond){
    waterState.unpackedAtPond=true;
    waterSave();
    const area=$('#waterScene');
    if(area?.classList.contains('pond')){drawPondItems(area);setupPondInteractions(area)}
    const msg=$('#refHelp');if(msg)msg.textContent='All three supplies are beside the pond.';
  }else {
    const msg=$('#refHelp');if(msg)msg.textContent='Your supplies are already beside the pond.';
  }
}
$('#waterBagBtn').onclick=()=>{
  if(location.hash==='#pond' && waterComplete() && !waterState.clothFiltered)unpackAtPond();
  else{if(waterComplete() && !waterState.bagViewed){waterState.bagViewed=true;waterSave()}showBag()}
};
function waterMarkup(where){
  const house=where==='abandoned-house';
  const items=house?waterItems.filter(item=>!waterState.collected.includes(item.id)).map(item=>`<button type="button" class="ref-pickup pickup-${item.id}" data-water-collect="${item.id}" aria-label="Collect ${item.name}"><img src="assets/${item.file}" alt="${item.name}" draggable="false"></button>`).join(''):'';
  const art=house?`<img class="ref-house" src="assets/location-abandoned-house.png" alt="Abandoned house">`:`<img class="ref-pond-art" src="assets/location-pond.png" alt="Pond">`;
  return `<section class="water-page refined-water m2-rebuilt" aria-label="Water Wise"><div class="water-heading"><h2>Water Wise</h2><p id="waterInstruction">${house?'Search the house for three supplies.':'Open your bag to place your supplies beside the pond.'}</p></div><div class="water-scene ${where}" id="waterScene">${art}${items}<div class="ref-stage" id="refStage"></div></div><p class="ref-help" id="refHelp" aria-live="polite"></p></section>`;
}
function drawPondItems(scene){
  const layer=scene.querySelector('#refStage');
  if(!layer)return;
  layer.innerHTML=waterItems.map(item=>`<img class="pond-unpacked-item pond-unpacked-${item.id}" data-pond-item="${item.id}" src="assets/${item.file}" alt="${item.name} beside the pond" draggable="false" role="button" tabindex="${item.id==='bottle'?-1:0}" aria-label="${item.id==='pot'?'Drag pot over pond to fill with water':item.id==='cloth'?'Drag filtering cloth onto filled pot':'Bottle saved for later'}">`).join('')+`<div class="pond-local-meter" id="pondMeter" hidden><div id="pondMeterFill"></div></div><img class="pond-water-drops" src="assets/water droplets.png" alt="" id="pondDroplets" hidden><p class="pond-filter-info" id="pondInfo" hidden>Clear water isn't always safe water. Straining removes visible particles, but germs may still be present. Proper boiling kills many harmful microorganisms.</p>`;
}
function setupWater(where){
  const scene=$('#waterScene');
  const help=$('#refHelp');
  if(where==='abandoned-house'){
    // Each supply has exactly one collecting action. The clicked element is physically
    // removed from the DOM, not merely made translucent.
    scene.querySelectorAll('[data-water-collect]').forEach(button=>{
      button.addEventListener('click',()=>{
        const id=button.dataset.waterCollect;
        if(waterState.collected.includes(id))return;
        waterState.collected.push(id);
        button.remove();
        waterSave();
        help.textContent=waterComplete()?'All three collected! Tap the glowing bag to inspect your supplies.':`${waterState.collected.length} of 3 supplies collected.`;
      });
    });
    help.textContent=waterComplete()?'All three collected! Tap the glowing bag to inspect your supplies.':'Tap each illustration to collect it into your bag.';
  }else if(where==='pond'){
    if(waterState.clothFiltered){
      // Filtering is complete: the supplies have moved on to the campsite.
      // A return visit to the pond must never spawn the items again.
      help.textContent=waterState.transferred?'Water Wise complete. Your supplies are safely in your bag.':'Debris strained. Continue to the campsite to boil the water.';
    }else if(waterState.unpackedAtPond){drawPondItems(scene);setupPondInteractions(scene);help.textContent=waterState.potFilled?'Now drag the cloth onto the filled pot.':'Drag the metal pot over the pond and hold it there for five seconds.'}
    else if(waterComplete())help.textContent='Tap the glowing bag to empty your supplies beside the pond.';
    else help.textContent='First collect the three supplies at the abandoned house.';
  }
  waterSync();
}

// Phase 14: pointer-based pond challenge. Timers, sound, and progress all reset when
// leaving the pond, dropping too early, or dragging away from the water.
let pondCleanup=null;
const pondWaterSound=new Audio('assets/water.mp3');
pondWaterSound.loop=true;pondWaterSound.volume=.65;
function stopPondAudio(){pondWaterSound.pause();pondWaterSound.currentTime=0}
function setupPondInteractions(scene){
 if(pondCleanup)pondCleanup();
 let active=null,animation=0,holdStart=0,downPoint=null,progressStart=0;
 const stage=scene.querySelector('#refStage');
 const pot=stage?.querySelector('[data-pond-item="pot"]');
 const cloth=stage?.querySelector('[data-pond-item="cloth"]');
 const pond=scene.querySelector('.ref-pond-art');
 const meter=stage?.querySelector('#pondMeter'),fill=stage?.querySelector('#pondMeterFill');
 const droplets=stage?.querySelector('#pondDroplets'),info=stage?.querySelector('#pondInfo');
 const help=scene.parentElement.querySelector('#refHelp');
 if(!pot||!cloth||!pond||!meter)return;
 const center=(element)=>{const a=element.getBoundingClientRect(),r=scene.getBoundingClientRect();return {x:a.left+a.width/2-r.left,y:a.top+a.height/2-r.top}};
 const inPond=(x,y)=>{const r=pond.getBoundingClientRect(),b=scene.getBoundingClientRect();return x>=r.left-b.left+r.width*.16&&x<=r.right-b.left-r.width*.16&&y>=r.top-b.top+r.height*.2&&y<=r.bottom-b.top-r.height*.20};
 function placeElement(element,x,y){const w=scene.clientWidth,h=scene.clientHeight;const px=Math.max(12,Math.min(w-12,x)),py=Math.max(12,Math.min(h-12,y));element.style.left=px+'px';element.style.top=py+'px';}
 function visuals(){
  if(waterState.potFilled){pot.classList.add('pond-filled-pot');pot.setAttribute('aria-label','Pot filled with water');}
  if(waterState.clothFiltered){cloth.classList.add('pond-filtered-cloth');let p=center(pot);placeElement(cloth,p.x+15,p.y-16);info.hidden=false;}
 }
 visuals();
 function hideFill(){cancelAnimationFrame(animation);animation=0;holdStart=0;meter.hidden=true;droplets.hidden=true;stopPondAudio()}
 function showMeter(x,y){const w=scene.clientWidth;meter.style.left=Math.min(w-142,Math.max(5,x+50))+'px';meter.style.top=Math.max(4,y-20)+'px'}
 function fillTick(time){
  if(!active||active.id!=='pot'||!active.over)return;
  if(!holdStart)holdStart=time;
  const portion=Math.min(1,(time-holdStart)/5000);
  fill.style.width=(portion*100)+'%';
  if(portion>=1){
   waterState.potFilled=true;waterSave();active.done=true;hideFill();
   help.textContent='Pot filled! Place it down, then drag the cloth onto the pot.';
   pot.classList.add('pond-filled-pot');
   return;
  }
  animation=requestAnimationFrame(fillTick);
 }
 function beginFill(x,y){if(waterState.potFilled)return;
  meter.hidden=false;fill.style.width='0%';showMeter(x,y);droplets.hidden=false;
  pondWaterSound.currentTime=0;pondWaterSound.play().catch(()=>{});
  animation=requestAnimationFrame(fillTick);
 }
 function move(e){if(!active||e.pointerId!==active.pointerId)return;
  e.preventDefault();const r=scene.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  placeElement(active.el,x,y);
  if(active.id==='pot'&&!waterState.potFilled){
   const inside=inPond(x,y);
   if(inside&&!active.over){active.over=true;beginFill(x,y)}
   if(!inside&&active.over){active.over=false;hideFill();help.textContent='Keep the pot over the pond for five seconds.'}
   if(inside){showMeter(x,y);droplets.style.left=(x-24)+'px';droplets.style.top=(y-94)+'px'}
  }
 }
 function finish(e){if(!active||e.pointerId!==active.pointerId)return;
  const a=active;active=null;a.el.classList.remove('pond-dragging');
  if(a.id==='pot'){
   if(!waterState.potFilled){hideFill();fill.style.width='0%';const p=downPoint;placeElement(pot,p.x,p.y);help.textContent='Drag and hold the pot over the pond for the full five seconds.'}
   else{hideFill();help.textContent='The pot is full. Now drag the cloth onto it.'}
  }else if(a.id==='cloth'){
   const p=center(pot),c=center(cloth);
   if(waterState.potFilled && Math.hypot(p.x-c.x,p.y-c.y)<Math.max(90,pot.getBoundingClientRect().width*.78)){
    placeElement(cloth,p.x+15,p.y-16);
    meter.hidden=false;fill.style.width='0%';showMeter(p.x,p.y);
    help.textContent='Straining visible debris…';
    const begun=performance.now();
    function filterTick(now){if(!scene.isConnected){meter.hidden=true;return}
      const f=Math.min(1,(now-begun)/3000);fill.style.width=(f*100)+'%';
      if(f<1){animation=requestAnimationFrame(filterTick);return}
      meter.hidden=true;waterState.clothFiltered=true;waterSave();
      // Remove every supply from the pond immediately after filtering.
      // Preserve only the safety information; supplies are now at the campsite.
      for(const item of stage.querySelectorAll('[data-pond-item]'))item.remove();
      droplets.hidden=true;info.hidden=false;
      help.textContent='Debris strained. Take the water to the campsite to boil it.';
    }
    animation=requestAnimationFrame(filterTick);
   }else{placeElement(cloth,downPoint.x,downPoint.y);help.textContent=waterState.potFilled?'Place the cloth directly on the pot.':'Fill the pot before straining the water.'}
  }
  try{a.el.releasePointerCapture(e.pointerId)}catch{}
 }
 function start(e){
  if(active||waterState.clothFiltered)return;
  const el=e.currentTarget,id=el.dataset.pondItem;
  if(id==='pot'&&waterState.potFilled)return;
  if(id==='cloth'&&!waterState.potFilled){help.textContent='Fill the pot first.';return}
  if(id==='bottle')return;
  e.preventDefault();downPoint=center(el);active={el,id,pointerId:e.pointerId,over:false};
  el.classList.add('pond-dragging');el.setPointerCapture(e.pointerId);
 }
 for(const el of [pot,cloth]){
  el.addEventListener('pointerdown',start);
  el.addEventListener('pointermove',move);
  el.addEventListener('pointerup',finish);
  el.addEventListener('pointercancel',finish);
 }
 pondCleanup=()=>{hideFill();active=null};
}
// Phase 15: Mission 02 at the SAME permanent campsite, preserving Mission 01 until completion.
let boilCleanup=null;
const boilFireSound=new Audio('assets/fire.mp3');boilFireSound.loop=true;boilFireSound.volume=.57;
const boilWaterSound=new Audio('assets/water.mp3');boilWaterSound.loop=true;boilWaterSound.volume=.6;
function stopBoilAudio(){for(const sound of [boilFireSound,boilWaterSound]){sound.pause();try{sound.currentTime=0}catch{}}}
function boilingMarkup(){
 return `<section class="water-page boiling-page" aria-label="Water Wise boiling at the campsite">
  <div class="water-heading"><h2>Water Wise</h2><p id="boilInstruction">${waterState.transferred?'Clean water safely stored. Mission complete!':waterState.cooled?'Pour the cooled water into the clean bottle.':waterState.boiled?'Move the pot away from the fire and let it cool.':'Hold the metal pot over the fire until the water is boiled.'}</p></div>
  <div class="boil-scene ${waterState.transferred?'boil-mission-complete':''}" id="boilScene">
   <img class="boil-tent" src="assets/location-campsite.png" alt="Campsite tent">
   <img class="boil-fire" id="boilFire" src="assets/big-flame.png" alt="Small flickering campfire">
   <img class="boil-item boil-pot" id="boilPot" src="assets/metal pot.png" alt="Metal pot of strained water" draggable="false" role="button" tabindex="0">
   <img class="boil-item boil-cloth" src="assets/filtering cloth.png" alt="Filtering cloth set down beside the tent" draggable="false">
   <img class="boil-item boil-bottle" id="boilBottle" src="assets/bottle.png" alt="Clean bottle" draggable="false">
   <img class="boil-droplets" id="boilDroplets" src="assets/water droplets.png" alt="Pouring water droplets" hidden>
   <div class="boil-meter" id="boilMeter" hidden><div id="boilMeterFill"></div></div>
   <p class="boil-phase-text" id="boilPhaseText" aria-live="polite"></p>
  </div>
  <p class="ref-help boil-help" id="boilHelp" aria-live="polite">${waterState.transferred?'MISSION 02 COMPLETE — WATER WISE':waterState.cooled?'Drag and hold the pot above the bottle to fill it.':waterState.boiled?'Drag the pot clear of the flame to begin cooling.':'Drag the pot over the flame and hold for five seconds.'}</p>
 </section>`
}
function setupBoiling(){
 if(boilCleanup)boilCleanup();
 const scene=$('#boilScene'),pot=$('#boilPot'),flame=$('#boilFire'),bottle=$('#boilBottle');
 const bar=$('#boilMeter'),fill=$('#boilMeterFill'),drops=$('#boilDroplets'),hint=$('#boilHelp'),instruction=$('#boilInstruction'),phase=$('#boilPhaseText');
 let drag=null,raf=0,holdStart=0,coolStart=0,activeStage='',finishedAt=0;
 const center=el=>{const r=el.getBoundingClientRect(),s=scene.getBoundingClientRect();return{x:r.left+r.width/2-s.left,y:r.top+r.height/2-s.top}};
 const inside=(point,el,factor=0.72)=>{const c=center(el),r=el.getBoundingClientRect();return Math.abs(point.x-c.x)<r.width*factor/2 && Math.abs(point.y-c.y)<r.height*factor/2};
 const inFire=p=>inside(p,flame,1.7),inBottle=p=>inside(p,bottle,2.1);
 function position(el,x,y){el.style.left=Math.min(scene.clientWidth-18,Math.max(18,x))+'px';el.style.top=Math.min(scene.clientHeight-18,Math.max(18,y))+'px';el.classList.add('boil-moved')}
 function meterNear(p){bar.style.left=Math.min(scene.clientWidth-115,Math.max(4,p.x+40))+'px';bar.style.top=Math.max(5,Math.min(scene.clientHeight-25,p.y-20))+'px'}
 function endEffect(){cancelAnimationFrame(raf);raf=0;holdStart=0;activeStage='';bar.hidden=true;drops.hidden=true;stopBoilAudio()}
 function syncDone(){
  if(waterState.transferred){scene.classList.add('boil-mission-complete');pot.classList.add('boil-completed');bottle.classList.add('boil-bottle-full');hint.textContent='MISSION 02 COMPLETE — WATER WISE';instruction.textContent='You treated and stored the water!';phase.textContent='WATER STORED SAFELY';}
  else if(waterState.cooled){pot.classList.add('boil-cooled');hint.textContent='Drag the pot onto the bottle and hold for four seconds.';instruction.textContent='The boiled water has cooled. Fill the clean bottle.'}
  else if(waterState.boiled){pot.classList.add('boil-heated');hint.textContent='Move the pot away from the fire to cool it.';instruction.textContent='The water has boiled. Move the pot away from the fire.'}
 }
 function progressTick(now){
  if(!scene.isConnected)return;
  if(activeStage==='cool'){
   if(!coolStart)coolStart=now;
   const percent=Math.min(1,(now-coolStart)/2000);fill.style.width=(percent*100)+'%';
   if(percent>=1){endEffect();waterState.cooled=true;waterSave();syncDone();return}
   raf=requestAnimationFrame(progressTick);return;
  }
  if(!drag||!drag.inside)return;
  if(!holdStart)holdStart=now;
  const pouring=activeStage==='pour',duration=pouring?4000:5000;
  const percent=Math.min(1,(now-holdStart)/duration);fill.style.width=(percent*100)+'%';
  if(pouring){const c=center(pot);drops.style.left=(c.x-22)+'px';drops.style.top=(c.y-85)+'px'}
  if(percent>=1){
    const kind=activeStage;endEffect();drag.finished=true;
    if(kind==='heat'){
      waterState.boiled=true;waterSave();pot.classList.add('boil-heated');hint.textContent='Water boiled! Drag the pot away from the fire to cool.';instruction.textContent='Water boiled. Move the pot away from the fire.';
    }else{
      waterState.transferred=true;waterSave();syncDone();
    }
    return;
  }
  raf=requestAnimationFrame(progressTick)
 }
 function beginProgress(kind,p){
  endEffect();activeStage=kind;bar.hidden=false;fill.style.width='0%';meterNear(p);
  if(kind==='heat'){boilFireSound.play().catch(()=>{});hint.textContent='Boiling water — keep the pot over the flame.'}
  if(kind==='pour'){drops.hidden=false;boilWaterSound.play().catch(()=>{});hint.textContent='Pouring into the bottle — keep the pot above it.'}
  raf=requestAnimationFrame(progressTick);
 }
 function beginCooling(){
  endEffect();activeStage='cool';bar.hidden=false;fill.style.width='0%';meterNear(center(pot));coolStart=0;
  hint.textContent='Letting the water cool…';instruction.textContent='Cooling water (accelerated game time).';raf=requestAnimationFrame(progressTick)
 }
 function moved(e){
  if(!drag||e.pointerId!==drag.id)return;
  e.preventDefault();const s=scene.getBoundingClientRect(),p={x:e.clientX-s.left,y:e.clientY-s.top};position(pot,p.x,p.y);
  if(waterState.transferred||activeStage==='cool')return;
  if(!waterState.boiled){
    const over=inFire(p);if(over&&!drag.inside){drag.inside=true;beginProgress('heat',p)}
    else if(!over&&drag.inside){drag.inside=false;endEffect();hint.textContent='Keep the pot over the flame for five seconds.'}
    if(over)meterNear(p);
  }else if(waterState.cooled){
    const over=inBottle(p);if(over&&!drag.inside){drag.inside=true;beginProgress('pour',p)}
    else if(!over&&drag.inside){drag.inside=false;endEffect();hint.textContent='Keep the pot over the bottle to pour the water.'}
    if(over)meterNear(p)
  }
 }
 function dropped(e){
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag;drag=null;pot.classList.remove('boil-dragging');try{pot.releasePointerCapture(e.pointerId)}catch{}
  const point=center(pot);
  if(!waterState.boiled){endEffect();hint.textContent='Drag the pot onto the flame and hold for five seconds.'}
  else if(!waterState.cooled){if(!inFire(point)){beginCooling()}else{endEffect();hint.textContent='Place the pot away from the flame to start cooling.'}}
  else if(!waterState.transferred){endEffect();hint.textContent='Drag the pot over the bottle and hold for four seconds.'}
  else endEffect();
 }
 function pickup(e){if(waterState.transferred||activeStage==='cool')return;e.preventDefault();drag={id:e.pointerId,inside:false,finished:false};pot.classList.add('boil-dragging');pot.setPointerCapture(e.pointerId)}
 pot.addEventListener('pointerdown',pickup);pot.addEventListener('pointermove',moved);pot.addEventListener('pointerup',dropped);pot.addEventListener('pointercancel',dropped);
 syncDone();
 boilCleanup=()=>{endEffect();drag=null};
}

// MISSION 03 — Soap Saver. Does not modify any previously approved mission.
const SHOP_SAVE_KEY='doomsday-soap-saver-v1';
const shopItems=[
  {id:'soap',name:'Soap',file:'shop-soap.png'},
  {id:'oil',name:'Oil',file:'shop-oil.png'},
  {id:'beans',name:'Canned Beans',file:'shop-beans.png'},
  {id:'bread',name:'Bread',file:'shop-bread.png'},
  {id:'board',name:'Cutting Board & Knife',file:'shop-board.png'},
  {id:'socks',name:'Socks',file:'shop-socks.png'},
  {id:'towel',name:'Towel',file:'shop-towel.png'},
  {id:'pouch',name:'Pouch',file:'shop-pouch.png'},
  {id:'bowl',name:'Bowl',file:'shop-bowl.png'},
  {id:'tomato',name:'Tomato',file:'shop-tomato.png'},
  {id:'pasta',name:'Pasta',file:'shop-pasta.png'}
];
function readShopState(){
  try{const saved=JSON.parse(localStorage.getItem(SHOP_SAVE_KEY)||'{}');
    return {
      collected:Array.isArray(saved.collected)?[...new Set(saved.collected)].filter(x=>shopItems.some(i=>i.id===x)):[],
      visited:!!saved.visited,
      bagOpened:!!saved.bagOpened,
      soapAtPond:!!saved.soapAtPond,
      bottleAtPond:!!saved.bottleAtPond,
      rinseDone:!!saved.rinseDone,
      bottleSetDown:!!saved.bottleSetDown,
      washDone:!!saved.washDone
    };
  }catch(e){return {collected:[],visited:false,bagOpened:false,soapAtPond:false,bottleAtPond:false,rinseDone:false,bottleSetDown:false,washDone:false}}
}
const shopState=readShopState();
let victoryScheduled=false;
let victoryTimeout=null;
function scheduleVictory(){
 if(victoryScheduled||!shopState.washDone||!waterState.transferred||!firstMissionComplete())return;
 victoryScheduled=true;
 clearTimeout(victoryTimeout);
 victoryTimeout=setTimeout(showVictoryScreen,3000);
}
function saveShop(){localStorage.setItem(SHOP_SAVE_KEY,JSON.stringify(shopState));soapSync();waterSync();scheduleVictory()}
function soapPondUnlocked(){return waterState.transferred && shopState.collected.includes('soap')}
function shopBagMarkup(){return shopItems.filter(i=>shopState.collected.includes(i.id)).map(i=>`<div class="water-bag-item"><img src="assets/${i.file}" alt="${i.name}"><span>${i.name}</span></div>`).join('')}
function soapSync(){
 const list=$('#soapChecklist');if(!list)return;
 const steps=[
  {done:shopState.visited,text:'Explore the supermarket shelves.'},
  {done:shopState.collected.includes('soap'),text:'Find and collect soap.'},
  {done:shopState.collected.includes('oil'),text:'Collect oil.'},
  {done:shopState.soapAtPond&&shopState.bottleAtPond||shopState.washDone,text:'Take the soap and water bottle out at the pond.'},
  {done:shopState.rinseDone||shopState.washDone,text:'Rinse the dirty hands with water.'},
  {done:shopState.washDone,text:'Scrub with soap until the hands are clean.'}
 ];
 list.innerHTML=steps.map(step=>`<div class="water-check">${step.done?'☑':'☐'} ${step.text}</div>`).join('');
 $('#soapProgress').textContent=`${steps.filter(step=>step.done).length} / ${steps.length} COMPLETE`;
}
function supermarketEntranceMarkup(){return `<div class="location-page permanent-location supermarket-entrance"><h2>Super Market</h2><p>Search the shelves for supplies before they are gone.</p><button class="supermarket-building" id="shopEntrance" aria-label="Enter the supermarket"><img class="permanent-location-art" src="assets/location-supermarket.png" alt="Hand drawn supermarket, enter store"></button><p class="supermarket-entry-hint">CLICK THE SUPERMARKET TO ENTER</p></div>`}
function setupSupermarketEntrance(){const btn=$('#shopEntrance');if(btn)btn.onclick=()=>navigate('supermarket-shop')}
function supermarketShopMarkup(){
 const cards=shopItems.map((item)=>{const gone=shopState.collected.includes(item.id);
  return `<button type="button" class="shop-product${gone?' is-sold':''}" data-shop-item="${item.id}" ${gone?'disabled':''} aria-label="${gone?`${item.name}, out of stock`:`Collect ${item.name} and add to bag`}"><span class="shop-photo"><img src="assets/${item.file}" alt="" draggable="false"></span><span class="shop-name">${item.name}</span><span class="shop-stock">${gone?'OUT OF STOCK':'ADD TO BAG'}</span></button>`;}).join('');
 return `<section class="shop-page" aria-label="Supermarket shelves"><h2>Supermarket</h2><p>Choose supplies to add to your bag.</p><div class="shop-grid">${cards}<button type="button" class="shop-empty-space shop-fact-tile" aria-label="Reveal a funny apocalypse fact" aria-pressed="false"><span class="shop-fact-text">APOCALYPSE FACT: The world ended, but somehow the supermarket still ran out of toilet paper first.</span></button></div><p id="shopFeedback" class="shop-feedback" aria-live="polite">${shopState.collected.length} / 11 ITEMS COLLECTED</p></section>`;
}
function setupSupermarketShop(){
 shopState.visited=true;saveShop();
 const grid=$('.shop-grid');if(!grid)return;
 const factTile=grid.querySelector('.shop-fact-tile');
 if(factTile){
   factTile.addEventListener('click',()=>{
     const open=factTile.classList.toggle('fact-open');
     factTile.setAttribute('aria-pressed',String(open));
   });
   document.addEventListener('pointerdown',e=>{
     if(!factTile.contains(e.target)){
       factTile.classList.remove('fact-open');
       factTile.setAttribute('aria-pressed','false');
     }
   });
 }
 grid.addEventListener('click',e=>{
   const tile=e.target.closest('[data-shop-item]');if(!tile||tile.disabled)return;
   const id=tile.dataset.shopItem,item=shopItems.find(i=>i.id===id);
   if(!item||shopState.collected.includes(id))return;
   shopState.collected.push(id);tile.classList.add('is-sold');tile.disabled=true;
   tile.querySelector('.shop-stock').textContent='OUT OF STOCK';
   tile.setAttribute('aria-label',`${item.name}, out of stock`);
   $('#shopFeedback').textContent=`${shopState.collected.length} / 11 ITEMS COLLECTED`;
   saveShop();
 });
}

let soapPondCleanup=null;
const soapBottleSound=new Audio('assets/water.mp3');
soapBottleSound.loop=true;soapBottleSound.volume=.65;
const soapBubbleSound=new Audio('assets/bubbles.mp3');
soapBubbleSound.loop=true;soapBubbleSound.volume=.55;
function stopSoapPondAudio(){
  [soapBottleSound,soapBubbleSound].forEach(sound=>{sound.pause();sound.currentTime=0});
}
function soapPondMarkup(){
 return `<section class="water-page refined-water soap-pond-page" aria-label="Soap Saver handwashing challenge">
 <div class="water-heading"><h2>Soap Saver</h2><p id="soapPondInstruction">${shopState.washDone?'Handwashing complete.':shopState.rinseDone?'Scrub the hands with soap.':'Rinse the hands, then wash with soap.'}</p></div>
 <div class="water-scene soap-scene" id="soapPondScene">
 <img class="soap-pond-art" src="assets/location-pond.png" alt="Pond">
 <div class="soap-hands-wrap" id="soapHandsWrap"><img class="soap-hands soap-dirty" id="dirtyHands" src="assets/dirty-hands.png" alt="Dirty hands"><img class="soap-hands soap-clean" id="cleanHands" src="assets/clean-hands.png" alt="Clean hands"><img class="soap-bubbles" id="soapBubbles" src="assets/bubbles.png" alt="Soap bubbles" hidden></div>
 <img class="soap-hand-item soap-item-bottle" data-soap-item="bottle" src="assets/bottle.png" alt="Water bottle" draggable="false" role="button" aria-label="Drag the water bottle over the hands">
 <img class="soap-hand-item soap-item-soap" data-soap-item="soap" src="assets/shop-soap.png" alt="Soap" draggable="false" role="button" aria-label="Drag the soap onto the hands">
 <div class="pond-local-meter soap-local-meter" id="soapMeter" hidden><div id="soapMeterFill"></div></div>
 <img class="soap-hand-droplets" id="soapHandDroplets" src="assets/water droplets.png" alt="" hidden>
 </div>
 <div class="soap-paper-fact" id="soapPaperFact" ${shopState.washDone?'':'hidden'}>Soap is made by a chemical reaction called saponification. Soap molecules help lift oils and dirt from surfaces so water can wash them away.</div>
 <p class="ref-help soap-pond-help" id="soapPondHelp" aria-live="polite"></p>
 </section>`;
}
function setupSoapPond(){
 if(soapPondCleanup){soapPondCleanup();soapPondCleanup=null}
 const scene=$('#soapPondScene');if(!scene)return;
 const bottle=scene.querySelector('[data-soap-item="bottle"]');
 const soap=scene.querySelector('[data-soap-item="soap"]');
 const hands=scene.querySelector('#soapHandsWrap');
 const dirty=scene.querySelector('#dirtyHands');
 const clean=scene.querySelector('#cleanHands');
 const bubbles=scene.querySelector('#soapBubbles');
 const droplets=scene.querySelector('#soapHandDroplets');
 const meter=scene.querySelector('#soapMeter');
 const fill=scene.querySelector('#soapMeterFill');
 const fact=$('#soapPaperFact');
 const help=$('#soapPondHelp');
 const title=$('#soapPondInstruction');
 let drag=null,frame=0,task=null;
 // The two illustrations are on the pond scene itself; the only bag remains in the navbar.
 if(!shopState.soapAtPond||!shopState.bottleAtPond){shopState.soapAtPond=true;shopState.bottleAtPond=true;saveShop()}
 const original={bottle:[78,78],soap:[23,78]};
 function place(el,x,y){el.style.left=x+'%';el.style.top=y+'%'}
 function hideMeter(){meter.hidden=true;fill.style.width='0%'}
 function inHands(px,py){const h=hands.getBoundingClientRect(),s=scene.getBoundingClientRect();return px>=h.left-s.left+h.width*.02 && px<=h.right-s.left-h.width*.02 && py>=h.top-s.top+h.height*.02 && py<=h.bottom-s.top-h.height*.02}
 function dropSounds(){stopSoapPondAudio();droplets.hidden=true}
 function stopAction(reset=true){cancelAnimationFrame(frame);frame=0;task=null;dropSounds();soap.classList.remove('soap-scrubbing');hideMeter();if(reset&&!shopState.washDone){dirty.style.opacity='1';clean.style.opacity='0';bubbles.hidden=true;bubbles.style.opacity='0'}}
 function syncView(){
  const complete=shopState.washDone;
  if(!drag){place(soap,...original.soap);place(bottle,...original.bottle)}
  soap.hidden=complete;bottle.hidden=complete;
  fact.hidden=!complete;
  if(complete){dirty.style.opacity='0';clean.style.opacity='1';bubbles.hidden=true;title.textContent='Handwashing complete.';help.textContent='Your hands are clean. Mission 3 handwashing challenge complete.'}
  else if(!shopState.rinseDone){title.textContent='Rinse the dirty hands with water.';help.textContent='Drag the bottle over the hands and hold for 3 seconds.'}
  else if(!shopState.bottleSetDown){title.textContent='Put the water bottle down, then use soap.';help.textContent='Drag the bottle away from the hands and release it.'}
  else{title.textContent='Scrub the hands with soap.';help.textContent='Drag the soap onto the hands and keep it there for 5 seconds.'}
 }
 function startAction(kind){
  if(task&&task.kind===kind)return;
  stopAction(false);
  const duration=kind==='rinse'?3000:5000;
  task={kind,start:performance.now(),duration};
  const h=hands.getBoundingClientRect(),s=scene.getBoundingClientRect();
  meter.hidden=false;meter.style.left=Math.max(4,h.left-s.left+5)+'px';meter.style.top=(h.bottom-s.top+8)+'px';
  if(kind==='rinse'){droplets.hidden=false;soapBottleSound.currentTime=0;soapBottleSound.play().catch(()=>{})}
  else{bubbles.hidden=false;bubbles.style.opacity='.65';soap.classList.add('soap-scrubbing');soapBubbleSound.currentTime=0;soapBubbleSound.play().catch(()=>{})}
  function tick(now){
   if(!task||task.kind!==kind)return;
   const progress=Math.min(1,(now-task.start)/duration);
   fill.style.width=(progress*100)+'%';
   if(kind==='scrub'){
    dirty.style.opacity=String(1-progress);
    clean.style.opacity=String(progress);
    bubbles.style.opacity=String(Math.min(1,.35+progress*.65));
   }
   if(progress>=1){
    if(kind==='rinse'){shopState.rinseDone=true;help.textContent='Great! Move the bottle away and put it down.'}
    else{shopState.washDone=true;shopState.soapAtPond=false;shopState.bottleAtPond=false;shopState.bottleSetDown=false}
    saveShop();stopAction(false);syncView();return;
   }
   frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 function down(e){
  if(shopState.washDone)return;
  const item=e.currentTarget;
  if(item===soap&&(!shopState.rinseDone||!shopState.bottleSetDown)){help.textContent='Rinse the hands first, then place the bottle down.';return}
  e.preventDefault();
  stopAction(false);
  drag={item,pointerId:e.pointerId};
  item.setPointerCapture(e.pointerId);item.classList.add('pond-dragging');
 }
 function move(e){
  if(!drag||drag.pointerId!==e.pointerId)return;
  const s=scene.getBoundingClientRect();
  const x=Math.max(5,Math.min(95,e.clientX-s.left)),y=Math.max(5,Math.min(scene.clientHeight-5,e.clientY-s.top));
  const pctX=x/scene.clientWidth*100,pctY=y/scene.clientHeight*100;
  place(drag.item,pctX,pctY);
  const over=inHands(x,y);
  const kind=drag.item===bottle?'rinse':'scrub';
  const eligible=kind==='rinse'&&!shopState.rinseDone || kind==='scrub'&&shopState.rinseDone&&shopState.bottleSetDown&&!shopState.washDone;
  if(over&&eligible&&!task)startAction(kind);
  else if(!over&&task){stopAction();help.textContent=kind==='rinse'?'Keep the bottle over the hands for 3 seconds.':'Keep the soap over the hands for 5 seconds.'}
 }
 function up(e){
  if(!drag||drag.pointerId!==e.pointerId)return;
  const item=drag.item;drag=null;item.classList.remove('pond-dragging');
  const s=scene.getBoundingClientRect();const x=e.clientX-s.left,y=e.clientY-s.top;
  if(task)stopAction();
  if(item===bottle&&shopState.rinseDone&&!shopState.bottleSetDown&&!inHands(x,y)){
   shopState.bottleSetDown=true;saveShop();
  }
  syncView();
 }
 [bottle,soap].forEach(el=>{el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)});
 syncView();
 soapPondCleanup=()=>{stopAction();drag=null};
}
const oldBagClick=$('#waterBagBtn').onclick;
$('#waterBagBtn').onclick=function(e){
  if(shopState.collected.length && !shopState.bagOpened){shopState.bagOpened=true;saveShop()}
  oldBagClick.call(this,e);
};
soapSync();

// Phase 21: a persistent restart menu that resets only the requested mission.
// The existing map, header, inventory, and mission gameplay remain untouched.
(function initializeRestartMenu(){
 const toggle=$('#restartMenuBtn'),menu=$('#restartMenu');
 function hideRestartMenu(){menu.hidden=true;toggle.setAttribute('aria-expanded','false')}
 toggle.addEventListener('click',event=>{
   event.stopPropagation();const opening=menu.hidden;
   menu.hidden=!opening;toggle.setAttribute('aria-expanded',String(opening));
 });
 document.addEventListener('pointerdown',event=>{
   if(!event.target.closest('#restartMenuWrap'))hideRestartMenu();
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape')hideRestartMenu()});
 // When an overlay opens or the player changes location, the menu does not linger.
 window.addEventListener('hashchange',hideRestartMenu);
 const resetKeys=['doomsday-campsite','doomsday-tasks',WATER_SAVE_KEY,SHOP_SAVE_KEY];
 function currentMission(){
   const route=decodeURIComponent(location.hash.slice(1));
   if(route==='supermarket'||route==='supermarket-shop')return 3;
   if(route==='pond'&&soapPondUnlocked())return 3;
   if(route==='abandoned-house'||route==='pond')return 2;
   if(route==='campsite')return firstMissionComplete() && waterState.clothFiltered && !waterState.transferred?2:1;
   // Outside a mission location: use the mission currently shown in the dossier.
   if(waterState.transferred)return 3;
   return firstMissionComplete()?2:1;
 }
 $('#restartGameBtn').addEventListener('click',()=>{
   hideRestartMenu();
   if(!confirm('Restart the entire game? All mission progress and your survivor selection will be reset.'))return;
   clearTimeout(selectionTimer);
   [...resetKeys,'doomsday-character'].forEach(key=>localStorage.removeItem(key));
   // Keep the Phase 18 first-launch marker, so the next reload does not alter state unexpectedly.
   localStorage.setItem('doomsday-phase18-fresh-start-initialized','1');
   location.replace(location.pathname+location.search+'#home');
   location.reload();
 });
 $('#restartMissionBtn').addEventListener('click',()=>{
   hideRestartMenu();
   const mission=currentMission();
   if(!confirm(`Restart Mission 0${mission}? Only that mission's progress will be reset.`))return;
   if(mission===1){
     localStorage.removeItem('doomsday-campsite');localStorage.removeItem('doomsday-tasks');
     campsiteState=null;checked.splice(0,checked.length,false,false,false,false);renderTasks();
   }else if(mission===2){
     localStorage.removeItem(WATER_SAVE_KEY);
     Object.assign(waterState,freshWaterState());waterSync();
   }else{
     localStorage.removeItem(SHOP_SAVE_KEY);
     shopState.collected=[];shopState.visited=false;shopState.bagOpened=false;shopState.soapAtPond=false;shopState.bottleAtPond=false;shopState.rinseDone=false;shopState.bottleSetDown=false;shopState.washDone=false;
     soapSync();waterSync();
   }
   // Rebuild only the current page to reflect the fresh mission state.
   renderRoute();
 });
})();

// Global finale: begins 3 seconds after Soap Saver washing completion.
function showVictoryScreen(){
 if(!shopState.washDone||!waterState.transferred||!firstMissionComplete())return;
 if(document.getElementById('doomsdayVictory'))return;
 closeOverlays();
 const finale=document.createElement('div');
 finale.id='doomsdayVictory';
 finale.className='doomsday-victory';
 finale.setAttribute('role','dialog');
 finale.setAttribute('aria-modal','true');
 finale.setAttribute('aria-label','You won the game');
 finale.innerHTML=`<div class="victory-confetti" aria-hidden="true"></div>
   <div class="victory-blackout"></div>
   <div class="victory-message"><p class="victory-kicker">ALL THREE MISSIONS COMPLETE</p><h2>YOU WON THE GAME</h2>
   <p class="victory-copy">YOU SURVIVED DOOMSDAY</p>
   <div class="victory-actions"><button type="button" id="victoryRestartGame">RESTART GAME</button><button type="button" id="victoryRestartMission">RESTART MISSION</button></div></div>`;
 document.body.appendChild(finale);
 document.body.classList.add('victory-open');
 const layer=finale.querySelector('.victory-confetti');
 for(let i=0;i<150;i++){
   const piece=document.createElement('i');
   piece.style.setProperty('--x',((i*73.41)%100)+'%');
   piece.style.setProperty('--delay',((i*13)%37)/100+'s');
   piece.style.setProperty('--duration',(1.1+((i*29)%85)/100)+'s');
   piece.style.setProperty('--turn',(((i*23)%720)-360)+'deg');
   piece.style.setProperty('--shape',i%7===0?'50%':'0');
   layer.appendChild(piece);
 }
 const closeFinale=()=>{finale.remove();document.body.classList.remove('victory-open');victoryScheduled=false;clearTimeout(victoryTimeout)};
 finale.querySelector('#victoryRestartGame').addEventListener('click',()=>{
   // Reuse the game's existing full reset routine; only close if confirmed.
   const approved=confirm('Restart the entire game? All mission progress and your survivor selection will be reset.');
   if(!approved)return;
   clearTimeout(selectionTimer);
   ['doomsday-campsite','doomsday-tasks',WATER_SAVE_KEY,SHOP_SAVE_KEY,'doomsday-character'].forEach(key=>localStorage.removeItem(key));
   localStorage.setItem('doomsday-phase18-fresh-start-initialized','1');
   location.replace(location.pathname+location.search+'#home');location.reload();
 });
 finale.querySelector('#victoryRestartMission').addEventListener('click',()=>{
   if(!confirm('Restart Mission 03 — Soap Saver? Missions 01 and 02 will remain complete.'))return;
   clearTimeout(victoryTimeout);
   localStorage.removeItem(SHOP_SAVE_KEY);
   Object.assign(shopState,{collected:[],visited:false,bagOpened:false,soapAtPond:false,bottleAtPond:false,rinseDone:false,bottleSetDown:false,washDone:false});
   soapSync();waterSync();closeFinale();
   navigate('supermarket');
 });
 finale.querySelector('#victoryRestartGame').focus({preventScroll:true});
}

waterSync();
syncMissionGlow();
renderRoute();
