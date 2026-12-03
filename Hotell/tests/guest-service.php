<?php
require __DIR__.'/../core.php';
function verify($condition,$message){if(!$condition)throw new RuntimeException($message);}
$now=1800000000;$s=initial(true);migrateJourney($s,$now);
foreach([0,1] as $i)$s['players'][$i]['seen']=$now;
foreach(['bianca','leandra'] as $p)action($s,$p,['action'=>'ready'],$now);
[$visit,$phone]=$s['tasks'];
verify($visit['request']['channel']==='visit'&&pendingCall($phone),'A visit and a call');
try{action($s,'bianca',['action'=>'claimTask','task'=>$phone['id']],$now);throw new RuntimeException('Call skipped');}catch(HotelError $e){}
action($s,'leandra',['action'=>'answerPhone','task'=>$phone['id']],$now);
verify(!pendingCall($s['tasks'][1])&&$s['duties']['leandra']['to']==='phone','Answered at desk');
try{action($s,'bianca',['action'=>'answerPhone','task'=>$phone['id']],$now);throw new RuntimeException('Second answer accepted');}catch(HotelError $e){}
action($s,'bianca',['action'=>'claimTask','task'=>$visit['id']],$now+1);
verify($s['duties']['bianca']['to']===workPlace($s,$visit,$visit['visual']),'Correct destination');
action($s,'leandra',['action'=>'claimTask','task'=>$visit['id']],$now+2);
verify(!isset($s['duties']['bianca'])&&$s['tasks'][0]['owner']==='leandra','Handover');
action($s,'leandra',['action'=>'task','task'=>$visit['id'],'choice'=>'b'],$now+6);
verify($s['tasks'][0]['done']&&$s['duties']['leandra']['kind']===$visit['choices'][1]['visual']['kind'],'Performer follows chosen solution');
unset($s['tasks'][1]['request']);$s['tasks'][1]['owner']='rebecca';prepareGuestRequests($s,$now+7);
verify(!pendingCall($s['tasks'][1]),'Migration preserves an existing assignment');
echo "PASS guest requests, first answer wins, task routes, handover and migration\n";
