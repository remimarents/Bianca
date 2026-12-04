'use strict';
(() => {
let state=null,me=null,csrf='',busy=false,offset=0,lastRev=-1,toastTimer,dialogRoom=null,dialogTask=null,actionQueue=Promise.resolve(),lastPresence='',previousScene=null,reactionTimer;
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Audio is synthesized locally and starts only after a player gesture.
const hotelAudio=(()=>{
 let ctx=null,master=null,enabled=true,unlocked=false;const active=new Set();
 async function unlock(){unlocked=true;if(!enabled)return;try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.22;master.connect(ctx.destination)}if(ctx.state==='suspended')await ctx.resume();}catch{}}
 function stop(){active.forEach(n=>{try{n.stop()}catch{}});active.clear();}
 function tone(f,t,d,v=.2,type='sine',to=null){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(master);active.add(o);o.onended=()=>{active.delete(o);o.disconnect();g.disconnect()};o.start(t);o.stop(t+d+.03);}
 function noise(t,d,v=.15){const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),data=b.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);const n=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter();n.buffer=b;filter.type='lowpass';filter.frequency.value=1200;g.gain.value=v;n.connect(filter);filter.connect(g);g.connect(master);active.add(n);n.onended=()=>{active.delete(n);n.disconnect();filter.disconnect();g.disconnect()};n.start(t);}
 async function play(kind){if(!enabled||!unlocked||document.hidden||state?.paused)return;await unlock();if(!ctx||!enabled||ctx.state!=='running')return;const t=ctx.currentTime+.015;
  if(kind==='door'){tone(190,t,.3,.12,'triangle',330);noise(t+.3,.14,.3);tone(85,t+.32,.12,.4,'sine');}
  else if(kind==='drop'){tone(145,t,.18,.65,'sine',45);noise(t,.16,.45);tone(480,t+.15,.18,.14,'triangle',160);}
  else if(kind==='clink'){[1200,1650,2100].forEach((f,i)=>tone(f,t+i*.055,.25,.1));}
  else if(kind==='music'){const notes=[261.63,329.63,392,329.63,293.66,349.23,440,349.23,329.63,392,493.88,392,293.66,349.23,392,261.63];for(let i=0;i<32;i++){const at=t+i*.32;tone(notes[i%16],at,.27,.16,'triangle');if(i%2===0)tone(i%8<4?130.81:146.83,at,.28,.2);if(i%4===0)tone(90,at,.1,.25,'sine',40);}}
  else if(kind==='clean'){noise(t,.35,.1);noise(t+.4,.3,.08);}
  else if(kind==='garden'){tone(1400,t,.12,.09,'sine',2000);tone(1700,t+.2,.12,.07,'sine',2300);}
  else{tone(523,t,.16,.12);tone(659,t+.12,.2,.12);}
 }
 function scene(text){return /dans|musikk|fest/.test(text)?'music':/mistet|mister|falt|faller|knus|søl/.test(text)?'drop':/mat|frokost|middag|kopp|glass/.test(text)?'clink':/rydd|vask/.test(text)?'clean':/hage|blomst|fugl/.test(text)?'garden':'notice';}
 let atmosphere=null, bed=null, accentTimer=null, pendingBell=false;
 let taskScene='', knownTasks=new Set();

 // Reuse a short noise loop. The filter and occasional close sounds follow the scene.
 let view='auto', voiceBuffer=null, loadingVoices=false, voiceSource=null, voiceGain=null, voiceLevel=0;
 async function syncVoices(level){
  voiceLevel=level;
  if(!level || document.hidden || !ctx || ctx.state!=='running'){
   if(voiceSource){voiceSource.stop();voiceSource.disconnect();voiceGain.disconnect();voiceSource=null;}
   return;
  }
  if(!voiceBuffer){
   if(loadingVoices)return;
   loadingVoices=true;
   try{
    const response=await fetch('asset.php?f=dining.m4a');
    if(response.ok)voiceBuffer=await ctx.decodeAudioData(await response.arrayBuffer());
   }catch{}finally{loadingVoices=false;}
   if(voiceBuffer)syncVoices(voiceLevel);
   return;
  }
  if(!voiceSource){
   voiceSource=ctx.createBufferSource();voiceGain=ctx.createGain();
   voiceSource.buffer=voiceBuffer;voiceSource.loop=true;
   voiceGain.gain.value=0;voiceSource.connect(voiceGain);voiceGain.connect(master);
   voiceSource.start(0,ctx.currentTime%voiceBuffer.duration);
  }
  voiceGain.gain.setTargetAtTime(level,ctx.currentTime,.25);
 }
 function localAtmosphere(s,visual,sceneSound){
  const actors=[...document.querySelectorAll('.hotel-scenes [data-place]')];
  const here=actors.filter(a=>a.dataset.place===view || view==='rooms'&&a.dataset.place.startsWith('room-'));
  const chatting=actors.some(a=>a.dataset.activity==='speak')&&actors.some(a=>a.dataset.activity==='listen');
  const overview=view==='auto'||view==='overview';
  const voices=s.paused?0:chatting?(view==='dining'?.65:overview?.13:0):0;
  syncVoices(voices);
  if(overview)return sceneSound;
  if(here.some(a=>a.dataset.activity==='event'))return sceneSound;
  if(here.some(a=>a.dataset.activity==='write'))return 'write';
  if(here.some(a=>a.dataset.activity==='sleep'))return 'sleep';
  if(view==='garden')return visual.kind==='rain'?'rain':'garden';
  if(view==='dining')return here.length?'meal':'quiet';
  return view==='reception'?'lobby':'quiet';
 }
 function focus(place,moveCamera=true){
  view=place;
  const scroll=document.querySelector('.scene-scroll');
  scroll.dataset.focus=place;
  if(moveCamera){
   const room=Number(place.split('-')[1]);
   const floor=room?(room<=3?31:51):{dining:84,reception:82,garden:55}[place];
   scroll.classList.toggle('place-view',Boolean(floor));
   if(floor)scroll.style.setProperty('--focus-offset','-'+floor+'%');
  }
  if(state)update(state,document.querySelector('.hotel-scenes').dataset);
 }

 function startBed(){
  if(bed || !atmosphere || !ctx || ctx.state!=='running' || document.hidden)return;
  const settings={
   lobby:[520,.038], quiet:[260,.021], garden:[850,.037], rain:[2600,.095],
   write:[330,.022], sleep:[200,.018], meal:[700,.038], music:[580,.034], work:[920,.036]
  };
  const [cutoff,volume]=settings[atmosphere];
  const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
  const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=cutoff;
  gain.gain.setValueAtTime(0,ctx.currentTime);
  gain.gain.linearRampToValueAtTime(volume,ctx.currentTime+.35);
  source.connect(filter);filter.connect(gain);gain.connect(master);source.start();
  bed={source,filter,gain};
  function accent(){
   const t=ctx.currentTime+.02;
   if(atmosphere==='garden'){tone(1680,t,.12,.06,'sine',2210);tone(1900,t+.19,.16,.046,'sine',2350);}
   if(atmosphere==='meal'){tone(1740,t,.18,.06);tone(2260,t+.1,.15,.04);}
   if(atmosphere==='lobby'){noise(t,.11,.065);noise(t+.36,.13,.046);}
   if(atmosphere==='write'){for(const offset of [0,.16,.35,.62,.83])noise(t+offset,.10,.12);}
   if(atmosphere==='sleep'){noise(t,.72,.047);noise(t+1,.95,.036);}
   if(atmosphere==='work'){noise(t,.28,.07);noise(t+.34,.22,.05);}
   if(atmosphere==='music'){[392,494,587].forEach((f,i)=>tone(f,t+i*.33,.45,.06,'triangle'));}
   accentTimer=setTimeout(accent,4100+Math.random()*3600);
  }
  accentTimer=setTimeout(accent,1200);
 }
 function stopBed(){
  clearTimeout(accentTimer);
  if(!bed)return;
  bed.source.stop();bed.source.disconnect();bed.filter.disconnect();bed.gain.disconnect();bed=null;
 }
 let phoneTimer=null, phoneNotes=[];
 function silencePhone(){
  clearInterval(phoneTimer);phoneTimer=null;
  for(const note of phoneNotes){try{note.stop();}catch{}}
  phoneNotes=[];
 }
 function syncPhone(s){
  const wanted=s.phase==='day'&&!s.paused&&s.tasks.some(pendingPhone);
  if(!wanted||document.hidden||ctx?.state!=='running'){silencePhone();return;}
  if(phoneTimer!==null)return;
  function pulse(){
   if(document.hidden||ctx.state!=='running')return;
   for(const delay of [0,.26]){
    const t=ctx.currentTime+delay,voice=ctx.createOscillator(),gain=ctx.createGain();
    voice.type='triangle';voice.frequency.value=560;gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(.47,t+.015);gain.gain.exponentialRampToValueAtTime(.001,t+.20);
    voice.connect(gain);gain.connect(master);phoneNotes.push(voice);
    voice.onended=()=>{voice.disconnect();gain.disconnect();phoneNotes=phoneNotes.filter(n=>n!==voice);};
    voice.start(t);voice.stop(t+.21);
   }
  }
  pulse();phoneTimer=setInterval(pulse,1900);
 }
 function ring(){
  if(!pendingBell || !ctx || ctx.state!=='running' || document.hidden)return;
  pendingBell=false;
  const t=ctx.currentTime+.01;
  // Inharmonic partials give a struck desk bell its bright attack and long decay.
  tone(1080,t,1.45,.55);tone(2840,t,.71,.21);tone(4250,t,.28,.09);noise(t,.026,.17);
 }
 function update(s,visual){
  syncPhone(s);
  const day=s.phase==='day', key=[s.season,s.day,s.encounter].join(':');
  const tasks=new Set(day?(s.tasks||[]).filter(t=>!t.done).map(t=>t.id):[]);
  if(key!==taskScene)knownTasks.clear();
  if([...tasks].some(id=>!knownTasks.has(id)))pendingBell=true;
  if(!tasks.size)pendingBell=false;
  taskScene=key;knownTasks=tasks;
  const kind={rain:'rain',meal:'meal',celebrate:'music',dance:'music',garden:'garden',repair:'work',clean:'work',read:'quiet',rest:'quiet'}[visual.kind];
  const zone={dining:'meal',garden:'garden',room:'quiet'}[visual.zone];
  const local=localAtmosphere(s,visual,day?(kind||zone||'lobby'):s.phase==='planning'?'lobby':'quiet');
  const next=s.paused?null:local;
  if(next!==atmosphere){stopBed();atmosphere=next;}
  if(s.paused){stop();return;}
  startBed();ring();
 }
 async function activateAudio(){await unlock();if(state&&!state.paused)update(state,document.querySelector('.hotel-scenes').dataset);}
 document.addEventListener('pointerdown',activateAudio,{capture:true});
 document.addEventListener('keydown',activateAudio,{capture:true});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){silencePhone();syncVoices(0);stopBed();stop();if(ctx)ctx.suspend();}
  else if(unlocked&&enabled)activateAudio();
 });
 return {enable:activateAudio,isRunning:()=>ctx?.state==='running',play,scene,stop,update,focus,playEvent(kind){if(view==='overview'||view==='auto'||document.querySelector('.scene-actor[data-activity="event"]')?.dataset.place===view)play(kind);}};
})();
const colors={peach:['Fersken','#edc1a3'],mint:['Mynte','#b6d0b8'],lavender:['Lavendel','#c7b8db'],sky:['Himmel','#b2d2dc'],sunshine:['Solgul','#ead49b'],rose:['Rosa','#e2b6c2']};
const decor={flowers:['Blomster','🌷'],plant:['Grønn plante','🪴'],stars:['Stjerner','⭐'],books:['Bøker','📚'],shell:['Sesongskjell','🐚'],lantern:['Lyslykt','🏮'],butterfly:['Sommerfugl','🦋']};
const roles={fri:'Hjelper til overalt',resepsjon:'Resepsjon',rom:'Rom og pynt',hage:'Hage og aktiviteter',kjokken:'Kjøkken'};
const props={pool:['Basseng','Badeglede tiltrekker gjester. Bassenget trenger rengjøring hver dag.','🏊'],party:['Hagefest','Noen elsker musikk. Andre vil sove, og personalet blir slitnere.','🎉'],pets:['Dyregjester','En varm velkomst for dyr, men mer renhold og hensyn til allergi.','🐶'],quiet:['Rolig kveld','Personalet får overskudd. Noen gjester savner mer å gjøre.','🌙']};
const actionNames={welcome:'Du ønsket gjestene velkommen.',clean:'Litt renere og hyggeligere!',serve:'Frokosten er servert.',garden:'Gjestene fikk en hyggelig stund i hagen.'};
const guestActions={leaveTable:'Har reist seg og går fra bordet.',idle:'Oppholder seg i resepsjonen.',sleep:'Sover på rommet.',write:'Skriver et brev.',walk:'Går en tur i hagen.',speak:'Prater med en annen gjest i frokostkroken.',listen:'Lytter til samtalen i frokostkroken.',ask:'Har kommet for å be om hjelp.',calling:'Ringer til resepsjonen.'};
const activityNames={meal:'Serverer mat',garden:'Steller plantene',repair:'Reparerer',rest:'Gjør klart til hvile',celebrate:'Forbereder feiringen',arrival:'Hjelper med ankomsten',talk:'Snakker med gjestene',clean:'Rydder og vasker',read:'Finner lesestoff',craft:'Ordner hobbyaktiviteten',rain:'Hjelper i regnet',phone:'Tar imot en telefon',game:'Spiller',pet:'Er sammen med hunden',dance:'Danser'};
const placeNames={garden:'Hagen',dining:'Frokostkroken',reception:'Resepsjonen',desk:'Resepsjonen',phone:'Resepsjonsdisken',rooms:'Rommene'};
const placeLabel=p=>p?.startsWith('room-')?'Rom '+p.slice(5):placeNames[p]||'Hotellet';
const playerName=id=>state.players.find(p=>p.id===id)?.name.replace(/^Test /,'')||'';
const pendingPhone=t=>!t.done&&t.request?.channel==='phone'&&!t.request.answeredBy;
let visiblePerson=null;
function phoneTask(){return state?.phase==='day'&&state.tasks.find(pendingPhone);}
function showReception(){
 close();setSheet(false);hotelAudio.focus('reception');
 const scroll=$('.scene-scroll');scroll.classList.add('zoomed');
 scroll.scrollTo({left:.294*$('.hotel').clientWidth-scroll.clientWidth/2,behavior:'instant'});
 const phone=$('[data-identify="phone"]');phone?.focus({preventScroll:true});
}
let followTimer;
for(const event of ['pointerdown','keydown','wheel'])document.addEventListener(event,()=>clearTimeout(followTimer),{passive:true,capture:true});
function followDuty(id){
 const duty=state.duties?.[me.id];if(!duty||duty.task!==id)return;
 followTimer=setTimeout(()=>{
  if(state.duties?.[me.id]?.task!==id||state.paused||$('#dialog').open)return;
  const place=duty.to,scroll=$('.scene-scroll');
  hotelAudio.focus(place);scroll.classList.add('zoomed');
  const column=place.startsWith('room-')?(Number(place.slice(5))-1)%3:0;
  const fraction=place.startsWith('room-')?.21+column*.22:({dining:.52,garden:.84,reception:.31}[place]||.27);
  scroll.scrollTo({left:fraction*$('.hotel').clientWidth-scroll.clientWidth/2,behavior:'instant'});
 },matchMedia('(prefers-reduced-motion: reduce)').matches?0:3900);
}
async function pickUp(id){
 const task=state.tasks.find(t=>t.id===id);
 if(!task||!pendingPhone(task))return;
 await send('answerPhone',{task:id});
 if(state.tasks.find(t=>t.id===id)?.request?.answeredBy===me.id)taskDialog(id);
}
function personCard(type,id){
 dialogRoom=null;dialogTask=null;
 if(type==='phone'){
  const call=phoneTask();if(call){pickUp(call.id);return;}
  open('<h2>Resepsjonstelefonen</h2><p>Ingen innkommende anrop.</p>');return;
 }
 visiblePerson={type,id};
 let name='',activity='',location='',image='',mood=null,task=null;
 if(type==='girl'){
  name=playerName(id);const duty=state.phase==='day'&&state.duties?.[id];
  image='crew/'+({bianca:'purple',rebecca:'blue',leandra:'green'}[id])+'-talk.webp';
  const actor=document.querySelector('.crew-actor[data-girl="'+id+'"]');
  location=placeLabel(actor?.dataset.crewPlace||'desk');
  activity=duty?((activityNames[duty.kind]||'Hjelper til')+' · '+duty.title):'Tar imot gjester.';
  if(actor?.dataset.walking==='true')activity='På vei til '+location.toLowerCase()+'.';
  else if(actor?.dataset.mode==='patrol')activity='Går en runde på hotellet.';
  else if(actor?.dataset.mode==='ringing')activity='Venter ved den ringende telefonen.';
  else if(actor?.dataset.mode==='meeting')activity='Lytter til en gjest som ber om hjelp.';
  task=state.tasks?.find(t=>!t.done&&t.id===duty?.task)||state.tasks?.find(t=>!t.done&&(t.owner===id||(!t.owner&&t.request?.girl===id&&t.request.channel==='visit')));
 }else{
  const guest=state.guests.find(g=>String(g.id)===String(id)||g.name.toLowerCase()===id);
  if(guest){
   name=guest.name;image='characters/'+name.toLowerCase()+'.webp';mood=guest.mood;
   const actor=window.hotelScenes.figureFor('guest',guest.id);
   location=placeLabel(actor?.dataset.place);
   task=state.tasks?.find(t=>!t.done&&t.request?.guest===guest.id);
   activity=guestActions[actor?.dataset.activity]||activityNames[actor?.dataset.action]||'Er gjest på hotellet.';
   if(actor?.dataset.activity==='ask'&&task)activity='Spør '+playerName(task.request.girl)+' om hjelp.';
  }else{
   const node=[...document.querySelectorAll('.scene-extra')].find(el=>el.querySelector('[data-person]')?.dataset.person===id);
   name=({deskstaff:'Resepsjonist',maid:'Hotellmedarbeider'})[id]||node?.querySelector('title')?.textContent||'Besøkende';image=type==='performer'?'':'characters/'+id+'.webp';
   activity=state.event?.title||'Besøker hotellet.';location=placeLabel(window.hotelScenes.figureFor(type,id)?.dataset.place);
  }
 }
 open(`<div class="person-card">${image?`<img alt="" src="asset.php?f=${esc(image)}">`: ''}<div><span class="eyebrow">${esc(location)}</span><h2>${esc(name)}</h2><p>${esc(activity)}</p>
 ${mood===null?'':`<strong>${mood>=70?'Fornøyd':mood<45?'Misfornøyd':'Ganske fornøyd'} · ${mood} av 100</strong><meter min="0" max="100" value="${mood}" aria-label="Gjestens tilfredshet"></meter>`}
 ${task?`<button class="primary" ${pendingPhone(task)?'data-go-desk="1"':'data-task="'+esc(task.id)+'"'}>${pendingPhone(task)?'Gå til resepsjonen':'Se oppgaven'}</button>`:''}</div></div>`);
}
function identify(e){
 const target=e.target.closest?.('[data-identify]');if(!target||!state)return;
 if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;
 e.preventDefault();personCard(target.dataset.identify,target.dataset.person);
}
document.addEventListener('click',identify);
document.addEventListener('keydown',identify);

document.addEventListener('click',async e=>{if(!e.target.closest('#sound-on'))return;await hotelAudio.enable();toast(hotelAudio.isRunning()?'Lyden er på.':'Lyd kunne ikke startes. Trykk på skjermen igjen.')});
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3300)}
async function read(){try{const r=await fetch('api.php',{cache:'no-store'});const data=await r.json();if(r.status===401){location.replace('./');return}if(!r.ok||!data.ok)throw Error(data.error||'Kunne ikke hente hotellet.');receive(data);$('#connection').textContent='● Lagret og tilkoblet';}catch(e){$('#connection').textContent='Prøver å koble til igjen …';}}
let renderedRoutine=-1;
function receive(data){if(data.csrf)csrf=data.csrf;if(data.me)me=data.me;if(data.serverTime)offset=data.serverTime*1000-Date.now();if(data.state&&(!state||data.state.rev>=state.rev)){state=data.state;const presence=state.players.map(p=>p.online+':'+p.ready).join('|');if(state.rev!==lastRev||presence!==lastPresence||window.hotelScenes.sceneClockKey(state,Math.floor((Date.now()+offset)/1000))!==renderedRoutine){render();lastPresence=presence}}}
function send(action,fields={},success){actionQueue=actionQueue.then(()=>performSend(action,fields,success));return actionQueue}
function actionContext(action){return JSON.stringify([state.season,state.day,state.phase,state.paused,state.event?.id,action==='vote'?(state.proposal?.id||state.proposal?.createdAt):null])}
async function performSend(action,fields={},success){if(!state)return;busy=true;const context=actionContext(action);const id=crypto.randomUUID();try{for(let attempt=0;attempt<3;attempt++){const r=await fetch('api.php',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({action,id,rev:state.rev,...fields})});const d=await r.json();receive(d);if(r.status===409&&d.state){if(['propose','vote','small','ready','newSeason','task','answerPhone','claimTask','next'].includes(action)&&actionContext(action)!==context){toast('Hotellet har gått videre. Se på det nye valget før du trykker igjen.');return}continue;}if(!r.ok||!d.ok)throw Error(d.error||d.message||'Handlingen kunne ikke lagres.');if(action==='pause')hotelAudio.stop();if(action==='small')hotelAudio.play({welcome:'door',serve:'clink',clean:'clean',garden:'garden'}[fields.kind]);if((action==='propose'||action==='vote')&&!state.proposal&&state.history.at(-1)==='Dere arrangerte hagefest.')hotelAudio.play('music');if(success)toast(success);return}toast('Hotellet ble endret samtidig. Prøv en gang til.')}catch(e){toast(e.message)}finally{busy=false}}
function open(html){$('#dialog-body').innerHTML=html;if(!$('#dialog').open)$('#dialog').showModal()}
function close(){visiblePerson=null;dialogRoom=null;dialogTask=null;document.querySelectorAll('.editing-room').forEach(el=>el.classList.remove('editing-room'));$('#dialog').close()}
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){const r=$('#dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});$('.close-dialog').onclick=close;$('#dialog').addEventListener('close',()=>{visiblePerson=null;dialogRoom=null;dialogTask=null;document.querySelectorAll('.editing-room').forEach(el=>el.classList.remove('editing-room'))});
function options(values,current){return Object.entries(values).map(([v,t])=>`<option value="${v}" ${v===current?'selected':''}>${esc(t)}</option>`).join('')}
const hotelMeters=[['joy','Trivsel'],['cleanliness','Renhold'],['energy','Overskudd']];
const meterTimers=new Map();
function seasonProgress(s){
 if(s.phase==='planning')return 0;
 return s.phase==='day'?(s.day-1)*12+s.encounter:s.day*12;
}
function updateLedger(s){
 const parts=seasonProgress(s),mail=s.guestMail||[];
 $('#hotel-coins').textContent=s.metrics.coins;
 $('#hotel-reviews').textContent=s.fiveStarReviews??0;
 $('#hotel-progress').textContent=parts+' / 60';
 const offers=mail.filter(m=>m.stage===2).length;
 $('#hotel-mail').textContent=offers?'Hotellavisen · '+offers+' å besvare':mail.some(m=>m.stage===1)?'Hotellavisen · brev mottatt':'Hotellavisen';
 $('#hotel-mail').classList.toggle('has-mail',offers>0||mail.some(m=>m.stage===1));
 if($('#dialog').open&&$('.newspaper')&&s.rev!==lastRev)newspaper();
}
function guestLetter(m,s){
 return `<h4>Brev fra en gjest</h4>
 <p>Dere valgte «${esc(m.decision)}».</p>
 ${m.stage===0?'<p>Et brev kommer to timer etter valget.</p>':`<p>${esc(m.letter)}</p>${m.reputation?'<small>Omdømme +1</small>':''}`}
 ${m.stage===1?'<p>Gjesten har fortalt en venn om oppholdet.</p>':''}
 ${m.stage>=2?`<p>En venn har hørt om ${esc(m.topic)} og spør om å få bestille en natt.</p>`:''}
 ${m.stage===2?`<div class="choices"><button class="primary" data-mail="${esc(m.id)}" data-reply="book" ${s.paused?'disabled':''}>Ta imot bestillingen · ${Math.min(8,999-s.metrics.coins)} mynter i depositum</button>
 <button class="secondary" data-mail="${esc(m.id)}" data-reply="refer" ${s.paused?'disabled':''}>Formidle et rom på nabohotellet · omdømme +${Math.min(2,100-s.metrics.reputation)}</button></div>`:''}
 ${m.stage===3?`<p>${m.reply==='book'?'Rommet er bestilt. Depositum til hotellkassen: '+m.gain+' mynter.':'Nabohotellet tok imot bestillingen. Omdømme +'+m.gain+'.'}</p>`:''}`;
}

function renderMeters(metrics){
 const container=$('#metrics');
 if(!container.children.length){
  container.innerHTML=hotelMeters.map(([key,label])=>`<div class="metric" data-stat="${key}">
   <span class="metric-label">${label}</span>
   <div class="metric-reading"><strong></strong><span class="metric-change"></span></div>
   <div class="meter" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"><i></i></div>
   </div>`).join('');
 }
 for(const [key] of hotelMeters){
  const card=container.querySelector('[data-stat="'+key+'"]'),bar=card.querySelector('.meter');
  const value=metrics[key],previous=bar.getAttribute('aria-valuenow');
  if(previous===String(value))continue;
  bar.setAttribute('aria-valuenow',value);
  bar.setAttribute('aria-valuetext',value+' av 100');
  card.querySelector('strong').textContent=value;
  card.dataset.level=value===100?'full':value>=80?'high':value>=60?'good':value>=40?'medium':'low';
  bar.firstElementChild.style.width=value+'%';
  if(previous!==null){
   const delta=value-Number(previous),change=card.querySelector('.metric-change');
   change.textContent=(delta>0?'+':'−')+Math.abs(delta);
   change.dataset.direction=delta>0?'up':'down';
   clearTimeout(meterTimers.get(key));
   meterTimers.set(key,setTimeout(()=>{change.textContent='';},6500));
  }
 }
}
function render(){if(!state||!me)return;const s=state;$('#active-player').textContent='Du spiller som '+me.name;document.body.dataset.phase=s.phase;$('#hotel-name').textContent=s.hotelName||'Hotellet vårt';document.title=s.hotelName||'Hotellet vårt';$('.brand').setAttribute('aria-label',s.hotelName||'Hotellet vårt');$('#season').textContent=`Sesong ${s.season} · ${s.day?'Dag '+s.day+' av 5':'Før åpning'}`;$('#daydots').innerHTML=[1,2,3,4,5].map(d=>`<i class="day-dot ${d===s.day?'active':d<s.day?'done':''}"></i>`).join('');$('#phase-label').textContent={planning:'PLANLEGG SESONGEN',day:'HOTELLET ER ÅPENT',evening:'KVELD PÅ HOTELLET',finished:'SESONGEN ER FERDIG'}[s.phase];$('#scene-title').textContent={planning:'Hvilket hotell vil dere lage?',day:`${s.hotelName||'Hotellet vårt'} · Dag ${s.day}`,evening:'En ny dag venter.',finished:'Sesongen er ferdig'}[s.phase];
const sceneTime=Math.floor((Date.now()+offset)/1000);
renderedRoutine=window.hotelScenes.sceneClockKey(s,sceneTime);
window.hotelScenes.update(s,sceneTime);
$('#rooms').innerHTML=s.rooms.map((r,i)=>{const g=(s.guests||[]).find(g=>g.room===r.id);const present=g&&window.hotelScenes.figureFor('guest',g.id)?.dataset.place==='room-'+r.id;return `<button class="room" data-room="${r.id}" aria-label="Innred rom ${r.id}, ${colors[r.color][0]}, ${decor[r.decor]?.[0]||'pynt'}" style="--wall:${colors[r.color][1]}"><span class="room-tint"></span><span class="room-number">ROM ${r.id}</span><span class="room-status">${g?(g.mood>60?'♥':'☁'):'ledig'}</span><span class="room-plant"><img src="asset.php?f=activity-art/${Object.hasOwn(decor,r.decor)?r.decor:'flowers'}.webp" alt="" draggable="false"></span><span class="room-label">${g?(present?esc(g.name):'Ute av rommet'):'Trykk for å innrede'}</span></button>`}).join('');
const queue=(s.guests||[]).filter(g=>g.status==='queue').length;$('#queue').textContent=s.phase==='day'?(queue?`${queue} ${queue===1?'gjest venter':'gjester venter'}`:'Alle er sjekket inn'):'Klart for innsjekking';

hotelAudio.update(s,$('.hotel-scenes').dataset);
const pool=s.upgrades.includes('pool');$('#expansion-icon').textContent=pool?'🏊':'＋';$('#expansion-name').textContent=pool?'Bassenget':'Bygg noe sammen';$('#expansion-sub').textContent=pool?'Husk vann og renhold':'Deres store utbygging';let water=$('.pool-water');if(pool&&!water){water=document.createElement('div');water.className='pool-water';water.setAttribute('aria-label','Basseng');$('.hotel').append(water)}if(!pool&&water)water.remove();
renderMeters(s.metrics);updateLedger(s);$('#team').innerHTML=s.players.map(p=>`<div class="person ${p.online?'online':''}"><div class="avatar" aria-label="Midlertidig avatar for ${esc(p.name)}">${esc(p.name.replace('Test ','')[0])}</div>${esc(p.name)}${p.id===me.id?' · deg':''}<small>${p.ready?'✓ Klar':p.online?'På hotellet':'Ikke her nå'}</small></div>`).join('');
renderDecision();renderWorkbench();updatePeek();renderSceneEvent();$('#activity').innerHTML=s.history.slice(-3).reverse().map(t=>`<p>✦ ${esc(t)}</p>`).join('');if(dialogRoom)roomDialog(dialogRoom);if(dialogTask)taskDialog(dialogTask);if(visiblePerson&&$('#dialog').open)personCard(visiblePerson.type,visiblePerson.id);lastRev=s.rev;}
function renderDecision(){if(document.activeElement?.id==='hotel-name-input'&&state.phase==='planning')return;const s=state;let html='';if(s.paused){html=`<h2>Hotellet har pause</h2><p>Alt er lagret. Ingen oppgaver eller hendelser forsvinner mens dere er borte.</p><button class="primary" data-do="resume">Fortsett der dere slapp</button>`}else if(s.phase==='planning'){html=`<div class="section-heading"><h2>Før gjestene kommer</h2><span class="pill">Sesong ${s.season}</span></div><p>Velg stemningen, hvem dere inviterer og hva hotellet skal bruke mest krefter på.</p><label class="hotel-name-label">Hotellets navn<input id="hotel-name-input" type="text" minlength="2" maxlength="40" value="${esc(s.hotelName||'Hotellet vårt')}" autocomplete="off" aria-describedby="name-help"></label><p id="name-help" class="note">Alle som er på hotellet, trykker «Åpne hotellet» når dere er enige om planen.</p><div class="planning"><label>Hotellprofil<select data-config="profile">${options({koselig:'🌷 Koselig og hjemmekjært',luksus:'✨ Litt luksus',natur:'🌿 Tett på naturen'},s.profile)}</select></label><label>Gjester<select data-config="audience">${options({familier:'Familier med barn',venner:'Venner på tur',rolige:'Gjester som søker ro'},s.audience)}</select></label><label>Prioritering<select data-config="priority">${options({rom:'🛏 Fine rom',mat:'🥐 God mat',aktiviteter:'🎨 Aktiviteter',personale:'🤝 Uthvilt personale'},s.priority)}</select></label></div>${readyHTML('Åpne hotellet')}`}
else if(s.phase==='day'){
html=`<span class="discussion-label">💬 Felles valg</span><h2>${esc(s.event.title)}</h2>${s.event.story?`<p class="story-label">${esc(s.event.story)} · Kapittel ${s.event.storyStep} av 3</p>`:''}<p>${esc(s.event.text)}</p>`;
if(s.event.resolved){html+=`<p class="result">✓ ${esc(s.event.choices.find(c=>c.id===s.event.chosen)?.label||'Valget er tatt.')}</p>`}
else {html+=`<p class="discussion-prompt">${s.players.filter(p=>p.online).length>1?'Snakk sammen. Velg deretter på hver deres skjerm.':'Hva vil du gjøre?'}</p>`;if(!s.proposal)html+=`<div class="choices">${s.event.choices.map(c=>`<button class="choice" data-event="${c.id}" ${affordable(c.effect)?'':'disabled'}>${esc(c.label)}<small>${affordable(c.effect)?effectText(c.effect):'Ikke nok hotellmynter'}</small></button>`).join('')}</div>`;}
if(s.proposal){if(s.proposal.kind!=='event')html='<span class="discussion-label">💬 Felles forslag</span>';html+=proposalHTML();}
if(s.event.resolved&&s.tasks.every(t=>t.done)&&!s.proposal){const ready=s.players.find(p=>p.id===me.id)?.ready;html+=`<div class="ready-line"><p class="note">${s.players.filter(p=>p.online).length>1?'Fortsett når alle som er her er klare.':'Klar for neste del?'}</p><button class="primary" data-do="next" ${ready?'disabled':''}>${ready?'✓ Du er klar':s.encounter===11?'Avslutt dagen →':'Neste del av dagen →'}</button></div>`;}
}
else if(s.phase==='evening'){const n=s.newspaper.at(-1);html=`<div class="section-heading"><h2>God kveld, hotellvenner</h2><span class="pill">Dag ${s.day} ferdig</span></div><p>«${esc(n?.reactions[0]||'Takk for i dag!')}»</p>${readyHTML('Start dag '+(s.day+1))}`}
else {html=`<span class="eyebrow">HOTELLAVISEN · SESONG ${s.season}</span><h2>En hel sesong sammen!</h2><p>Gjestene har skrevet hjem. Se hva de likte, og hva dere kan gjøre annerledes neste gang.</p><div class="choices"><button class="primary" data-do="newspaper">Les hotellavisen</button><button class="secondary" data-do="newSeason">Planlegg neste sesong</button></div><p class="note">Pynten, romfargene og utbyggingen blir med videre.</p>`}const panel=$('#game-sheet'),key=[s.phase,s.day,s.encounter,s.paused].join(':');$('#decision').innerHTML=html;if(panel.dataset.scene!==key){panel.scrollTop=0;panel.dataset.scene=key;setSheet(false);}}
function readyHTML(label){const online=state.players.filter(p=>p.online),p=state.players.find(p=>p.id===me.id);return `<div class="ready-line"><small>${online.length===1?'Du spiller alene akkurat nå. Du kan starte når du er klar.':`${online.filter(p=>p.ready).length} av ${online.length} er klare. Alle som er her må være klare.`}</small><button class="primary ready-button" data-do="ready" ${p.ready?'disabled':''}>${p.ready?'✓ Du er klar':label+' →'}</button></div>`}
function affordable(e){return state.metrics.coins+(e?.coins||0)>=0}
function effectText(e){const parts=[];if(e.joy)parts.push(e.joy>0?'Mer gjesteglede':'Noen blir skuffet');if(e.cleanliness)parts.push(e.cleanliness<0?'Mer å rydde':'Lettere renhold');if(e.energy)parts.push(e.energy<0?'Krever overskudd':'Gir pusterom');if(e.coins<0)parts.push(`Bruker ${-e.coins} hotellmynter`);if(e.coins>0)parts.push(`Gir ${e.coins} hotellmynter`);if(e.reputation>0)parts.push('Godt omdømme');if(e.reputation<0)parts.push('Kan svekke omdømmet');return parts.join(' · ')}
function proposalHTML(){const p=state.proposal,isEvent=p.kind==='event',active=state.players.filter(x=>x.online),choices=isEvent?state.event.choices:[{id:'yes',label:'Ja, la oss prøve'},{id:'no',label:'Ikke denne gangen'}];const disagree=active.every(x=>p.votes[x.id])&&new Set(active.map(x=>p.votes[x.id])).size>1;return `<div class="proposal">${isEvent?'':`<h3>${esc(props[p.kind][0])}</h3>`}<div class="vote-people">${active.map(x=>`<span class="${p.votes[x.id]?'has-voted':''}">${esc(x.name.replace('Test ',''))}: ${p.votes[x.id]?'✓ valgt':'venter'}</span>`).join('')}</div><div class="choices">${choices.map(c=>`<button class="choice ${p.votes[me.id]===c.id?'selected':''}" aria-pressed="${p.votes[me.id]===c.id}" data-vote="${c.id}" ${isEvent&&!affordable(c.effect)?'disabled':''}>${esc(c.label)}${p.votes[me.id]===c.id?' ✓':''}</button>`).join('')}</div><p class="vote-note">${disagree?'Dere valgte forskjellig. Snakk sammen og prøv å bli enige.':p.votes[me.id]?'Ditt valg er lagret. Venter på de andre.':'Velg det du mener passer best.'}</p></div>`}
function renderWorkbench(){ $('#workbench').innerHTML=state.phase==='day'?`<h2>Hotellet</h2><div class="actions"><button class="choice" data-do="helpOut">Hjelp til</button><button class="choice" data-do="ideas">Foreslå noe</button><button class="choice" data-do="${state.paused?'resume':'pause'}">${state.paused?'Fortsett':'Pause'}</button></div>`:'';}
function taskList(){dialogRoom=null;dialogTask=null;open(`<h2>Oppgaver på hotellet</h2><p>Velg en oppgave. Fortell hverandre hva dere tar ansvar for.</p>${state.tasks.map(t=>`<button class="task-row" data-task="${esc(t.id)}">${t.done?'✓':'○'} ${esc(t.title)}<small>${t.done?'Fulgt opp':t.owner?'Ansvar: '+esc(state.players.find(p=>p.id===t.owner)?.name||'laget'):'Ingen har tatt ansvar ennå'}</small></button>`).join('')}`)}
function helpOut(){dialogRoom=null;dialogTask=null;const done=state.players.find(p=>p.id===me.id)?.helpedScene===state.event.id;open(`<h2>En liten hjelp underveis</h2><p>Du kan gjøre én ekstra hjelpehandling i hver del av dagen. De større oppgavene finner du under «Oppgaver».</p><div class="choices">${Object.entries({welcome:'🛎 Ønsk velkommen',clean:'🧹 Rydd',serve:'🥐 Server noe godt',garden:'🌷 Stell hagen'}).map(([kind,label])=>`<button class="choice" data-small="${kind}" ${done?'disabled':''}>${label}</button>`).join('')}</div>${done?'<p>Du har allerede hjulpet til i denne delen av dagen.</p>':''}`)}
function taskDialog(id){visiblePerson=null;dialogRoom=null;dialogTask=id;const t=state.tasks.find(t=>t.id===id);if(!t){close();return}
 if(pendingPhone(t)){open(`<h2>Telefonen ringer</h2><p>${esc(state.guests.find(g=>g.id===t.request.guest)?.name||'En gjest')} ringer resepsjonen.</p><button class="primary" data-go-desk="1">Gå til resepsjonsdisken</button>`);return;}
 open(`<span class="task-label">🔧 Praktisk oppgave</span><h2>${esc(t.title)}</h2><p>${esc(t.text)}</p>${t.request?.answeredBy?`<p>${esc(playerName(t.request.answeredBy))} tok telefonen.</p>`:t.request?.channel==='visit'?`<p>${esc(state.guests.find(g=>g.id===t.request.guest)?.name)} spør ${esc(playerName(t.request.girl))}.</p>`:''}${t.done?`<p class="result">✓ ${esc(t.result)}</p><button class="primary" data-do="closeTask">Tilbake til hotellet</button>`:`<p class="note">${t.owner?'Ansvar: '+esc(state.players.find(p=>p.id===t.owner)?.name||'laget'):'Ingen har tatt ansvar ennå.'}</p><button class="secondary" data-claim-task="${esc(t.id)}">${t.owner&&t.owner!==me.id?'Jeg overtar oppgaven':'Jeg tar denne'}</button><div class="choices">${t.choices.map(c=>`<button class="choice" data-task-answer="${c.id}" data-task-id="${esc(t.id)}" ${state.paused?'disabled':''}>${esc(c.label)}<small>${effectText(c.effect)}</small></button>`).join('')}</div>`}`)}
function roomDialog(id){const first=dialogRoom!==id,focused=document.activeElement?.dataset;dialogTask=null;dialogRoom=id;const r=state.rooms.find(r=>r.id===id);if(first){hotelAudio.focus('room-'+id);setSheet(false);const scroll=$('.scene-scroll');scroll.classList.add('zoomed');scroll.scrollTo({left:(.19+((id-1)%3)*.22)*$('.hotel').clientWidth-scroll.clientWidth/2,behavior:'instant'});}open(`<div class="room-editor"><h2>Rom ${id}</h2><div class="swatches" role="group" aria-label="Romfarge">${Object.entries(colors).map(([k,[label,color]])=>`<button class="swatch ${r.color===k?'selected':''}" style="--swatch:${color}" data-color="${k}" aria-label="${label}" aria-pressed="${r.color===k}">${r.color===k?'✓':''}</button>`).join('')}</div><div class="room-decor-options" role="group" aria-label="Pynt">${['flowers','plant','stars','books',...state.keepsakes].map(k=>`<button class="decor-option ${r.decor===k?'selected':''}" data-decor="${k}" aria-pressed="${r.decor===k}"><span aria-hidden="true">${decor[k][1]}</span><small>${decor[k][0]}</small></button>`).join('')}</div></div>`);document.querySelectorAll('[data-room]').forEach(el=>el.classList.toggle('editing-room',Number(el.dataset.room)===id));if(focused?.color)$(`[data-color="${focused.color}"]`)?.focus({preventScroll:true});else if(focused?.decor)$(`[data-decor="${focused.decor}"]`)?.focus({preventScroll:true});}
function ideas(){dialogRoom=null;dialogTask=null;open(`<div class="dialog-art">✦</div><h2>Hva skal skje på hotellet?</h2><p>Store valg avgjør dere sammen. ${state.metrics.coins} hotellmynter i kassen.</p><div class="choices">${Object.entries(props).map(([k,[name,text,emoji]])=>`<button class="choice" data-propose="${k}" ${state.proposal||(k==='pool'&&(state.upgrades.includes('pool')||state.metrics.coins<30))?'disabled':''}>${emoji} ${name}${k==='pool'?' · 30 mynter':''}<small>${text}</small></button>`).join('')}</div>`)}
function newspaperDecision(row){
 const names={joy:'Trivsel',cleanliness:'Renhold',energy:'Overskudd',coins:'Hotellmynter',reputation:'Omdømme'};
 const changes=Object.entries(row.delta||row.base||{}).map(([key,value])=>
  esc(names[key]||key)+' '+(value>0?'+':'')+esc(value)).join(' · ');
 return `<li><strong>${esc(row.title)}</strong>${row.choice?`<div>Dere valgte «${esc(row.choice)}».</div>`:''}
  ${row.outcome?`<p>${esc(row.outcome)}</p>`:''}
  ${changes?`<small>${row.base?'Grunnvirkning':'Endring'} · ${changes}</small>`:''}</li>`;
}
function newspaper(){
 dialogRoom=null;dialogTask=null;visiblePerson=null;
 const s=state;
 const letters=[...(s.guestMail||[])].reverse();
 const byDay=new Map(letters.map(m=>[m.id,m]));
 const editionIds=new Set(s.newspaper.map(n=>s.season+'-'+n.day));
 const otherLetters=letters.filter(m=>!editionIds.has(m.id));
 open(`<div class="newspaper"><span class="eyebrow">HOTELLAVISEN · SESONG ${s.season}</span><h2>${esc(s.hotelName||'Hotellet vårt')}</h2>
 ${!s.newspaper.length&&!letters.length?'<p>Første dagsutgave kommer når spilledagen er ferdig.</p>':''}
 ${otherLetters.map(m=>`<article><span class="eyebrow">SESONG ${esc(m.id.split('-')[0])} · DAG ${esc(m.id.split('-')[1])}</span><h3>${esc(m.title)}</h3>${guestLetter(m,s)}</article>`).join('')}
 ${[...s.newspaper].reverse().map(n=>`<article><span class="eyebrow">DAG ${esc(n.day)}</span><h3>${esc(n.headline)}</h3>
 ${n.ratings?.length?'<h3>Gjestenes omtaler på hotels.com</h3><ul>'+n.ratings.map(r=>'<li>'+esc(r.name)+' · '+esc(r.stars)+' av 5 stjerner</li>').join('')+'</ul>':n.reviewers?.length?'<p>Fem stjerner på hotels.com fra '+n.reviewers.map(esc).join(', ')+'.</p>':''}
 ${n.reactions.map(t=>`<blockquote>«${esc(t)}»</blockquote>`).join('')}
 <h4>Dagens valg og følger</h4><ol>${(n.reports||n.decisions?.map(title=>({title}))||[]).map(newspaperDecision).join('')}</ol>
 ${byDay.has(s.season+'-'+n.day)?guestLetter(byDay.get(s.season+'-'+n.day),s):''}</article>`).join('')}
 <h3>Hotellet i tall</h3>
 <p>Sesong ${s.season} · ${seasonProgress(s)} av 60 deler fullført. Hotellet har ${s.metrics.coins} hotellmynter, ${s.fiveStarReviews??0} femstjerners ${s.fiveStarReviews===1?'omtale':'omtaler'} på hotels.com og ${s.metrics.reputation} av 100 i omdømme.</p>
 <p>Ved dagens slutt gir hver gjest én til fem stjerner ut fra hvor fornøyd gjesten er.</p>
 <p>${[5,4,3,2,1].map(stars=>{const count=s.reviewCounts?.[stars]??(stars===5?s.fiveStarReviews??0:0);return stars+' ★ · '+count+(count===1?' omtale':' omtaler')}).join('<br>')}</p>
 ${s.metrics.energy<50?'<p>Personalet har lite overskudd. En rolig stund gir dem en pause.</p>':''}
 ${s.keepsakes.length?`<p><strong>Pynt dere har samlet</strong><br>${s.keepsakes.map(k=>decor[k][1]+' '+decor[k][0]).join(' · ')}</p>`:''}</div>
 ${s.phase==='finished'?'<div class="choices"><button class="primary" data-do="newSeason">Start en ny sesong →</button></div>':''}`);
}

$('#role-button').onclick=()=>{dialogRoom=null;dialogTask=null;const p=state.players.find(p=>p.id===me.id);open(`<div class="dialog-art">${esc(p.name.replace('Test ','')[0])}</div><h2>${esc(p.name)}s rolle</h2><p>Rollen er en avtale mellom dere. Alle kan hjelpe til overalt, og du kan bytte når du vil.</p><select id="role-select" aria-label="Min rolle">${options(roles,p.role)}</select>`)};
$('#help').onclick=()=>{dialogRoom=null;dialogTask=null;open('<iframe class="help-frame" src="help.php?embed=1" title="Slik spiller dere – spillhjelp"></iframe>')};
$('#device-button').onclick=()=>{dialogRoom=null;dialogTask=null;open(`<h2>Spill som ${esc(me.name)} på flere enheter</h2><p>Koble din egen iPhone og Chromebook til samme spiller. Hent en engangskode her. Åpne biancanoor.no/hotell/ på den andre enheten, velg «Spill på en annen enhet» og skriv inn koden.</p><p>Begge enhetene beholder tilgangen til samme karakter og hotell. Del bare koden med din egen enhet.</p><button class="primary" id="make-device-code">Hent engangskode</button><p id="device-code-message" role="status"></p><hr><p>Du trenger ikke logge ut når du bytter mellom din egen iPhone og Chromebook. Begge beholder innloggingen.</p><button class="secondary" id="logout-device">Logg ut av denne enheten</button>`)};
async function makeDeviceCode(){const button=$('#make-device-code'),message=$('#device-code-message');button.disabled=true;message.textContent='Henter kode …';try{const r=await fetch('api.php',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({action:'linkDevice'})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'Kunne ikke hente kode.');message.innerHTML=`<strong class="device-code">${esc(d.pairing.code)}</strong><span>Gyldig i 10 minutter og kan brukes én gang. Koden gir tilgang som ${esc(me.name)}.</span>`;button.textContent='Hent en ny kode';}catch(e){message.textContent=e.message}finally{button.disabled=false}}
$('#hotel-mail').onclick=newspaper;
document.addEventListener('change',e=>{if(e.target.id==='hotel-name-input'){const name=e.target.value.trim();if([...name].length<2){toast('Navnet må ha minst to tegn.');e.target.value=state.hotelName||'Hotellet vårt';}else send('configure',{hotelName:name},'Hotellnavnet er lagret.');}if(e.target.matches('[data-config]'))send('configure',{[e.target.dataset.config]:e.target.value});if(e.target.id==='role-select')send('role',{role:e.target.value},'Rollen din er lagret.')});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||!state)return;const d=b.dataset;if(d.mail){await send('answerMail',{mail:d.mail,reply:d.reply});return;}if(b.id==='logout-device'){try{const r=await fetch('api.php',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify({action:'logoutDevice'})});if(!r.ok)throw Error('Kunne ikke logge ut. Prøv igjen.');location.replace('./');}catch(error){toast(error.message)}return}if(b.id==='make-device-code'){await makeDeviceCode();return}if(d.goDesk){showReception();return;}if(d.pickUp){await pickUp(d.pickUp);return;}if(d.task){visiblePerson=null;setSheet(false);taskDialog(d.task);}else if(d.claimTask){
 await send('claimTask',{task:d.claimTask});
 if(state.tasks.find(t=>t.id===d.claimTask)?.owner===me.id){
  close();document.querySelector('[data-pan="overview"]').click();toast(playerName(me.id)+' tar oppgaven.');followDuty(d.claimTask);}
 }else if(d.taskAnswer){await send('task',{task:d.taskId,choice:d.taskAnswer});if(state.tasks.find(t=>t.id===d.taskId)?.done){close();followDuty(d.taskId);}}else if(d.do==='closeTask')close();else if(['pause','resume','next'].includes(d.do))await send(d.do);else if(d.room){hotelAudio.play('door');roomDialog(Number(d.room));}else if(d.color)await send('decorate',{room:dialogRoom,color:d.color},'Fargen er lagret.');else if(d.decor)await send('decorate',{room:dialogRoom,decor:d.decor},'Pynten er på plass.');else if(d.small){await send('small',{kind:d.small},actionNames[d.small]);if($('#dialog').open)helpOut();}else if(d.event)await send('propose',{kind:'event',choice:d.event});else if(d.vote)await send('vote',{choice:d.vote});else if(d.propose){close();await send('propose',{kind:d.propose});setSheet(true)}else if(d.do==='ready')await send('ready');else if(d.do==='tasks')taskList();else if(d.do==='helpOut')helpOut();else if(d.do==='ideas')ideas();else if(d.do==='newspaper')newspaper();else if(d.do==='newSeason'){close();await send('newSeason');}else if(d.zone){if(d.zone==='reception'&&phoneTask()){showReception();return;}const place={food:'dining',expansion:'garden'}[d.zone]||d.zone;hotelAudio.focus(place);const scroll=$('.scene-scroll');scroll.classList.add('zoomed');scroll.scrollTo({left:({dining:.57,reception:.27,garden:.85}[place])*$('.hotel').clientWidth-scroll.clientWidth/2,behavior:'instant'});hotelAudio.play(d.zone==='food'?'clink':d.zone==='garden'?'garden':'door');if(d.zone==='expansion')ideas();else{const info={reception:['🛎️','Resepsjonen','En varm velkomst gjør ventetiden hyggeligere.','welcome'],food:['🥐','Frokostkroken','God mat og litt hjelp gjør gjestene fornøyde.','serve'],garden:['🌷','Hagen','Blomster, frisk luft og en liten pause.','garden']}[d.zone];open(`<div class="dialog-art">${info[0]}</div><h2>${info[1]}</h2>${d.zone==='reception'&&phoneTask()?`<button class="primary pickup" data-pick-up="${esc(phoneTask().id)}"><img src="asset.php?f=crew/telephone.webp" alt="">Ta telefonen</button>`:''}<p>${info[2]}</p><button class="primary" data-small="${info[3]}" ${state.phase!=='day'?'disabled':''}>${{welcome:'Ønsk gjestene velkommen',serve:'Server noe godt',garden:'Stell hagen'}[info[3]]}</button>${state.phase!=='day'?'<p class="note">Åpne hotellet for å ta imot gjester.</p>':''}`)}}});
let sheetOpen=false;
function setSheet(open,mode='discussion'){sheetOpen=open;$('#game-sheet').dataset.mode=mode;$('#hotel-actions').hidden=open;$('#game-sheet').classList.toggle('collapsed',!open);$('#sheet-toggle').setAttribute('aria-expanded',String(open));$('#sheet-toggle').textContent=open?'Lukk ×':'Meny';$('#event-peek').setAttribute('aria-expanded',String(open));$('#event-peek').hidden=open;if(state)updatePeek();}
$('#sheet-toggle').onclick=()=>setSheet(!sheetOpen,'menu');
$('#event-peek').onclick=()=>{if(state.phase==='day'&&!state.paused&&state.event.resolved&&!state.proposal&&state.tasks.every(t=>t.done))send('next');else setSheet(true)};
function renderSceneEvent(){
 const marker=$('#scene-event'),s=state;marker.hidden=s.phase!=='day';
 if(s.phase==='day'){
  const text=(s.event.title+' '+s.event.text).toLowerCase();
  const garden=/hage|ute|regn|piknik|blomst|basseng/.test(text),food=/mat|frokost|middag|kake|måltid/.test(text);
  marker.style.left=(garden?84:food?57:31)+'%';marker.style.top=(garden?46:food?68:55)+'%';const icon=/pusle/.test(text)?'🧩':/bursdag|kake|feiring/.test(text)?'🎂':/regn/.test(text)?'🌧️':/brev/.test(text)?'✉️':/mat|frokost|middag/.test(text)?'🍽️':/blomst|hage/.test(text)?'🌷':/musikk|fest/.test(text)?'🎵':'💬';marker.textContent=icon;marker.classList.toggle('resolved',s.event.resolved);marker.setAttribute('aria-label',s.event.title);marker.title=s.event.title;
  const key=s.season+':'+s.day+':'+s.encounter;
  if(previousScene?.key===key){
   const changes=[['joy','♥ Trivsel'],['cleanliness','✧ Renhold'],['energy','☀ Overskudd']].flatMap(([k,label])=>{const d=s.metrics[k]-previousScene.metrics[k];return d?[label+' '+(d>0?'+':'')+d]:[]});
   const resolved=!previousScene.resolved&&s.event.resolved;
   if(changes.length||resolved){if(resolved){const choice=s.event.choices.find(c=>c.id===s.event.chosen);hotelAudio.playEvent(hotelAudio.scene(((choice?.label||'')+' '+s.event.result).toLowerCase()));}else if(changes.length)hotelAudio.play('notice');const reaction=$('#scene-reaction');reaction.textContent=(resolved?s.event.result+' ':'')+changes.join(' · ');reaction.hidden=false;clearTimeout(reactionTimer);reactionTimer=setTimeout(()=>reaction.hidden=true,10000);if(resolved)setSheet(false);}
  }
  if(previousScene&&previousScene.key!==key&&!s.event.resolved)hotelAudio.playEvent(hotelAudio.scene((s.event.title+' '+s.event.text).toLowerCase()));previousScene={key,resolved:s.event.resolved,metrics:{...s.metrics}};
 }else previousScene=null;
}
$('#scene-event').onclick=()=>setSheet(true);
function updatePeek(){const s=state,day=s.phase==='day'&&!s.paused,pending=day?s.tasks.filter(t=>!t.done):[];$('#task-peek').innerHTML=pending.filter(t=>!t.owner).map(t=>`<button class="task-chip" data-task="${esc(t.id)}"><span aria-hidden="true">🔧</span><span><small>${pendingPhone(t)?'TELEFON I RESEPSJONEN':'OPPGAVE'}</small>${pendingPhone(t)?'Det ringer':esc(t.title)}</span></button>`).join('');const peek=$('#event-peek'),complete=day&&s.event.resolved&&!s.proposal&&!pending.length;peek.hidden=sheetOpen||(day&&s.event.resolved&&!s.proposal&&!complete);peek.classList.toggle('discussion-chip',day&&!complete);peek.textContent=s.paused?'Fortsett →':s.phase==='planning'?'Planlegg hotellet →':s.phase==='evening'?'Dagen er ferdig →':s.phase==='finished'?'Hotellavisen →':complete?(s.players.find(p=>p.id===me.id)?.ready?'✓ Venter på de andre':s.encounter===11?'Avslutt dagen →':'Neste del →'):'💬 '+(s.proposal&&s.proposal.kind!=='event'?props[s.proposal.kind][0]:s.event.title);peek.disabled=!!(complete&&s.players.find(p=>p.id===me.id)?.ready);}
document.querySelectorAll('[data-pan]').forEach(button=>button.onclick=()=>{hotelAudio.focus(button.dataset.pan);setSheet(false);const scroll=$('.scene-scroll'),hotel=$('.hotel'),overview=button.dataset.pan==='overview';scroll.classList.toggle('zoomed',!overview);const fraction={overview:.5,reception:.25,rooms:.42,garden:.88}[button.dataset.pan];scroll.scrollTo({left:overview?0:hotel.clientWidth*fraction-scroll.clientWidth/2,behavior:'instant'});document.querySelectorAll('[data-pan]').forEach(b=>b.classList.toggle('active',b===button))});
// For a hand-panned view, use the centre of the visible floor plan.
const viewport=$('.scene-scroll');
let manualPan=false, panY=0;
viewport.addEventListener('pointerdown',e=>{manualPan=true;panY=e.clientY;},{passive:true});
viewport.addEventListener('wheel',e=>{manualPan=true;panY=e.clientY;},{passive:true});
viewport.addEventListener('scroll',()=>{
 if(!manualPan || !viewport.classList.contains('zoomed'))return;
 const fraction=(viewport.scrollLeft+viewport.clientWidth/2)/$('.hotel').clientWidth;
 const rect=$('.hotel').getBoundingClientRect(),height=(panY-rect.top)/rect.height;
 if(fraction<.73 && height>=.20 && height<.60){
  const col=Math.max(0,Math.min(2,Math.floor((fraction-.07)/.22)));
  hotelAudio.focus('room-'+(1+col+(height>=.40?3:0)),false);return;
 }
 hotelAudio.focus(fraction>.73?'garden':fraction>.49?'dining':fraction<.32?'reception':'rooms',false);
},{passive:true});
document.addEventListener('click',()=>{manualPan=false;},true);
document.addEventListener('focusout',e=>{if(e.target.id==='hotel-name-input')setTimeout(()=>{if(!busy&&state)renderDecision()},250)});
// Ambient activity keeps its own clock between server updates.
setInterval(()=>{
 if(!state||state.phase!=='day'||state.paused||document.hidden)return;
 const now=Math.floor((Date.now()+offset)/1000);
 if(window.hotelScenes.sceneClockKey(state,now)!==renderedRoutine)render();
},500);
read();setInterval(()=>{if(!busy&&!document.hidden)read()},2500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)read()});
})();
