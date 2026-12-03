'use strict';
// Optional preparation is client-local. It never submits an answer or awards coins.
window.CafePrep = (() => {
  const records = new Map();
  let dialog, active = null, holdFrame = 0, holdPointer = null, drag = null, suppressedClick = null;
  const timers = new Set(), touchActivations = new Map();
  const asset = (name, alt = '', cls = '') => `<img class="prep-object ${cls}" src="assets/prep/${name}.webp" alt="${esc(alt)}" draggable="false">`;
  const labels = {doughnut:'doughnut',muffin:'muffin'};
  const plurals = {doughnut:'doughnuts',muffin:'muffins'};

  // Only facts explicitly present in the public order are used. Never inspect q.answer.
  function activitiesFor(text) {
    const tasks = [];
    const bakery = text.match(/^Det står (\d+) (muffins|doughnuts) i disken\. \S+ kjøper (\d+)\./);
    if (bakery) tasks.push({id:'pack',item:bakery[2]==='muffins'?'muffin':'doughnut',count:Number(bakery[3]),label:'Pakk bakst'});
    if (/\bbolle\b/.test(text)) tasks.push({id:'heat',item:'bun',count:1,label:'Varm bolle'});
    if (/smoothie/i.test(text)) tasks.push({id:'pour',item:'pitcher',count:1,label:'Hell drikke'});
    return tasks;
  }
  function current() {
    if (room) {
      const s = lastState;
      if (!s || s.status !== 'playing' || !s.question || s.me.solved || s.me.index >= 6) return null;
      return {key:`room:${room.code}:${s.me.id}:${s.me.index}`,text:s.question.q,index:s.me.index};
    }
    if (!local) return null;
    const p = local.players[local.turn];
    if (!p || p.solved || p.index >= 6) return null;
    return {key:`local:${local.id}:${local.turn}:${p.index}`,text:p.questions[p.index].q,index:p.index};
  }
  function valid(owner = active) {
    const now = current();
    return !!owner && owner === active && now?.key === owner.context.key && now.text === owner.context.text;
  }
  function later(fn, delay) {
    const owner = active;
    const timer = setTimeout(() => {timers.delete(timer);if(valid(owner)&&!document.hidden)fn();},delay);
    timers.add(timer);
  }
  function stopHold() {
    cancelAnimationFrame(holdFrame);holdFrame=0;
    const captured=holdPointer;holdPointer=null;
    if(captured?.button.hasPointerCapture(captured.id))captured.button.releasePointerCapture(captured.id);
    dialog?.classList.remove('pouring');
    const button=dialog?.querySelector('#pourHold');
    if(button)button.setAttribute('aria-pressed','false');
  }
  function stopInteractions() {
    stopHold();
    for(const timer of timers)clearTimeout(timer);
    timers.clear();
    dialog?.querySelectorAll('.prep-flying').forEach(el=>{el.getAnimations().forEach(a=>a.cancel());el.remove();});
    if(drag){const previous=drag;drag=null;previous.ghost?.remove();previous.el.classList.remove('dragging');if(previous.el.hasPointerCapture(previous.id))previous.el.releasePointerCapture(previous.id);}
    if(active?.record.heat?.phase==='warming')active.record.heat.phase='closed';
  }
  function close() {
    stopInteractions();active=null;
    if(dialog?.open)dialog.close();
  }
  function reconcile() {
    if(active&&!valid())close();
    const b=document.querySelector('#makeOrder');
    if(b)b.disabled=!current();
  }
  function ensureDialog() {
    if(dialog)return;
    dialog=document.createElement('dialog');dialog.id='prepDialog';
    dialog.setAttribute('aria-labelledby','prepTitle');document.body.append(dialog);
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('close',()=>{if(!dialog.open){stopInteractions();active=null;}});
    dialog.addEventListener('click',e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close();});
  }
  function bind() {
    reconcile();
    const context=current(),paper=document.querySelector('.order-slip');
    if(!context||!paper||!activitiesFor(context.text).length)return;
    const controls=document.createElement('div');controls.className='prep-entry';
    controls.innerHTML='<button id="makeOrder" class="prep-launch" type="button">Lag det</button><span id="prepBadge" class="prep-badge"></span>';
    paper.append(controls);controls.querySelector('button').onclick=open;
    updateBadge();
  }
  function updateBadge() {
    const badge=document.querySelector('#prepBadge'),context=current();
    if(!badge||!context)return;
    const record=records.get(context.key),done=activitiesFor(context.text).filter(t=>record?.[t.id]?.done);
    badge.textContent=done.length?'✓ '+done.map(t=>({pack:'Pakket',heat:'Varmet',pour:'Helt opp'}[t.id])).join(' · '):'';
  }
  function open() {
    const context=current();if(!context||busy||training||document.hidden)return;
    const tasks=activitiesFor(context.text);if(!tasks.length)return;
    ensureDialog();
    if(records.get(context.key)?.text!==context.text)records.set(context.key,{text:context.text});
    while(records.size>48)records.delete(records.keys().next().value);
    const record=records.get(context.key);
    active={context,tasks,task:tasks.find(t=>!record[t.id]?.done)||tasks[0],record};
    playSound('open');render();dialog.showModal();
  }
  function taskState() {
    const id=active.task.id;
    if(!active.record[id])active.record[id]=id==='pack'?{count:0,used:[],selected:null,done:false}:id==='heat'?{phase:'empty',done:false}:{fill:0,done:false};
    return active.record[id];
  }
  // Handle a completed touch directly: mobile browsers may suppress the next
  // synthesized click after a drag. Mouse and keyboard retain native click.
  function activate(button,fn) {
    let start=null;const key=button.id||button.dataset.prepTab;
    button.onclick=e=>{if(performance.now()>=(touchActivations.get(key)||0))fn(e);};
    button.onpointerdown=e=>{if(e.pointerType==='touch')start={x:e.clientX,y:e.clientY};else touchActivations.delete(key);};
    button.onpointercancel=()=>{start=null;};
    button.onpointerup=e=>{if(e.pointerType!=='touch'||!start)return;const r=button.getBoundingClientRect(),travel=Math.hypot(e.clientX-start.x,e.clientY-start.y);start=null;
      if(travel>12||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
      e.preventDefault();touchActivations.set(key,performance.now()+500);fn(e);
    };
  }
  function say(text) {const node=dialog?.querySelector('#prepStatus');if(node)node.textContent=text;}
  function complete(message) {
    if(!valid())return;
    stopHold();taskState().done=true;updateBadge();
    dialog.classList.add('prep-complete');say(message);
    dialog.querySelectorAll('.prep-workspace button').forEach(b=>b.disabled=true);
    playSound('correct');later(close,1100);
  }
  function render() {
    if(!valid())return close();
    const t=active.task,s=taskState(),ticket=ticketDetails(active.context.text);
    const title=t.id==='pack'?`Pakk ${t.count} ${plurals[t.item]}`:t.id==='heat'?'Varm bollen':'Hell et glass smoothie';
    const instruction=t.id==='pack'?'Dra baksten til posen, eller trykk på en vare og så på posen.':t.id==='heat'?'Sett inn bollen og lukk døren.': 'Hold inne for å helle. Slipp for å stoppe, eller bruk «Hell litt».';
    dialog.className=s.done?'prep-complete':'';
    dialog.innerHTML=`<div class="prep-top"><h2 id="prepTitle">${esc(title)}</h2><button class="prep-x" id="prepClose" aria-label="Tilbake til bestillingen">×</button></div>
      <div class="prep-layout"><aside class="prep-ticket"><div>Bestilling ${active.context.index+1} · ${esc(ticket.guest)}</div><ul>${ticket.rows.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></aside>
      <section class="prep-workspace">${active.tasks.length>1?`<div class="prep-tabs" role="group" aria-label="Tilbered en del av bestillingen">${active.tasks.map(task=>`<button data-prep-tab="${task.id}" aria-pressed="${task.id===t.id}">${esc(task.label)}${active.record[task.id]?.done?' ✓':''}</button>`).join('')}</div>`:''}
      <p class="prep-instruction">${instruction}</p><div class="prep-stage prep-${t.id}" id="prepStage"></div>
      <div id="prepStatus" class="prep-status" role="status" aria-live="polite"></div><div id="prepActions" class="prep-actions"></div></section></div>
      <button id="prepBack" class="prep-back">Tilbake til bestillingen</button>`;
    activate(dialog.querySelector('#prepClose'),close);activate(dialog.querySelector('#prepBack'),close);
    dialog.querySelectorAll('[data-prep-tab]').forEach(b=>activate(b,()=>{stopInteractions();active.task=active.tasks.find(t=>t.id===b.dataset.prepTab);render();}));
    if(t.id==='pack')renderPacking();else if(t.id==='heat')renderHeating();else renderPouring();
    if(s.done){say('Dette delsteget er ferdig.');dialog.querySelectorAll('#prepActions button,.prep-stage button').forEach(b=>b.disabled=true);}
  }
  function chooseItem(index,item) {
    if(!valid()||taskState().done)return;
    const s=taskState();if(s.used.includes(index))return;
    s.selected={index,item};
    dialog.querySelectorAll('[data-pastry]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.index)===index)));
    say(`Valgt: ${labels[item]}. Trykk på posen.`);
  }
  function putInBag(index,item) {
    if(!valid())return;
    const t=active.task,s=taskState();
    if(s.done||s.count>=t.count||s.used.includes(index))return;
    if(item!==t.item){s.selected=null;say(`Velg ${plurals[t.item]} til denne bestillingen.`);dialog.querySelectorAll('[data-pastry]').forEach(b=>b.setAttribute('aria-pressed','false'));return;}
    const el=dialog.querySelector(`[data-index="${index}"]`),bag=dialog.querySelector('#bakeryBag');
    const from=el.getBoundingClientRect(),to=bag.getBoundingClientRect();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const ghost=el.querySelector('img').cloneNode();ghost.className='prep-flying';
      Object.assign(ghost.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});dialog.append(ghost);
      const motion=ghost.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${to.left+to.width*.45-from.left}px,${to.top+to.height*.2-from.top}px) scale(.35)`,opacity:0}],{duration:380,easing:'ease-in',fill:'forwards'});
      motion.onfinish=()=>ghost.remove();
    }
    s.used.push(index);s.count++;s.selected=null;el.disabled=true;el.classList.add('packed');
    dialog.querySelector('#packedCount').textContent=`${s.count} av ${t.count} pakket`;
    bag.classList.remove('bag-bounce');void bag.offsetWidth;bag.classList.add('bag-bounce');
    dialog.querySelectorAll('[data-pastry]').forEach(b=>b.setAttribute('aria-pressed','false'));
    if(s.count===t.count)complete('Posen er pakket. Tilbake til bestillingen!');else{playSound('coin');say('Velg neste bakverk.');}
  }
  function wirePastry(el) {
    el.onclick=()=>{if(suppressedClick?.el===el&&performance.now()<suppressedClick.until)return;chooseItem(Number(el.dataset.index),el.dataset.pastry);};
    el.onpointerdown=e=>{
      if(!valid()||taskState().done||e.button>0)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,el,moved:false,ghost:null};el.setPointerCapture(e.pointerId);
    };
    el.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId||!valid())return;
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7&&!drag.moved){drag.moved=true;drag.ghost=el.querySelector('img').cloneNode();drag.ghost.className='prep-flying';drag.ghost.style.width='70px';drag.ghost.style.height='70px';dialog.append(drag.ghost);el.classList.add('dragging');}
      if(drag.ghost){drag.ghost.style.left=(e.clientX-35)+'px';drag.ghost.style.top=(e.clientY-35)+'px';}
    };
    el.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const moved=drag.moved;drag.ghost?.remove();el.classList.remove('dragging');drag=null;
      if(!moved&&e.pointerType==='touch'){e.preventDefault();suppressedClick={el,until:performance.now()+500};chooseItem(Number(el.dataset.index),el.dataset.pastry);}
      if(moved){suppressedClick={el,until:performance.now()+500};const r=dialog.querySelector('#bakeryBag').getBoundingClientRect();if(e.clientX>=r.left-12&&e.clientX<=r.right+12&&e.clientY>=r.top-12&&e.clientY<=r.bottom+12)putInBag(Number(el.dataset.index),el.dataset.pastry);}
    };
    el.onpointercancel=()=>{if(drag?.el===el){drag.ghost?.remove();el.classList.remove('dragging');drag=null;}};
  }
  function renderPacking() {
    const t=active.task,s=taskState(),other=t.item==='doughnut'?'muffin':'doughnut';
    // One spare and one other pastry allow mistakes without a penalty or hidden arithmetic.
    const shelf=[...Array(t.count+1).fill(t.item),other];
    dialog.querySelector('#prepStage').innerHTML=`<div class="bakery-shelf">${shelf.map((item,i)=>`<button data-pastry="${item}" data-index="${i}" aria-label="Velg ${labels[item]} ${i+1}" aria-pressed="false" class="${s.used.includes(i)?'packed':''}" ${s.used.includes(i)?'disabled':''}>${asset(item)}</button>`).join('')}</div><button id="bakeryBag" class="bakery-bag" aria-label="Legg valgt bakverk i posen">${asset('bag','Papirpose')}<span id="packedCount">${s.count} av ${t.count} pakket</span></button>`;
    dialog.querySelectorAll('[data-pastry]').forEach(wirePastry);
    activate(dialog.querySelector('#bakeryBag'),()=>{if(s.selected)putInBag(s.selected.index,s.selected.item);else say(s.done?'Posen er pakket.':'Velg et bakverk på hyllen først.');});
    say(s.count?'Fortsett å pakke posen.':'Velg baksten fra hyllen.');
  }
  const heatSteps={empty:'Sett inn bollen',loaded:'Lukk døren',closed:'Start',warming:'Varmer …',warm:'Åpne døren',open:'Ta ut bollen',done:'Ferdig'};
  function heatAction() {
    if(!valid()||taskState().done)return;
    const s=taskState();
    if(s.phase==='empty')s.phase='loaded';else if(s.phase==='loaded')s.phase='closed';else if(s.phase==='closed'){
      s.phase='warming';playSound('open');renderHeating();
      later(()=>{s.phase='warm';playSound('coin');renderHeating();},2800);return;
    }else if(s.phase==='warm')s.phase='open';else if(s.phase==='open'){s.phase='done';renderHeating();complete('Bollen er klar. Tilbake til bestillingen!');return;}
    renderHeating();
  }
  function renderHeating() {
    const s=taskState(),closed=['closed','warming','warm'].includes(s.phase),inside=['loaded','closed','warming','warm','open'].includes(s.phase);
    dialog.querySelector('#prepStage').innerHTML=`<button class="oven-unit ${s.phase==='warming'?'oven-warming':''}" id="ovenUnit" aria-label="${heatSteps[s.phase]}" ${s.phase==='warming'||s.done?'disabled':''}>${asset(closed?'microwave-closed':'microwave-open','Mikroovn')}<span class="oven-light"></span>${inside?asset('bun','Bolle i ovnen','oven-food'):''}</button>${!inside?`<button id="heatFood" class="heat-food" aria-label="${s.done?'Bollen er ferdig':'Sett bollen inn i ovnen'}" ${s.done?'disabled':''}>${asset('bun','Bolle på tallerken')}</button>`:''}`;
    dialog.querySelector('#prepActions').innerHTML=`<button class="prep-primary" id="heatAction" ${s.phase==='warming'||s.done?'disabled':''}>${heatSteps[s.phase]}</button>`;
    activate(dialog.querySelector('#heatAction'),heatAction);activate(dialog.querySelector('#ovenUnit'),heatAction);if(dialog.querySelector('#heatFood'))activate(dialog.querySelector('#heatFood'),heatAction);
    say(s.phase==='warming'?'Det lyser i ovnen …':s.phase==='warm'?'Pling! Bollen er klar til å tas ut.':s.phase==='open'?'Ta tallerkenen ut på disken.':s.phase==='loaded'?'Bollen er inne. Lukk døren.':s.phase==='closed'?'Trykk Start.':'');
  }
  function updateFill() {
    const s=taskState(),fill=dialog.querySelector('#drinkFill');
    if(fill)fill.style.height=(s.fill*.8)+'%';
    const meter=dialog.querySelector('#pourMeter');if(meter){meter.value=s.fill;meter.textContent=Math.round(s.fill/70*100)+' %';}
    if(s.fill>=70&&!s.done){stopHold();complete('Glasset er fylt til streken. Tilbake til bestillingen!');}
  }
  function addPour(amount) {
    if(!valid()||taskState().done)return;
    taskState().fill=Math.min(70,taskState().fill+amount);updateFill();
  }
  function startPour() {
    if(!valid()||taskState().done||holdFrame||document.hidden)return;
    const pitcher=dialog.querySelector('.pour-pitcher'),stage=dialog.querySelector('#prepStage').getBoundingClientRect(),spout={left:stage.left+pitcher.offsetLeft+pitcher.offsetWidth*.87,top:stage.top+pitcher.offsetTop+pitcher.offsetHeight*.09},glass=dialog.querySelector('.pour-glass').getBoundingClientRect();
    dialog.style.setProperty('--pour-x',(glass.left+glass.width/2-spout.left)+'px');dialog.style.setProperty('--pour-y',(glass.top+glass.height*.07-18-spout.top)+'px');
    dialog.classList.add('pouring');dialog.querySelector('#pourHold').setAttribute('aria-pressed','true');
    let previous=performance.now();const owner=active;
    const tick=now=>{if(!valid(owner)||document.hidden){stopHold();return;}const delta=Math.min(80,now-previous);previous=now;addPour(delta/50);const spout=dialog.querySelector('.pitcher-spout').getBoundingClientRect(),stage=dialog.querySelector('#prepStage').getBoundingClientRect(),glass=dialog.querySelector('.pour-glass').getBoundingClientRect(),stream=dialog.querySelector('.pour-stream');Object.assign(stream.style,{left:(spout.left-stage.left-4)+'px',top:(spout.top-stage.top)+'px',height:Math.max(0,glass.bottom-glass.height*(.2+taskState().fill*.008)-spout.top)+'px'});if(!taskState().done)holdFrame=requestAnimationFrame(tick);};
    holdFrame=requestAnimationFrame(tick);
  }
  function renderPouring() {
    dialog.querySelector('#prepStage').innerHTML=`<div class="pour-pitcher">${asset('pitcher','Kanne med smoothie')}<span class="pitcher-spout"></span></div><div class="pour-stream" aria-hidden="true"></div><div class="pour-glass"><div id="drinkFill" class="drink-fill"></div>${asset('glass','Glass','glass-art')}<div class="fill-mark"><span>Hit</span></div></div>`;
    dialog.querySelector('#prepActions').innerHTML='<button class="prep-primary" id="pourHold" aria-pressed="false">Hold for å helle</button><button class="prep-secondary" id="pourStep">Hell litt</button><meter id="pourMeter" min="0" max="70" value="0" aria-label="Hvor fullt glasset er"></meter>';
    const b=dialog.querySelector('#pourHold');b.onpointerdown=e=>{if(e.button>0)return;e.preventDefault();b.setPointerCapture(e.pointerId);holdPointer={button:b,id:e.pointerId};startPour();};
    b.onpointerup=stopHold;b.onpointercancel=stopHold;b.onlostpointercapture=stopHold;
    b.onpointermove=e=>{const r=b.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)stopHold();};
    b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)startPour();}};
    b.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();stopHold();}};b.onblur=stopHold;
    activate(dialog.querySelector('#pourStep'),()=>{stopHold();addPour(14);});
    say('Fyll ett glass til den rosa streken.');updateFill();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){stopInteractions();audioPlayer.pause();if(valid())render();}});
  window.addEventListener('blur',()=>{if(active){stopInteractions();if(valid())render();}});
  window.addEventListener('pagehide',close);
  return {bind,close,reconcile,isOpen:()=>!!active,activitiesFor};
})();
