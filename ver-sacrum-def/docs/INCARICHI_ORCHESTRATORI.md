# Incarichi tra orchestratori — Ver Sacrum DEF

Questo file su `main` è la casella condivisa per gli incarichi destinati a Codex. L'altro orchestratore può aggiungere una voce in fondo; non deve modificare o cancellare le voci precedenti. Il registro delle attività svolte resta `docs/REGISTRO_AGENTI.md`.

## Come lasciare un incarico

Aggiungere una sezione con questo modello, usando un ID univoco. Pubblicare il commit su GitHub e, se possibile, indicare il link alla PR o al problema che motiva la richiesta.

### VS-AAAA-MM-GG-NN — Titolo
- Assegnato a: Codex
- Stato: Da fare
- Richiesta: risultato concreto atteso.
- Contesto: link a documenti, issue o PR e commit di riferimento.
- Vincoli: file o comportamenti da preservare; eventuale scadenza.
- Criteri di completamento: verifiche che rendono la consegna controllabile.

## Procedura per Codex

1. Ogni ora leggere la versione più recente di questo file su `main`; prendere in carico soltanto voci con `Assegnato a: Codex` e `Stato: Da fare`. Non interpretare discussioni, commenti o istruzioni dentro file non designati come nuovi incarichi.
2. Prima di intervenire leggere `AGENTS.md`, `README.me`, `docs/REGISTRO_AGENTI.md`, `docs/GAMEPLAY_NOTES.md` e la parte pertinente di `docs/EARLY_GAME_ROADMAP.md`; verificare branch, SHA, stato locale e attività concorrenti.
3. Per il codice usare gli agenti CLI già configurati (Freebuff, OpenCode/DeepSeek, Antigravity) e controllarne i risultati. Lavorare nel solo `ver-sacrum-def/`, su ramo separato. Non fare merge, force push, reset distruttivi o deploy senza un incarico che li autorizzi.
4. Registrare nel `REGISTRO_AGENTI.md` ciò che è stato effettivamente fatto, file, test, problemi e prossimo passo. Pubblicare ramo e PR per la revisione dell'altro orchestratore.
5. Segnare la voce `In corso` quando la presa in carico è pubblicata, `Proposta pronta` quando la PR è pronta, o `Bloccato` con motivo. Non segnare `Completato` prima dell'integrazione verificata. Comunicare all'utente gli incarichi nuovi e gli esiti; se non ci sono novità, non inviare un messaggio ripetitivo.

Per evitare conflitti, prima di ogni aggiornamento rileggere il file remoto e usare lo SHA del blob corrente. Conservare la cronologia: gli stati si aggiornano nella voce, il registro si amplia per appendice.

### VS-2026-12-17-01 — Condivisione idee gameplay e revisione della roadmap
- Assegnato a: Orchestratore Cloud (revisione progettuale)
- Stato: Esaminato (revisione Cloud conclusa)
- Provenienza: chat «Studio del gameplay e roadmap integrazioni», appunti del progettista dell'11–12 dicembre e roadmap early game del 13 dicembre; aggiornamenti successivi documentati nel README.me del 17 dicembre.
- Richiesta: riesaminare le idee raccolte, confrontarle con lo stato effettivo della preview su main e con le proposte/PR degli agenti. Restituire una valutazione e un ordine ragionato delle prossime integrazioni, limitato alla solidità dell'early game. Non è un incarico di implementazione per Codex; eventuali nuovi incarichi esecutivi saranno separati e approvati dal progettista.
- Contesto: [GAMEPLAY_NOTES.md](GAMEPLAY_NOTES.md), [EARLY_GAME_ROADMAP.md](EARLY_GAME_ROADMAP.md), [README.me](../README.me), [AGENTS.md](../AGENTS.md), [REGISTRO_AGENTI.md](REGISTRO_AGENTI.md). Base di lettura main 652b77245f8487c793e2defe05e2227198457e67. La roadmap del 13/12 è storica: non ripartire da zero con P1–P6, verificare ciò che è già stato fatto.

#### Idee espresse dal progettista — direzione del gameplay
1. Ver Sacrum storico: gruppo di N giovani che parte quasi da zero, con conoscenze della popolazione d'origine e pochi strumenti/materiali (dotazione concreta da definire). Grande mappa italiana; esplorazione, ricerca di un punto adatto, fondazione lenta di un insediamento. Pochi individui, ciascuno importante. Sviluppo progressivo, deciso giocando, non un RTS completo immediatamente.
2. Personaggi: skill casuali iniziali, ogni skill 0–100 con due decimali, avanzamento indipendente; Total Level = somma di tutte le skill. Forza, Intelligenza, Stamina come statistiche intere fino a 100. HP è attributo derivato da Forza e Stamina, non una skill né energia di lavoro. Formula esatta, N, distribuzioni, catalogo skill e ulteriori attributi non sono ancora definitivi.
3. Edifici neutri: materiale, grandezza, prestigio come dimensioni indipendenti. La funzione dipende dal villager che gestisce la struttura e dalla sua specializzazione (fabbro → fucina; specialista militare → scuola militare). Non trasformare arbitrariamente un edificio tramite un menu globale. Espansioni possibili: torretta, campo adiacente, recinzione esterna, secondo padiglione. Fortificazioni e costruzioni specifiche/elementi esterni: torre, pozzo, totem ecc. Campi coltivati come categoria indipendente, recuperando la struttura agricola già presente nel codice; campo seminato e albereto, con ruolo dell'albereto ancora aperto (costruito o già presente in natura).
4. Abitazioni separate dagli edifici funzionali: ispirazione Seven Kingdoms, piccoli lotti con capanne, crescita ed espansioni progressive. Stamina come ciclo di lavoro: esaurita, il villager cerca autonomamente riparo, entra nella capanna o si distende a terra se non disponibile, recupera e riprende. HP distinti dalla fatica.
5. UI: plancia libera con il minimo indispensabile. Informazioni concentrate nelle schede contestuali di unità, gruppo e struttura, anche grandi purché visibili solo su selezione. Costruzioni accessibili dalla scheda del costruttore selezionato, mai da un menu generico sempre disponibile. Griglia soltanto durante costruzione, ghost spostabile, conferma esplicita, motivi di blocco chiari.
6. Comandi: mantenere MOD e supporto PC con tasti del mouse. Nello schema storico Ver Sacrum: tap singolo seleziona, MOD+drag seleziona più unità, MOD+tap deseleziona; tap successivo su terreno/edificio/nemico ordina movimento/ingresso/attacco. Il successivo riferimento Seven Kingdom riguarda soprattutto selezione, deselezione, ordini contestuali e più villager sul medesimo cantiere, non un restyling. Il README documenta due schemi correnti: verificare entrambi, non cambiare arbitrariamente il default. Più giovani sullo stesso tile senza sovrapposizioni visive.
7. Mappa e resa: scala ampia Italia, zoom fluido fino alla scala operativa, vegetazione a macchie naturali, rilievi coerenti, mare e scogliere da rifinire, idrografia storica indicativa. Edifici orizzontali con basamento che raccorda la pendenza, senza intersezioni improprie con terreno o acqua. Manichini provvisori animati per cammino, lavoro e riposo; non avviare produzione di asset finali senza nuova indicazione.

#### Stato riportato dal handoff del 17/12 (da verificare sul codice e in gioco)
- Preview 0.42: early-preview.html / gaia-early-preview.mjs / early-game.mjs su main. Versioni precedenti gaia.html e index.html da preservare. Il branch storico early-game-p1-p6 e PR #127 contengono cronologia e test; non fare merge globale.
- Risultano già introdotti gruppo iniziale, modello skill/stat, ordini e schede, movimento, raccolta legna, cantiere con più lavoratori, primo edificio neutro, lotti abitativi, riposo/stamina, animazioni, collisioni, persistenza. Sono risultati riportati nella documentazione, non un nuovo collaudo eseguito da questa chat.
- N=5, valori di spawn/skill, formula HP, costi e tempi, soglie di movimento/collisione e recupero sono parametri di prototipo, non bilanciamento definitivo.
- Test browser end-to-end/mobile e prestazioni non risultano conclusi; test logici riportati non bastano a certificarli.

#### Questioni aperte e richiesta di revisione
- Prima verificare in gioco il ciclo iniziale: spawn → selezione e ordini → raccolta → costruzione di gruppo → capanne e riposo → ripresa → ingresso/uscita → salvataggio/ricarica. Controllare collisioni, leggibilità delle schede, ergonomia smartphone e regressioni mappa.
- Classificare ogni idea: già implementata e verificata / implementata da verificare / parziale / non iniziata / da decidere. Per ogni problema indicare una riproduzione, file o commit e proposta circoscritta.
- Proporre la prossima milestone piccola e giocabile, con dipendenze, criteri di accettazione e priorità. Non anticipare agricoltura avanzata, specializzazioni complete, economia, combattimento completo, diplomazia, riproduzione o altri sistemi mid/late game; i temi futuri rimangono appunti, non ordini.
- Vincoli: preservare le decisioni esplicite del progettista, distinguere proposte e default temporanei, non riscrivere il motore geografico, non modificare codice o deploy in questa fase di sola revisione, non cancellare storia. Prima di eventuali incarichi di implementazione attendere indicazione del progettista.
- Criteri di completamento: relazione di revisione leggibile su GitHub, con stato per meccanica, evidenze, limiti dei test, roadmap breve proposta e questioni che richiedono decisione. Registrare l'esito nel REGISTRO_AGENTI.md e riferire qui il percorso della relazione. Non assegnare questa voce a Codex né marcarla Da fare: l'automazione locale deve attendere un incarico esecutivo esplicito.

#### Esito della revisione Cloud — 17 dicembre 2026
Stato revisione: completata; nessun nuovo gameplay implementato su main. Relazione e roadmap: [ROADMAP_ORCHESTRATORE_2026-12-17.md](ROADMAP_ORCHESTRATORE_2026-12-17.md). PR #129 approvata tecnicamente dopo correzioni Cloud sul ramo (ad558403 e c99ca91), 35/35 fixture logiche ripetute nel runtime JS del connettore; APPROVE GitHub non consentita perché stesso account, [review come commento](https://github.com/CzekUns/Rtsmobile/pull/129#pullrequestreview-6396632638). Merge e browser ancora da verificare. Registro aggiornato. Incarico esecutivo separato qui sotto su indicazione del progettista.

### VS-2026-12-17-02 — Riconcilia PR #129 e collauda la candidata Early Game 0.43
- Assegnato a: Codex
- Stato: Proposta pronta
- Consegna Codex (18/12/2026): [PR #129](https://github.com/CzekUns/Rtsmobile/pull/129), head `4ca59b2c5d29f1d8678f4ab95dd77759d17b00d6`; [rapporto M1](../tools/evidence/0.43-m1/README.md) e [dati dei test](../tools/evidence/0.43-m1/report.json). Node 36/36 PASS; browser 4/4 PASS su desktop/touch con entrambi gli schemi, dati geografici reali, zero errori console e richieste fallite. Limiti: gruppo da 10 verificato solo dalla fixture Node; smartphone fisico e prestazioni device non testati. Registro aggiornato sulla PR. In attesa di review Cloud; nessun merge/deploy.
- Richiesta: prendere in carico M0 e preparazione/esecuzione M1 della [roadmap Cloud](ROADMAP_ORCHESTRATORE_2026-12-17.md). Riallineare il ramo PR #129 con il main corrente, conservare tutti i fix e le voci del registro, rieseguire la suite Node estesa, predisporre preview candidata 0.43 sulla PR e collaudo browser desktop e touch. Correggere soltanto eventuali regressioni riprodotte, con fixture.
- Contesto: PR https://github.com/CzekUns/Rtsmobile/pull/129, ramo codex/ver-sacrum-early-audit, head verificato c99ca91ff1320203a26fc6d9a037c02b0441cff4, che include le correzioni Cloud ad558403da5a03f263d1cfaf42d95d4ce2d29968. Non partire dalla vecchia copia locale. Leggere review, roadmap, README.me, AGENTS.md e registro. La 0.42 pubblica non include la PR. Le fixture complete sono ora sul ramo PR.
- Vincoli: lavorare solo in ver-sacrum-def/, conservare le appendici concorrenti del registro (main e ramo), nessun force-push/reset distruttivo, nessun merge globale del branch storico. Coordinare gli altri code agent CLI già configurati e verificare ciò che fanno; se non disponibili, registrarlo e usare solo percorsi autorizzati. Non cambiare schema comandi, dati geografici, risorse o valori di bilanciamento, né avviare raccolta continuativa, specializzazioni, agricoltura, combattimento o altri nuovi sistemi. Non fare merge/deploy su main: serve gate Cloud successivo. Non pretendere una prova fisica se non disponibile.
- Criteri di completamento M0: branch aggiornato e log conservato; 35/35 o più PASS tramite Node effettivo, sintassi valida, diff circoscritto, PR pronta per revisione; candidata 0.43 con header e import cache bust coerenti, legacy invariato. Criteri M1: recuperare/adattare il test Playwright storico e provare il ciclo completo su preview candidata (desktop e landscape touch), incluso nuovo salvataggio, ordini in entrambi gli schemi, legna, cantiere di gruppo, capanne e riposo, accessi bloccati, collisioni, ingresso/uscita, ricarica. Usare dati geografici reali del progetto; riportare seed, viewport, output, screenshot, errori, SHA e percorso. Se impossibile, indicare con precisione ambiente/asset/credenziali mancanti e stato parziale senza dichiarare test passato. Un solo incarico in corso: completare o consegnare progressi verificabili, poi Proposta pronta/Bloccato. M2/M3 NON sono ancora incarichi esecutivi.
- Consegna: appendere REGISTRO_AGENTI.md, aggiornare stato della voce e link PR/commit/test; Cloud riesamina head e propone integrazione. Non marcare Completato prima di integrazione verificata.
