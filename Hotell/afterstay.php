<?php
declare(strict_types=1);

// Each pair follows the two opening choices of this story, in content order.
function guestLetters(): array {
    return [
        'bursdag'=>['En av gjestene har sendt et bilde av bursdagsbordet i hagen.','Gjengen har sendt en liste over spill de vil ta med neste gang.'],
        'bokbuss'=>['En leser har lagt igjen et boktips til neste lesestund.','Et barn har tegnet en ny post til bokjakten.'],
        'hund'=>['En hundeeier har anbefalt uteområdet til en venn.','En gjest takker for at hundebesøket fikk en egen møteplass ute.'],
        'marked'=>['En nabo spør etter oppskriften fra matboden.','Et barn har lagt igjen en tegning av aktivitetsboden.'],
        'hagekonsert'=>['Et dansepar har sendt inn et sangønske.','En konsertgjest takker for en sitteplass med god lyd.'],
        'skatt'=>['En familie har sendt et forslag til en ny ledetråd.','En leser har funnet et gammelt stedsnavn som også står i boken.'],
        'storm'=>['En gjest takker for hjelpen med å sikre hagemøblene.','En gjest sender et bilde fra samlingen i ly for vinden.'],
        'sykkel'=>['En familie vil låne kartet over den korte fellesturen.','En syklist sender en takk til ledsagerne for at gruppene fikk holde hvert sitt tempo.'],
        'oppskrift'=>['En gjest vil vite hva dere brukte i smaksprøven.','Gjesten har skrevet ned kjøkkentipsene sine til kokken.'],
        'fotoklubb'=>['Fotoklubben sender et nærbilde av messinghåndtaket på inngangsdøren.','En av deltakerne sender et portrett fra det avtalte fotoområdet.'],
        'basseng'=>['En svømmeglad gjest har sendt inn et forslag til bassengtrapp.','En familie spør om de kan ta med besteforeldrene til vannleken.'],
        'teater'=>['En tilskuer har tegnet scenen dere satte sammen i salongen.','En tilskuer sender et kart over vandreteateret til en venn.'],
        'frukt'=>['Naboen har fått høre om epledagen og tilbyr en ny kurv til høsten.','En frokostgjest ber om oppskriften på retten med epler.'],
        'brev'=>['Den gamle gjesten har sendt et bilde av hvordan hagen så ut før.','Til mimrestunden har den gamle gjesten sendt et kort med navnene på bildet.'],
        'stille'=>['En gjest sender et bilde av det hun laget i den stille kroken.','En familie takker for at de kunne velge mellom aktivitet og ro.'],
        'bryllup'=>['Brudeparet har tatt vare på menyen fra spisesalen.','Brudeparet sender et takkekort med en presset blomst fra hagen.'],
        'stjerner'=>['En gjest har tegnet stjernebildet som var synlig fra hagekroken.','En gjest sender et nattbilde tatt fra terrassen.'],
        'hittegods'=>['Eieren takker for at resepsjonen sjekket avreiselisten.','Eieren har sendt resepsjonen et kjennetegn på kofferten fra bagasjerommet.'],
        'verksted'=>['En deltaker sender et bilde av fuglen hun laget av stoffrester.','En gjest takker for at den gamle pynten fikk et nytt feste.'],
        'fullt'=>['En av gruppelederne takker for oversikten over rom og hjelpere.','Nabohotellet sender en takk for samarbeidet om overnattingen.']
    ];
}
function returnVisits(): array {
    return [
        'bursdag'=>['hagefesten','spillkvelden'], 'bokbuss'=>['lesestunden','bokjakten'],
        'hund'=>['dyreområdet','hundetreffet utenfor hotellet'], 'marked'=>['matboden','aktivitetsboden'],
        'hagekonsert'=>['dansekvelden','konserten med sitteplasser'], 'skatt'=>['skattejakten','bokhistorien'],
        'storm'=>['samlingen i hagen','innesamlingen'], 'sykkel'=>['den korte fellesturen','gruppeturen'],
        'oppskrift'=>['smaksprøven','matkurset med gjesten'], 'fotoklubb'=>['detaljfotograferingen','portrettfotograferingen'],
        'basseng'=>['bassengplanene','vannleken'], 'teater'=>['salongteateret','vandreteateret'],
        'frukt'=>['epledagen','eplefrokosten'], 'brev'=>['hagedagen','mimrestunden'],
        'stille'=>['det kreative verkstedet','de rolige og aktive sonene'], 'bryllup'=>['bryllupsmiddagen','seremonien i hagen'],
        'stjerner'=>['stjerneturen','stjernekvelden på terrassen'], 'hittegods'=>['hjelpen med avreiselisten','hjelpen med kofferten'],
        'verksted'=>['gjenbruksverkstedet','reparasjonsverkstedet'], 'fullt'=>['gruppemottaket','samarbeidet med nabohotellet']
    ];
}
function scheduleLetter(array &$s,int $now): void {
    $choice=$s['storyChoices'][0]??null;
    if(!$choice||empty($s['day'])||empty($s['dayStory']))return;
    $id=$s['season'].'-'.$s['day'];
    if(isset($s['guestMail'][$id])||($s['lastMailDay']??'')===$id)return;
    $story=library('stories')[$s['dayStory']];
    $option=array_column($story['scenes'][0]['choices'],null,'id')[$choice];
    $letter=guestLetters()[$story['id']][$choice==='a'?0:1]??'En gjest har anbefalt oppholdet til en venn.';
    $s['guestMail'][$id]=['id'=>$id,'title'=>$story['title'],'decision'=>$option['label'],
        'letter'=>$letter,'topic'=>returnVisits()[$story['id']][$choice==='a'?0:1]??'oppholdet','letterAt'=>$now+7200,'bookingAt'=>$now+28800,'stage'=>0];
    $s['lastMailDay']=$id;
}
function updateGuestMail(array &$s,int $now): void {
    // Start the clock for an existing, partly played day on its first visit after upgrading.
    if(!isset($s['guestMail'])){$s['guestMail']=[];scheduleLetter($s,$now);}
    foreach($s['guestMail'] as &$m){
        if($m['stage']===0&&$now>=$m['letterAt']){
            $before=$s['metrics']['reputation'];
            $s['metrics']['reputation']=min(100,$before+1);
            $m['reputation']=$s['metrics']['reputation']-$before;
            $m['stage']=1;$s['rev']++;
        }
        if($m['stage']===1&&$now>=$m['bookingAt']){$m['stage']=2;$s['rev']++;}
    }
    unset($m);
}
function answerGuestMail(array &$s,array $in): void {
    $id=$in['mail']??'';$reply=$in['reply']??'';
    if(!is_string($id)||($s['guestMail'][$id]['stage']??0)!==2)fail('Denne forespørselen er allerede besvart eller har ikke kommet ennå.');
    if(!in_array($reply,['book','refer'],true))fail('Velg et svar til gjesten.');
    $key=$reply==='book'?'coins':'reputation';$before=$s['metrics'][$key];
    $s['metrics'][$key]=min($key==='coins'?999:100,$before+($reply==='book'?8:2));
    $s['guestMail'][$id]['reply']=$reply;$s['guestMail'][$id]['gain']=$s['metrics'][$key]-$before;
    $s['guestMail'][$id]['stage']=3;
    // Keep recent answered letters; unanswered offers stay available.
    $closed=array_keys(array_filter($s['guestMail'],fn($m)=>$m['stage']===3));
    foreach(array_slice($closed,0,max(0,count($closed)-15)) as $old)unset($s['guestMail'][$old]);
}
function publicGuestMail(array $mail): array {
    foreach($mail as &$m)if($m['stage']===0)unset($m['letter']);
    return array_values($mail);
}
