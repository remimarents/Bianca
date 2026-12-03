# Biancas kafé – godkjent forslag 1, versjon 13

Publisert 20. november 2026 på https://biancanoor.no/kafe/.
Kilde: MM1 `/Users/remimarents/Bianca/Kafe`.

## Leveranse

- Kremfarget, linjert handlelapp med rosa klype, avkrysningsbokser, papirskygge og tre store svarvalg.
- Skarp dynamisk HTML-tekst, lokalt lastet Caveat, tallfelt og desimalkomma.
- Fem fotorealistiske WebP-ressurser med ekte alpha: plante, blomster, katt, kake og keramisk enhjørning. Samme filer brukes i butikk og kafé.
- ID-er/priser, eierskap, mynter, lydvalg, bonus, kallenavn og pyntens posisjoner bruker eksisterende localStorage-format.
- Flyttbar flerpynt, Se kafeen, auto-neste, korte tekster og hint uten fasit er bevart fra dokumentert live v12. Repoet var på v6 før avstemming.

## Kontroller

`qa-local.json` dokumenterer den sammenslåtte sluttkoden:
360 genererte oppgaver fordelt på ni oppgavetyper; tre ulike svarvalg med riktig svar;
seks bestillinger på alle nivåer; feil/hint/riktig; manuelt kommasvar;
alle fire kjøp og riktig mynttrekk; alle fem pyntetyper samtidig; peker- og
piltastflytting; posisjoner og kjøp etter reload; Boost avbrutt og fullført med
fem riktige, samme bestilling/avkrysning og doble poeng i 600 sekunder;
hel vakt på delt telefon og for to nettleserøkter; WAV-avspilling og lagret lydvalg.
Ingen JavaScript-feil.

`qa-live.json` dokumenterer publisert frontend ved 320 × 650, 390 × 844 og
1440 × 900: versjon, feil/hint/riktig/automatisk neste, kjøp/reload, Boost-retur,
lastede bilder/font og ingen horisontal overflyt. Skjermbildene kontrolleres visuelt.
Nettspillvisningen er prøvd med to klienter og ekte PHP-romprotokoll, men forespørslene
rutes til isolert lokal romlagring. Ingen produksjonsrom eller eksterne meldinger
ble opprettet. Fysisk iPhone-lyd er ikke prøvd i denne nettleserkontrollen.

## Publisering og tilbakeføring

Bare ti filer er publisert via Gigahost API, webhotell 409:
`index.html`, `game.js`, `style.css`, fem filer i `assets/rewards/`,
`assets/fonts/Caveat.ttf` og `assets/fonts/Caveat-OFL.txt`.
API, PWA-filer, øvrige spill og private rom er ikke skrevet til.

Eksisterende livefiler ble lastet ned før skriving. Livefilenes SHA-256 ble
kontrollert på nytt mot denne kopien umiddelbart før opplasting. Etterpå ble
alle ti livefiler lastet ned og kontrollert mot lokal kilde.

Backup på MM1:
`/Users/remimarents/Documents/Codex/2026-11-20/biancas-kafe-realistisk-pynt-handlelapp/work/live-backup-20261120-v12/`.
`manifest.json` angir hvilke filer som fantes. Tilbakeføring: last opp de tre
sikrede livefilene til samme kafe-mappe; nye ressurser kan ligge ubrukt.
Nøkkelen hentes fra eksisterende Keychain-klient og finnes ikke i repoet.

Sluttleveranse og skjermbilder på MM1:
`/Users/remimarents/Documents/Codex/2026-11-20/biancas-kafe-realistisk-pynt-handlelapp/outputs/`.
Testene brukte en egen headless Chromium-prosess på Optiplex. Ingen MM1-GUI,
Wix-vinduer, brukerprofiler, e-post eller SMS ble berørt.
