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
