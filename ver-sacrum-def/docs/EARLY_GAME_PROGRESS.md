# Early Game — progresso
Base main: 25b08988df9479870505b348c94919c28fa0cb95. Branch early-game-p1-p6.
## Audit
Letti integralmente GAMEPLAY_NOTES e EARLY_GAME_ROADMAP. AGENTS.md root/progetto/docs/tools non presenti (404). Entry point Gaia 0.33, index.html legacy 2D escluso. Motore: coordinate AEQD, griglia 5 m, mappa statica 64 m con fallback nazionale, singolo manichino 1,75 m, raccolta globale e costruzione istantanea; segmentWalkable campiona ogni 2,5 m max 2048 campioni e dipende da inspectAt/occupied. I moduli root skills/character/contextual-ui/touch-modifier/agriculture sono accoppiati a Game.prototype, tile e vecchie entità: riutilizzare i concetti, non importare. Agricoltura fuori perimetro.
Baseline statica: codice e UI ispezionati; browser reale, FPS e dispositivo fisico non verificati in questa sessione. Non modificare la geografia o gli altri progetti. Nessuna dichiarazione di DoD senza test browser.

## P1 — Modello dati
Commit 6e4604f65c6aeeca8d08b1bca95f641805f8a182. early-game.mjs: seed LCG, 5 giovani, stat 20–50, skill 0–10,00, HP STR+STA, soglia costruzione 3,00 e incremento 0,25 (temporanei). Test JS eseguiti: riproducibilità, ID, range, HP, Total Level, cap, zero edifici/legna PASS. Spawn cerca terreno valido a distanza minima 2 m. Rendering e verifica su geografia effettiva da integrare/verificare, non DoD.

## P2 — Selezione (logica pura)
Commit 4b85afc3062fb05df90ddae1e2d36d69fecb441c. Dispatcher centralizzato; MOD tap azzera; box di 10 giovani, ordine move/enter/attack placeholder e singola selezione verificati in fixture JS PASS. Input canvas e schede da collegare e verificare nel browser; non ancora milestone completa.

## P3 — Movimento (logica pura)
Commit 0af309dfc222193429cec09519c97fc7adc40f70. A* locale 120 m, passo 2 m, limite 2400 nodi, velocità 1,6 m/s (provvisori); segmenti controllati; accesso e uscita con punti di bordo. Test fixture: aggiramento ostacolo, limite distanza, arrivo 15/30/60 Hz, cinque destinazioni distinte, ingresso/uscita PASS. Manca verifica browser/geografia effettiva.

## P4 — Risorsa e cantiere (logica pura)
Commit 65b81a3721570c3ae339b46476cce867afb14bab. Legna comune, 5 per raccolta in 4 s, zone 96 m da 20 legna con rigenerazione 5 min, edificio neutro piccolo economico legno 5 legna e 15 s di lavoro (provvisori). Altri cataloghi bloccati, nessuna estrazione inventata. Riserva e addebito al comando, rimborso intero se annullato/interrotto prima del completamento. Test JS raccolta, insufficienza, riserva, annullamento, completamento PASS. UI ancora da integrare.

## P5 — Edificio neutro (logica pura)
Commit 13cee0a06a348035e60582c8ac76adb11ba4e35f. ID istanza separato dal catalogo, occupanti e gestore, funzione sempre neutra in assenza delle specializzazioni future. Assegnazione solo a occupante, uscita revoca gestione. Fixture JS PASS. Nessuna produzione o addestramento.

## P6 — Persistenza (logica pura)
Commit 7dd91334684df59f93e28bebb11443fa50770278. Namespace early-game:v1 separato, nessuna migrazione distruttiva di buildings:v1 e nature:v3. Ordini/cantieri serializzati e riprendibili; verifica riferimenti, occupanti e lotti. Roundtrip e ripresa cantiere senza nuovo addebito, salvataggio malformato rifiutato PASS. Da collegare a storage e UI.

## Integrazione Gaia P1–P6
- 972e2c1338e5bc4986509c034ce891e1b6e8c905: collegamento simulazione, scene Three.js separate, manichini metrici, schede, MOD/tasto destro, ordini, cantiere, gestione e salvataggio.
- 79fff666241073168dae61317a6261202354f3d3: interfaccia contestuale 0.34. Griglia soltanto nel ghost; niente costruzione/raccolta globali. Menu partita esplicito, diagnostica e attribuzioni accessibili da Terreno.
- e014fe4beefeb0b1ca329844f8aa9f86bafb6394 / 8f5824beb0840be02d713c58e7150659977049e1: ricerca spawn limitata, percorso locale memorizzato temporaneamente, niente lavoro nel frame di arrivo.
- 8bd8862bbda07d5b2a86b19b4e54ca37049f3051 / 20c547ca2518ccbe6b59a2e56650408305b08863: verifica terreno iniziale, ricerca entro 768 m di terreno edificabile con bosco vicino, fallback dati nazionali esistenti, simulazione circa 20 Hz, aggiornamenti geografici solo a camera/atlas variati, scroll touch. Se il territorio raffinato rende un percorso invalido, ordine interrotto (e cantiere rimborsato).
- b96cdcf69aa979ecf036ebc887ade001c788a85f: sei test ripetibili in tools/test_early_game.mjs. Tutti eseguiti con motore JS del connettore, adattatore assert/test; Node runner non ancora eseguito. Copertura: P1, P2, P3 x2, P4–P6 E2E e esaurimento legna concorrente. Tutti PASS.
- 78a30a43030e5f84e00be8fdec73c03b6661293a / c1ee773316494a8e4151862931b2e33e1ced2e08: diagnostica sola lettura opt-in e script Playwright baseline + sessione reale desktop/873×393 touch.
- Verifiche statiche effettuate: sintassi ES module (compilazione corpo async senza import), 44 riferimenti DOM presenti e ID unici. Legacy non sovrascritto; nessuna modifica a mappa, palette, grid, altri giochi. La semantica dei vecchi moduli root è stata studiata e non importata.
- Limiti: baseline/browser/GPU/FPS non ancora osservati. La rete del container non risolve GitHub e le risorse pubblicate non sono accessibili al browser locale. Le milestone pure hanno superato i gate logici, ma i gate completi UI e DoD restano aperti. Nessun merge/deploy su main finché i test browser non sono verificati. Non implementato Mid Game.

## Anteprima pubblica su richiesta del progettista
- Workflow #49176946525: test Node e sintassi superati; browser non avviato perché Playwright 1.57 non supporta ubuntu26.04-x64 del runner. Corretto a ubuntu-24.04 in commit 708c5cbf3f4711ff548afd5041d56358c992ce2d. Nuova esecuzione da verificare.
- Per consentire test manuali senza sostituire Gaia 0.33, pubblicata copia di anteprima separata su main: early-game.mjs (09fa5d07891a07e13bc85c3162edc3ca946ea6eb), gaia-early-preview.mjs (361211a817bf9eed916675fc89de5b90c3aaf48d), early-preview.html (4e9eaca0aa11e0ffd2ba696946a4bc1aacb35f6e). Entry point https://czekuns.github.io/Rtsmobile/ver-sacrum-def/early-preview.html?v=034. Deploy da verificare. PR #127 resta aperta; non dichiarato DoD. Nessun Mid Game.

## 0.35 — Correzione avvio bloccato
Segnalazione reale su smartphone: «Non è stato trovato un terreno di partenza valido». Test browser #49177480115: baseline desktop aperta senza errori console, terreno iniziale 2014 m e pendenza 14%, ghost presente ma lotto non valido; 58 FPS indicati dal contatore in una singola osservazione baseline (non benchmark). Early game bloccato prima dell'avvio; test touch non raggiunto. Causa: punto storico fisso oltre limite percorribilità 1500 m. Correzione: ricerca di zone candidate sul raster nazionale, verifica dati locali, lotto edificabile, bosco raggiungibile entro 96 m, cinque giovani ravvicinati. Nessun allentamento dei vincoli. Commit branch f76785a61ecdfe060d744b2ff4ce8a7f95e7b3c3 e 0d4d54f8e067ae021aae99ca05479f88867e3c68; anteprima main 66c40dec034abbc06e896c6d82f6a5babf1f2db0 e 3673619b94f80110c41ec2b07836971488ebe969. Sintassi verificata; nuova prova browser e deploy da verificare. URL anteprima early-preview.html?v=035.

## 0.36 — Basamento livellante
Richiesta progettista: prisma grigio pietra con sommità a -0,10 m dal pavimento e parte inferiore interrata, edificio orizzontale. Implementato profilo del lotto campionato ogni 1,25 m, limite provvisorio pendenza <25% (prima 8%) e dislivello reale <=2 m; cappello 0,10 m a contatto del pavimento, profondità pari al dislivello visualizzato +0,35 m, quota edificio al punto più alto. Basamento presente nel ghost, cantiere e edificio finito. Validazione preserva acqua, sponde, boschi, roccia, dirupi, zone umide, altitudine e occupazione. Costi e accesso semplificato invariati; nessun nuovo sistema pietra o scale. Commit branch 79a0f73744824e692eb6936ea9b8d4f690e96950, 256d96f864bc1fabda96c0cd82fa471820deb8a8, d0a8ab89cd315bf0a91284a9c444d8e441a35106, 9f0500b7157632f0b3b801079be2e773c21d61db; main ed33c98d122209ae44ab261c06eee1a6beddefc0, 82d2d9b04234a5ad93f7fbf03a154b05cd96a7f1, e3090ae3052f2ba94c83920b2d28b8f1453c8e41. Test JS numerici PASS per pendenza 18%, dislivello, interramento, 26% respinto, acqua e occupazione; sintassi verificata. Aggiunta fixture Node. Resa visiva e deploy non ancora verificati. Preview early-preview.html?v=036.
