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
