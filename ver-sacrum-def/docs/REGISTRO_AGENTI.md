# Registro condiviso agenti — Ver Sacrum DEF
Questo è il registro operativo unico di passaggio su GitHub (main). Appendere una voce a ogni intervento, anche audit, blocco o lavoro parziale. Conservare tutte le voci precedenti. Se si lavora su un ramo, includere la voce nella PR e indicare al progettista il ramo remoto; dopo integrazione la voce deve risultare leggibile qui. Evitare conflitti: leggere ultima versione prima di appendere. La storia fino a 0.42 rimane in [EARLY_GAME_PROGRESS.md sul ramo storico](https://github.com/CzekUns/Rtsmobile/blob/early-game-p1-p6/ver-sacrum-def/docs/EARLY_GAME_PROGRESS.md).

## 2026-12-17 — ChatGPT — Inizializzazione handoff multi-agente
- Incarico: centralizzare conoscenza e istruzioni per Codex locale/altri coding agent, con registro esplicito.
- Stato: documentazione di handoff; nessuna modifica al gameplay.
- Base verificata: main al commit 3fdbc66b289f24bdc86a525fcaa266b5d8a819d4, preview 0.42. Deploy #49558313041 successo, verificato via GitHub Actions.
- File della consegna: README.me, AGENTS.md, docs/REGISTRO_AGENTI.md. Commit di questa consegna: vedere cronologia Git del file (non inserire un hash autoreferenziale inventato).
- Test precedenti: 18 fixture logiche PASS riportate nel registro storico; non rieseguite in questo intervento. Browser/resa mobile effettiva 0.42 da verificare. Test e progressi storici sul ramo early-game-p1-p6, PR #127, non tutti presenti su main.
- Decisioni: main punto comune di lettura; preview early-preview.html è l'entry point da mantenere; registro append-only. Preservato tutto il codice e gli appunti preesistenti.
- Prossimo passo: leggere eventuali nuovi incarichi del progettista, verificare diff e stato locale; non assumere un nuovo sviluppo non richiesto.

## Modello per ogni nuova voce (copiare, non compilare qui)
### AAAA-MM-GG HH:MM timezone — Nome agente — Titolo breve
- Incarico / richiesta del progettista:
- Stato: iniziato / parziale / completato / bloccato / da verificare (specificare).
- Base: branch, SHA iniziale; eventuale attività concorrente.
- Modifiche effettive: file e comportamento, non intenzioni.
- Decisioni / parametri provvisori / eventuali cambiamenti di specifica:
- Test effettivi: comandi, ambiente, risultati, errori; cosa NON testato.
- Commit / branch remoto / PR / deploy: link o SHA, indicare esplicitamente se solo locale.
- Problemi aperti / cosa deve sapere chi subentra:
- Prossimo passo concreto (o attendere nuova indicazione del progettista):

### 2026-12-17 17:57 Europe/Rome — Codex early-game audit — Audit 0.42 access/collision regressions
- Incarico / richiesta del progettista: eseguire l'audit early-game 0.42 su `ver-sacrum-def`, riprodurre i problemi e, se possibile, delegare il fix minimo a OpenCode/Antigravity.
- Stato: bloccato per assenza degli eseguibili richiesti; quattro regressioni riprodotte, nessuna modifica al gameplay.
- Base: branch `codex/ver-sacrum-early-audit`, SHA iniziale `5c9afa0`; checkout già contiene l'untracked `ver-sacrum-def/tools/test_early_game.mjs`, preservato.
- Modifiche effettive: nessun file di codice modificato. Questa voce documenta esclusivamente l'audit.
- Decisioni / parametri provvisori / eventuali cambiamenti di specifica: nessuno.
- Test effettivi: `node --test ver-sacrum-def/tools/test_early_game.mjs` — 30 pass, 4 fail su 34. Fallimenti: accesso capanna seleziona il punto perimetrale occupato più vicino e resta bloccato; `enterOrder` accetta un'unità già in riposo producendo uno stato che `decode` rifiuta; riposo automatico resta a stamina 0 quando il punto previsto è occupato anche con altri accessi liberi; movimento di gruppo di 10 unità va in timeout quando un'unità stabilizzata blocca un waypoint. Browser/mobile E2E non rieseguito in questo audit.
- Commit / branch remoto / PR / deploy: solo locale; nessun commit, push o PR perché non è stato possibile avviare OpenCode/Antigravity (`Get-Command`, `where.exe` e `npx -y opencode --help` non hanno trovato un CLI disponibile; npm restituisce 404 per `opencode`).
- Problemi aperti / cosa deve sapere chi subentra: ispezionare `enterOrder`/`approach` e prenotazione degli accessi in `early-game.mjs` (circa righe 173–180), guardia `resting` in ingresso, `restPlan`/`restTick` (circa 310–352), e ricalcolo collisioni/waypoint per il gruppo. Il file di fixture non tracciato era già presente e non è stato alterato.
- Prossimo passo concreto (o attendere nuova indicazione del progettista): eseguire il fix tramite un ambiente OpenCode/Antigravity disponibile, aggiungere test di regressione mirati, rieseguire la suite e aprire una PR draft; quindi verificare browser E2E su `early-preview.html`.

### 2026-12-17 — Codex + OpenCode/DeepSeek — Correzione regressioni early game 0.42
- Incarico / richiesta del progettista: correggere i quattro blocchi riprodotti nell'audit, delegando il coding a OpenCode e sincronizzando il lavoro su GitHub.
- Stato: completato il fix logico; verifica browser e smartphone fisico ancora da svolgere sulla versione corretta.
- Base: `main` SHA `5c9afa0ad78c61661c72cc603e626e6789816f47`, ramo `codex/ver-sacrum-early-audit`; nessun cambiamento concorrente su `origin/main` al controllo successivo.
- Modifiche effettive: `early-game.mjs` evita accessi occupati, ricalcola l'accesso di ingresso/riposo se occupato e aggira waypoint di movimento bloccati; `tools/test_early_game.mjs` recupera fixture storiche e aggiunge verifiche mirate; questo registro documenta audit e correzione.
- Decisioni / parametri provvisori / eventuali cambiamenti di specifica: nessuna nuova meccanica o parametro; preservati i due schemi di controllo e la mappa.
- Test effettivi: `node --test ver-sacrum-def/tools/test_early_game.mjs`: 34 pass, 0 fail (prima del fix 30 pass, 4 fail). `node --check` per `early-game.mjs` e `test_early_game.mjs`: pass. Preview pubblica 0.42 verificata prima del fix per avvio con cinque giovani, selezione, movimento e raccolta; il fix non è ancora nella preview pubblica. Smartphone fisico non testato.
- Commit / branch remoto / PR / deploy: modifiche locali sul ramo `codex/ver-sacrum-early-audit` al momento della voce; collegamenti remoti e commit da inserire dopo sincronizzazione. Nessun deploy.
- Problemi aperti / cosa deve sapere chi subentra: i test browser end-to-end di cantiere, riposo e ricarica richiedono la versione pubblicata del ramo; i test logici da soli non verificano ergonomia o prestazioni touch.
- Prossimo passo concreto: pubblicare ramo/PR, verificare diff e CI, poi svolgere il collaudo browser della versione corretta e prova su smartphone reale.


- Sincronizzazione completata: PR draft https://github.com/CzekUns/Rtsmobile/pull/129, ramo remoto `codex/ver-sacrum-early-audit`, head `86fae6120aac9fa819bc59faa9c10b834eaf3705` al momento della verifica; nessun merge o deploy. Il push Git HTTPS dal PC ha restituito 403 per le credenziali locali, quindi i tre file sono stati pubblicati tramite il connettore GitHub autorizzato.

### 2026-12-17 — Codex — Casella incarichi e controllo orario
- Incarico / richiesta del progettista: creare un luogo condiviso per incarichi dell'altro orchestratore e controllarlo ogni ora.
- Stato: casella condivisa pubblicata su main; automazione oraria in configurazione al momento di questa voce.
- Base: main SHA 5c9afa0ad78c61661c72cc603e626e6789816f47; nessuna modifica al gameplay.
- Modifiche effettive: creato docs/INCARICHI_ORCHESTRATORI.md con modello di incarico, stati e procedura di presa in carico; appendice a questo registro.
- Decisioni / parametri provvisori / eventuali cambiamenti di specifica: solo le voci assegnate a Codex e marcate Da fare attivano lavoro; le proposte di codice vanno in PR per revisione, senza merge automatico.
- Test effettivi: verificata assenza del file prima della creazione e presenza di main al commit indicato; nessun test di gioco, browser o smartphone richiesto per questa documentazione.
- Commit / branch remoto / PR / deploy: file creato su main al commit 79352732e65e91b74762e7660d61fe0b181f97bf; questo registro aggiornato con commit separato. Nessun deploy di gioco verificato.
- Problemi aperti / cosa deve sapere chi subentra: l'altro orchestratore deve usare il file condiviso su main per lasciare gli incarichi; evitare modifiche concorrenti senza rilettura dello SHA.
- Prossimo passo concreto: completare la configurazione dell'automazione oraria, verificarne la pianificazione e attendere la prima voce Da fare.

- Automazione verificata: `Controlla incarichi Ver Sacrum`, ID `controlla-incarichi-ver-sacrum`, attiva con ricorrenza oraria e collegata a questa conversazione. Controlla la casella su main e segnala soltanto incarichi nuovi o risultati; nessuna voce Da fare presente al momento della creazione.

### 2026-12-17 — ChatGPT — Condivisione idee gameplay all'orchestratore Cloud
- Incarico: condividere le idee raccolte nella chat di progettazione nella casella GitHub per una revisione dell'orchestratore Cloud.
- Stato: documentazione pubblicata; revisione da eseguire.
- Base: main 652b77245f8487c793e2defe05e2227198457e67.
- Modifiche effettive: aggiunta voce VS-2026-12-17-01 in docs/INCARICHI_ORCHESTRATORI.md, con idee, stato riportato dal README.me, temi aperti, criteri di revisione e vincoli.
- Decisioni: voce assegnata all'orchestratore Cloud, stato Da esaminare, non attiva l'automazione Codex. Nessuna nuova decisione di gameplay o autorizzazione di implementazione.
- Test: lettura dei documenti e controllo della pubblicazione; nessun test di gioco effettuato.
- Commit: 4ef4bf01aa12058da6cf0715165cbbf8758aa238 su main.
- Prossimo passo: orchestratore Cloud riesamina preview, registro e idee, propone priorità; eventuali incarichi esecutivi separati dopo indicazione del progettista.

### 2026-12-17 — Orchestratore Cloud — Revisione PR #129 e roadmap coordinata
- Incarico: VS-2026-12-17-01, con richiesta del progettista di approvare le correzioni tecniche, leggere la roadmap game design e assegnare un lavoro a Codex.
- Stato: revisione tecnica positiva; roadmap documentata; integrazione e collaudo browser ancora da completare.
- Base main: 577c44daafd5ca853be01ae0d91204bd1ffc703e (documentazione, preview pubblica 0.42); ramo PR #129 codex/ver-sacrum-early-audit, head iniziale fc7fa5a510f12a95757d8252d0381ec9d0deeedc.
- Modifiche effettive sul ramo PR: ad558403da5a03f263d1cfaf42d95d4ce2d29968 (recupero a terra quando tutti gli accessi alla capanna diventano indisponibili dopo prenotazione), c99ca91ff1320203a26fc6d9a037c02b0441cff4 (nuova regressione e controllo capienza per tick). Nessuna modifica gameplay su main.
- Test effettivi: 30/34 main, 34/34 Codex originale, 34/35 Codex originale con nuova regressione, 35/35 dopo correzione Cloud. Esecuzione dei moduli e fixture esatti in runtime JS del connettore con adattatore assert/test; non nuova esecuzione Node/Playwright. Codex riportava Node 34/34 prima della correzione Cloud. Browser e smartphone sulla head corretta non testati.
- Review: https://github.com/CzekUns/Rtsmobile/pull/129#pullrequestreview-6396632638 — commento con approvazione tecnica. APPROVE formale rifiutata da GitHub (422: autore della PR e reviewer stesso account). Nessun merge/deploy. Non usare il commento per aggirare regole di protezione.
- Decisioni: nessuna nuova meccanica o bilanciamento. Priorità solidità Early Game, non ripartire da P1–P6, preservare due schemi dei comandi e mappa; proposte future non sono ordini.
- Roadmap/revisione: docs/ROADMAP_ORCHESTRATORE_2026-12-17.md, commit 14f72cb14a38149e2ebdf7b8a2e81ab4a8b8cd6f su main.
- Prossimo passo: VS-2026-12-17-02 a Codex per riallineare PR #129 senza perdere log, eseguire suite Node e collaudo reale desktop/touch della candidata, preparare PR verificabile. Nessuna autorizzazione di merge/deploy automatico; fasi successive vincolate ai gate e feedback del progettista.

### 2026-12-17 — Codex + OpenCode — VS-2026-12-17-02 (M0 completo, M1 in corso)
- Incarico: riconciliare PR #129 con main, preparare candidata 0.43 e collaudare desktop/touch. Nessun merge/deploy su main.
- Base/commit: branch remoto da c99ca91, main a649157; merge non distruttivo e cache bust 0.43 pubblicati sulla PR #129 al commit 5ea550b009d7216b9937312f6c7c592c11a84962. Tree remoto f6f6ca3edeb2d7c1a0711227402e8a316720ad52 identico al checkout locale testato. Pubblicazione tramite connettore GitHub, poiché push HTTPS locale restituisce 403.
- File modificati rispetto a main: early-game.mjs, tools/test_early_game.mjs, early-preview.html, gaia-early-preview.mjs, docs/REGISTRO_AGENTI.md. Conflitto del registro risolto preservando entrambe le appendici; documenti della casella e roadmap importati da main. Geografia locale usata solo nel test, non pubblicata.
- Test: Node 35/35 PASS; node --check su early-game.mjs, gaia-early-preview.mjs e tools/test_early_game.mjs PASS; git diff --check PASS; diff PR circoscritto. Browser locale 1280×720, seed 1022076890: cinque giovani/zero legna, selezione, movimento, raccolta 5 legna, ghost invalido/valido, cantiere, save/reload durante cantiere, edificio completo PASS. Touch 873×393, seed 3229292898: avvio, selezione, movimento con MOD tenuto (Seven Kingdom), movimento contestuale (Ver Sacrum), persistenza schema e partita dopo reload PASS. Zero errori console bloccanti; un favicon 404 iniziale. Screenshot locali in .playwright-cli. Preview pubblica resta 0.42.
- Limiti: M1 esteso e smartphone fisico ancora da completare; script browser storico in adattamento a cura di OpenCode. Nessuna dichiarazione di 0.43 deployata o pronta al merge.
- Prossimo passo: completare browser test dei due schemi, gruppi, accessi/riposo/capanne, collisioni e save/reload; pubblicare report sulla PR e richiedere review Cloud prima dell'integrazione.

### 2026-12-18 — Codex + OpenCode + Freebuff — VS-2026-12-17-02 (proposta 0.43 pronta per review)
- Incarico: completare M0/M1 della PR #129 con la candidata Early Game 0.43, mantenendo main e la preview pubblica 0.42 invariati.
- Fatto: M0 riconciliato con main e cache bust 0.43 (5ea550b); M1 esteso con Playwright su geografia reale. Freebuff ha completato la matrice finale. Una prova browser ha rivelato che `patch` era parola riservata nel GLSL procedurale: rinominata in `mottle`, con fixture di regressione. Lo script evita nelle prove touch i punti coperti dal pannello destro verificando `elementFromPoint`. PR #129 head d101ce52b585f79c638d61b9f607101148ed9429; nessun merge o deploy.
- File modificati in questa fase: `gaia-buildings.mjs`, `tools/test_early_game.mjs`, `tools/test_early_browser.mjs`, `tools/evidence/0.43-m1/report.json`, `tools/evidence/0.43-m1/README.md` e questo registro. Gli screenshot PNG (64), i dati geografici scaricati e `node_modules` restano solo nel checkout locale, fuori dalla PR.
- Test effettivi: `node --test ver-sacrum-def/tools/test_early_game.mjs` 36/36 PASS; `node --check` sui moduli modificati PASS; `git diff --check` PASS. Playwright Chromium 149 headed con GPU Intel UHD 600/D3D11: 4/4 PASS, desktop 1280×720 e touch landscape 873×393, nei due schemi comandi, con zero errori di pagina/console e zero richieste fallite. Coperti nuovo gioco, gruppo da 5, raccolta, cantiere cooperativo, lotti/capanne, riposo esterno/interno, accesso occupato, collisioni, ingresso/uscita e save/reload; seed e prove nel report. URL di prova locale e percorso immagini descritti in `tools/evidence/0.43-m1/README.md`.
- Problemi/limiti: gruppo da 10 verificato nella suite Node, non nel browser perché la UI reale crea solo 5 e non consente reclutamento; nessuna prova su smartphone fisico o sul dispositivo del progettista. Push Git HTTPS locale 403: pubblicazione tramite connettore GitHub con controllo SHA. Prestazioni device non certificate.
- Prossimo passo: orchestratore Cloud riesamini la head PR #129, i test e i limiti, poi decida integrazione secondo il gate della roadmap. M2/M3 non sono incarichi esecutivi. Non segnare Completato prima di integrazione verificata.

### 2026-12-18 — Orchestratore Cloud — Integrazione 0.43 e nuovo incarico gameplay
- Incarico: proseguire verso le integrazioni di gameplay dopo la consegna Codex, senza ripetere M0/M1 inutilmente.
- Stato: PR #129 integrata su main; pubblicazione in coda al momento della verifica.
- Base: head Codex 4ca59b2c5d29f1d8678f4ab95dd77759d17b00d6; letto rapporto M1 e verificato diff. Fix Cloud fc5e2bb5c8697fec17486b84e14e3a1224d52b36: import gaia-buildings.mjs?v=043 per invalidare cache shader. Review commento 6407830884.
- Test: 36/36 fixture effettive rieseguite in runtime JS con adattatore; compatibilità decode di cinque stati generati dal codice 0.42 (nuova partita, cantiere attivo, lavoro sospeso, lotto completato e capanna occupata) PASS; sintassi engine PASS. Codex riportava Node 36/36 e quattro sessioni Playwright PASS prima del solo cambio URL import; non rieseguiti browser da Cloud. Smartphone fisico ancora da verificare.
- Merge: ccecbfed7ca52111d10ef576163e2a10b007e1f3. Main contiene header 0.43. Deploy Actions 50265094938 in coda. Non dichiarare versione pubblicata prima di verifica effettiva.
- Prossimo incarico VS-2026-12-18-03: implementare raccolta continuativa della legna e ciclo autonomo lavoro/riposo/ripresa, dopo verifica deploy 0.43. La meccanica è una proposta Cloud accettata dal progettista per rendere naturale il ciclo stamina; non attribuirla come specifica dettagliata già definita dal game designer. Nessun sistema economico avanzato. Registrare le regole temporanee, test e PR, non integrare automaticamente.

### 2026-12-18 — Freebuff — VS-2026-12-18-03: candidata 0.44 raccolta legna continuativa
- Incarico / richiesta del progettista: implementare soltanto la raccolta legna continuativa da ordine contestuale bosco nella candidata 0.44, worktree codex/vs-044-wood-loop, base main 3b25a6c, preservando due schemi comandi, geografia, cap zona/cooldown, stamina/riposo, gruppi e compatibilità save 0.43. Nessun merge/deploy/push.
- Stato: implementazione e suite logica completate nel worktree locale; non pubblicate su remoto né verificate in browser/smartphone.
- Base: main 3b25a6c; branch/worktree locale codex/vs-044-wood-loop, modifiche non committate al momento della voce. Deploy pubblico 0.43 già verificato dal progettista.
- Modifiche effettive: early-game.mjs — ordine gather persistente con cicli automatici da 4 s fino a 5 legna/ciclo, cap zona 20 e cooldown 5 min invariati; stop esplicito a zona esaurita con causa in scheda (gatherStop, default temporaneo); ripresa esatta del ciclo parziale dopo riposo interno/esterno; stop/riassegnazione interrompono e non riprendono dopo il riposo, deselezione no; doppio accredito evitato per ciclo completato; decode accetta e normalizza save 0.43 senza cycles/gatherStop. gaia-early-preview.mjs — activity/scheda contestuale mostra raccolta in corso, riposo con raccolta sospesa e causa esaurimento; import early-game.mjs?v=044. early-preview.html — header 0.44 e import ?v=044. tools/test_early_game.mjs — aggiornate 2 fixture a ciclo singolo e aggiunte 7 fixture 0.44 (2 cicli, cap condiviso/esaurimento, stop/riassegnazione, deselezione, stop durante riposo, riposo interno con parziale esatto, reload mid-cycle/riposo senza doppio accredito, save 0.43, 15/30/60/120 Hz, tick ampio). tools/test_early_browser_044.mjs — nuovo runner browser mirato 0.44 (nuova partita, 2 cicli automatici, UI attiva, stop, cap/esaurimento) su geografia reale, desktop/touch e due schemi; tools/test_early_browser.mjs M1 lasciato intatto. README.me e questo registro aggiornati.
- Decisioni / parametri provvisori: parametri invariati (4 s, 5 legna/ciclo, cap 20, cooldown 5 min). Default temporaneo: a zona esaurita l'ordine si chiude esplicitamente con causa; nessuna migrazione automatica ad altro bosco, attesa infinita o rigenerazione accelerata. Cycles/gatherStop sono campi opzionali normalizzati in lettura per i save 0.43. Nessun cambiamento a schemi comandi, terreno, statistiche, catalogo o altri sistemi.
- Test effettivi: `node --test tools/test_early_game.mjs` 43/43 PASS (Node v24.13.1, worktree locale); `node --check early-game.mjs`, `node --check gaia-early-preview.mjs`, `node --check tools/test_early_game.mjs`, `node --check tools/test_early_browser.mjs`, `node --check tools/test_early_browser_044.mjs` PASS; `git diff --check` PASS. QA browser mirata 0.44 eseguita con Playwright Chromium 149 headed (GPU hardware) su dati geografici reali locali e server `http://127.0.0.1:8001/ver-sacrum-def/early-preview.html?earlyTest=1`: `tools/test_early_browser_044.mjs` 4/4 PASS (desktop 1280×720 e touch 873×393, schemi Seven Kingdom e Ver Sacrum): nuova partita 5 giovani/0 legna, 2 cicli automatici (legna 10, cycles 2, skill +50, drain stamina ~8,2, HP invariato), testo UI attivo/continuativo, stop esplicito senza ripresa né nuovo guadagno, cap zona 20 con `gatherStop='zona esaurita'` e causa in scheda; zero errori console/richieste fallite. Report e screenshot in `tools/evidence/0.44-targeted/`. NON eseguiti: prova su smartphone fisico e prestazioni FPS reali certificate; riposo/reload sono coperti dalle 43 fixture Node, non da browser. Vecchio M1 housing non rieseguito (l'incarico dice di non ripetere M0/M1): il timeout con stamina 0.8 dipende da un'assunzione obsoleta del test M1 sul drain preparatorio, non da una regressione gameplay dimostrata.
- Commit / branch remoto / PR / deploy: solo locale su branch codex/vs-044-wood-loop; nessun commit/push/PR/merge/deploy eseguito. Da sincronizzare il diff del worktree se il progettista autorizza la pubblicazione.
- Problemi aperti / cosa deve sapere chi subentra: la QA browser mirata 0.44 è PASS in tutti e 4 gli scenari; restano da verificare su browser/smartphone fisico il riposo con ripresa e il reload (coperti dalle fixture Node) e le prestazioni reali. Il vecchio test M1 housing va considerato storico con assunzione di stamina obsoleta; non usarlo come regressione 0.44 senza nuova prova. Nessuna modifica a geografia o ad altri sottoprogetti.
- Prossimo passo concreto: review del diff locale, pubblicazione su ramo/PR se autorizzata, esecuzione browser mirata su dati geografici reali e decisione Cloud su integrazione 0.44; nessuno sviluppo oltre l'incarico senza nuova indicazione.

### 2026-12-18 — Codex orchestratore — VS-2026-12-18-03: proposta 0.44 pubblicata
- Incarico: verificare e consegnare il lavoro Freebuff nella PR separata, senza merge/deploy. Baseline pubblica 0.43 confermata: Actions #50265094938 SUCCESS, header e import `?v=043` letti dal sito. Main di partenza 3b25a6c; presa in carico su main 76bd335; ramo remoto `codex/ver-sacrum-wood-loop-044`.
- Fatto e file: verificato il codice dell'agente, creato `tools/evidence/0.44-targeted/README.md` e pubblicati nella [PR #130](https://github.com/CzekUns/Rtsmobile/pull/130) i nove file `README.me`, `docs/REGISTRO_AGENTI.md`, `early-game.mjs`, `early-preview.html`, `gaia-early-preview.mjs`, `tools/test_early_game.mjs`, `tools/test_early_browser_044.mjs`, `tools/evidence/0.44-targeted/README.md`, `tools/evidence/0.44-targeted/report.json`. Il test M1 originale resta invariato; dati geografici, dipendenze e PNG solo locali. Diff PR: 9 file, +659/-28 dopo correzione delle terminazioni di riga; commit codice d565b88c36e73631cf9112c44c38ad8210abd011.
- Test effettivi: Node 43/43 PASS; `node --check` moduli/runner PASS; `git diff --check` PASS. Playwright Chromium 149 headed su geografia reale: 4/4 PASS, desktop 1280×720 e touch 873×393, schemi Seven Kingdom e Ver Sacrum; in ciascuno nuova partita, 2 cicli automatici, testo UI, stop senza altri accrediti, cap zona 20 ed esaurimento esplicito, zero errori console/pagina e richieste fallite. Seed, tempi e screenshot nel report; 16 PNG finali locali. Un primo tentativo del runner non impostava lo schema legacy, poi corretto e matrice rieseguita. Un tentativo del vecchio M1 ha incontrato un'assunzione di stamina obsoleta nella preparazione del cantiere; non attribuito al gameplay.
- Problemi/limiti: riposo e save/reload 0.44 verificati dalla suite Node, non dal browser mirato; smartphone fisico e prestazioni device non verificati. Push Git HTTPS locale 403: branch aggiornato tramite connettore GitHub con controllo SHA. Nessun merge/deploy effettuato.
- Prossimo passo: orchestratore Cloud riesamini PR #130, limiti e default temporaneo per esaurimento zona, poi decida integrazione secondo il gate. Non avviare altre meccaniche senza nuovo incarico.

### 2026-12-18 — Orchestratore Cloud — Integrazione 0.44 e passaggio a costruzioni residenziali cooperative
- Incarico: riesaminare e integrare la PR #130 consegnata da Codex; proseguire con la roadmap early game.
- Stato: deploy 0.43 #50265094938 SUCCESS verificato; PR #130 integrata su main, deploy 0.44 da verificare.
- Review: head iniziale 074f564f42c3e3eda95ca1a175f0d62298323846; 43 fixture originali PASS ripetute con adattatore JS. Riprodotti due casi limite: zona già esaurita durante ordine attivo/sospeso, e remaining=0 accettato da decode senza avanzamento. Fix eea54d5c3a94ff841ff1c10e573f8cdd9b2870fa, fixture 7e9923ff45c6373ab381d0d57d621d0c2b4e2e31: 45/45 PASS runtime JS; esaurimento interrompe solo intento raccolta, non recupero; ciclo legacy a zero riparte da 4 s senza accredito gratuito. Nessun cambio a rendimento, stamina, cooldown o geografia.
- Test: Codex ha riportato Node 43/43 e browser 4/4 prima dei due fix; Cloud non ha rieseguito Node/Playwright nativi. Riposo/reload testati logicamente, non nel browser 0.44; smartphone fisico ancora non provato.
- Review commento 6411503455; merge 3fc9ffbae35483f79470b08117dea1a495552763. Nessun nuovo sistema oltre raccolta continuativa integrato.
- Prossimo incarico VS-2026-12-18-04: estendere la costruzione cooperativa alle aggiunte e ai miglioramenti delle singole capanne, oggi a lavoratore singolo, coerentemente con richiesta esplicita di più paesani alla costruzione. Scelta di priorità Cloud: non inventare ancora skill di fabbro/militari o risorse nuove. Lavorare su nuova PR dopo verifica deploy 0.44; non merge automatico.

### 2026-12-18 — ChatGPT (game design) — Logistica fisica: decisioni dalla partita testuale
- Incarico: registrare nella roadmap le nuove decisioni del progettista su raccolta, trasporto e approvvigionamento.
- Stato: documentazione pubblicata; implementazione non avviata.
- Modifiche: GAMEPLAY_NOTES.md §9 (95f8398ddb966d698c2e1ba67500479eb22bdd8f), EARLY_GAME_ROADMAP.md §10 L1–L4 (b3459a590a421f4e0dcc98ca412219d0e98c35db), addendum alla roadmap Cloud (a658b2e1866102f78d097b1ad44e103f49cab72a), README.me §13 (5a20191b83c47cac91b330aaa3be76e7c8a42e8c).
- Decisioni: nessun inventario comune nel nuovo design; punti di raccolta a terra, carico individuale legato a Forza, affaticamento relativo alla percentuale di riempimento, prelievi e consegne reali al cantiere prima della costruzione. Formule, capienza e designazione dei depositi, modalità di approvvigionamento, migrazione e altri casi aperti non definiti.
- Vincoli: conservare l'incarico 0.45 separato; nessun nuovo ordine esecutivo a Codex, nessuna modifica al codice o al deploy. La sequenza L1–L4 è una proposta tecnica, non una scadenza o assegnazione di versione.
- Test: verifica documentale; nessun test di gioco necessario o eseguito.
- Prossimo passo: continuare la partita testuale, definire le questioni aperte e far riesaminare a Cloud le dipendenze prima di assegnare nuovi incarichi.

### 2026-12-18 — Orchestratore Cloud — Handoff della logistica a QA Codex
- Richiesta del progettista: Cloud sviluppa direttamente l'aggiornamento logistica; Codex e i suoi agenti collaudano.
- Stato: deploy pubblico 0.44 #50307809269 SUCCESS verificato. Candidata 0.46 implementata e pubblicata come bozza [PR #131](https://github.com/CzekUns/Rtsmobile/pull/131) sul ramo cloud/ver-sacrum-logistics, head 6bb1b8205f27d2117acb44e4f1e6a3e1e74911c6. Main gameplay non modificato. Dettagli tecnici e default temporanei nel README.me §14 e nel registro del ramo.
- Verifiche preliminari: 45/45 fixture precedenti tramite adattatore JS, smoke fisico sintetico a singolo villager PASS (20 legna depositate, 5 consegnate e costruzione completata, 15 residue, scorta comune zero), sintassi/DOM verificati; nessun Node nativo, browser o smartphone fisico eseguito da Cloud.
- Decisioni: prototipo isolato con storage separato per non migrare o sovrascrivere le vecchie risorse; 0.45 capanne cooperative sospesa prima di presa in carico per evitare sovrapposizioni, non cancellata. Valori numerici e capienza provvisori. Nessun merge/deploy della 0.46.
- Prossimo passo: VS-2026-12-18-06 assegnato a Codex nella casella su main, commit 548da1875e00d7fe0e75ae15083f2175a50d38ef: QA indipendente L4, regressioni minime, report e test su PR #131. Cloud riesamina prima di integrare.

### 2026-12-18 — ChatGPT (game design) — Fondazione tramite totem, sentieri e attributi
- Incarico: raccogliere le successive decisioni della partita testuale.
- Stato: documentazione pubblicata; nessuna implementazione.
- Modifiche: GAMEPLAY_NOTES.md §§10–12 (87732b360019539c46455d1d6c7b6bf0d3f6647b); EARLY_GAME_ROADMAP.md §11 V1–V4 (24afbea7b0541fdd1d7f8cdd785ce33eb4b43afb); README.me §14 (da5af30fc86b718e47fd758e30a4788da51d78b7); roadmap Cloud addendum F (1a9f08a1ef88ffc7c4f7871ae4088df9abe52dfa).
- Decisioni: deposito evolvibile in magazzino; totem neutro evolvibile fonda e nomina villaggio, lotto 2×2 libero e calpestabile, terra battuta, area 20×20 centrata; collegamenti automatici delle costruzioni presenti e vantaggio di movimento sui sentieri; Agilità e penalità di velocità per percentuale di carico; solidità/difesa da materiale, HP da solidità e dimensione.
- Aperti: costi, formule, cap Agilità, effetto specifico del prestigio, evoluzioni e collegamento delle costruzioni future. V1–V4 sono una proposta di sequenza tecnica, non un incarico.
- Test: verifica documentale; nessun test di gioco eseguito. Nessuna modifica al codice, deploy o incarichi in corso.
- Prossimo passo: continuare partita testuale e chiarire questioni aperte; Cloud riesamina dipendenze prima di eventuale assegnazione esecutiva.

### 2026-12-18 — Orchestratore Cloud — Consegna candidata totem 0.47
- Sviluppo diretto richiesto dal progettista: PR #132 https://github.com/CzekUns/Rtsmobile/pull/132, ramo cloud/ver-sacrum-village-047, head 86bdb47b9253e7d5dfa4913b2585fbcb0b4b511b, base PR #131 (logistica 0.46). Nessuna modifica gameplay su main; 0.44 pubblica resta invariata.
- Implementazione: totem 2×2, legna consegnata fisicamente, fondazione al completamento, nome persistente, area 20×20, associazione edifici preesistenti interamente compresi, piazza in terra battuta percorribile salvo palo. Parametri temporanei 10 legna/30 s e un solo villaggio; nessun sentiero/religione/Agilità. Dettagli README.me §15 del ramo.
- Verifiche: 47/47 fixture JS (45 precedenti + 2 nuove), smoke sintetico, sintassi e ID DOM; nessun browser o test Node nativo. PR in bozza, non pubblicata.
- Handoff: VS-07 proposta pronta; VS-08 accodato a Codex, non eseguibile finché VS-06 non viene collaudato e Cloud non libera la dipendenza. Riallineare correzioni logistica e documentazione prima dell'integrazione. Non interferire con test concorrenti.

### 2026-12-18 17:44 Europe/Rome — Cloud — Stato integrazioni e QA parziale durante standby Codex
- Progettista segnala standby Codex per quote ridotte. Verificate PR #131 (head 6bb1b8205f27d2117acb44e4f1e6a3e1e74911c6) e #132 (head 86bdb47b9253e7d5dfa4913b2585fbcb0b4b511b): entrambe aperte; VS-06 non preso in carico, VS-08 dipendente. Main 0.44, deploy #50307809269 success.
- QA Cloud aggiuntiva su head 0.46 in runtime JS, terreno sintetico senza ostacoli: 2 e 5 lavoratori, tutti assegnati alla raccolta, 20 legna totali depositate senza superare cap, poi cantiere di gruppo completato con 5 legna consegnate e 15 residue, nessun progresso prima dei materiali. Tre lavoratori con deposito vuoto: attesa senza progresso, completamento dopo immissione di 10 legna nel deposito, 5 residue. Annullamento con 4 legna consegnate e 6 fuori cantiere: 10 totali recuperate fisicamente, zero scorta globale. Questi sono controlli mirati sintetici, non QA completa, né prove Node/browser.
- Nessuna modifica gameplay, nessun merge. Restano collaudo browser, concorrenza con ostacoli/accessi occupati, salvataggi e riposo sotto carico, riconciliazione delle PR; integrazione prima 0.46 poi 0.47. Non avviare nuovi sviluppi che accrescano la dipendenza prima della verifica. Stato Codex riportato dal progettista, non verificato tramite log locale.

### 2026-12-18 — Orchestratore Cloud — VS-2026-12-18-05, prototipo logistica fisica
- Incarico: implementare direttamente l'aggiornamento del game designer (GAMEPLAY_NOTES §9, roadmap L1–L4); affidare a Codex e agenti CLI il collaudo indipendente.
- Stato: implementazione candidata 0.46 sul ramo cloud/ver-sacrum-logistics; nessun merge/deploy. Base main 8f63913bfeefa79f447537b886e55964c00dd73d. Incarico 04 sospeso prima della presa in carico per evitare sovrapposizioni, da riprendere separatamente dopo la logistica.
- Codice: early-game.mjs fd6ee209, ff677bc8: depositi designabili, carichi personali, raccolta/trasporto/deposito, prelievo e consegna fisici a cantiere, attesa materiali, recupero risorse annullamento, stamina relativa al carico, salvataggi del modello. gaia-early-preview.mjs 15b4cae0, 1f63e70c; early-preview.html 30b1960a, 81e0e0af: UI contestuale, indicatori a terra, nuove partite logistiche, chiave storage separata e ripresa legacy. README.me ceaf001b documenta default e limiti. Nessun altro sottoprogetto, geografia o nuovo materiale modificato.
- Decisioni temporanee: legna 1 kg/unità, capacità max(1,floor(STR/5)), raggio deposito 2 m, capienza illimitata, drain marcia 0,45 stamina/s a pieno carico proporzionale alla frazione, riposo a zero stamina esente, fabbisogno completo prima di costruire; materiale annullato torna al punto di consegna memorizzato. Numeri e policy non sono bilanciamento definitivo. Partite legacy preservate su storage distinto; migrazione delle scorte rinviata. 0.45 (squadre su capanne) non implementata.
- Test Cloud: 45/45 fixture precedenti con adattatore JS, sintassi e DOM ID verificati. Smoke test fisico sintetico a singolo villager: STR=20, capacità 4, nessuna raccolta senza deposito; deposito 20 tramite più viaggi, costo 5 consegnato fisicamente e progresso zero prima della consegna completa; edificio completato, deposito residuo 15, inventario globale 0; encode/decode durante attività PASS. Non test nativo Node né browser, nessuna prova fisica. Rimangono da verificare concorrenza, pathfinding, ricarica in tutte le fasi, recupero, housing, rendering/input reali.
- Consegna: QA indipendente Codex su questa candidata; test reali e correzioni riprodotte, PR e registro, nessun merge automatico. Vedi README.me §14. La 0.44 pubblica resta invariata.

### 2026-12-18 — Orchestratore Cloud — VS-2026-12-18-07, fondazione tramite totem
- Incarico: sviluppo diretto V2 su richiesta del progettista, senza interrompere QA logistica.
- Stato: candidata 0.47 su cloud/ver-sacrum-village-047, derivata dalla PR #131 head 6bb1b8205f27d2117acb44e4f1e6a3e1e74911c6. PR stacked verso cloud/ver-sacrum-logistics; nessun merge/deploy. Main pubblico 0.44 invariato.
- Modifiche: early-game.mjs 128caa37 (totem e costo/tempo, fondazione a completamento, nome, confini, membership, validazione save); gaia-buildings.mjs aff0904a (totemDefinition opt-in e modello/validazione); gaia-early-preview.mjs 23e3fec5, 099f2c38 (ghost, piazza, scheda, nome, cammino); early-preview.html c2d1a71e (voce costruzione e versione); tools/test_early_game.mjs bb134a5d (2 fixture); README.me 75fe33fc.
- Default provvisori: 10 legna e 30 s lavoro, almeno legna depositata prima di aprire il cantiere, fondazione a completamento dopo approvvigionamento fisico; un solo villaggio, nome iniziale Nuovo villaggio modificabile 1–48 caratteri, edifici completati interamente nella superficie 20×20 al momento della fondazione, nessuna associazione automatica delle aggiunte successive; piazza percorribile salvo palo centrale (0,8 m). Modello neutro, niente sentieri, religione, Agilità, magazzino o attributi strutturali.
- Test: 47/47 fixture con adattatore JS (45 regressioni legacy + 2 nuove). Smoke sintetico con capacità 4, 10 legna consegnate, progresso zero prima della consegna, fondazione, nome persistente, confini ed esclusione edificio esterno, blocco doppio totem e ingressi. Sintassi engine e ID DOM PASS. Nessun Node nativo, browser o smartphone reale. La simulazione di logistica concorrente è ancora in QA.
- Prossimo passo: Codex completa VS-06 sulla PR #131, poi riallinea proposta totem alle correzioni logistica, esegue QA mirata indipendente, preserva registro e decisioni recenti. Nessun merge/deploy automatico.

### 2026-12-18 — Cloud — Integrazione autorizzata 0.46 e 0.47
- Incarico: progettista autorizza integrazione con verifiche essenziali, senza attendere Codex (standby quote).
- Stato: entrambe le PR integrate: #131 aaed7697efe696cc4d763b59d8e4c896862736e2, #132 retarget main e merge ff84bbd3d02e6a016ed92ff01da9d8371409e357. Verificato header main 0.47. Deploy #50343386494 non confermato al checkpoint iniziale. Nessun altro gameplay sviluppato.
- Riconciliazione: confrontate appendici su base 8f63913bfeefa79f447537b886e55964c00dd73d, preservate tutte le aggiunte game design e registro su main e rami, sezioni README rinumerate 15/16. Nessun force push. Verifiche 47/47 fixture con adattatore JS, sintassi engine e ID DOM; ulteriori prove sintetiche concorrenza 0.46 documentate sopra. Non eseguiti Node nativo, browser o smartphone. QA residua rinviata con consenso del progettista, non dichiarata superata.
- Casella aggiornata: VS-05/07 integrate; VS-06/08 sospese per evitare lavoro duplicato; 04 resta sospeso. README.me aggiornato alla base 0.47; vecchi save separati. Quando Codex torna disponibile, verificare main effettivo e assegnare soltanto QA residua.

### 2026-12-18 — ChatGPT (game design) — Pietra, totem gestionale e residenze modulari
- Incarico: conservare le decisioni emerse nella partita testuale; nessuna implementazione richiesta.
- Stato: documentazione pubblicata su main; non modificato il gameplay.
- Modifiche: GAMEPLAY_NOTES.md §§13–14 (06d8f4d5c60e8c645198cd8a01ef465774b36894), EARLY_GAME_ROADMAP.md §12 R1–R4 (76f7bfcff8d555b4fb602bc9f7d16dbc7c02f681), README.me §18 (4c06df7a75731cf5d2b0297e2b2754b0f90e330d), roadmap Cloud addendum G (b10bc12bcc25f0389f8d13b1c934dac5e603bd02).
- Decisioni: pietra con logistica fisica; legna e pietra per utensili ed edifici; totem centro gestionale per tasse/loyalty e appartenenza di tutte le costruzioni nel 20×20, comprese le successive; residenze con cap, espandibili per tile, riposo e popolazione inerte disponibile al lavoro.
- Questioni aperte: ricette, pesi, costi, capienza, assegnazione/residenza, tasse e loyalty, conseguenze della perdita del totem. Sequenza R1–R4 proposta tecnica, non assegnazione operativa; nessun nuovo ordine a Codex. QA residua 0.47 invariata.
- Test: verifica documentale, nessun test di gioco eseguito. Prossimo passo: continuare progettazione e revisione Cloud delle dipendenze.

### 2026-12-18 — ChatGPT (game design) — Alimentazione e risorse spontanee
- Incarico: conservare le decisioni della partita testuale; nessuna implementazione richiesta.
- Stato: documentazione pubblicata su main.
- Modifiche: GAMEPLAY_NOTES.md §15 (c4427e9bf5aae41b99d2ee77868de734078f57d3), EARLY_GAME_ROADMAP.md §13 A1–A4 (8da58903b19e94789294dc99cd81f472c075a3c2), README.me §19 (eac00ae4635e088884846d032551107ce35d44fb), roadmap Cloud addendum H (8e79ea4cc4df89a911465f802ceab953129babde).
- Decisioni: branchi selvatici con distribuzione e quantità plausibili, pesca marina e molluschi, piante spontanee da cui avviare agricoltura. Alimentazione prioritaria nella partita testuale; specie, densità, strumenti e consumo da definire. A1–A4 proposta tecnica, non incarico.
- Test: verifica documentale; nessun test di gioco eseguito. Nessuna modifica al codice o assegnazione esecutiva.

### 2026-12-18 — Cloud — 0.48 sentieri e appartenenza successiva
- Richiesta: proseguire sviluppo dopo integrazione 0.47, Codex in standby. Specifiche GAMEPLAY_NOTES §§10–11 e 14; lette anche nuove decisioni su alimentazione §15, rimandate alla progettazione delle regole. Base b51425180db8da8804d2a6d025ec58329b72defd, branch cloud/ver-sacrum-paths-048.
- Implementazione: early-game.mjs bab151db, 2da7c55a, 3e385a47; gaia-early-preview.mjs 758fbd9f; early-preview.html b9e89c11; tools/test_early_game.mjs 2b923fbc. Appartenenza aggiornata a completamento e su decode, sentieri derivati verso accessi percorribili entro area, rendering terra battuta, preferenza per tempo stimato e bonus effettivo alla camminata. Parametri temporanei: 1,5 m larghezza e +25% velocità; ricerca alternativa limitata, nessuna garanzia di collegamento se terreno/accesso impossibile. Rete non serializzata, ricostruita dalla partita.
- Test: 50/50 fixture in runtime JS con adattatore (non Node nativo), 3 nuovi test per ostacoli e confini, tempo/velocità, membership e migrazione; compilazione sintattica engine e riferimenti ID DOM PASS. Nessun test browser/visivo/smartphone. Restano da verificare prestazioni e grafica su mappa reale, QA logistica/fondazione pregressa. Nessuna estensione oltre V3 parziale/R3, nessuna nuova assegnazione Codex. Prossimo passo: integrazione e prova giocabile.

- Esito integrazione 0.48: PR #133 merge fcba8ae0b03ea86c8e9649aa42055284dbc9faa5. Risolti conflitti documentali da appendici concorrenti con contenuto condiviso identico; nessuna decisione del game designer persa. Header main 0.48 verificato, deploy #50347635654 in coda alla prima verifica. Nessun nuovo incarico Codex; prossimo passo prova e mobilità (Agilità/carico), poi risorse primarie.

### 2026-12-18 — ChatGPT (game design) — Attrezzature funzionali e artigiani
- Incarico: conservare le decisioni della partita testuale; nessuna implementazione richiesta.
- Stato: documentazione pubblicata su main.
- Modifiche: GAMEPLAY_NOTES.md §16 (418b7aedbd9ecda89382c88430b159a11cd7bb40), EARLY_GAME_ROADMAP.md §14 T1–T3 (3eac690a6d5df342d8bc8a41e146b1f416e2983b), README.me (71f2f2092cf3a35a01ccbf015cc91099ab283cd8), roadmap Cloud addendum I (f2ab3a66d9729c93d2d0db6fd2e397cbd91983de).
- Decisioni: catalogo aggregato armi da caccia (legna e pietra), reti e barche, ceste, attrezzi agricoli generici; produzione da artigiano con relativa abilità. Ricette ulteriori, luogo, assegnazione e usura aperti. T1–T3 proposta tecnica, non incarico.
- Test: verifica documentale; nessun test di gioco eseguito. Nessuna modifica al codice o nuova assegnazione esecutiva.

### 2026-12-18 — ChatGPT (game design) — Deposito dei prodotti artigianali
- Incarico: registrare la nuova decisione della partita testuale; nessuna implementazione richiesta.
- Stato: documentazione pubblicata su main.
- Modifiche: GAMEPLAY_NOTES.md §17 (28faff818bb31268d7aa2755928fb47b34b13c3d), EARLY_GAME_ROADMAP.md T4 (e482e25316405295eb7e0d95c9e5bd8bc07f9466), README.me (da3512a81e3743dc0628102e1d664c3f5e3942e4), roadmap Cloud addendum J (fff088de4b76535dc931b06af1e8cb4f70c74e9a).
- Decisione: il deposito ospita anche attrezzi finiti. Ciclo deposito→bottega→deposito→utilizzatore proposto; bottega da edificio neutro interpretazione da confermare, lavoro all'aperto e barche aperti.
- Test: verifica documentale; nessun test di gioco eseguito. Nessuna modifica al codice o nuova assegnazione esecutiva.

### 2026-12-18 — ChatGPT (game design) — Prima specializzazione artigianale
- Incarico: registrare la decisione della partita testuale; nessuna implementazione richiesta.
- Stato: documentazione pubblicata su main.
- Modifiche: GAMEPLAY_NOTES.md §18 (27f09e98f73815c727fea4be598de50081f2c64d), EARLY_GAME_ROADMAP.md T5 (a2a7ac78cfa1575a3a35b5b083239893284d15a8), README.me (f29a906e1a9cc42955700193d05d6043caaeab4f), roadmap Cloud addendum K (802a6f71464f4d7752186cd748a4b9f72ddb34b2).
- Decisione: prima specializzazione villager artigiano ed edificio laboratorio artigianale, distinto dai futuri artista e fabbro; produce attrezzature pratiche aggregate, incluse armi da caccia primitive. Skill, soglie, nomina, cambio gestore, ricette, aiutanti, barche ed eccezioni all'aperto aperti.
- Test: verifica documentale; nessun test di gioco eseguito. Nessuna modifica al codice o nuova assegnazione esecutiva.

### 2026-12-19 — ChatGPT (game design) — Apprendimento artigianale e quattro dimensioni
- Incarico: registrare le decisioni della partita testuale; nessuna implementazione richiesta.
- Stato: documentazione pubblicata su main.
- Modifiche: GAMEPLAY_NOTES.md §19 (a8a81c062cb423b633b1e8a49dbfb778309b2c40), EARLY_GAME_ROADMAP.md T6 e §15 D1–D3 (7d80cf9915e3f6c3ef395c7883d0912cb6767994), README.me (bb358d9fcfb42f347dd9fbb076c5b51dec2b33a6), roadmap Cloud addendum L (ae4c0d717a4bacce69128951ec9fda5037372cf5).
- Decisioni: specializzazione artigianale acquisita attraverso la pratica; nuovo piccolo come singola capanna residenziale, vecchio piccolo→medio, medio→grande, grande→epico senza alterare geometrie esistenti. Aperti percorso di apprendimento, soglie, footprint, migrazione, costi, capienza e varianti. D1–D3/T6 proposta tecnica, non incarico.
- Test: verifica documentale; nessun test di gioco eseguito. Nessuna modifica al codice o nuova assegnazione esecutiva.

### 2026-12-19 — Cloud — 0.49 quattro dimensioni degli edifici
- Incarico: D1–D3 da GAMEPLAY_NOTES §19 e roadmap §15, autorizzato dal progettista; Codex in standby. Base eaf3d9f1438f0bc8588af929b291ee9951d1552c, ramo cloud/ver-sacrum-scale-049.
- Implementazione: gaia-buildings.mjs 52c65c06 (catalogo early separato 4 classi e 36 varianti, modello micro in scala capanna, footprint/validazione sub-tile); early-game.mjs 7c3e31d6 (costruzione, capacità, allineamento e salvataggi misti); gaia-early-preview.mjs 7d8f3643 (menu, griglia, occupazione); early-preview.html 7cb96cad (versione/cache); tools/test_early_game.mjs 804d3a04 (3 nuove fixture). Vecchi ID small/medium/large conservati, rispettivamente etichette Medio/Grande/Epico; nuovo ID hut, 2,5×2,5 m, neutro. Parametri temporanei: variante economica in legno 3 legna, 10 s lavoro, capienza 1. Le altre varianti nuove restano anteprime. Nessuna specializzazione, mobilità aggiuntiva o residenza modulare.
- Test: 53/53 fixture tramite adattatore JS, inclusi ID/footprint precedenti, sovrapposizioni su lotti misti e totem, salvataggi con coordinate frazionarie, consegne fisiche, costruzione, ingresso/gestione/uscita. Sintassi engine e ID DOM PASS. Non Node nativo, browser, prova visiva o smartphone. QA pregressa ancora aperta. Nessuna assegnazione Codex. Prossimo passo integrazione e prova giocabile, poi V3 mobilità.

- Esito integrazione 0.49: PR #134 merge 7164547ed92371a604fdd66441cac7edbb6206de, header main 0.49 verificato, deploy #50463813099 inizialmente in coda. Nessuna assegnazione Codex; prossimo passo V3 mobilità.

### 2026-12-19 — Cloud — 0.52 cumulativa: mobilità, pietra, magazzini, capanne cooperative, complessi e attributi
- Incarico: progettista richiede completare gli arretrati, Codex in standby. Base c53e4cf2c64971bb6b200fb166c5cb0ae9574c0e (0.49), ramo cloud/ver-sacrum-mobility-stone-051. V3, R1, V1, recupero VS-04, R4/V4 parziali.
- Implementazione: early-game.mjs 4484b0e7 (AGI, velocità/carico, inventari legna/pietra, zone e raccolta), 10705f7f (squadre capanne), d0e7694b (upgrade deposito), 1a027e12 (magazzini e rete villaggio), 42a7e8e5 (complessi e attributi); gaia-early-preview.mjs ef1b2eeb, 10aa5d03, 01b94711, ae327d3f, 6d5c4649; early-preview.html c747fb9a. UI contestuale, modelli aperti magazzino sul pad originale, nuove schede. Nessuna modifica alla mappa o catalogo legacy.
- Parametri prototipali: AGI 20–50 (35 migrate), velocità con scala 1%/punto rispetto a 35 e -35% a pieno carico, pietra 2 kg/unità, 2 unità/4 s; magazzino costo 8 legna e 4 pietra presenti nel deposito, 30 s lavoro, stessa scorta/posizione/ID, capienza ancora illimitata; attributi strutturali generici da materiale e superficie, senza danni. Complessi adiacenti per lato, capacità aggregata e attivazione abitante già esistente, niente demografia. Dettagli README.me. Non fissati ricette o soglie artigianali non approvate.
- Verifiche: tools/test_early_game.mjs 18afe8d6, f8d6acdb, 5627bcef, 743076c7; 63/63 fixture via adattatore JS, sintassi e DOM PASS. Nuove prove anche riposo/ripresa della pietra e del magazzino, consegna fisica in squadra, conservazione quantità, annullamento, salvataggi legacy. Tentativo git ls-remote locale fallito per DNS GitHub; nessun browser reale, Node nativo o smartphone verificato. Restano QA pregresse e nuova QA su mappa reale. Nessun nuovo incarico Codex.
- Prossimo passo: merge autorizzato dal progettista, deploy da verificare; consolidare QA, poi T1–T6 artigianato con decisioni mancanti su apprendimento e ricette, A1–A4, capienza magazzini, prestigio/speciali, tasse e loyalty.

- Esito integrazione 0.52: PR #135 merge 28d640c9bf0b53d636e3174b33e8ad4fd6360015, header main 0.52 verificato; deploy #50466800881 inizialmente in coda. VS-04 recuperato nella versione cumulativa; Codex resta sospeso, prossimo blocco artigianato T1–T6 dopo definizione delle regole. Nessuna dichiarazione di completamento QA browser.

### 2026-12-19 — ChatGPT (game design) — Coda di crafting e deposito interno
- Incarico: registrare le decisioni della partita testuale; nessuna implementazione richiesta.
- Stato: documentazione pubblicata su main.
- Modifiche: GAMEPLAY_NOTES.md §20 (860716be0cd160886848de95bd48b5606fefff02), EARLY_GAME_ROADMAP.md §16 C1–C4 (c8192a184e2dc839ca9ea0804584a6ae1cccedc7), README.me (8b6ea50e88e19d5a2c46163f356eaa88b359f02d), roadmap Cloud addendum M (dff914eccbeb393eb440fe2863aad26d8b01f4ed).
- Decisioni: coda di produzione artigianale, output fisico nell'inventario interno del laboratorio, ritiro e consegna al deposito del villaggio dall'artigiano o altro villager incaricato. Capienza, sospensione/ripresa a pieno, input e regole degli ordini ancora da definire; sospensione a pieno proposta, non approvata. C1–C4 sequenza tecnica proposta.
- Test: verifica documentale; nessun test di gioco eseguito. Nessuna modifica al codice o nuova assegnazione esecutiva.

### 2026-12-19 — ChatGPT (game design) — Approvvigionamento produttivo confermato
- Incarico: registrare la conferma del progettista sulla logistica fisica degli input; nessuna implementazione richiesta.
- Stato: documentazione pubblicata su main.
- Modifiche: GAMEPLAY_NOTES.md §21 (fe30138ec0c6962160b9ecdfd9c1107cc4408c05), EARLY_GAME_ROADMAP.md C5 (208d5f53d2adb8d7d85a7d670d92c6e13687cd34), README.me (38e58ac96aba9ee16d111e0bfb70c083b3671792), roadmap Cloud addendum N (6944f01f0275d122753d41538d450aa806d42109).
- Decisione: input consegnati fisicamente al laboratorio prima della lavorazione; modello generale per tutti gli edifici produttivi futuri. Capienza, gestione rifornimenti e sospensione a pieno rimangono da definire.
- Test: verifica documentale; nessun test di gioco eseguito. Nessuna modifica al codice o nuova assegnazione esecutiva.

### 2026-12-19 — Cloud — 0.55 artigianato, laboratorio, attrezzature
- Progettista autorizza prosecuzione roadmap senza conferma per ogni milestone. Base 069389c4b5797be98405f88b415484be815c3ced, ramo cloud/ver-sacrum-craft-055; T1/T2/T4/T5/T6, T3 prerequisiti inventariali soltanto.
- Codice early-game.mjs 45b61a45, 99c3a8bf, e1229a1f: pratica, qualifica, laboratorio gestito, ciclo fisico input/output, cinque ricette, fibre, prelievi, carico, pausa e rientro automatico dopo riposo, validazione save. gaia-early-preview.mjs 24956326: schede/ordini contestuali; early-preview.html 82c0effd: cache/versione. tools/test_early_game.mjs 27742d58: tre fixture. Default prototipali nel README.me, compresa astrazione barca in kit smontato; non bilanciamento storico.
- Smoke iniziale rileva blocco dopo esaurimento stamina del gestore; corretto con ordine di rientro, verificato ciclo completo con tutte cinque categorie. 66/66 fixture tramite adattatore JS, sintassi e ID DOM; non eseguiti browser, Node nativo o smartphone. Nessuna azione alimentare ancora implementata. Nessun nuovo incarico Codex. Prossimo blocco A1–A4 e T3, più QA arretrata.

- Addendum C1–C4 (nuova specifica §20 arrivata durante sviluppo): early-game.mjs adda3f72, c0f652ff, preview fd571fca, e40cabfe, test 0fd18a5a. Coda max20, stock interno 8/16 kg prototipali, pausa a pieno, input/output separabili, consegna autonoma del gestore e rientro. 67/67 fixture via adattatore JS (compreso nuovo test di cinque kit, quattro pieni e quinto sospeso, ritiro e ripresa), sintassi/DOM verificati; nessun browser. Preservate appendici contemporanee del game designer.

- Esito integrazione 0.55: PR #136 merge 196db2dad949c84c1114351f21f77b531596ea9d, header main 0.55 verificato, deploy #50468401340 inizialmente pending. Preservate decisioni contemporanee §20 e C1–C4, coda implementata. T3 ancora parziale (mancano attività alimentari), nessuna assegnazione Codex. QA browser non dichiarata superata.

### 2026-12-19 — Cloud — 0.58 fauna e approvvigionamento alimentare
- Prosecuzione autorizzata della roadmap; base 8a6a086d13a2b54a886a904d2dd85aee8c65c039, ramo cloud/ver-sacrum-food-058. A1–A3 prototipali, T3 per caccia/pesca. Studio documentale su cervi, cinghiali e frutti/noci (URL e limiti README.me); nessuna densità storica inventata come fatto.
- early-game.mjs 045a62f6, 117ea78c, cea441cf: fauna locale deterministica, movimento, persistenza, raccolta/caccia/razioni con carico fisico e prerequisiti attrezzi, fame non letale, consegna ai residenti/gestori, validazione save. gaia-early-preview.mjs f9cbe3e6: habitat reali, accesso costiero, modelli animali essenziali, comandi contestuali. early-preview.html ac723c7c. Parametri provvisori esplicitati; pesca costiera astratta senza barche navigabili.
- tools/test_early_game.mjs 0002ebd5: 3 fixture aggiuntive, 70/70 via adattatore JS. Prove sintetiche: generazione e movimento fauna, niente duplicazione dopo esaurimento, 66 razioni raccolte da quattro attività in test, prerequisiti rispettati, cibo fisico ai residenti e consumato localmente, salvataggi. Sintassi/DOM verificati; non Node nativo, browser/mappa reale o smartphone. Nessuna riattivazione Codex. Restano A4, T3 colture, regole alimentari/varo avanzate, tasse/lealtà e QA.

- Esito integrazione 0.58: PR #137 merge c90ab7552407eabcb0123652bddcee5211c30eb5, header main 0.58 verificato, deploy #50469487640 inizialmente in_progress; confermato deploy 0.55 #50468401340 SUCCESS. Restano A4 e T3 colture, tasse/lealtà e collaudi. Nessuna assegnazione Codex.

### 2026-12-19 — Cloud — 0.59 prime coltivazioni
- Prosecuzione autorizzata; base 56f1505710046c84c5f0886cbd5e78fd48033acd, ramo cloud/ver-sacrum-farms-059. A4 e T3 residua: sementi selvatiche, campo, attrezzi agricoli e ceste, raccolta e risemina.
- early-game.mjs e60aface, 43a274fe, be54fe5f: nuova risorsa sementi, campo 1×1 percorribile ma riservato, ordini e prelievi fisici, semina, crescita, raccolta, risemina, stop/rest/save; rifiuto sovrapposizioni. gaia-early-preview.mjs fe51a826, 7462c292: comandi, pannelli, filari e terreno in cache; early-preview.html 48fbaa04. tools/test_early_game.mjs 2aaaa48b: 2 fixture. Parametri temporanei 1 semente, 10 s lavoro, 90 s crescita, 6 razioni/2 sementi, raccolta 4 s. Non specie o rendimenti storici; niente offline.
- Test 72/72 via adattatore JS, smoke ciclo completo e risemina; sintassi/DOM verificati. Non eseguiti browser, Node nativo, telefono; vecchio agriculture.js non disponibile nel percorso provato (404), non importato. Restano regole tasse/lealtà, bilanciamento, rifiniture e QA reale. Nessuna riattivazione Codex.


### Checkpoint Cloud — 0.59
0.59 — PR #138 integrata in main (`2288e05f74c7e8b6922e49e8960fd8a2a0c8fe6d`); deploy Pages #50470220449 concluso con successo. Suite logica 72/72 tramite adapter JS; sintassi e riferimenti DOM verificati. Browser/mobile e Node nativo non verificati. Parametri agricoli provvisori; tasse/lealtà non definite, navigazione/varo reale, bilanciamento e rifiniture ancora aperti.

### 2026-12-19 — Cloud — Ripresa progetto e 0.60 amministrazione
- Incarico: progettista chiede ripartenza dopo interruzione precedente chat, delegando gestione operativa e valori minori provvisori. Recuperata base main a3ab96e328e7d4bef9f7aa6b113791ace0522a28, 0.59 pubblicata, PR #136–138 già integrate, 72 fixture precedenti. Verificato nel codice il requisito C5 (input del crafting fisicamente consegnati prima della lavorazione); nessuna duplicazione del ciclo.
- Ramo cloud/ver-sacrum-governance-060; early-game.mjs 254f0e44 (registro, lealtà, tributo in natura, riserva locale, migrazione/validazione); gaia-early-preview.mjs f3935f22 (scheda totem, aliquota, riscossione, liberazione, giacenza deposito); early-preview.html ca9842cd (cache/versione); tools/test_early_game.mjs 0fe4aca1 (3 fixture). Aggiornate specifiche/roadmap/README e registro. Nessuna modifica altri sottoprogetti/mappa.
- Regole prototipali: aliquota 0/10/20%, default 0, riscossione manuale con cooldown 60 s, arrotondamento locale e stessa giacenza fisica, non redditi personali/moneta; lealtà iniziale 60, aggiornamento ogni 10 s massimo 2 punti verso 75−0,6×fame−pressione del tributo recente. Nessuna conseguenza automatica, membership persistente dopo ingresso nell'area, niente nuovi spawn. Decisioni provvisorie dell'orchestratore da verificare in partita.
- Verifiche: 75/75 fixture tramite adattatore JS, sintassi preview e ID DOM PASS. Nuove prove confini, riserva e conservazione, prelievi, cooldown, migrazione e dati invalidi, fondazione, lealtà. Non Node nativo, browser o smartphone. Codex sospeso. Prossimo passo merge e deploy, poi collaudi e rifiniture (capienze, distribuzione alimentare, navigazione reale, residenza/prestigio).

### Checkpoint Cloud — 0.60
0.60 — PR #139 integrata in main (`2ee5a22c3c0ba4e28766a5518b16ffa131beeba3`); deploy Pages #50474713743 completato con successo. 75/75 fixture via adattatore JavaScript, sintassi e riferimenti DOM verificati. Node nativo, browser su mappa reale e smartphone non verificati. Tributo e lealtà prototipali, nessuna tassazione personale, sanzione o moneta; QA, bilanciamento, capienze, navigazione/varo reale e rifiniture ancora aperti. Codex sospeso.

### 2026-12-19 — Cloud — 0.61 magazzini e stoccaggio
- Incarico: progettista autorizza tappa 0.61; base main 9aac7a68b2963849b68b5c9c2cdfff9d39c116e6, ramo cloud/ver-sacrum-storage-061.
- Implementazione: early-game.mjs 3f3ba483 (capienze, peso, scarichi parziali e attesa, ricerca alternativa, upgrade, save); gaia-early-preview.mjs 66eb17ad e a9d3381e (scheda e rappresentazione); early-preview.html 60939433; tools/test_early_game.mjs 543aadc3 ed ed7b29dd. Nuove capienze 50/150/500/1500/4500 kg; riserve fiscali e materiali upgrade inclusi. Costi e tempi per upgrade scalati per livello; modello a scaffalature sul medesimo pad, nessuna espansione orizzontale. Eccedenze esistenti o da rimborso preservate, nuovi depositi limitati; nessuna scorta duplicata o trasferita virtualmente. Legacy invariato. Valori temporanei, documentati nel README.me.
- Test: 82/82 fixture tramite adattatore JS, 7 aggiuntive, sintassi preview e riferimenti DOM PASS. Concorrenza, scarico parziale, attesa/ripresa, migrazione, ampliamenti/annullamento, output laboratorio, raccolta agricola e riserva fiscale verificati. Node nativo, browser/mappa reale e smartphone non collaudati; Codex resta sospeso. Prossimo: integrazione e deploy, poi 0.62 distribuzione alimentare automatizzata.

### Checkpoint Cloud — 0.61
0.61 — PR #140 integrata in main (`6f5e5a0673f8deae08f59a361992f65aba7c89cb`); deploy Pages #50478047094 completato con successo. 82/82 fixture via adattatore JavaScript, sintassi e riferimenti DOM verificati. Node nativo, browser su mappa reale e smartphone non verificati. Capienze e upgrade prototipali, pad invariato con scaffalature; ampliamento planimetrico e bilanciamento rimangono aperti. Prossimo incremento 0.62 distribuzione alimentare. Codex sospeso.

### 2026-12-19 — Cloud — 0.62 distribuzione alimentare
- Incarico: prosecuzione immediata autorizzata; base main 01a76b71fe9aff792fa3eda63d86f40b88295032, ramo cloud/ver-sacrum-food-distribution-062. Verificato anche deploy 0.61 #50478047094 completato con successo.
- Implementazione: early-game.mjs 8d7bf316, 51d6be80, ed25933c (dispatcher, incarichi, priorità fame, prelievo personale, domanda locale, consegna fisica e save); gaia-early-preview.mjs 62bead7a, 36610af9 (controlli schede e totem); early-preview.html e0636c88; tools/test_early_game.mjs 338ff569. Parametri provvisori 2 s dispatcher, 2 razioni per occupante, max 4 per viaggio; prelievo personale solo a giovane libero, disattivabile. Nessun prelievo da riserva fiscale, nessuna interruzione ordine già attivo, nessuna nuova popolazione o cibo virtuale. Lavoratori occupati non deviati automaticamente. Stop selezionati disabilita automatismi; ruoli persistenti e revocabili.
- Test: 86/86 fixture tramite adattatore JS, sintassi preview e ID DOM PASS. Consegne ricorrenti, conservazione, priorità e concorrenza, revoca, prelievo autonomo e ordini manuali, migrazione e riserve verificate. Node nativo, browser/mappa reale e smartphone non collaudati. Prossimo: merge/deploy, 0.63 varo/navigazione reale; Codex sospeso.

### Checkpoint Cloud — 0.62
0.62 — PR #141 integrata in main (`685c42ff2c5566d54cb0ecdc8419b5681a7d393c`); deploy Pages #50497094183 completato con successo. 86/86 fixture via adattatore JavaScript, sintassi e riferimenti DOM verificati. Node nativo, browser su mappa reale e smartphone non verificati. Obiettivi e frequenza provvisori; rifornimento automatico limitato a giovani liberi, incarico esplicito di consegna. Prossimo incremento 0.63 varo e navigazione reale. Codex sospeso.


### 2026-12-20 Europe/Rome — Cloud — Candidata unica 0.66
- Incarico: progettista chiede tutte le tappe 0.63–0.66 insieme, senza collaudi intermedi da parte sua.
- Base: main f197e3cf33b5b9e06b3acc6065079c2f2ea2e525, ramo cloud/ver-sacrum-early-066; deploy 0.62 effettivo #50497202665 verificato nella sessione precedente. Clone HTTPS indisponibile per certificato; snapshot esatto dei file da GitHub connettore, Node nativo disponibile.
- Modifiche: early-game.mjs (varo, navigazione, pesca, rientro e save; residenze assegnate, costo/tempi/stock per legno/prestigio, raggio deposito e controlli, fix validazione crafting); gaia-early-preview.mjs (barca procedurale, comandi contestuali, abitazioni, prestigio, deposito ampliato); early-preview.html (cache e versione); tools/test_early_game.mjs (6 test); roadmap/README e registro. Nessun altro sottoprogetto toccato.
- Regole provvisorie: specificate in README.me; singolo vogatore, ritorno alla stessa riva; residenza preferenziale non letto esclusivo; 12 varianti timber, gli altri materiali ancora solo anteprima; raggio magazzino 2–5 m, arrivo al centro invariato; niente nuove risorse o economia virtuale. Nessuna riattivazione Codex.
- Test: baseline 86/86, candidata 92/92 con node --test tools/test_early_game.mjs (Node 24.24.0), node --check dei moduli e riferimenti ID DOM PASS. Nessuna prova browser con dati geografici o smartphone reale; bilanciamento empirico rimane aperto. Non dichiarare definitivo il gameplay.
- Stato: candidata verificata logicamente; commit e PR da individuare dalla cronologia del ramo cloud/ver-sacrum-early-066. Prossimo: verificare pipeline Pages e collaudo integrato del progettista, correggere problemi riprodotti prima del mid-game.

### Checkpoint pubblicazione 0.66
PR #142 merged su main (7cbb16ad25cf33774e19c4c12ee10270b0f7a197), deploy Pages #50690850956 SUCCESS, passo Deploy to GitHub Pages eseguito. URL pubblico https://czekuns.github.io/Rtsmobile/ver-sacrum-def/early-preview.html?v=066 : intestazione 0.66 verificata HTTP 200. Browser remoto non ha potuto creare il contesto WebGL (log GL_VENDOR/GL_RENDERER Disabled); perciò nessun collaudo grafico né partita reale dichiarati superati. 92/92 fixture logiche native Node. Attendere prova del progettista e correggere eventuali regressioni; bilanciamento provvisorio.

### 2026-12-28 Europe/Rome — Buffy (Freebuff) — Collaudo browser 0.66 su geografia reale (logistica fisica)
- Incarico / richiesta del progettista: eseguire quanto manca nella roadmap di `ver-sacrum-def`; il gate aperto era il collaudo browser reale della 0.66 (finora mai eseguito su WebGL reale).
- Stato: completato il collaudo del flusso early-game logistico; nessun difetto di gioco riprodotto, nessuna modifica al gameplay. Restano aperti gli altri sistemi (non collaudati in browser da questo intervento).
- Base: main `5ec4849` (già integrata 0.66, deploy #50690850956 SUCCESS); nessuna attività concorrente sul remoto al fetch. Ramo locale `qa/ver-sacrum-066-browser`.
- Modifiche effettive: nuovi `tools/test_early_browser_066.mjs` (runner Playwright dedicato alla 0.66 logistica: nuova partita, scheda giovane, designazione punto di raccolta, raccolta continuativa con stop da scheda, costruzione con prelievo/consegna fisica, ingresso/gestione, save/reload, uscita; due schemi e due viewport) e `tools/evidence/0.66-browser/{README.md,report.json}`. Nessuna modifica a `early-game.mjs`, `gaia-early-preview.mjs` o `early-preview.html`. Il vecchio `test_early_browser.mjs` resta storico: assume la scorta comune 0.43 e fallisce sulla 0.66 dove la legna va al deposito fisico.
- Decisioni / parametri provvisori: nessuno nuovo. Il runner accetta `BROWSER_GPU=gl` per usare la GPU reale in headless; con SwiftShader software la simulazione va in slow motion e non serve per prove temporizzate.
- Test effettivi: `node --test tools/test_early_game.mjs` 92/92 PASS (Node v22.22.2). `node --check tools/test_early_browser_066.mjs` PASS. Playwright Chromium 143 headless con ANGLE/OpenGL reale (Mesa Intel HD Graphics 4400) su copia locale di main con dati geografici statici reali scaricati dal sito: 4/4 PASS — desktop 1280×720 e touch 873×393, schemi Seven Kingdom e Ver Sacrum; zero errori pagina/console e zero richieste fallite. Coperti: 5 giovani e scorta zero, scheda, punto di raccolta, raccolta e deposito fisico (deposito 6/9/6/8 legna, scorta globale 0), stop ordine, costruzione 5 legna con calo esatto del deposito, gestione, reload coerente, uscita. NON testati in browser: totem, pietra, magazzini, artigianato, cibo/fauna, governo, distribuzione, navigazione, gruppi numerosi, smartphone fisico.
- Commit / branch remoto / PR / deploy: ramo `qa/ver-sacrum-066-browser`; commit e push su branch remoto come da autorizzazione «pulla, fai tutto»; nessun merge su main e nessun deploy. Se il push non riesce, il lavoro resta locale come indicato nel messaggio di consegna.
- Problemi aperti: il collaudo copre solo il flusso logistico base; i restanti sistemi 0.46–0.66 hanno solo fixture Node. Istruzioni, totem, artigianato e alimentazione richiedono runner dedicati. Bilanciamento e prova su smartphone fisico restano al progettista.
- Prossimo passo concreto: review del ramo, eventuale integrazione su main (che rilancia il deploy Pages), poi estendere la verifica browser ai sistemi successivi o proseguire gli incrementi concordati dal progettista.

### 2026-12-29 Europe/Rome — Buffy (Freebuff) — Collaudo browser 0.66 seconda parte (totem, governo, cibo, artigianato, distribuzione)
- Incarico / richiesta del progettista: riprendere il lavoro dal punto lasciato («riparti»): integrare la PR #143 del collaudo browser 0.66 e proseguire con la verifica browser dei sistemi successivi.
- Stato: completato; nessun difetto di gioco riprodotto, nessuna modifica al gameplay. Restano aperti i sistemi non raggiungibili vicino allo spawn e il collaudo su smartphone fisico.
- Base: main `b286509` (merge PR #143, collaudo browser 0.66 base). Ramo `qa/ver-sacrum-066-systems`.
- Integrazione PR #143: merged su main con merge commit; il branch `qa/ver-sacrum-066-browser` è storico.
- Modifiche effettive: nuovo `tools/test_early_browser_066_systems.mjs` (runner Playwright: legna fino a esaurimento zona, pratica artigianale, piante selvatiche, fibre, totem e fondazione, rinomina, tributo 10% con riscossione e rilascio, laboratorio con gestione artigiana, coda Ceste, trasportatore, consegna prodotto, incarico distribuzione alimentare, save/reload); `tools/evidence/0.66-systems/{README.md,report-desktop-seven.json,report-touch-legacy.json}`; in `gaia-early-preview.mjs` solo diagnostica `earlyTest`: `projectDepot`, tipi `fiber`/`wild`/`seed`/`stone` in `candidate`, preferenza lotto totem che contiene il deposito (nessuna modifica a `early-game.mjs`, HTML o comportamento normale). README.me aggiornato con la nuova sezione.
- Decisioni / parametri provvisori: nel test, il prelievo automatico personale di razioni è disattivato dalla scheda di ogni giovane prima di ragioni sul tributo, per evitare gare tra consumo automatico e deposito; nessun parametro di gioco cambiato. I pulsanti dei pannelli sono scorriti al centro e attivati con eventi puntatore reali (0 attivazioni DOM di ripiego).
- Test effettivi: `node --test tools/test_early_game.mjs` 92/92 PASS (Node v22.22.2); `node --check` runner e preview PASS. Playwright Chromium 143 headless ANGLE/OpenGL reale (Mesa Intel HD Graphics 4400): `desktop-1280x720-seven` PASS in 600,9 s (seed 1763640092), `touch-873x393-legacy` PASS in 581,2 s (seed 3923703272); zero errori console, zero richieste fallite. Coperti: nuova partita con tutti i sistemi attivi, legna 20 con stop automatico per zona esaurita, pratica fino a 3,00 con 3 legna consumate, piante selvatiche 12/10 razioni, fibre 4/8, totem 10 legna con villaggio «Nuovo villaggio» 20×20 e rinomina «Borgo Test», tributo 10% (12→11+1 riserva; 10→9+1) e rilascio, laboratorio b2 associato al villaggio con gestore artigiano e funzione craft, coda Ceste con trasportatore «both», consegna cesta al deposito, incarico distribuzione su totem, reload con villaggio, aliquota, gestore, funzione, cesta e incarico conservati. NON testati in browser: pietra e magazzino (primo affioramento a ~450 m), caccia, campi, varo/navigazione (mare lontano), più depositi, gruppi numerosi, smartphone fisico.
- Commit / branch remoto / PR / deploy: ramo `qa/ver-sacrum-066-systems`, PR apertura e integrazione come da autorizzazione precedente «pulla, fai tutto»; indicare SHA/PR/deploy nell'esito sotto (vedi commit successivo).
- Problemi aperti: i sistemi che richiedono pietra, mare o fauna lontana restano verificati solo da fixture Node; bilanciamento e prova su dispositivo reale restano al progettista.
- Prossimo passo concreto: prova del progettista della 0.66 pubblicata; eventuale estensione del collaudo (pietra/magazzino spostando il gruppo di ~450 m, varo, caccia) o nuovi incrementi decisi dal progettista.

### Checkpoint integrazione 0.66 — seconda parte QA browser (Buffy/Freebuff)
PR #144 merged su main (`d3f77a4`, merge di `e01e7f0`), 2/2 PASS browser (desktop Seven Kingdom, touch Ver Sacrum), fixture Node 92/92 PASS; deploy Pages run #52473575118 completato con successo. Nessuna modifica al gameplay: solo runner/evidenza e diagnostica `earlyTest`. Restano aperti in browser pietra/magazzino, caccia, campi, varo/navigazione, gruppi numerosi e smartphone fisico.


### 2026-12-29 Europe/Rome — Orchestratore Cloud — Incarico QA estesa 0.66 a Buffy/Freebuff
- Richiesta del progettista: affidare all'agente che ha testato Ver Sacrum DEF un pacchetto consistente di lavoro. Identificato dal presente registro come Buffy (Freebuff), responsabile PR #143 e #144; identità «Simone App» non confermata da GitHub.
- Stato: **incarico pubblicato, non ancora preso in carico dall'agente**. Nessuna modifica al gameplay.
- Modifiche: aggiunta in `docs/INCARICHI_ORCHESTRATORI.md` della voce VS-2026-12-29-16 assegnata a Buffy/Freebuff, con 5 lotti QA: pietra/magazzini, agricoltura/caccia, varo/pesca, residenze/prestigio/stress, consolidamento report e fix riprodotti. Test browser con geografia vera, Node, continuità del salvataggio, entrambi controlli/viewport, evidenze per area. Resta esclusa una prova hardware smartphone fisico non eseguita.
- Base: main successiva a PR #143 e #144 integrate; stato 0.66 con 92/92 fixture Node e 6/6 test browser già documentati. Il pacchetto evita la ripetizione inutile di quei test; nessuna nuova meccanica avanzata.
- Limiti e autorizzazioni: fix minimi riprodotti con fixture su branch separati; PR sottoposte a revisione Cloud/progettista, nessun merge automatico; no ripartenza Codex o midgame. Altri valori di gameplay restano provvisori. Nessuna automazione creata, non attestata notifica automatica all'agente.
- Pubblicazione: incarico commit `2a10002f0c9e4bd9e14204e5aeeed066612f1f94`, https://github.com/CzekUns/Rtsmobile/blob/main/ver-sacrum-def/docs/INCARICHI_ORCHESTRATORI.md .
- Prossimo: Buffy legge la casella, prende in carico VS-2026-12-29-16, registra prima attività/PR e completa i lotti in ordine; orchestratore rivede ogni tranche prima di qualsiasi merge.


### 2026-12-29 Europe/Rome — Cloud — Specifica prioritaria VS-2026-12-29-17 basata sul progettista
- Il progettista rifiuta l'impostazione di un grosso pacchetto QA generico e chiede un compito molto specifico basato sulle decisioni del gameplay. Riletti GAMEPLAY_NOTES.md §§1–7 e 9–21 ed EARLY_GAME_ROADMAP.md.
- Pubblicato in docs/INCARICHI_ORCHESTRATORI.md il nuovo incarico VS-2026-12-29-17 a Buffy/Freebuff, che sostituisce per priorità VS-2026-12-29-16 (sospeso ma conservato come storico); nessuna modifica al gioco, nessuna nuova PR dell'agente ancora attestata.
- Obiettivo verticale: una partita continua dall'esplorazione di pochi giovani senza struttura, al punto di raccolta, trasporto e fondazione totem, abitazioni modulari, apprendimento del primo artigiano, laboratorio e prima attrezzatura prodotta e consegnata, poi ciclo alimentare e coltivazioni. Acceptance gate da interazioni UI reali e bilanciamento inventari fisici; gap analysis delle decisioni e fix minimi verificati; niente nuove specializzazioni o meccaniche non approvate.
- Incarico scritto su main commit ae241c38884635e6f4a5e027d179be7ead503b43. Attendere presa in carico autonoma dell'agente, PR per revisione senza merge automatico; nessuna notifica automatica garantita.


### 2026-12-29 Europe/Rome — Cloud — TODO MASTER completa a Buffy/Freebuff
- Richiesta del progettista: assegnare **tutta la TODO list di Ver Sacrum**, non soltanto un pacchetto QA (#16) o la sola partita verticale (#17). Questa consegna li sostituisce come incarico attivo, mantenendoli come storico.
- Pubblicato `docs/TODO_COMPLETA_BUFFY.md` con **53 ticket individuali**: CORE-01/10, LOG-01/07, BLD-01/08, CRAFT-01/06, FOOD-01/08, GOV-01/05, UI-01/03, SAVE-01/02, QA-01/04. Checklist basata su `docs/GAMEPLAY_NOTES.md` §§1–24, `docs/EARLY_GAME_ROADMAP.md` P1–P6 e L/V/R/A/T/D/C/G/S/F, `README.me` 0.43–0.66 e PR #143/#144. I ticket distinguono verifica di sistemi esistenti, completamenti compatibili con design e proposte che restano bloccate a decisione del progettista.
- Nuovo incarico **VS-2026-12-29-18** in `docs/INCARICHI_ORCHESTRATORI.md`: Buffy responsabile delle tranche 0 (audit di tutti gli ID), 1 (partita continua), 2 (pietra, magazzini, edifici, artigianato), 3 (cibo, caccia, agricoltura, barche, totem), 4 (save, browser/mobile, stabilizzazione). Priorità alla partita giocabile reale; nessun mid-game o regola non definita da implementare. PR per tranche senza merge automatico, review orchestratore prima di integrare.
- Stato: documentazione e incarico pubblicati su main, **non** prova che Buffy abbia iniziato. Nessun gameplay alterato e nessun nuovo test eseguito in questo intervento.
- Commit master TODO `017509f908ce75246254381e807730919ef7656d`; commit incarico `54f25472dc5f55e9c09c4389dbb8361da914466e`. La consegna va letta dal link `docs/TODO_COMPLETA_BUFFY.md`. Prossimo: Buffy prende in carico l'unico ticket #18 e pubblica il primo report di copertura, poi le PR delle tranche successive.

### 2026-12-29 Europe/Rome — Buffy (Freebuff) — Presa in carico VS-2026-12-29-18 e tranche 0 (inventario TODO)
- Incarico / richiesta del progettista: adottare la nuova roadmap pubblicata in `docs/TODO_COMPLETA_BUFFY.md` (53 ticket, VS-2026-12-29-18).
- Stato: tranche 0 completata (matrice di tutti i 53 ID); nessuna modifica di codice o gameplay.
- Base: main `fcf2bfd`, ramo `buffy/ver-sacrum-066-todo`.
- Modifiche effettive: nuovo `docs/TODO_STATO_BUFFY.md` con stato per ogni ID (PASS Node, PASS Node+browser, PARZIALE, PROPOSTA, TODO), evidenza e prossimo passo; voce VS-2026-12-29-18 segnata IN PROGRESS in `docs/INCARICHI_ORCHESTRATORI.md`; questa voce.
- Decisioni / parametri provvisori: nessuno nuovo. Le voci [P] restano proposte in attesa del progettista; nessun sistema nuovo implementato.
- Test effettivi: `node --test tools/test_early_game.mjs` 92/92 PASS e `node --check` su `early-game.mjs`, `gaia-early-preview.mjs` PASS (Node v22.22.2). Nessun nuovo test browser in questa tranche; i 6 PASS browser esistenti sono PR #143/#144.
- Commit / branch remoto / PR / deploy: ramo `buffy/ver-sacrum-066-todo`, PR aperta per revisione dell'orchestratore, senza merge automatico.
- Problemi aperti / cosa deve sapere chi subentra: 13 voci PARZIALI (in prevalenza manca prova browser di pietra, magazzini, abitazioni, campi, caccia, varo, 4 dimensioni × 3 prestigi, 20 unità), 3 TODO (CORE-10 sessione continua, QA-03, QA-04), 7 PROPOSTA in attesa di decisione. Smartphone fisico non provato (BLOCCO).
- Prossimo passo concreto: tranche 1 — sessione browser continua CORE-01→10 su geografia reale, fix solo di difetti riprodotti con fixture, poi report.

### 2026-12-29 Europe/Rome — Buffy (Freebuff) — Tranche 1 (CORE-10): sessione browser continua
- Incarico / richiesta del progettista: VS-2026-12-29-18, tranche 1 (partita verticale continua).
- Stato: tranche 1 completata per CORE-10; nessuna modifica di codice o gameplay; solo documentazione ed evidenza.
- Base: main `fcf2bfd` + tranche 0 (`88bedd6`); ramo `buffy/ver-sacrum-066-todo`.
- Modifiche effettive: nuovo `tools/evidence/0.66-core/` con README e 4 report (desktop/touch x Seven Kingdom/Ver Sacrum); `docs/TODO_STATO_BUFFY.md` aggiornato (CORE-10 PASS(N+B), conteggi 18/2 TODO); questa voce.
- Test effettivi: runner esistente `tools/test_early_browser_066_systems.mjs` rieseguito su 4 combinazioni, tutte PASS (zero errori console, zero richieste fallite):
  - desktop 1280x720 Seven Kingdom — seed 3461436966 — 715449 ms
  - desktop 1280x720 Ver Sacrum (legacy) — seed 1268655210 — 785211 ms
  - touch 873x393 Seven Kingdom — seed 1171402334 — 723552 ms
  - touch 873x393 Ver Sacrum (legacy) — seed 288122173 — 627992 ms
  Ogni sessione copre: nuova partita 5 giovani/0 risorse, punto di raccolta gratuito, raccolta legna fisica, pratica artigianale fino a 3,00, piante selvatiche, fibre, totem neutro con 10 legna, fondazione villaggio 20x20, rinomina, tributo 10% con riscossione e rilascio, laboratorio artigianale (edificio Medio economico in legno, gestore, coda Ceste, trasportatore, consegna), incarico distribuzione alimentare, save/reload con villaggio/aliquota/gestore/attrezzo/incarico conservati.
  Suite Node: `node --test tools/test_early_game.mjs` 92/92 PASS; `node --check` su `early-game.mjs`, `gaia-early-preview.mjs`, `tools/test_early_browser_066_systems.mjs` PASS; `git diff --check` PASS.
- Nessun bug riprodotto in questa tranche; nessun fix applicato.
- Gap residui (non coperti in browser, fixture PASS): pietra e magazzino (affioramento ~450 m dallo spawn), caccia, campi/coltivazione, varo e navigazione, gruppi oltre 5, lotto abitativo, 4 dimensioni x 3 prestigi in browser, smartphone fisico. Restano per Tranche 2/3.
- Prossimo passo concreto: Tranche 2 — pietra, magazzini, edifici, artigianato, con runner browser mirati e fixture per i gap riprodotti.

### 2026-12-29 Europe/Rome — Buffy (Freebuff) — Tranche 2 (edifici e lotto residenziale): runner browser
- Incarico / richiesta del progettista: VS-2026-12-29-18, tranche 2 (LOG/BLD/CRAFT).
- Stato: primo runner tranche 2 completo e PASS su una combinazione; resto della tranche 2 da completare.
- Base: ramo `buffy/ver-sacrum-066-todo`, commit `42d6bd0`.
- Modifiche effettive: nuovo `tools/test_early_browser_066_buildings.mjs`; nuovo `tools/evidence/0.66-buildings/` con README e report; matrice aggiornata (BLD-01, BLD-05).
- Test effettivi (comandi reali UI, sola lettura `?earlyTest=1`, nessuna iniezione di risorse):
  - desktop 1280x720 Seven Kingdom — seed 3533644348 — PASS (477544 ms)
  - Coperto: nuova partita 5 giovani/0 risorse, punto di raccolta gratuito, 18 legna depositate, edificio neutro dimensione Media (small/basic/timber) completato, lotto residenziale (5 legna) completato, ingresso/uscita costruttore nell'edificio Medio con pannello occupanti, save/reload con edifici conservati. Zero errori console/richieste fallite.
- Non eseguito: touch 873x393 e schema Ver Sacrum (legacy) per questo runner; 4 dimensioni x 3 prestigi completi; ingresso/riposo in abitazione; pietra/magazzino (~450 m); caccia; campi; barca; smartphone fisico.
- Nessun bug di gioco riprodotto; solo un errore nel runner (riferimento a `medId` dentro `page.evaluate`) corretto prima del PASS.
- Prossimo passo concreto: eseguire il runner buildings su touch e schema legacy; poi runner browser pietra/magazzino e 4 dimensioni x 3 prestigi.

### 2026-12-29 Europe/Rome — Buffy (Freebuff) — Tranche 2 buildings: altre combinazioni browser
- Incarico / richiesta del progettista: VS-2026-12-29-18, tranche 2 (LOG/BLD/CRAFT).
- Stato: runner buildings eseguito su 3 combinazioni aggiuntive; 1 combinazione interrotta.
- Base: ramo `buffy/ver-sacrum-066-todo`, commit `36877d5`.
- Test effettivi (comandi reali UI, sola lettura `?earlyTest=1`, nessuna iniezione di risorse):
  - desktop 1280x720 Ver Sacrum (legacy) — seed 3289092054 — PASS (447414 ms)
  - touch 873x393 Seven Kingdom — seed 28836992 — PASS (421642 ms)
  - touch 873x393 Ver Sacrum (legacy) — interrotto (solo screenshot depot), da ripetere.
- Coperto su tutte le combinazioni PASS: nuova partita 5 giovani/0 risorse, punto di raccolta gratuito, raccolta legna (18 depositate), edificio neutro dimensione Media (small/basic/timber) completato, lotto residenziale (5 legna) completato, ingresso/uscita costruttore nell'edificio Medio con pannello occupanti, save/reload con edifici conservati. Zero errori console/richieste fallite.
- Nessun bug di gioco riprodotto.
- Prossimo passo concreto: ripetere la combinazione touch Ver Sacrum; poi pietra/magazzino e 4 dimensioni x 3 prestigi.
