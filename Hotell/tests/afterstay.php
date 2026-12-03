<?php
require __DIR__.'/../core.php';
function verifyMail($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$now=1800000000;
$s=initial(true);$s['players'][0]['seen']=$now;
action($s,'bianca',['action'=>'ready'],$now);
action($s,'bianca',['action'=>'propose','kind'=>'event','choice'=>'b'],$now);
$m=$s['guestMail']['1-1'];$scene=$s['event']['id'];$economy=$s['metrics'];
verifyMail($m['decision']===$s['event']['choices'][1]['label']&&$m['stage']===0,'Chosen path');
verifyMail(!isset(publicState($s,$now)['guestMail'][0]['letter']),'Unrevealed letter');
tick($s,$now+7199);verifyMail($s['metrics']===$economy,'No early reward');
tick($s,$now+7200);verifyMail($s['guestMail']['1-1']['stage']===1,'Letter delivered');
$r=$s['metrics']['reputation'];tick($s,$now+7210);verifyMail($s['metrics']['reputation']===$r,'No repeat');
action($s,'bianca',['action'=>'pause'],$now+7400);tick($s,$now+100000);
verifyMail($s['guestMail']['1-1']['stage']===1,'Explicit pause respected');
action($s,'bianca',['action'=>'resume'],$now+100000);
tick($s,$now+100000+28800-7400);verifyMail($s['guestMail']['1-1']['stage']===2&&$scene===$s['event']['id'],'Offer ready, active scene preserved');
$reply=['action'=>'answerMail','mail'=>'1-1','reply'=>'book'];$ref=$s;
action($s,'bianca',$reply,$now+200000);
verifyMail($s['metrics']['coins']===$economy['coins']+8,'Deposit applied');
try{action($s,'leandra',$reply,$now+200000);throw new RuntimeException('Double payment');}catch(HotelError $e){}
$reply['reply']='refer';action($ref,'bianca',$reply,$now+200000);
verifyMail($ref['metrics']['reputation']===min(100,$r+2)&&$ref['metrics']['coins']===$economy['coins'],'Referral tradeoff');
unset($s['guestMail'],$s['lastMailDay']);tick($s,$now+300000);verifyMail($s['guestMail']['1-1']['stage']===0,'Old game clock starts at migration');
tick($s,$now+300000+86400);verifyMail($s['guestMail']['1-1']['stage']===2,'Overnight catchup');
verifyMail(!array_diff(array_keys(library('stories')),array_keys(guestLetters()),[])&&!array_diff(array_keys(library('stories')),array_keys(returnVisits())),'All story paths covered');
echo "PASS letter, overnight booking, migration, pause/resume, double redemption, referral, 20 stories\n";
