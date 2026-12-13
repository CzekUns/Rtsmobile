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
