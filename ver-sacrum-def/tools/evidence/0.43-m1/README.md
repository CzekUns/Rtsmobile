# Ver Sacrum DEF 0.43 — browser QA M1

Branch locale: `codex/vs-043-review`. La candidata è sulla PR #129; il sito pubblico resta alla 0.42. Test eseguiti sulla preview locale `http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1` con dati geografici statici reali (raster nazionale e pack 64 m), Three.js 0.170.0 e Playwright Chromium 149.0.7827.55 in modalità headed con GPU Intel UHD Graphics 600 / Direct3D11.

Esecuzione finale: 18 dicembre 2026, 02:03–02:29 Europe/Rome. Dettagli, seed, tempi e percorsi degli screenshot sono in [report.json](report.json). Le 64 immagini PNG restano nel checkout locale e non sono state pubblicate nella PR.

| Viewport e schema | Seed | Durata | Esito |
|---|---:|---:|---|
| Desktop 1280×720, Seven Kingdom | 1863376113 | 456,6 s | PASS |
| Desktop 1280×720, Ver Sacrum | 4270215377 | 243,3 s | PASS |
| Touch landscape 873×393, Seven Kingdom | 1081822134 | 423,6 s | PASS |
| Touch landscape 873×393, Ver Sacrum | 3776414281 | 441,8 s | PASS |

Tutte le quattro esecuzioni hanno **zero errori console/pagina e zero richieste fallite**. Gli FPS nel rapporto sono osservazioni diagnostiche, senza soglia di accettazione.

## Scenari verificati in ciascuna esecuzione

- Nuova partita da zero: 5 giovani, nessuna legna o edificio; scheda contestuale, statistiche e HP; selezione e deselezione.
- Pan nello schema scelto, joystick e arresto, minimappa indipendente; pinch sulle due prove touch.
- Selezione di gruppo, movimento di 5 giovani con destinazioni distinte, campionamento di velocità e spaziatura senza teletrasporto; cambio di selezione senza cancellare l'ordine in corso.
- Raccolta singola con accredito della legna una sola volta; skill, stamina e HP controllati.
- Ghost su lotto invalido e valido, costo pagato una volta, cantiere, completamento; ingresso, gestione, uscita e ricarica del salvataggio.
- Lotto abitativo: secondo lavoratore aggiunto e rimosso, cantiere sospeso senza perdita di risorse o progresso, poi ripreso.
- Esaurimento stamina e riposo all'aperto durante il cantiere; save/reload durante la pausa, recupero e completamento del lotto.
- Seconda capanna, accesso occupato, recupero prima all'aperto e poi al coperto, nuovo tentativo dopo uscita dell'occupante; HP invariati e ordine di lavoro ripreso.
- Nuovo movimento di gruppo dopo la costruzione, con spaziatura controllata; diagnostica su terreno geografico reale.

Gli screenshot locali per ciascuna esecuzione includono `start`, `wood`, `invalid-lot`, `site`, `complete`, `occupied`, `reloaded`, `exited`, `housing-site`, `rest-outdoor`, `rest-reloaded`, `lot-complete`, `occupied-retry`, `rest-indoor`, `hut2-complete` ed `end`.

## Limiti

- Il gruppo da 10 giovani è coperto dalla fixture Node, ma non dal browser: la UI reale crea 5 giovani, non offre reclutamento e l'API di diagnostica `earlyTest` è di sola lettura. Non è stato fabbricato un salvataggio per simulare 10 persone.
- Prova su smartphone fisico e prestazioni del dispositivo del progettista ancora da effettuare dopo la revisione e l'eventuale integrazione.
- Le immagini sono solo locali; il rapporto testuale e lo script sono quelli condivisi sulla PR.

La correzione di `gaia-buildings.mjs` rinomina la variabile GLSL riservata `patch` nei materiali procedurali; la relativa fixture Node controlla gli shader generati. `node --test ver-sacrum-def/tools/test_early_game.mjs`: 36/36 PASS. `node --check` sui moduli modificati: PASS.
