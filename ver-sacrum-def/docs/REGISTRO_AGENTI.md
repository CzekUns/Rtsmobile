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
