# Verifica browser 0.66 — seconda parte: totem, amministrazione, cibo, artigianato, distribuzione

Data: 28-29 dicembre 2026. Agente: Buffy (Freebuff).
URL testato: `http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1` (copia locale di `main` b286509, stessi file della 0.66 pubblicata; dati geografici reali statici già presenti nel checkout).

Comando (da `ver-sacrum-def/`, con `playwright@1.57.0` e `three@0.170.0` in `node_modules`):
```
BROWSER_GPU=gl BROWSER_HEADLESS=true CI=true EARLY_SCHEMES=seven EARLY_VIEWPORTS=desktop node tools/test_early_browser_066_systems.mjs
BROWSER_GPU=gl BROWSER_HEADLESS=true CI=true EARLY_SCHEMES=legacy EARLY_VIEWPORTS=touch   node tools/test_early_browser_066_systems.mjs
```

Risultato: 2/2 PASS.
- `desktop-1280x720-seven` (Seven Kingdom, seed 1763640092, 600,9 s) → `report-desktop-seven.json`
- `touch-873x393-legacy` (Ver Sacrum, seed 3923703272, 581,2 s) → `report-touch-legacy.json`

Ambiente: Playwright Chromium 143 headless con GPU reale via ANGLE/OpenGL (Mesa Intel HD Graphics 4400), `BROWSER_GPU=gl`. Tutti i pulsanti dei pannelli sono stati attivati con eventi puntatore reali dopo lo scorrimento del pannello; zero attivazioni DOM di ripiego (`domFallbackClicks: 0`).

Scenari verificati per ogni combinazione (solo comandi reali dell'interfaccia; `earlyTest` in sola lettura):
1. Nuova partita logistica con tutti i sistemi attivi (cibo, amministrazione, magazzino, distribuzione).
2. Prelievo automatico personale disattivato dalla scheda di ogni giovane (per rendere deterministico il test del tributo).
3. Raccolta legna continuativa fino all'esaurimento della zona (20 legna, scorta globale 0); stop esplicito dallo stato.
4. Pratica artigianale dal pannello del punto di raccolta fino a 3,00 (tre cicli da 5 s, 3 legna depositate consumate); il pannello mostra l'evoluzione a Magazzino piccolo (8 legna, 4 pietra, 30 s).
5. Raccolta piante selvatiche e fibre con ordine esplicito e deposito fisico al punto di raccolta.
6. Totem neutro: costruzione con prelievo e consegna fisica di 10 legna, fondazione del villaggio (`Nuovo villaggio`, 20×20 tile), rinomina in «Borgo Test» dal pannello del totem, sentieri collegati mostrati, amministrazione attiva.
7. Governo: aliquota al 10%, «Riscuoti tributo» accantona `floor(10% delle razioni disponibili)` nello stesso deposito (verifica dell'invariante), «Libera» ripristina le razioni disponibili; lealtà media mostrata.
8. Laboratorio: edificio neutro Medio economico in legno (5 legna, consegna fisica), ingresso dell'artigiano, gestione → funzione Laboratorio artigianale, coda «Ceste» (2 fibre), trasportatore in modalità «Input e prodotti» che porta le fibre e ritira le ceste, prodotto consegnato al deposito (nel giro desktop il trasportatore ritira subito; nel giro touch il gestore lo consegna dopo la rimozione del trasportatore).
9. Distribuzione alimentare: incarico assegnato a un giovane dalla scheda, scheda del totem con «Trasportatori incaricati: 1», razioni disponibili e riserva; fame in avanzamento.
10. Salvataggio e ricarica: nome villaggio, aliquota 10%, totem, laboratorio con gestore e funzione artigianale, ceste nel deposito, legna e riserva invariati, incarico alimentare conservato. Zero errori pagina/console e zero richieste fallite in entrambi i giri.

Modifica di supporto al test (solo diagnostica, attiva soltanto con `?earlyTest=1`): in `gaia-early-preview.mjs` il blocco `VerSacrumEarlyTest` espone `projectDepot(id)`, accetta i tipi `fiber`, `wild`, `seed`, `stone` in `candidate(kind)` e, per il solo totem, preferisce lotti che tengano il punto di raccolta esistente dentro l'area 20×20. Nessuna modifica al motore di gioco (`early-game.mjs`), a HTML/CSS o al comportamento senza `earlyTest=1`.

Note e limiti:
- Non coperti da questo runner in browser: pietra (il primo affioramento è a circa 450 m dallo spawn, oltre il raggio operativo di 120 m per ordine), magazzino e suo ampliamento (richiede pietra), caccia (richiede armi da caccia, che richiedono pietra), agricoltura/campi, varo e navigazione (mare lontano dallo spawn), governo con più depositi, gruppi numerosi, smartphone fisico e bilanciamento. Sono coperti solo dalle fixture Node (92/92 PASS) o restano aperti.
- Il collaudo richiede tempi reali lunghi (circa 10 minuti per combinazione) perché il gioco attuale è lento per scelta; la stamina esaurita all'aperto rallenta ancora il giro.
- Dati geografici (`data/geography-*`, `data/local`, `data/world64`), `node_modules` e screenshot PNG restano solo nel checkout locale, non nel repository.
