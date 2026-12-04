/* Visual scenes consume the same authoritative event/choice as the decision panel. */
window.hotelScenes=(()=>{
let svg,key='',current=null;const NS='http://www.w3.org/2000/svg';
const zones={reception:[270,505],dining:[555,505],garden:[844,350],room:[475,340]};
const kinds=new Set(['meal','garden','rain','repair','rest','celebrate','arrival','talk','clean','read','game','pet','craft','dance']);
function select(s){const e=s.event||{},choice=e.choices?.find(c=>c.id===e.chosen);const v=(e.resolved&&choice?.visual)||e.visual||{kind:'talk',zone:'reception'};return e.sourceId==='vedlikehold-14'&&v.zone==='room'?{...v,zone:'reception'}:v}
function person(i,action,mood=65,id=null,name=''){return window.hotelCharacters.sprite(id||['mia','noah','alma','oliver','ella','leo'][i%6],action,mood,name)}

// Each activity is a single photographic cutout: hands, tools and furniture share one anchor.
function frameStrip(name,frameWidth,frameHeight,count,width,height,duration,folder='activity-art'){
 // Clip one frame at a time and anchor its baseline to the floor.
 const scale=Math.min(width/frameWidth,height/frameHeight);
 const w=scale*frameWidth,h=scale*frameHeight;
 const views=Array.from({length:count},(_,i)=>`${i*frameWidth} 0 ${frameWidth} ${frameHeight}`).join(';');
 return `<svg x="${-w/2}" y="${-h}" width="${w}" height="${h}" overflow="hidden" viewBox="0 0 ${frameWidth} ${frameHeight}">
 <animate attributeName="viewBox" values="${views};0 0 ${frameWidth} ${frameHeight}" calcMode="discrete" dur="${duration}s" repeatCount="indefinite"/>
 <image href="asset.php?f=${folder}/${name}.webp" width="${count*frameWidth}" height="${frameHeight}"/></svg>`;
}
const actionFrames={"garden": [420, 418], "repair": [386, 420], "clean": [290, 420], "meal": [228, 420], "arrival": [309, 420], "celebrate": [328, 420], "game": [420, 342], "craft": [347, 420], "dance": [420, 372], "read": [379, 420], "pet": [420, 333], "rain": [283, 420], "rest": [355, 420], "talk": [306, 420]};
const activitySize={
 garden:[114,72],repair:[97,68],clean:[88,86],meal:[70,85],arrival:[80,83],
 celebrate:[99,83],game:[112,78],craft:[90,73],dance:[92,87],read:[77,72],
 pet:[86,65],rain:[83,91],talk:[93,82],rest:[86,65]
};
function activityFigure(kind){
 const [width,height]=activitySize[kind]||activitySize.talk;
 const [fw,fh]=actionFrames[kind];
 const subject=kind==='pet'?'dog':kind==='repair'?'technician':kind;
 return `<g class="realistic-character" data-character="${subject}">${frameStrip(kind,fw,fh,6,width,height,2.4)}</g>`;
}
function writer(identity){
 // The frames share the same chair, desk and baseline. Only the writing hand moves.
 return frameStrip(identity+'-write',300,360,6,72,75,1.65);
}
// Feet on the foreground path, by the gate, on the lawn path and by the gazebo.
const gardenVisitorSpots=[[820,410],[899,481],[975,329],[798,291]];
const extraSpots={reception:[[155,524],[440,524],[112,532],[405,532]],dining:[[478,526],[735,524],[690,532],[505,534]],room:[[400,330],[560,330],[300,330],[650,330]]};
function roomFloor(id){
 const column=(id-1)%3;
 return [[184,407,623][column],id<=3?208:322];
}
const cast={garden:['mia'],repair:['noah'],clean:['alma'],meal:['oliver'],arrival:['ella'],celebrate:['leo'],game:['mia','noah'],craft:['oliver'],dance:['ella','leo'],read:['noah'],pet:['mia'],rain:['alma'],rest:['mia'],talk:['deskstaff','maid']};
// Garden walks: feet position and how far (and which way) the stroll goes.
const walkSpots=[[792,306,75],[899,470,-70],[958,330,-75],[815,412,60]];
function guestActivity(g,i,position){
 const home=g.room||i+1;
 const [x,y]=roomFloor(home);
 if(position===6)return {kind:'idle',place:'reception',at:[372,520]};
 if(position===1)return {kind:'sleep',place:'room-'+home,at:[x+9,y-13]};
 if(position===2)return {kind:'write',place:'room-'+home,at:[x+37,y]};
 if(position===3){const [wx,wy,dx]=walkSpots[i%walkSpots.length];return {kind:'walk',place:'garden',at:[wx,wy],dx};}
 // Two café tables: 4 and 5 at the first, 7 and 8 at the second.
 if(position===7||position===8)return {kind:position===7?'speak':'listen',place:'dining',at:[position===7?645:695,497]};
 return {kind:position===4?'speak':'listen',place:'dining',at:[position===4?538:600,515]};
}
// Norwegian hour of the day for a unix time in seconds.
function osloHour(now){return Number(new Intl.DateTimeFormat('en-GB',{hour:'numeric',hour12:false,timeZone:'Europe/Oslo'}).format(new Date(now*1000)))%24}
function isNight(now){const h=osloHour(now);return h>=22||h<7;}
// How dark the scene is: 0 by day, about .6 at night, with dawn and dusk in between.
function darkness(now){const h=osloHour(now);return h>=22||h<6?.62:h<7?.45:h<8?.2:h<19?0:h<20?.12:h<21?.28:.45;}
// Night: sleep. Meals: up to four guests at two tables. Evening and day: a mix of
// writing, café, garden walks and the lobby, rotating every quarter hour so no two guests share a seat.
function dailyRhythm(g,i,now){
 const h=osloHour(now),turn=Math.floor(now/900),day=Math.floor(now/86400);
 if(h>=22||h<7)return guestActivity(g,i,1);
 const meal=(h>=7&&h<9)||(h>=17&&h<19);
 const roles=meal?[4,5,7,8,2,2]:h>=19?[2,7,8,1,2,1]:[3,2,4,3,5,6];
 return guestActivity(g,i,roles[(i+(meal?day:turn))%roles.length]);
}
function dailyFigure(kind,body,identity,guest,activity={},now=0){
 if(kind==='sleep')return `<g class="realistic-character"><image href="asset.php?f=characters/${identity}-sleep.webp" x="-72" y="-35" width="88" height="42" preserveAspectRatio="none"/><animateTransform attributeName="transform" type="scale" values="1 1;1 1.008;1 1" dur="4.8s" repeatCount="indefinite"/></g>`;
 if(kind==='write')return writer(identity);
 if(kind==='walk'){
  // Start the loop where the clock says, so a redraw does not jump the stroll back to its start.
  const d=(activity.dx??75)/75,f=Math.sign(d)||1,t=`-${(now%21).toFixed(1)}s`;
  return `<g><animateTransform attributeName="transform" type="translate" values="0 0;${55*d} -12;${75*d} -11;${46*d} 0;0 0" keyTimes="0;.36;.49;.70;1" begin="${t}" dur="21s" repeatCount="indefinite"/>
 <g><animateTransform attributeName="transform" type="scale" values="${f} 1;${-f} 1;${f} 1" keyTimes="0;.49;1" calcMode="discrete" begin="${t}" dur="21s" repeatCount="indefinite"/>
 <g><animateTransform attributeName="transform" type="rotate" values="-1;1;-1" dur=".9s" repeatCount="indefinite"/>${frameStrip(identity+'-walk',164,240,4,49,70,.95)}${hit('guest',guest.id,guest.name)}</g></g></g>`;
 }
 if(kind==='speak'||kind==='listen')return `<g transform="scale(${kind==='speak'?1.46:-1.46} 1.46)"><g>
 <animateTransform attributeName="transform" type="rotate" values="0;0;3;0;-1;0;0" keyTimes="0;.18;.25;.33;.41;.48;1" begin="-${((now+(kind==='speak'?0:3.5))%7).toFixed(1)}s" dur="7s" repeatCount="indefinite"/>${body}</g></g>`;
 return body;
}
// A guest on the phone holds a handset that rings.
function phoneInHand(){return `<g class="handset" transform="translate(6 -58)"><text font-size="10" text-anchor="middle">📞</text><animateTransform attributeName="transform" type="rotate" values="-12;12;-12" dur=".35s" repeatCount="indefinite" additive="sum"/></g>`;}
// A short greeting when one of the girls arrives where the guest is.
function hello(lobby=false){return `<g class="hello" transform="translate(0 -84) scale(${lobby?.65:1})"><rect x="-15" y="-10" width="30" height="13" rx="6.5"/><text text-anchor="middle" y="0">Hei!</text><set attributeName="display" to="none" begin="6s" fill="freeze"/></g>`;}
// Fade a figure in when it changes floor, instead of popping into place.
function arrival(previous,[x,y],i){
 const same=previous&&Math.abs(previous[1]-y)<12;
 const o=same?previous:[x,y];
 const moved=previous&&(Math.abs(previous[0]-x)>2||Math.abs(previous[1]-y)>2);
 return `<animateMotion dur="${2+i*.25}s" path="M${o[0]},${o[1]} Q${o[0]},${y} ${x},${y}" fill="freeze"/>`+(moved&&!same?'<animate attributeName="opacity" values="0;1" dur=".9s" fill="freeze"/>':'');
}
// Night light: the whole scene darkens, the outside more than the lit interior, and lamps glow.
const lamps=[[90,164],[319,164],[531,164],[90,273],[319,277],[531,274],[221,400],[348,384],[588,391],[625,391],[663,391],[47,389],[741,389],[803,424],[949,424],[949,340]];
function nightLight(now){
 const d=darkness(now);
 if(!d)return '';
 const warm=d<.3?`<rect width="1000" height="563" fill="#ff9d5c" opacity="${(.14-d/4).toFixed(2)}" style="mix-blend-mode:soft-light"/>`:'';
 return `<g class="daylight" pointer-events="none" aria-hidden="true"><defs><radialGradient id="lamp-glow"><stop offset="0" stop-color="#ffd890" stop-opacity=".95"/><stop offset=".45" stop-color="#ffc46a" stop-opacity=".35"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></radialGradient></defs>
 ${warm}<rect width="1000" height="563" fill="#1c2452" opacity="${(d*.62).toFixed(2)}" style="mix-blend-mode:multiply"/>
 <filter id="night-soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="9"/></filter>
 <path d="M-40 -40H1040V603H-40Z M66 120H746V528H66Z" fill-rule="evenodd" fill="#141c45" opacity="${(d*.55).toFixed(2)}" filter="url(#night-soft)" style="mix-blend-mode:multiply"/>
 <g style="mix-blend-mode:screen" opacity="${Math.min(1,d*1.6).toFixed(2)}">${lamps.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="34" fill="url(#lamp-glow)"/>`).join('')}</g></g>`;
}

const girlColors={bianca:'purple',rebecca:'blue',leandra:'green'};
const homes={bianca:[136,511],rebecca:[193,510],leandra:[357,509]};
const taskPoses={garden:'garden',repair:'repair',clean:'clean',meal:'meal',arrival:'arrival',read:'read',rest:'rest',talk:'talk',rain:'rain',craft:'craft',celebrate:'celebrate'};
function deskPoint(place,id){
 const index=Object.keys(homes).indexOf(id),lane=Math.max(0,index)*30;
 if(place?.startsWith('room-')){const [x,y]=roomFloor(Number(place.slice(5)));return [x+22+lane,y+7];}
 // In the lobby and café the girls are drawn large, so they get well separated spots there.
 const spread=[[238,517],[355,521],[404,527]][Math.max(0,index)%3],cafe=[[468,526],[512,530],[556,527]][Math.max(0,index)%3];
 const points={phone:[317,502],garden:[791+lane,367],dining:cafe,reception:spread};
 return points[place]||homes[id]||homes.bianca;
}
function badge(x,y,text){
 return `<g class="nameplate" transform="translate(${x} ${y})"><rect x="-22" y="-9" width="44" height="12" rx="5"/><text text-anchor="middle">${text}</text></g>`;
}
function hit(type,id,label,x=-17,y=-65,width=34,height=68){
 return `<rect class="figure-hit" role="button" tabindex="0" aria-label="${label}" data-identify="${type}" data-person="${id}" x="${x}" y="${y}" width="${width}" height="${height}" rx="5"/>`;
}
function girlImage(id,pose){
 if(!['walk1','walk2','talk','phone'].includes(pose))return frameStrip(girlColors[id]+'-'+pose,250,250,4,74,74,1.8,'crew');
 return `<image x="-34" y="-73" width="68" height="73" preserveAspectRatio="xMidYMax meet" href="asset.php?f=crew/${girlColors[id]}-${pose}.webp"/>`;
}
function guestHit(guest,activity,kind){
 if(activity==='walk')return '';
 if(activity==='leaveTable')return hit('guest',guest.id,guest.name,-30,-111,60,114);
 if(activity==='sleep')return hit('guest',guest.id,guest.name,-74,-40,94,48);
 return hit('guest',guest.id,guest.name,-24,-74,48,78);
}
// Scale the whole figure, including its hit target, around its feet on the lobby floor.
function atLobbyScale(place,content){
 return ['reception','desk','phone'].includes(place)?`<g transform="scale(1.58)">${content}</g>`:content;
}
const patrolStops=['reception','room-4','room-5','room-6','room-3','room-2','room-1','dining','garden'];
// The girls are children: a little smaller than the adult guests at the same depth.
// The lobby floor is drawn closer to the viewer than the rooms and the garden.
function crewScale([x,y]){return x>750?.9:y>415?1.42:.92;}
// What she does once she gets there.
function kindAt(place){return place?.startsWith('room-')?'clean':place==='dining'?'meal':place==='garden'?'garden':'talk';}
// Outside the playing day the girls keep a calm rhythm of their own: reading, a snack,
// the garden and the desk, a quarter hour each. At night only girls who are online are shown.
const restSpots=['reception','dining','garden','reception'],restKinds=['read','meal','garden','talk'];
function crewRhythm(s,id,now){
 const girl=(s.players||[]).find(p=>p.id===id);
 if(isNight(now)&&!girl?.online)return {hidden:true};
 const index=Math.max(0,Object.keys(homes).indexOf(id)),turn=Math.floor(now/900),slot=(turn+index)%4;
 return {mode:'rhythm',kind:restKinds[slot],to:restSpots[slot],from:restSpots[(slot+3)%4],at:turn*900};
}
const landings=[[425,511],[382,329],[425,215]];
function crewJourney(origin,destination){
 const points=[origin];
 const add=p=>{const last=points.at(-1);if(last[0]!==p[0]||last[1]!==p[1])points.push(p);};
 const garden=p=>p[0]>750;
 const floor=p=>garden(p)?0:p[1]<270?2:p[1]<415?1:0;
 if(garden(origin)&&!garden(destination)){add([900,479]);add([885,515]);}
 const from=floor(origin),to=floor(destination);
 if(from!==to){
  const direction=Math.sign(to-from);
  for(let level=from;level!==to+direction;level+=direction)add(landings[level]);
 }
 if(!garden(origin)&&garden(destination)){add([885,515]);add([900,479]);}
 add(destination);
 const length=points.reduce((sum,p,i)=>i?sum+Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0,0);
 return {points,duration:Math.ceil(length/32)};
}
function travelTime(from,to,id){return crewJourney(deskPoint(from,id),deskPoint(to,id)).duration;}
const visitDurations=new Map();
function crewPlan(s,id,now){
 if(s.phase!=='day')return crewRhythm(s,id,now);
 const duty=s.duties?.[id];
 const firstVisit=duty?travelTime(duty.from,duty.to,id)+8:0;
 const returns=duty&&duty.finishedAt>=duty.at+firstVisit;
 const visit=returns?{...duty,at:duty.finishedAt}:duty;
 const recorded=visitDurations.get(id);
 const duration=visit&&recorded?.key===crewKey(visit)?recorded.duration:firstVisit-8;
 const end=duty?Math.max(visit.at+Math.max(duration,firstVisit-8)+8,(duty.finishedAt??0)+8):0;
 if(duty&&now<end){
  // A choice made after the first visit sends her back to carry it out.
  return visit;
 }
 const request=(s.tasks||[]).find(t=>!t.done&&!t.owner&&t.request?.girl===id&&
   (t.request.channel==='visit'||!t.request.answeredBy));
 // At night a girl who is not playing is home asleep, unless a guest is waiting for her.
 if(isNight(now)&&!request&&!(s.players||[]).find(p=>p.id===id)?.online)return {hidden:true};
 const start=Math.max(s.event?.activityStartedAt??now,end);
 if(request){
  const to=request.request.channel==='phone'?'phone':'reception';
  return {to,from:duty?.to||'desk',at:Math.max(start,request.request.at),
   mode:to==='phone'?'ringing':'meeting',kind:'talk',task:request.id};
 }
 // Rooms with a guest are private: the patrol tidies only free rooms and the shared spaces.
 const occupied=new Set((s.guests||[]).map(g=>'room-'+g.room));
 const route=patrolStops.filter(p=>!occupied.has(p));
 const startIndex=route.indexOf(duty?.to);
 const offset=startIndex>=0?startIndex+1:Math.max(0,Object.keys(homes).indexOf(id))*3;
 const stops=route.map((_,i)=>route[(i+offset)%route.length]);
 let from=duty?.to||'desk',at=start;
 const first=travelTime(from,stops[0],id)+7;
 if(now>=at+first){
  const cycle=stops.reduce((sum,to,i)=>sum+travelTime(stops[(i+stops.length-1)%stops.length],to,id)+7,0);
  at+=first+Math.floor((now-at-first)/cycle)*cycle;
  from=stops[0];
  stops.push(stops.shift());
 }
 for(const to of stops){
  const next=at+travelTime(from,to,id)+7;
  if(now<next)return {mode:'patrol',kind:kindAt(to),from,to,at};
  from=to;at=next;
 }

}
function sceneClockKey(s,time){
 const now=s.paused?(s.mailPauseAt??time):time;
 return [routineStep(s,now),'rhythm:'+Math.floor(now/900)+':'+osloHour(now),...(s.players||[]).map(g=>{
  const plan=crewPlan(s,g.id,now);
  if(plan?.hidden)return 'hidden';
  return plan?[plan.mode||plan.kind,plan.to,plan.at,now-plan.at<(crewOrigins.get(g.id)?.key===crewKey(plan)?crewOrigins.get(g.id).journey.duration:travelTime(plan.from,plan.to,g.id))].join('/'):'';}
 )].join('|');
}
const crewOrigins=new Map();
function crewKey(duty){return [duty?.at,duty?.to,duty?.mode,duty?.task].join(':');}
function teamFigure(girl,duty,now){
 const id=girl.id,[x,y]=deskPoint(duty?.to,id);
 const key=crewKey(duty);
 let last=crewOrigins.get(id);
 if(!last||last.key!==key){
  let origin=deskPoint(duty?.from,id);
  const old=svg.querySelector('.crew-actor[data-girl="'+id+'"] > g');
  if(old&&last&&now-(duty?.at??0)<4){
   const matrix=svg.getCTM().inverse().multiply(old.getCTM());
   origin=[matrix.e,matrix.f];
  }
  last={key,origin,journey:crewJourney(origin,[x,y])};crewOrigins.set(id,last);
  if(duty&&!duty.mode)visitDurations.set(id,{key,duration:last.journey.duration});
 }
 const [ox,oy]=last.origin;
 const pose=taskPoses[duty?.kind]||(duty?.kind==='phone'?'phone':'talk');
 const age=Math.max(0,now-(duty?.at||0));
 const walk=!!duty&&age<last.journey.duration&&(x!==ox||y!==oy)&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const name={bianca:'Bianca',leandra:'Leandra',rebecca:'Rebecca'}[id];
 let movement='',figure=girlImage(id,pose),sizing='';
 if(walk){
  const {points,duration}=last.journey;
  const path=points.map(([px,py],i)=>(i?'L':'M')+(px-x)+' '+(py-y)).join(' ');
  movement=`<animateMotion path="${path}" begin="-${age}s" dur="${duration}s" fill="freeze"/>`;
  const remaining=duration-age;
  const lengths=points.slice(1).map(([px,py],i)=>Math.hypot(px-points[i][0],py-points[i][1]));
  const total=lengths.reduce((sum,n)=>sum+n,0);
  let distance=0;
  const times=lengths.map(n=>{const t=distance/total;distance+=n;return t;});
  // Shrink or grow smoothly on the stairs, so she matches the floor she is on.
  sizing=`<animateTransform attributeName="transform" type="scale" values="${points.map(p=>crewScale(p).toFixed(3)).join(';')}" keyTimes="${times.concat(1).join(';')}" begin="-${age}s" dur="${duration}s" fill="freeze"/>`;
  const directions=lengths.map((_,i)=>points[i+1][0]<points[i][0]?'-1 1':'1 1');
  const facing=`<animateTransform attributeName="transform" type="scale" calcMode="discrete" values="${directions.concat(directions.at(-1)).join(';')}" keyTimes="${times.concat(1).join(';')}" begin="-${age}s" dur="${duration}s" fill="freeze"/>`;
  figure=`<g>${facing}<set attributeName="display" to="none" begin="${remaining}s" fill="freeze"/>
   <g>${girlImage(id,'walk1')}<animate attributeName="opacity" values="1;0" calcMode="discrete" dur=".65s" repeatCount="indefinite"/></g>
   <g>${girlImage(id,'walk2')}<animate attributeName="opacity" values="0;1" calcMode="discrete" dur=".65s" repeatCount="indefinite"/></g></g>
   <g display="none"><set attributeName="display" to="inline" begin="${remaining}s" fill="freeze"/>${figure}</g>`;
 }
 return `<g class="crew-actor" data-depth="${y}" data-girl="${id}" data-crew-place="${duty?.to||'desk'}" data-mode="${duty?.mode||'duty'}" data-arrival="${walk?duty.at+last.journey.duration:now}" data-walking="${walk}" data-pose="${pose}" transform="translate(${x} ${y})"><g>${movement}<g transform="scale(${crewScale([x,y])})">${sizing}${figure}${hit('girl',id,name,-23,-72,46,84)}</g>${badge(0,8,name)}</g></g>`;
}

// Each visit has time to talk, walk away from the chairs and do something elsewhere.
function routineClock(s,now){
 if(s.phase!=='day'||!s.event?.activityStartedAt)return 0;
 const time=s.paused?(s.mailPauseAt??now):now;
 return Math.max(0,time-s.event.activityStartedAt);
}
function routineStep(s,now){
 const elapsed=routineClock(s,now),within=elapsed%30;
 return Math.floor(elapsed/30)*3+(within<18?0:within<23?1:2);
}
function update(s,now=Math.floor(Date.now()/1000)){if(!svg){svg=document.createElementNS(NS,'svg');svg.classList.add('hotel-scenes');svg.setAttribute('viewBox','0 0 1000 563');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','group');document.querySelector('.hotel').append(svg);document.addEventListener('visibilitychange',()=>pause(current));matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>pause(current));}const newEvent=current?.event?.id!==s.event?.id;current=s;const beat=routineStep(s,now),step=Math.floor(beat/3),diningPhase=beat%3;const v=select(s);const kind=kinds.has(v.kind)?v.kind:'talk',zone=kind==='garden'?zones.garden:zones[v.zone]||zones.reception;const next=[sceneClockKey(s,now),s.season,s.day,s.encounter,s.phase,s.event?.chosen,kind,v.zone,JSON.stringify(s.duties),JSON.stringify(s.guests?.map(g=>[g.id,g.name,g.room])),s.players?.map(p=>p.online).join(','),JSON.stringify((s.tasks||[]).map(t=>[t.owner,t.request])),(s.tasks||[]).filter(t=>t.done).map(t=>t.id).join(',')].join(':');if(next===key){pause(s);return}const origins=Object.fromEntries([...svg.querySelectorAll('.scene-actor')].map(el=>{const m=svg.getCTM().inverse().multiply(el.getCTM());return [el.dataset.guest,[m.e,m.f]]}));key=next;svg.dataset.kind=kind;svg.dataset.zone=kind==='garden'?'garden':v.zone;svg.dataset.resolved=String(!!s.event?.resolved);svg.setAttribute('aria-label',(s.event?.title||'Gjester på hotellet')+(s.event?.resolved?' – '+(s.event.choices?.find(c=>c.id===s.event.chosen)?.label||''):''));
let html='';
 const time=s.paused?(s.mailPauseAt??now):now;
 const nightNow=isNight(now),clockRules=nightNow||osloHour(now)>=19;
 const plans=Object.fromEntries((s.players||[]).map(p=>[p.id,crewPlan(s,p.id,time)]));
 // Places a girl has just reached: the guests there greet her.
 const greeted=new Set(Object.entries(plans).filter(([id,p])=>{if(!p||p.hidden||!p.to)return false;const a=time-p.at-travelTime(p.from,p.to,id);return a>=0&&a<8;}).map(([,p])=>p.to==='desk'||p.to==='phone'?'reception':p.to));
 if(s.phase==='day'){
 const weather=kind==='rain';if(weather)html+=`<g class="rain" stroke="#d3e7fa" stroke-width=".55" opacity=".44">${Array.from({length:26},(_,i)=>`<path style="animation-delay:-${i*.13}s" d="M${775+i*8} ${230+(i%5)*21}l-2 6"/>`).join('')}</g>`;
 const guests=s.guests||[];
 const byName=new Map(guests.map(g=>[g.name.toLowerCase(),g]));
 const requestFor=g=>s.tasks?.find(t=>!t.done&&!t.owner&&t.request?.guest===g.id&&(t.request.channel==='visit'||t.request.channel==='phone'&&!t.request.answeredBy));
 const eventKind=kind==='pet'&&s.event?.sourceId==='hund'&&!window.hotelCharacters.extras(s.event,v).includes('dog')?'talk':kind;
 const members=cast[eventKind];
 const guestsInScene=new Set();
 // The event's own scene plays by day; at night the hotel sleeps, while the choice waits.
 if(step===0&&!nightNow&&members.every(id=>['deskstaff','maid'].includes(id)||(byName.has(id)&&!requestFor(byName.get(id))))){
  const home=byName.get(members[0])?.room||1;
  const place=kind==='garden'?'garden':v.zone==='room'?'room-'+home:v.zone||'reception';
  const [rx,ry]=roomFloor(home);
  const [x,y]=v.zone==='room'&&kind!=='garden'?[rx+39,ry+7]:place==='dining'?[472,518]:zone;
  const width=activitySize[eventKind][0];
  const hits=members.map((id,i)=>{
   const g=byName.get(id);
   if(g)guestsInScene.add(g);
   return hit(g?'guest':'performer',g?.id||id,g?.name||id,-width/2+i*width/members.length,-72,width/members.length,77);
  }).join('');
  html+=`<g class="scene-actor" data-place="${place}" data-depth="${y}" data-activity="event" data-action="${eventKind}" transform="translate(${x} ${y})">${atLobbyScale(place,activityFigure(eventKind)+hits)}</g>`;
 }
 const rotated=guests.map((_,i)=>guests[(i+(s.encounter||0)+2*step+Math.floor(step/3))%guests.length]).filter(g=>!guestsInScene.has(g)&&!requestFor(g));
 // After tending the pots, Mia walks out along the garden path.
 const gardenWalk=kind==='garden'&&step===1?byName.get('mia'):null;
 const miaIndex=rotated.indexOf(gardenWalk);
 if(miaIndex>=0&&rotated.length>=3)[rotated[2],rotated[miaIndex]]=[rotated[miaIndex],rotated[2]];
 (s.guests||[]).forEach((g,i)=>{
  const request=requestFor(g);
  const visiting=request?.request.channel==='visit',calling=request?.request.channel==='phone'&&!request.request.answeredBy;
  if(guestsInScene.has(g))return;
  const slot=rotated.indexOf(g);
  const seatStart=Math.min(3,rotated.length-2);
  const atTable=slot>=0&&seatStart>=0&&slot>=seatStart&&slot<seatStart+2;
  // Evening and night follow the clock, as outside the playing day. Calls and visits still come first.
  const activity=clockRules&&!request?dailyRhythm(g,i,now):guestActivity(g,i,atTable?4+slot-seatStart:slot+1);
  if(!(clockRules&&!request)&&(activity.kind==='speak'||activity.kind==='listen')){
   const left=activity.kind==='speak';
   if(diningPhase===1){
    activity.kind='leaveTable';
    activity.at=[left?456:480,522];
   }else if(diningPhase===2){
    Object.assign(activity,guestActivity(g,i,left?2:1));
   }
  }
  // No naps in the middle of the day: that guest takes a garden walk instead.
  if(!clockRules&&!request&&activity.kind==='sleep'&&osloHour(now)>=9)Object.assign(activity,guestActivity(g,i,3));
  if(g===gardenWalk&&!request&&!clockRules)Object.assign(activity,{kind:'walk',place:'garden',at:[800,323],dx:75});
  if(visiting){
   const recipient=request.request.girl;
   const dest=crewPlan(s,recipient,s.paused?(s.mailPauseAt??now):now)?.to||'desk';
   const [gx,gy]=deskPoint(dest,recipient);
   Object.assign(activity,{kind:'ask',place:dest==='desk'?'reception':dest,at:[gx+(gx>380?-40:40),gy+3]});
  }else if(calling){Object.assign(activity,{kind:'calling',place:'room-'+g.room,at:roomFloor(g.room)});}
  const [x,y]=activity.at;
  const previous=origins[i];
  // Walk along one floor. Enter other floors at the destination.
  const leavingPots=g===gardenWalk&&!request&&now-s.event.activityStartedAt<34;
  const origin=leavingPots?zones.garden:visiting&&now-(request.request.at||now)<3?[x+65,y]:previous&&Math.abs(previous[1]-y)<12?previous:[x,y];
  const outfit=window.hotelCharacters.outfit(g,s,v,visiting||calling||activity.kind==='idle');
  const seated=activity.kind==='speak'||activity.kind==='listen';
  const figure=seated
   ? `<g class="realistic-character" data-character="${outfit}"><image href="asset.php?f=characters/${outfit}-seated.webp" x="-28" y="-84" width="56" height="84" preserveAspectRatio="xMidYMax meet"/></g>`
   : person(i,activity.kind,g.mood,outfit,g.name);
  let motion=`<animateMotion dur="${2+i*.25}s" path="M${origin[0]},${origin[1]} Q${origin[0]},${y} ${x},${y}" fill="freeze"/>`;
  // Changing floor: fade in rather than pop into place.
  if(previous&&Math.abs(previous[1]-y)>=12&&!leavingPots)motion+='<animate attributeName="opacity" values="0;1" dur=".9s" fill="freeze"/>';
  let pose=dailyFigure(activity.kind,figure,outfit,g,activity,now);
  if(calling)pose+=phoneInHand();
  if(greeted.has(activity.place)&&!['sleep','walk'].includes(activity.kind)&&!calling&&!visiting)pose+=hello(['reception','desk','phone'].includes(activity.place));
  if(activity.kind==='leaveTable'){
   const chair=x===456?538:600;
   const age=routineClock(s,now)%30-18;
   motion=`<animateMotion begin="-${age}s" dur="5s" path="M${chair},515 Q${chair},531 ${x},${y}" fill="freeze"/>`;
   pose=`<g transform="scale(-1.58 1.58)">${frameStrip(outfit+'-walk',164,240,4,49,70,.95)}</g>`;
  }
  html+=`<g class="scene-actor" data-depth="${y}" data-guest="${i}" data-place="${activity.place}" data-activity="${activity.kind}">
   ${motion}${atLobbyScale(activity.place,pose+guestHit(g,activity.kind,kind))}${visiting||calling?badge(0,['reception','desk','phone'].includes(activity.place)?-124:-80,visiting?'Spørsmål':'Ringer'):''}</g>`;
 });
 const additions=nightNow?[]:[...window.hotelCharacters.extras(s.event,v)];
 if(!nightNow)for(const t of (s.tasks||[])){const tv=t.choices?.find(c=>c.id===t.chosen)?.visual||t.visual||{};for(const id of window.hotelCharacters.extras(t,tv))if(!additions.includes(id))additions.push(id);}
 additions.filter(id=>!(id==='dog'&&kind==='pet')&&!(id==='technician'&&kind==='repair')).slice(0,4).forEach((id,i)=>{const accessible=id.startsWith('wheelchair');const at=accessible&&v.zone==='room'?zones.reception:zone;const place=at===zones.reception?'reception':kind==='garden'?'garden':v.zone;
 // Free floor spots per area, so visitors do not land on furniture or on each other.
 const list=place==='garden'?gardenVisitorSpots:extraSpots[place]||extraSpots.reception;
 const [x,y]=list[i%list.length];
 html+=`<g class="scene-extra" data-place="${place}" data-depth="${y}" transform="translate(${x} ${y})">${atLobbyScale(place,window.hotelCharacters.sprite(id,kind)+hit('visitor',id,'Vis status'))}</g>`;});

}else{
 // Outside the day the hotel keeps its own rhythm: guests sleep, eat, write and walk by the clock, not by player actions.
 for(const [i,g] of (s.guests||[]).entries()){
  const activity=dailyRhythm(g,i,now);
  const outfit=window.hotelCharacters.outfit(g,s,v,false);
  const seated=activity.kind==='speak'||activity.kind==='listen';
  const figure=seated
   ? `<g class="realistic-character" data-character="${outfit}"><image href="asset.php?f=characters/${outfit}-seated.webp" x="-28" y="-84" width="56" height="84" preserveAspectRatio="xMidYMax meet"/></g>`
   : person(i,activity.kind,g.mood,outfit,g.name);
  const [x,y]=activity.at;
  const pose=dailyFigure(activity.kind,figure,outfit,g,activity,now)+(greeted.has(activity.place)&&!['sleep','walk'].includes(activity.kind)?hello(['reception','desk','phone'].includes(activity.place)):'');
  html+=`<g class="scene-actor" data-depth="${y}" data-guest="${i}" data-place="${activity.place}" data-activity="${activity.kind}">${arrival(origins[i],[x,y],i)}${atLobbyScale(activity.place,pose+guestHit(g,activity.kind,'rest'))}</g>`;
 }
}
 for(const girl of s.players||[]){
  if(!plans[girl.id]?.hidden)html+=teamFigure(girl,plans[girl.id],time);
 }
 const ringing=s.phase==='day'&&s.tasks?.some(t=>!t.done&&t.request?.channel==='phone'&&!t.request.answeredBy);
 // The phone sits on the counter in front of whoever answers it, and its badge stays readable.
 html+=`<g class="desk-phone ${ringing?'ringing':''}" data-depth="488" transform="translate(294 439)"><image x="-20" y="-23" width="40" height="24" href="asset.php?f=crew/telephone.webp"/></g>`;
 if(ringing)html+=`<g class="phone-badge" data-depth="9999" transform="translate(330 428)">${badge(0,0,'Det ringer')}</g>`;
 svg.innerHTML=html;
 // Distant guests pass behind foreground work and furniture.
 const layers=[...svg.children].filter(el=>el.hasAttribute('data-depth'));
 layers.sort((a,b)=>Number(a.dataset.depth)-Number(b.dataset.depth));
 svg.append(...layers);
 svg.insertAdjacentHTML('beforeend',nightLight(now));
 // Keep the handset operable when a guest stands in front of the counter.
 const phone=svg.querySelector('.desk-phone');
 svg.insertAdjacentHTML('beforeend',`<g class="phone-control" transform="${phone.getAttribute('transform')}">${hit('phone','desk','Telefonen på resepsjonsdisken',-21,-25,42,27)}</g>`);
 svg.setCurrentTime(0);pause(s);const scroll=document.querySelector('.scene-scroll');if(newEvent&&s.phase==='day'&&!scroll?.dataset.focus&&scroll?.classList.contains('zoomed'))scroll.scrollTo({left:zone[0]/1000*svg.clientWidth-scroll.clientWidth/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
function pause(s){if(!svg)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches){svg.setCurrentTime(15);svg.pauseAnimations();svg.classList.add('scene-stopped')}else if(document.hidden||s?.paused){svg.pauseAnimations();svg.classList.add('scene-stopped')}else{svg.unpauseAnimations();svg.classList.remove('scene-stopped')}}
function figureFor(type,id){
 const hit=[...(svg?.querySelectorAll('[data-identify]')||[])].find(el=>el.dataset.identify===type&&el.dataset.person===String(id));
 return hit?.closest('[data-place]');
}
return{update,select,figureFor,routineStep,sceneClockKey};})();
