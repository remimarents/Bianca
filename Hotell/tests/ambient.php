<?php
require __DIR__.'/../core.php';
require_once __DIR__.'/../ambient.php';
function check($ok,$message){if(!$ok)throw new RuntimeException($message);}

$now=1800000000;
$s=initial(true);migrateJourney($s,$now);
$s['guests']=[['id'=>1,'name'=>'Mia','mood'=>20]];
$before=['phase'=>$s['phase'],'event'=>$s['event'],'tasks'=>$s['tasks'],'metrics'=>$s['metrics'],'paused'=>$s['paused'],'players'=>$s['players'],'day'=>$s['day']];

// First run only anchors the clock.
check(ambientTick($s,$now)===0,'First run anchors');
check($s['guests'][0]['mood']===20,'Anchor run changes nothing');

// Five minutes later: mood moves five steps toward the target (65 with default metrics).
check(ambientTick($s,$now+300)===5,'Five one-minute steps');
check($s['guests'][0]['mood']===25,'Mood drifts toward target');

// Same timestamp again: idempotent.
check(ambientTick($s,$now+300)===0,'Same timestamp applies nothing');
check($s['guests'][0]['mood']===25,'Repeat call is idempotent');

// A year offline: catch-up is capped at 30 steps, and nothing else changes.
check(ambientTick($s,$now+86400*365)===30,'Catch-up capped');
check($s['guests'][0]['mood']===55,'Mood after capped catch-up');
check($s['phase']===$before['phase'],'Phase untouched');
check($s['event']===$before['event'],'Event untouched');
check($s['tasks']===$before['tasks'],'Tasks untouched');
check($s['metrics']===$before['metrics'],'Metrics untouched');
check($s['paused']===$before['paused'],'Pause untouched');
check($s['players']===$before['players'],'Players untouched');
check($s['day']===$before['day'],'Day untouched');

// Mood stays within 0..100 and within the drift target.
$s['guests'][0]['mood']=99;ambientTick($s,$now+86400*400);
check($s['guests'][0]['mood']<=90,'Mood tends toward target, not runaway');


// Guest letters arrive on their authored timers without players.
$m=initial(true);migrateJourney($m,$now);
$m['guestMail']=['1-1'=>['id'=>'1-1','title'=>'Test','decision'=>'Valg','letter'=>'Hei','topic'=>'tema','letterAt'=>$now+100,'bookingAt'=>$now+200,'stage'=>0]];
$m['guests']=[];$rep=$m['metrics']['reputation'];$phase=$m['phase'];
ambientTick($m,$now);
ambientTick($m,$now+150);
check($m['guestMail']['1-1']['stage']===1,'Letter arrives without players');
check($m['metrics']['reputation']===$rep+1,'Letter gives its authored +1 reputation once');
ambientTick($m,$now+300);
check($m['guestMail']['1-1']['stage']===2,'Booking request arrives');
check($m['metrics']['reputation']===$rep+1,'Booking request does not change reputation');
check($m['phase']===$phase,'Phase untouched by mail');

// Paused game: mail waits.
$q=initial(true);migrateJourney($q,$now);
$q['guestMail']=['1-1'=>['id'=>'1-1','title'=>'Test','decision'=>'Valg','letter'=>'Hei','topic'=>'tema','letterAt'=>$now+100,'bookingAt'=>$now+200,'stage'=>0]];
$q['paused']=true;$q['guests']=[];
ambientTick($q,$now);ambientTick($q,$now+300);
check($q['guestMail']['1-1']['stage']===0,'Paused game: no mail progress');


// Guests may ring reception during the day, as an ordinary phone task that players answer.
$c=initial(true);migrateJourney($c,$now);
foreach($c['players'] as &$pl)$pl['seen']=$now;unset($pl);
$c['phase']='day';$c['guests']=[['id'=>1,'name'=>'Mia','room'=>1,'mood'=>65]];
$c['event']=['id'=>'x','category'=>'rom','resolved'=>false,'choices'=>[],'activityStartedAt'=>$now];
$c['tasks']=[];$c['paused']=false;
check(ambientCall($c,$now,1)===true,'Guest rings reception');
check(count($c['tasks'])===1&&pendingCall($c['tasks'][0]),'Call is a pending phone task');
check($c['tasks'][0]['ambient']===true&&$c['tasks'][0]['request']['guest']===1,'Call comes from a guest');
check(!ambientCall($c,$now+60,1),'No second call while one is unanswered');
action($c,'bianca',['action'=>'answerPhone','task'=>$c['tasks'][0]['id']],$now);
check(!pendingCall($c['tasks'][0])&&$c['tasks'][0]['request']['answeredBy']==='bianca','Players answer the call');
check(!ambientCall($c,$now+60,1),'Hourly gap respected');
$solved=$c;$solved['event']['resolved']=true;$solved['proposal']=null;
check(!sceneComplete($solved),'Scene waits until the call is solved');
$solved['tasks'][0]['done']=true;check(sceneComplete($solved),'Scene completes once the call is solved');
$pz=$c;$pz['paused']=true;$pz['ambientCallAt']=0;$pz['tasks']=[];
check(!ambientCall($pz,$now+7200,1),'Paused game: no calls');
$pt=$c;$pt['tasks']=[];$pt['ambientCallAt']=0;
check(!ambientCall($pt,$now+14*3600,1),'No calls at night (23:00 Oslo)');
check(ambientCall($pt,$now+2*3600,1),'Calls again by day (11:00 Oslo)');
$pn=$c;$pn['phase']='planning';$pn['tasks']=[];$pn['ambientCallAt']=0;
check(!ambientCall($pn,$now+7200,1),'Only during the day');


// Absence has mild consequences: one reputation point per extra day, floored at 20, and it resets when someone returns.
$a=initial(true);migrateJourney($a,$now);
foreach($a['players'] as &$pl)$pl['seen']=$now-3*86400;unset($pl);
$a['metrics']['reputation']=50;
ambientTick($a,$now);
ambientTick($a,$now+60);
check($a['metrics']['reputation']===48,'Three days away costs two reputation (first day is free)');
ambientTick($a,$now+120);
check($a['metrics']['reputation']===48,'Absence is charged once per day, not every minute');
foreach($a['players'] as &$pl)$pl['seen']=$now+120;unset($pl);
ambientTick($a,$now+180);
check($a['ambient']['absenceCharged']===0,'Returning players reset the absence count');
$low=initial(true);migrateJourney($low,$now);foreach($low['players'] as &$pl)$pl['seen']=$now-40*86400;unset($pl);
$low['metrics']['reputation']=21;ambientTick($low,$now);ambientTick($low,$now+3600);
check($low['metrics']['reputation']===20,'Reputation never drops below 20');

echo "ambient tests ok\n";
