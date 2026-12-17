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

### 2026-12-17 15:12 Europe/Rome — Codex — Presa in carico e lettura handoff
- Incarico / richiesta del progettista: operare esclusivamente su CzekUns/Rtsmobile/ver-sacrum-def, leggere le istruzioni e mantenere il registro condiviso sincronizzato rispettando il lavoro degli altri agenti.
- Stato: completata la presa in carico documentale; nessun nuovo intervento gameplay assegnato.
- Base: main al commit 5c9afa0ad78c61661c72cc603e626e6789816f47; ramo dedicato codex/ver-sacrum-handoff-20261217. Nessun AGENTS.md nella radice remota della repository al controllo.
- Modifiche effettive: sola appendice a ver-sacrum-def/docs/REGISTRO_AGENTI.md. Letti integralmente AGENTS.md, README.me, REGISTRO_AGENTI.md, GAMEPLAY_NOTES.md e EARLY_GAME_ROADMAP.md. Nessun codice, asset, salvataggio o altra documentazione modificati.
- Decisioni / parametri provvisori / eventuali cambiamenti di specifica: nessuna nuova decisione. Recepiti main come base condivisa ed early-preview.html / gaia-early-preview.mjs come percorso attivo; il README aggiornato prevale sulle indicazioni storiche superate.
- Test effettivi: letture via connettore GitHub e controllo branch remoto; git status --short --branch e git remote -v nella cartella locale aperta restituiscono "not a git repository". La cartella C:/Users/vince/Desktop/Simone/Ver Sacrum contiene il precedente progetto Godot e non e stata modificata. Nessun test logico, browser o smartphone eseguito; nessuna verifica indipendente della release 0.42 o del deployment.
- Commit / branch remoto / PR / deploy: voce pubblicata sul ramo codex/ver-sacrum-handoff-20261217, da proporre in PR verso main; SHA del commit consultabile nella cronologia del file. Nessun merge su main o deploy eseguito.
- Problemi aperti / cosa deve sapere chi subentra: checkout locale del sottoprogetto non ancora preparato; prima di una modifica al codice creare o individuare un checkout corretto e ricontrollare latest main, status e diff. I limiti dei test riportati nel README restano da verificare.
- Prossimo passo concreto: ricevere l'incarico specifico del progettista; aggiornare la base prima dell'intervento e assegnare agli agenti compiti circoscritti con le stesse istruzioni e obblighi di registro.
