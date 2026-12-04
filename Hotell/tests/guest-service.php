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
// Every online player receives both kinds of request over a full day.
foreach([['bianca','leandra','rebecca'],['leandra','rebecca'],['bianca'],['leandra'],['rebecca']] as $team){
    $hotel=initial(true);migrateJourney($hotel,$now);
    foreach($hotel['players'] as &$player)$player['seen']=in_array($player['id'],$team,true)?$now:0;
    unset($player);
    foreach($team as $id)action($hotel,$id,['action'=>'ready'],$now);
    $counts=[];
    for($part=0;$part<12;$part++){
        $hotel['encounter']=$part;
        revealEncounter($hotel,$now);
        foreach($hotel['tasks'] as $task){
            $id=$task['request']['girl'];$channel=$task['request']['channel'];
            verify(in_array($id,$team,true),'Request reaches an online player');
            $counts[$id][$channel]=($counts[$id][$channel]??0)+1;
            if($channel==='phone')action($hotel,$id,['action'=>'answerPhone','task'=>$task['id']],$now);
            action($hotel,$id,['action'=>'claimTask','task'=>$task['id']],$now);
            verify($hotel['duties'][$id]['to']===workPlace($hotel,$task,$task['visual']),'Assigned player goes to correct place');
            action($hotel,$id,['action'=>'task','task'=>$task['id'],'choice'=>'b'],$now);
            verify($hotel['duties'][$id]['finishedAt']===$now,'Assigned player completes the work');
        }
    }
    foreach(['visit','phone'] as $channel){
        $expected=count($team)===1?6:12/count($team);
        foreach($team as $id)verify(($counts[$id][$channel]??0)==$expected,'Equal turns for '.$id.' on '.$channel);
    }
}
echo "PASS guest requests, first answer wins, task routes, handover and migration\n";
