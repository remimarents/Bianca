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

echo "ambient tests ok\n";
