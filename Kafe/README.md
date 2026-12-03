# Biancas kafé

Publisert på https://biancanoor.no/kafe/ . Norsk mattespill med seks bestillinger per vakt, tre nivåer, hint og kafémynter til dekorasjoner.

## Spillmåter
- Alene: seks bestillinger; nivåforslag etter vakten.
- Én telefon: to spillere bytter på; samarbeid eller konkurranse.
- To telefoner: privat rom, firesifret kode og SMS-lenke. To spillere, samarbeid eller konkurranse. Ingen hastighetsbonus.

## Drift
Krever PHP 8.1+ for nettspill. Statisk frontend fungerer for lokale spill. GitHub Pages sender besøkende videre til produksjonsadressen fordi Pages ikke kjører PHP.

Kilde: denne mappen. Publiser filene til Gigahost webhotell 409, `/domains/biancanoor.no/public_html/kafe/`. Hjemmesiden finnes i søstermappen Hjemmeside og publiseres til domenets public_html. Ikke publiser README eller tests.

Rom lagres med fillås utenfor offentlig rot, i `/domains/biancanoor.no/.bianca-cafe-rooms/`. Rom utløper etter 24 timer; utløpte filer ryddes ved senere opprettelse/påmelding. Romkode brukes kun til påmelding, og hver spiller får eget hemmelig token for videre handlinger. Rommet stenges for nye spillere når to er med. API har grense på opprettelser og påmeldingsforsøk, validering og samme-opprinnelse-kontroll.

Bare kallenavn, oppgaver og spillfremgang inngår i rommet. Kafémynter og pynt lagres lokalt på hver telefon. Store-/API-nøkler skal aldri legges i repoet. API-et bruker ingen eksterne tjenestenøkler.

## Kontroll 17. november 2026
Chrome/Playwright: hel alenerunde med feil/hint, hele turvise runder, kjøp av pynt, to separate nettleserøkter gjennom en hel felles vakt, SMS-lenke/firesifret kode, responsivt ved 320/390/768/1440 px. PHP-syntaks og duplikate svar/neste-forespørsler kontrollert.

## Spillopplevelse, versjon 3
- Hurtigstart fra første mobilskjerm.
- Illustrert kafé, store svarvalg og valgfritt talltastatur.
- Serveringsanimasjon, myntfeiring, sluttkonfetti og 1–3 stjerner.
- Syntetiserte korte lyder med tydelig lydknapp; lydvalg lagres lokalt. Ingen lyd før brukerhandling.
- Respekterer redusert bevegelse.
- Synlig sparemål for neste dekorasjon. Ingen kjøp med ekte penger, tidsfrister eller hastighetsbonus.

## Gangetabellbonus og mobillyd, versjon 5
Fem korrekt løste gangeoppgaver (valgt tabell eller blandet 2–10) aktiverer doble mynter i 10 reelle minutter. Bonusens sluttid lagres lokalt. Multiplikator anvendes per riktig kafésvar; utløp endrer ikke allerede opptjente mynter. På delt telefon tilhører bonusen første spiller. Nettrom lagrer bonusens sluttid per spiller; gjenopptakelse synkroniserer ny bonus. Bonus er ikke en betalt/verdisatt rettighet; dette er et tillitsbasert barnespill.

Lyder er lokale WAV-filer avspilt gjennom ett HTMLAudioElement (erstatter Web Audio-syntese). Test lyd-knapp åpner avspilling fra eksplisitt brukertrykk. Av/på beholdes lokalt, og avspillingsfeil vises. Testet med faktiske play/currentTime/paused-hendelser i mobilvisning; fysisk iPhone-høyttaler er ikke fjernverifisert.

## Fullskjermkafé, versjon 6
Kaféillustrasjonen fyller bakgrunnen på mobil og PC. Spørsmål, svar og kontroller ligger i halvtransparente paneler. Gangetabelltrening åpnes bare fra den lille Boost-knappen inne i en pågående kafévakt, som en dialog over spillet. Bestilling, svarforsøk og poeng bevares både ved fullført og avbrutt trening. Nettrommets polling pauses mens dialogen er åpen og gjenopptas med bonussynkronisering etterpå. Startsiden har ingen separat treningsinngang. Mobilvisning ved 320 og 390 px samt PC ved 1440 px er kontrollert; fem riktige, retur til samme bestilling og dobbel poengutdeling er testet i publisert versjon.

## Handlelapp og fotorealistisk pynt, versjon 13 – 20. november 2026

Godkjent forslag 1 er gjennomført med kremfarget linjert handlelapp, rosa klype,
HTML-tekst i lokalt lastet Caveat og tre store svarvalg. Alle ni oppgavetyper
vises uten å beregne eller skrive fasiten på lappen. Eldre rom med fire svarvalg
beholder alle fire. Kjøpt pynt bruker frilagte WebP-bilder i både butikk og kafé.
Bilder og font ligger under `assets/`; promptsettet og godkjent referanse ligger
under `design/20261120/`. Bildene ble laget med innebygd imagegen og alpha bevart.

Før deploy ble det oppdaget at live v12 var nyere enn Git-kilden v6. De tre
berørte livefilene ble sikret og sammenstilt med endringen i dette repoet.
Følgende v12-funksjoner er bevart: samtidig visning av all kjøpt pynt, flytting
med peker/piltaster, lagrede posisjoner, «Se kafeen», automatisk neste bestilling
og gangeoppgave, hint uten fasit, kompakt startside og direkte ny kafévakt.
Lagringsnøkler, vare-ID-er/priser, rom-API, PWA-adresse og private rom er uendret.

Publisering omfatter bare `index.html`, `game.js`, `style.css`, fem WebP-bilder,
Caveat-fonten og fontlisensen. Index bruker `?v=13`. Eksisterende service worker
bruker nettverket og cacher ikke spilltilstand. SHA-256 for livefilene kontrolleres
mot backup rett før publisering; alle opplastede filer kontrolleres mot kilden.

Kontroll: `tests/cafe-v13.cjs` prøver 360 oppgaver, alle nivåer, feil/hint/riktig,
manuelt kommasvar, mynter, kjøp og reload, peker-/tastaturflytting, Boost og hele
vakter alene, på delt telefon og med to nettleserøkter. `tests/live-v13.cjs`
kontrollerer publisert frontend ved 320/390/1440 px. Nettspill bruker et isolert
PHP-romlager under QA, også når frontend lastes fra produksjonsadressen.
Ingen produksjonsrom, SMS eller e-post opprettes av sluttprøven.

Kjør med `PLAYWRIGHT_MODULE`, `CHROMIUM_PATH`, `CAFE_URL` (lokal prøve) og
`QA_OUTPUT` etter miljøet. På MM1 må nettleserstart følge GUI-reglene; kontrollen
20. november brukte headless Chromium på Optiplex via en lokal SSH-tunnel.
Driftsbevis og backup-lokator finnes i `design/20261120/QA.md`.

## Valgfri tilberedning, versjon 14 – 20. november 2026

«Lag det» på handlelappen åpner tilberedning for den aktuelle bestillingen:
legg oppgitt antall muffins/doughnuts i en papirpose, varm en bolle i en kort
lekesekvens, eller fyll ett smoothieglass til streken. Blandede bestillinger
har delstegvalg. Dra med mus/berøring eller velg bakverk og trykk på posen;
hell med hold/slipp, tastatur eller «Hell litt». Ingen aktivitet bruker fasiten.
Matteoppgaven kan løses direkte, uten å åpne tilberedning.

Tilberedning gir ikke mynter. Delvis fremdrift og ferdigmerker holdes i minnet
for den aktuelle runden, spilleren og bestillingen; de lagres ikke etter reload.
Avslutning bevarer svarfelt, avkrysninger og hint. Timer, helling og draoperasjoner
stoppes ved lukking, fanebytte, skjult fane, mistet vindusfokus og bytte av dialog.
Nettspillets polling fortsetter, slik at den andre spilleren kan spille videre.

Nye lokale minusoppgaver varierer mellom muffins og doughnuts. Lokale
rabattoppgaver nevner en varm bolle. Tall, regnearter og scoring er uendret.
Eksisterende nettoppgaver støttes; gamle rabattoppgaver uten navngitt vare
får ingen tilberedningsknapp. Rom-API-et er uendret.

Publiser `prep.js`, `prep.css`, `assets/prep/*.webp`, `game.js` og `index.html`.
Index bruker `?v=14`; tilberedningsskriptet har `?v=14.1` etter en berøringsrettelse. Bilder er laget med innebygd imagegen, bevart som lokale
WebP-ressurser; prompter finnes i `design/20261120/prep-prompts.json`.
Kontroll og tilbakeføring: `design/20261120/PREP-QA.md`.
`tests/prep-v14.cjs` prøver aktivitetene og kan bruke `ISOLATED_API` for å teste
publisert frontend med et isolert PHP-romlager.
