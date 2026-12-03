<?php
declare(strict_types=1);

function prepareGuestRequests(array &$s,int $now): void {
    if($s['phase']!=='day'||!$s['guests'])return;
    $team=present($s,$now)?:array_column($s['players'],'id');
    foreach($s['tasks'] as $i=>&$t){
        if($t['done'])continue;
        if(isset($t['request'])){
            if(!$t['owner']&&$t['request']['channel']==='visit'&&!in_array($t['request']['girl'],$team,true)){
                $t['request']['girl']=$team[0];$t['request']['at']=$now;$s['rev']++;
            }
            continue;
        }
        $index=($s['encounter']+$i)%count($s['guests']);
        $t['request']=[
            'channel'=>($s['encounter']+$i)%2===0?'visit':'phone',
            'guest'=>$s['guests'][$index]['id'],'at'=>$now,
            'girl'=>$team[$i%count($team)],
            'answeredBy'=>$t['owner']??null
        ];
    }
}

function pendingCall(array $task): bool {
    return !$task['done']&&($task['request']['channel']??'')==='phone'&&empty($task['request']['answeredBy']);
}

function workPlace(array $s,array $t,array $visual): string {
    $zone=($visual['kind']??'')==='garden'?'garden':($visual['zone']??'reception');
    if($zone==='room'){
        foreach($s['guests'] as $guest)if($guest['id']===($t['request']['guest']??null))return 'room-'.$guest['room'];
        return 'room-1';
    }
    return $zone;
}

function dispatchGirl(array &$s,string $who,array $t,array $visual,int $now,bool $phone=false): void {
    $old=$s['duties'][$who]??[];
    $to=$phone?'phone':workPlace($s,$t,$visual);
    $same=($old['task']??null)===$t['id']&&($old['to']??null)===$to;
    $s['duties'][$who]=[
        'task'=>$t['id'],'kind'=>$phone?'phone':($visual['kind']??'talk'),
        'from'=>$same?$old['from']:($old['to']??'desk'),
        'to'=>$to,'at'=>$same?$old['at']:$now,'title'=>$t['title']
    ];
}
