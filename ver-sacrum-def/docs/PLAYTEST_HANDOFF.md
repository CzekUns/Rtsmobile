# Ver Sacrum DEF — Handoff del playtest Early Game

15 dicembre 2026 · Repository `CzekUns/Rtsmobile` · Riferimento: commit `985d8af` (0.39 — Animazioni).

Questa è una nota di passaggio, non un ordine di modificare o pubblicare il gioco.

## 1. Pubblicazione: verificare prima di cambiare codice

- Il [deploy GitHub Pages #810](https://github.com/CzekUns/Rtsmobile/actions/runs/49422660593) della 0.39 risulta fallito al passaggio di pubblicazione: l'azione non ha trovato l'artefatto. La causa non è confermata.
- Sul [link pubblico con `?v=039`](https://czekuns.github.io/Rtsmobile/ver-sacrum-def/early-preview.html?v=039), il browser ha mostrato ancora **0.38** e caricato il renderer con `v=038`. Il parametro del link non seleziona un commit.
- Il [deploy #809](https://github.com/CzekUns/Rtsmobile/actions/runs/49422600229) era riuscito e include già il codice delle animazioni. La scritta «0.38» non basta a dire che manchino.
- Prima di intervenire, ricontrollare l'ultimo deploy e la pagina. Se #810 è ancora il tentativo rilevante e il rilancio è richiesto, riprovare il workflow senza toccare il gameplay; a esito positivo verificare intestazione **0.39** e modulo servito. Se fallisce ancora, leggere i log prima di cambiare il workflow.

## 2. Correzione prioritaria: selezionare un alleato non deve annullare il cantiere

**Riproduzione nella simulazione:** con un costruttore selezionato e un cantiere attivo, toccare un altro giovane vicino produce un ordine di movimento anziché selezionare l'altro giovane. L'ordine annulla il lavoro e restituisce 5 legna. Riprodotto sia sul primo cantiere sia durante l'aggiunta della seconda capanna a un lotto esistente; in quest'ultimo caso lotto e prima capanna restano intatti.

**Proposta:** tap semplice su un altro giovane alleato = cambio selezione, nessun ordine di movimento. Un cantiere a pagamento si annulla con il comando esplicito, non con un tap involontario. Mantenere MOD e i comandi contestuali su terreno, bosco ed edificio.

**Regressione da aggiungere:** costruzione iniziale e seconda capanna, con lavoro attivo e in pausa. Dopo il cambio di selezione, il lavoro e l'avanzamento restano, la legna non viene rimborsata. Verificare anche che «Annulla» rimborsi una volta sola. Punti di partenza: `dispatch`, `execute` e `cancelOrder` in `ver-sacrum-def/early-game.mjs`.

## 3. UI e prossima prova in gioco

- Tenere la mappa pulita: una guida iniziale discreta e temporanea per trovare un bosco raggiungibile, raccogliere 5 legna e posare il primo riparo. Durante la posa, mostrare subito se il costruttore può raggiungere il lotto; indicare il motivo del blocco. Non aumentare la pendenza ammessa senza prova visiva.
- Case: lotti da 5 × 5 m con fino a quattro capanne migliorabili singolarmente. I modelli medi e grandi vanno mostrati, non sbloccati in questa fase.
- La logica di riposo e ripresa del lavoro è passata nella simulazione, sia al coperto durante un miglioramento sia all'aperto durante la raccolta, anche dopo aver riletto il salvataggio. Gli HP sono rimasti invariati. Il test non verifica le animazioni.
- Su un browser con WebGL, partire da una partita nuova in orizzontale: controllare camminata, lavoro, posa su una pendenza, riposo a terra senza capanne, riposo in una capanna libera e ripresa dopo il caricamento. Il browser cloud usato per il controllo non ha potuto inizializzare WebGL; nessuna partita 3D o prova su Android reale è stata completata.
