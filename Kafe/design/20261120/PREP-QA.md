# Valgfri tilberedning – v14, 20. november 2026

Kilde på MM1: `/Users/remimarents/Bianca/Kafe`.
Mål: https://biancanoor.no/kafe/ på Gigahost webhotell 409.

## Funksjon

- «Lag det» åpner et relevant delsteg fra den aktive, uløste bestillingen.
- Oppgitt antall muffins/doughnuts pakkes med dra/slipp eller trykk på vare og pose. Feil vare avvises, og ekstra varer gir ingen fremdrift.
- Bolle: sett inn, lukk døren, Start, lys/pling etter 2,8 sekunder, åpne og ta ut. Ingen virkelige varmeinstruksjoner.
- Smoothie: hold/slipp eller fem trykk på «Hell litt»; fyllingen stopper ved streken. Ett glass vises også når ordren inneholder flere smoothies.
- Bestillingen vises ved siden av/på toppen av disken. Delsteg kan velges for blandede bestillinger.
- Fullføring viser kort bekreftelse og går tilbake til samme uløste matteoppgave. Tilberedning gir ingen mynter, svar eller nye oppgaver.
- Fremdrift er lokal i sidens minne, nøstet per runde/spiller/bestilling og kontrollert mot oppgaveteksten. Reload nullstiller denne valgfrie fremdriften.

## Kontroll

Lokal tilberedningssuite og den eksisterende regresjonssuiten besto uten
JavaScript-feil. Regresjonen omfatter 360 oppgaver, hele vakter på alle nivåer,
kjøp/flytting/reload av alle fem pyntetyper, fullført Boost, lydvalg og hele
vakter for begge spillere. Se `qa-prep-local.json` og `qa-regression-v14.json`.

`tests/prep-v14.cjs` prøver 180 genererte oppgaver fordelt på alle ni typer,
berøringsdrag, trykkalternativ, feil vare, ekstra vare, avbrudd og gjenopptakelse,
fullført aktivitet uten poeng, bevart tallfelt/hint, lik Boost-utdeling med/uten
aktivitet, ingen gammelt ferdigmerke på neste oppgave, hele ovnssekvensen,
hold/slipp, tastatur, fyllgrense, delstegbytte, dialogbytte, delt telefon og to
nettklienter. Den andre nettspilleren kan svare mens tilberedningsdialogen står
åpen. Skjermbilder dekker 320 × 650, 390 × 844 og 1440 × 900.

Synlighetstesten simulerer `visibilitychange` og `document.hidden` i Chromium;
dette er ikke en fysisk iPhone-test. Native blur/pagehide-håndtering er også
installert. Berøring prøves med Chromium/CDP; mus og tastatur prøves separat.
Tilberedningslyd bruker eksisterende lokale WAV-filer og lydvalg.

All nettleser-QA kjører som egne headless Chromium-prosesser på Optiplex.
PHP kjører lokalt gjennom en egen SSH-tunnel. Romlageret er omdirigert til
oppgavens scratchmappe; også ved sluttkontroll mot produksjonsfrontenden routes
API-kall til dette lageret. Ingen produksjonsrom, SMS eller e-post opprettes.
MM1-GUI, brukerprofiler og Wix-arbeid berøres ikke.

## Publisering og tilbakeføring

Publiseringssett: ni `assets/prep/*.webp`, `prep.css`, `prep.js`, `game.js`
og `index.html` (13 filer). Index lastes opp sist. Eksisterende `style.css`,
API/PWA-filer, belønningsbilder, font, øvrige spill og romlagring endres ikke.

Backup av live v13 og SHA-256-manifest på MM1:
`/Users/remimarents/Documents/Codex/2026-11-20/biancas-kafe-realistisk-pynt-handlelapp/work/prep-v14/live-before/`.
Publiseringsskriptet sammenligner ferske livehashverdier med backup og krever
at nye filstier er ledige før opplasting. Etterpå sammenlignes alle 13 filer
med lokal kilde; resultatet skrives i `published.json` ved backupen.

Tilbakeføring: last opp sikret `game.js` og `index.html` til samme kafe-mappe.
De nye filene kan ligge ubrukt. Nøkkel hentes fra eksisterende Keychain-klient;
ingen hemmeligheter er lagret i repo eller QA-rapport.

Leveranse og skjermbilder:
`/Users/remimarents/Documents/Codex/2026-11-20/biancas-kafe-realistisk-pynt-handlelapp/outputs/tilberedning/`.

Publisert sett er verifisert med SHA-256 i `prep-published.json`. En ekstra
berøringsrettelse hindrer at nettleserens syntetiske klikk etter et trykk
utløser neste ovnssteg på en nytegnet knapp. Testen kontrollerer nå Start og
Ta ut bollen etter hvert trykk. Index peker på `prep.js?v=14.1` slik at den
rettede filen lastes selv med nettleserens eksisterende ressurscache.

Sluttkontroll etter berøringsrettelsen: hele `tests/prep-v14.cjs` besto mot
https://biancanoor.no/kafe/ uten JavaScript-feil (`qa-prep-live.json`).
Skjermbilder av alle aktiviteter og aktiv helling ved 320/390/1440 px er
hentet fra publisert frontend. API-kall gikk fortsatt bare til isolert PHP.
