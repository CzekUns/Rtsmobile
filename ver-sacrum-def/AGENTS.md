# AGENTS.md — Ver Sacrum DEF
Istruzioni per tutti i coding agent, incluse sessioni locali di Codex. Ambito: esclusivamente ver-sacrum-def/; rispettare le eventuali istruzioni sovraordinate.

1. Prima di lavorare leggere integralmente README.me, docs/REGISTRO_AGENTI.md, docs/GAMEPLAY_NOTES.md e le parti pertinenti di docs/EARLY_GAME_ROADMAP.md. README.me e le decisioni esplicite più recenti aggiornano le specifiche storiche. Verificare main e il ramo effettivo: su main l'entry point gameplay è early-preview.html, NON gaia.html legacy.
2. Seguire soltanto l'incarico ricevuto dal progettista. Non estendere il gioco arbitrariamente, non toccare altri sottoprogetti, non ricostruire mappa/asset/griglia, non cancellare save. Preservare il gameplay concordato e distinguere proposte da decisioni.
3. Prima di modificare controllare git status, branch e diff; sincronizzare senza sovrascrivere lavoro altrui. Usare branch/worktree separati se necessario; commit circoscritti. Non fare force push, reset distruttivi o merge alla cieca. Integrare secondo le autorizzazioni del progettista.
4. Testare ciò che cambia, distinguendo test logici, browser e verifica reale su smartphone. Non inventare esiti, commit o deployment. Documentare limiti e decisioni temporanee.
5. OBBLIGATORIO: al termine di ogni intervento, anche incompleto o bloccato, appendere una voce nel registro docs/REGISTRO_AGENTI.md secondo il modello. Includere cosa si è fatto, file, branch/commit/PR, test, problemi e prossimo passo. Aggiornare README.me solo se una decisione o lo stato persistente cambia. Pubblicare il registro insieme al lavoro sul ramo remoto autorizzato; main resta il riferimento condiviso dopo integrazione. Se impossibile, dichiarare che il lavoro/log è solo locale e come sincronizzarlo. Non tenere l'unica memoria in una chat o nella working copy del PC.
6. Alla consegna riferire sinteticamente al progettista cosa è realmente fatto, collegamento al registro e stato di test/deploy. Non confondere la registrazione di un piano con l'implementazione.

Obiettivo: il progettista può passare da un agente a un altro senza perdere contesto, ripetere istruzioni o duplicare lavoro.
