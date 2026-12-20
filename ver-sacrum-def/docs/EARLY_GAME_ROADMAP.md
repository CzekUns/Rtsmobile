# Ver Sacrum DEF — Roadmap operativa: solo Early Game

Data: 13 dicembre 2026. Destinatario: agente di implementazione.
Repository: `CzekUns/Rtsmobile`, branch di riferimento `main`, sottoprogetto `ver-sacrum-def/`.
Specifiche vincolanti: [GAMEPLAY_NOTES.md](GAMEPLAY_NOTES.md). Questa roadmap propone l'ordine tecnico di integrazione richiesto dal progettista; non sostituisce le decisioni di gameplay né autorizza sistemi successivi all'early game.

## 0. Obiettivo e perimetro

Realizzare una prima sessione giocabile: un piccolo gruppo di giovani provenienti da un insediamento di origine si trova in una zona non urbanizzata della mappa italiana; il giocatore li esamina, li muove, cerca un luogo adatto, raccoglie i materiali disponibili e costruisce il primo riparo/edificio neutro mediante un personaggio capace di costruire. Può selezionare la struttura e farvi entrare un villager. Le informazioni sono nelle schede, non sulla plancia. L'early game deve mantenere il ritmo lento, il valore di ciascun individuo e la sensazione di partire quasi da zero, senza città o infrastrutture regalate.

Non realizzare adesso un RTS completo: niente civiltà sviluppate, diplomazia, commercio, mercato, economia monetaria, eserciti, IA strategica, ricerca tecnologica, campagne, gestione demografica, riproduzione, sistemi completi di fame/sete/malattie, simulazione di produzione industriale, agricoltura avanzata o asset definitivi. Niente combattimento simulato finché non viene definito: predisporre l'ordine contestuale di attacco senza inventare danni, bersagli artificiali nella partita normale o statistiche militari. Espansioni, albereti, fortificazioni estese e conversioni specialistiche complete sono successive. Non implementare automaticamente ogni idea degli appunti generali.

## 1. Audit preliminare e protezione della base esistente

Leggere gli appunti e ogni AGENTS.md applicabile, se presente; verificare il ramo corrente e le differenze da main. Al 13/12/2026 è stata verificata staticamente la presenza dei seguenti componenti:
- `ver-sacrum-def/gaia.html`: interfaccia Gaia con caricamento di gaia-engine.mjs; entrypoint candidato per il gameplay. Verificare anche `index.html`, che contiene una precedente mappa 2D; identificare il percorso effettivamente usato dal progettista. Non sviluppare due motori in parallelo e non sostituire l'entrypoint senza verificare.
- `gaia-engine.mjs`: rendering Three.js, proiezione geografica, streaming del terreno, zoom, rilievi, un singolo manichino, raccolta legna diretta dalla mappa, gestione edifici e salvataggi locali. Offre `window.VerSacrumTerrain` con at/canBuild/segmentWalkable; leggere i contratti reali prima di riusarli. La funzione segmentWalkable ha controlli e un limite di campionamento: non trattarla come pathfinding nazionale.
- `gaia-mannequin.mjs`: manichino da 1,75 m; mantenere proporzioni e stile provvisori.
- `gaia-buildings.mjs`: 27 combinazioni di edifici neutri (3 dimensioni × 3 prestigi × 3 materiali: intreccio/argilla, legno, pietra a secco), catalogo legacy con sei ripari/strutture, torre di guardia, griglia diagonale canonica da 5 m, footprint/cells/validate/model. Riutilizzare senza alterare la scala; non imporre griglie da 10 m o nuove palette.
- `gaia-ecology.mjs` / `gaia-history.mjs`: habitat, risorse indicative, idrografia; preservare dati e rendering.
- Nel root della repository esistono `agriculture.js`, `skills.js`, `character.js`, `touch-modifier.js`, `contextual-ui.js` e altri sistemi delle precedenti esperienze. Studiare i contratti e recuperare soltanto ciò che è compatibile; niente import indiscriminato del vecchio gioco.
- Problemi da risolvere: oggi il manichino è singolo; costruzione globale e istantanea con conferma; menu di destinazione d'uso manuale; legna raccolta con modalità globale, non tramite villager. Questi sono comportamenti da trasformare, non requisiti da mantenere.

Eseguire test di baseline desktop e smartphone orizzontale: apertura, zoom da Italia a villaggio, pan, terreno, ghost e costruzione esistente. Registrare risultati e regressioni. Nessun refactoring geografico generale, nessuna nuova mappa nazionale o matrice densa di tile.

## 2. P1 — Modello dati e gruppo iniziale

Sostituire il manichino isolato con N giovani distinti e identificabili. Ogni personaggio ha un ID stabile, posizione mondiale in metri, stato/ordine corrente, skill, statistiche e attributi. Separare dati di gioco dagli oggetti Three.js. Riutilizzare il manichino per il rendering; spawn su terra valida, senza sovrapposizioni e senza edifici iniziali gratuiti nella nuova partita.

Vincoli:
- Skill individuali 0–100, due decimali, avanzamento indipendente; rappresentare preferibilmente in centesimi interi e formattare con due decimali. Total Level = somma esatta delle skill, senza cap arbitrario a 100.
- Forza, Intelligenza, Stamina intere 0–100. HP derivato da forza e stamina; distinguere HP massimo e corrente se necessari. Nessuna quarta stat non approvata.
- Per rendere il prototipo testabile utilizzare un config esplicito, non valori sparsi: proposta provvisoria N=5, stat iniziali casuali 20–50, skill iniziali casuali 0,00–10,00, HP max = STR + STA con minimo 1. Usare seed riproducibile per test e seed nuovo per nuova partita. Numeri non approvati: documentarli come parametri temporanei e facilmente modificabili. Catalogo minimo proposto: costruzione e raccolta legna, ampliabile; eventuali altre skill già esistenti solo se coerenti. Garantire almeno un giovane capace di costruire con una regola provvisoria esplicita, senza trasformarlo in una classe immutabile.
- Progressione minima: incremento configurabile della skill pertinente al completamento di attività reali, mai oltre 100,00. Non definire definitivamente curve XP, soglie, crescita delle stat o specializzazioni.

Accettazione: N ID distinti e manichini proporzionati; spawn valido e riproducibile; skill e stat nei range; Total Level corretto anche con centesimi e cap; nuova partita non eredita dati di una partita precedente.

## 3. P2 — Selezione, MOD e schede contestuali

Introdurre uno stato centrale della selezione (nessuna, una unità, più unità, una struttura) e un dispatcher unico degli ordini. Non confondere selezione di un elemento con ordine impartito a unità già selezionate.

Mappatura vincolante:
| Stato/gesto smartphone | PC | Risultato |
|---|---|---|
| Nessuna selezione, tap su unità/edificio | click sinistro | Seleziona un singolo elemento |
| MOD + trascinamento | trascinamento destro | Riquadro e selezione multipla delle unità proprie |
| MOD + tap | click destro | Deseleziona (interpretazione già annotata; da confermare nei casi di gruppo) |
| Unità selezionate, tap sul terreno | click sinistro | Ordine di movimento |
| Unità selezionate, tap su edificio | click sinistro | Ordine di ingresso/interazione |
| Unità selezionate, tap su nemico | click sinistro | Ordine di attacco, per ora contratto/placeholder esplicito |
| Tap su controlli UI | click sui controlli | Non deve attraversare la UI e impartire ordini alla mappa |

Definire comportamento minimo coerente dei casi non ancora specificati: per cambiare unità/edificio quando un'unità è selezionata, prima deselezionare; per MOD+tap adottare provvisoriamente azzeramento della selezione, senza attribuirgli altre azioni. Pinch e pan restano utilizzabili; gestire pointercancel/lostpointercapture e prevenire menu contestuale browser sul canvas. Recuperare esperienza di levetta/MOD a comparsa se compatibile, senza inventare un layout ingombrante. Non trasformare tap su terreno in ispezione se costituisce ordine.

Schede:
- Nessuna selezione: mappa libera e soli comandi indispensabili, diagnostica geografica in pannello richiudibile. Non rimuovere attribuzioni cartografiche obbligatorie, renderle accessibili.
- Singola unità: nome/ID, skill con due decimali, Total Level, tre stat intere, HP, attività e azioni disponibili.
- Gruppo: numero, elenco sintetico, eventuali azioni condivise; nessun pannello permanente.
- Edificio: materiale, dimensione, prestigio, stato, occupanti/gestore, funzione. Contenuto esteso solo quando selezionato.
- Costruzione accessibile esclusivamente dalla scheda di un costruttore selezionato. Nessun pulsante globale che consenta di aggirare il requisito.

Accettazione: tutti i gesti testati su desktop e touch; schede scompaiono alla deselezione; selezione multipla di dieci unità verificabile in fixture anche se N normale è minore; nessun ordine accidentale durante pan/pinch/tap UI; plancia libera quando non selezionata.

## 4. P3 — Movimento e accesso alle strutture

Implementare ordini move/interact in coordinate reali, non screen-space; movimento nel tempo indipendente dal frame rate, seguendo il terreno. Usare controlli walkability e footprint esistenti, con percorso locale limitato e ricalcolo ragionevole; evitare scansioni dell'intera Italia. Per target distante oltre il limite operativo del percorso locale, usare segmenti o indicare chiaramente il limite del prototipo, senza teletrasporto. Non attraversare acqua, edifici o terreno non percorribile; gestire dati geografici non ancora caricati senza inventare terreno valido.

Movimento gruppo: destinazioni vicine ma distinte, niente sovrapposizione sistematica. Ingresso: avvicinarsi a un punto di accesso percorribile sul bordo della struttura, raggiungerlo, registrare l'occupante; l'unità interna non resta visualizzata sul terreno. Prevedere uscita dalla scheda edificio verso una cella libera, senza duplicare personaggi. Non inventare simulazione degli interni.

Accettazione: percorso su terra, rifiuto o aggiramento di ostacoli locali, movimento di gruppo, arrivo e ingresso effettivi, uscita; zoom e camera non spostano le coordinate delle unità. Testare con più frame rate.

## 5. P4 — Prima risorsa e primo cantiere

Migrare la raccolta legna esistente a un'azione del villager: selezione del personaggio → comando contestuale su zona boschiva/azione nella scheda → avvicinamento → raccolta → incremento delle risorse e della skill. Conservare il sistema sparso delle zone e le regole esistenti compatibili. Evitare doppi incrementi. Inventario minimo di gruppo o personale come scelta tecnica provvisoria dichiarata; niente trasporti complessi, magazzini obbligatori o cicli economici avanzati.

Costruzione: selezionare un costruttore → scheda → scelta dimensione/prestigio/materiale o riparo esistente → griglia solo durante piazzamento → ghost posizionabile → validazione e motivazione visibile → conferma → ordine al costruttore di raggiungere il lotto → cantiere con progresso minimo nel tempo → edificio completato. Riutilizzare validate, footprint, cells, model e elevazione corretta. Riservare il lotto durante il cantiere e impedire doppie occupazioni. La conferma non deve creare magicamente un edificio finito. Annullamento e gestione delle risorse coerenti, senza doppio addebito. Nessuna costruzione da selezione vuota, unità non idonea, o costruttore impossibilitato a raggiungere il lotto.

Rendere giocabile almeno un riparo o edificio piccolo economico compatibile con le risorse raccolte. Conservare tutte le combinazioni già presenti nel catalogo; non obbligare l'agente a implementare subito l'estrazione di tutti i materiali. Le combinazioni non ancora supportate devono risultare indisponibili con motivazione, non essere costruibili gratis. Costi e tempi minimi di test dichiarati in config, ad esempio un riparo di legno con 5 legna e 15 secondi di lavoro (valori provvisori, non bilanciamento storico). Nessun acquisto o edificio iniziale gratuito. L'eventuale dotazione di strumenti e materiali dei giovani non è ancora stabilita; non inventare un sistema di equipaggiamento per risolverla.

Accettazione: raccolta soltanto tramite unità, quantità coerente, almeno un edificio ottenibile partendo da zero, percorso e tempo del costruttore, blocco per materiali insufficienti/terreno non valido/lotto occupato, griglia solo durante piazzamento, annullamento senza duplicazioni.

## 6. P5 — Edificio neutro utilizzabile

Ogni edificio generico nasce senza funzione specializzata. Aggiungere ID stabile dell'istanza distinto dall'ID catalogo, occupanti, eventuale managerId e funzione. Collegare la futura funzione al gestore e alle sue competenze; evitare un dropdown che trasformi liberamente la struttura in fucina o scuola militare senza un gestore idoneo. In questa milestone basta il ciclo edificio neutro → ingresso → eventuale assegnazione/cessazione di gestione, con scheda che mostra lo stato. Non serve implementare ora produzione del fabbro o addestramento. Le specializzazioni future devono poter dipendere dalle skill del gestore, non dal modello grafico.

Predisporre metadati e identificatori per espansioni/strutture specifiche/campi soltanto se strettamente necessario alla compatibilità del modello; rinviare la loro logica. L'agricoltura esistente va studiata prima di una futura integrazione, non rifatta da zero in questa fase.

## 7. P6 — Persistenza, verifiche e rilascio giocabile

Salvataggio locale versionato che comprende ID e posizione unità, skill/stat/HP, risorse, edifici e cantieri, occupanti e gestori. Salvataggi esistenti `ver-sacrum-def:buildings:v1` e `ver-sacrum-def:nature:v3` vanno preservati o migrati in modo non distruttivo e documentato; nuova partita esplicita non deve confondersi con ripresa. Definire comportamento sicuro per ordini in corso al reload: ripresa o annullamento coerente documentato. Non sovrascrivere dati legacy prima di una migrazione riuscita. Non serializzare oggetti Three.js. Segnalare errori di storage.

Test automatizzati su moduli puri (Node test runner se compatibile): random/seed, skill/Total Level/cap, selezioni e ordini, costi, footprint, riserva lotto, progresso, ingresso/uscita, persistenza. Test reali browser desktop e touch simulato, almeno viewport 873×393 e desktop; dichiarare se il dispositivo fisico non è stato provato. Verificare assenza di errori console, input affidabile, caricamento e zoom nazionale/locale, regressioni su mare, rilievi, alberi e mappa; confrontare prestazioni con baseline sulla stessa macchina, riportare frame time/FPS osservati e non inventare misure. Non allocare tile per l'intera Italia; culling e simulazione solo degli elementi necessari.

## 8. Scenario end-to-end obbligatorio (Definition of Done)

1. Avviare nuova partita: gruppo di N giovani, nessun edificio già regalato, mappa funzionante.
2. Selezionare un giovane e leggere skill, Total Level, stat, HP e azioni.
3. Deselezionare: scheda chiusa, plancia libera.
4. Selezionare più giovani con MOD+drag, rilasciare MOD e impartire un movimento; controllare lo stesso flusso PC.
5. Individuare un'area adatta e raccogliere legna con un villager.
6. Selezionare un costruttore, aprire la scheda, scegliere la struttura, piazzare il ghost; provare un lotto non valido e verificare la motivazione.
7. Confermare un lotto valido, osservare il raggiungimento del lotto, il cantiere e il completamento.
8. Selezionare un villager, ordinare l'ingresso, deselezionare e ispezionare l'edificio; verificare occupante e uscita.
9. Ricaricare e verificare coerenza di personaggi, risorse, strutture e progressi; nessun duplicato.
10. Verificare che un ordine attacco possa essere rappresentato nel dispatcher con una fixture, senza presentare un combattimento non implementato come funzionale.

Se una milestone fallisce, correggerla prima di passare alla successiva. P1–P6 sono una proposta di ordine tecnico per arrivare a questo scenario, non sei sviluppi indipendenti da fondere alla cieca.

## 9. Istruzioni di consegna all'agente

- Leggere prima il codice effettivo e aggiornare l'audit; rispettare le specifiche e non trasformare questa roadmap in un nuovo design di gioco.
- Lavorare per milestone e commit piccoli, preferibilmente su branch dedicato; non toccare altri progetti nella repo. Integrare solo codice verificato. Non forzare push o cancellare modifiche altrui. Se il flusso di progetto consente main e deploy, consegnare link giocabile solo dopo aver verificato effettivo commit/deploy; in alternativa fornire PR e istruzioni di test. Non dichiarare deploy o test non eseguiti.
- Aggiornare `ver-sacrum-def/docs/EARLY_GAME_PROGRESS.md` a ogni milestone: stato, file, decisioni temporanee, commit, test eseguiti, risultati e limiti. Non riscrivere GAMEPLAY_NOTES.md senza nuove indicazioni del progettista.
- Consegnare un riepilogo di cosa è realmente giocabile, link/commit/PR, test e difetti residui. Se una decisione non necessaria è aperta, rinviarla; per sbloccare un test usare solo default esplicitamente temporanei e centralizzati.
- Fermarsi a Definition of Done. Richiedere al progettista la prossima fase prima di estendere il gameplay.

### Handoff breve

Implementa esclusivamente l'early game di Ver Sacrum DEF in CzekUns/Rtsmobile, seguendo GAMEPLAY_NOTES.md e questa roadmap nell'ordine P1–P6. Parti dal Gaia Engine esistente, non ricostruire mappa o gioco. Il risultato deve essere giocabile da smartphone e PC, dalla generazione dei giovani al primo edificio neutro completato e utilizzabile. Verifica ciascuna milestone e registra progressi, default provvisori, test e commit. Non introdurre sistemi mid/late game.

## 10. Estensione early game — logistica fisica (18 dicembre 2026)

**Nuova decisione vincolante di design:** leggere [GAMEPLAY_NOTES.md, §9](GAMEPLAY_NOTES.md#9-logistica-fisica-delle-risorse--decisioni-del-18-dicembre-2026). Sostituisce le precedenti ipotesi di inventario comune, raccolta accreditata direttamente a una scorta globale e pagamento immediato dei cantieri dalla scorta. Le milestone P1–P6 restano documentazione storica; non ripeterle. La cooperazione delle capanne 0.45 (VS-2026-12-18-04) rimane un incarico separato. Non è autorizzata qui una modifica al codice, né viene assegnata una versione futura.

### L1 — Punti di raccolta e inventari localizzati
Definire un punto di raccolta designabile sul terreno, senza costruzione; inventario per punto e inventario personale, con identità e posizione persistenti. Eliminare l'inventario comune come fonte spendibile nel nuovo modello. Stabilire prima le modalità di designazione, capacità e tipologia dei depositi. Senza punto di raccolta non avviene il deposito. Schede contestuali, nessun menu/inventario globale operativo.

### L2 — Capacità di carico e raccolta con trasporto
Capacità massima di peso crescente con Forza; affaticamento da trasporto crescente con la frazione di capacità occupata, massimo relativo a pieno carico. Definire formule prima del bilanciamento. Raccolta → carico personale → percorso reale → deposito a terra; conservare l'autonomia di raccolta, riposo e ripresa già sviluppata, adattandola al nuovo ciclo. Nessun accredito a distanza, perdita o duplicazione di materiali. Gestire l'assenza del deposito senza inventare una regola non approvata.

### L3 — Approvvigionamento del cantiere
Conferma del piazzamento → fase di approvvigionamento → prelievi dai punti di raccolta → trasporto personale entro capacità → deposito nel cantiere → fase costruttiva → completamento. Inventario/consegne del cantiere distinti dal progresso della costruzione. Cooperazione e viaggi multipli; preservare ordini, accessi e collisioni. Il lavoro costruttivo non può precedere la consegna dei materiali necessari alla fase prevista; da decidere se la soglia è l'intero fabbisogno o per sottofasi. Definire regole di concorrenza, annullamento e recupero dei materiali prima di implementare.

### L4 — Persistenza, regressioni e collaudo
Proporre migrazione non distruttiva dei vecchi save con riserva comune, senza perdere o duplicare risorse; attendere decisione sulla collocazione delle scorte legacy. Testare conservazione delle quantità tra fonte, villager, punto e cantiere; limite di carico; affaticamento proporzionale; assenza deposito; più viaggi; più villager che prelevano dal medesimo punto; costruzione in attesa di materiali; stop/riposo/ripresa, salvataggio/ricarica durante trasporto e consegna, annullamento coerente. Verificare su desktop e touch entrambi gli schemi, con geografia reale. Numeri illustrativi non costituiscono bilanciamento.

**Gate:** il progettista definisce le questioni aperte tramite partita testuale; Cloud suddivide la revisione in incarichi circoscritti e coordina Codex solo dopo indicazione esplicita. Prima nuova partita → designazione punto a terra → raccolta e trasporto fisico → deposito → cantiere approvvigionato da viaggi reali → costruzione → riposo/ripresa → salvataggio coerente. Non introdurre altri sistemi economici o mid/late game.

## 11. Estensione early game — fondazione del villaggio e mobilità

Decisioni del progettista: [GAMEPLAY_NOTES.md §§10–12](GAMEPLAY_NOTES.md). Sequenza tecnica proposta, non incarico esecutivo né assegnazione di versione. Coordinare con L1–L4 (logistica fisica) e con l'incarico residenziale già attivo, senza interrompere lavoro in corso.

### V1 — Evoluzione dei depositi
Predisporre la trasformazione del punto di raccolta a terra in magazzino conservando identità, collocazione e risorse senza duplicazioni o perdite. Definire prerequisiti, costi, capienza e modalità di evoluzione prima di implementare.

### V2 — Totem neutro e fondazione
Con legna raccolta, consentire la fondazione mediante totem neutro su lotto 2×2 libero e calpestabile. Centro fisico del villaggio con terra battuta circostante; identità e nome del villaggio associati alla fondazione. Area 20×20 tile centrata sul totem. Conservare possibilità di evoluzione e future tipologie religiose senza implementarle adesso. Testare piazzamento valido/non valido, creazione di un'unica identità e nome persistente; costi e processo costruttivo da definire.

### V3 — Sentieri automatici e mobilità
Alla fondazione collegare le costruzioni presenti nell'area mediante sentieri di terra battuta percorribili. I villager preferiscono i percorsi che riducono il tempo di percorrenza. Introdurre stat Agilità, velocità crescente con essa, riduzione in funzione della percentuale di carico e bonus di velocità su terra battuta. Integrare con stamina, capacità individuale, collisioni, walkability e logistica. Verificare che ostacoli e accessi restino rispettati, che la rete non modifichi arbitrariamente la geografia e che il percorso tenga conto della velocità; regole per aggiunte successive e valori numerici ancora da decidere.

### V4 — Caratteristiche strutturali
Modellare materiale→solidità/difesa e HP determinati da solidità e dimensione; mantenere indipendenti materiale, grandezza e prestigio, con effetto di quest'ultimo ancora aperto. Esporre i valori nelle schede contestuali. Nessun sistema di danni o combattimento da introdurre con questa sola specifica.

### Gate progettuale e verifica
Nuovo ciclo da verificare quando autorizzato: giovani → punto di raccolta → legna fisicamente depositata → fondazione tramite totem → assegnazione nome → collegamento delle strutture presenti → camminata più rapida sui sentieri, rallentamento sotto carico → evoluzione deposito/totem quando le relative regole saranno definite. Testare persistenza, compatibilità dei salvataggi, assenza di perdite/duplicazioni, confini 20×20 e integrazione con schede e comandi correnti. Il Cloud deve definire le dipendenze operative e chiedere le decisioni mancanti; nessun nuovo ordine di codice da questo addendum.

## 12. Estensione early game — pietra, utensili e villaggio residenziale
Decisioni in GAMEPLAY_NOTES.md §§13–14. Sequenza tecnica proposta, non incarico esecutivo.
- R1 — Pietra: estendere la logistica fisica alla seconda risorsa primaria, con raccolta, carico e deposito reali; conservare la progressione della raccolta legna a mani nude. Definire fonti, pesi, skill e rendimenti prima del bilanciamento.
- R2 — Primi strumenti: legna e pietra utilizzabili per strumenti ed edifici; attendere ricette, sistema di fabbricazione e effetti approvati.
- R3 — Appartenenza al villaggio: il totem governa le costruzioni nel 20×20, comprese le successive alla fondazione. Superare il limite provvisorio 0.47 senza inventare conseguenze di perdita del totem. Tasse e loyalty gestite dal totem; rinviare la loro logica fino alla definizione delle regole.
- R4 — Residenze modulari: consentire espansione per tile del complesso abitativo, capienza aggregata, riposo e abitanti inerti impiegabili. Distinguere popolazione disponibile e lavoratori in riposo con ordine sospeso. Conservare modello abitativo esistente e compatibilità save. Definire modalità di assegnazione, occupazione e cap prima di implementare; non introdurre crescita demografica automatica.
Gate proposto: verificare conservazione delle risorse, appartenenza delle nuove strutture, crescita per tile, cap e ciclo riposo/ripresa senza duplicare o perdere abitanti. Dipendenze con L1–L4, V1–V4 e QA residua della 0.47 da riesaminare con Cloud.

## 13. Estensione early game — alimentazione e risorse spontanee

Decisione progettuale: GAMEPLAY_NOTES.md §15. L'alimentazione è la prossima necessità del villaggio nella partita testuale; riesaminare la priorità rispetto a R1–R4 e alle altre dipendenze prima di assegnare sviluppo. Sequenza tecnica proposta, non incarico:
- A1 — Ecologia della fauna selvatica: studio documentato di specie, habitat e densità plausibili per l'Italia intorno al 1000 a.C.; branchi mobili e distribuzione geografica credibile, con simulazione locale/sparsa compatibile con scala nazionale. Non inventare numeri storici.
- A2 — Approvvigionamento: caccia, pesca marina e raccolta di molluschi, raccolta di piante spontanee. Definire prerequisiti, strumenti, rischi e rendimenti prima di implementare; collegare inventari, peso, stamina, trasporto e depositi.
- A3 — Alimentazione: definire consumo individuale, accesso fisico al cibo, effetti della carenza e abitanti residenti/inerti; conservazione da discutere. Non introdurre automaticamente fame letale, dieta complessa o deterioramento.
- A4 — Transizione agricola: partire dalle piante selvatiche per avviare la coltivazione; valutare il sistema agricolo già esistente nella repo, senza importare indiscriminatamente il vecchio motore. Definire propagazione, sementi, tempi, campi e strumenti.

Gate proposto: disponibilità ecologica credibile, raccolta/trasporto/deposito senza duplicazioni, accesso al cibo e percorso dalla pianta selvatica alla coltivazione secondo regole approvate. Preservare prestazioni geografiche, UI contestuale e salvataggi. Nessuna assegnazione automatica di Codex, nessuna nuova versione stabilita.

## 14. Estensione early game — attrezzature e artigiani

Decisioni in GAMEPLAY_NOTES.md §16. Affinare R2 e A2/A4: prima definire il sistema artigianale che abilita l'approvvigionamento alimentare. Sequenza proposta, non incarico esecutivo.
- T1 — Catalogo minimo: armi da caccia (legna e pietra), reti, barche, ceste, attrezzi agricoli generici. Non distinguere archi/frecce/lance o zappe/forconi in singoli item.
- T2 — Produzione artigianale: artigiano con relativa skill, input fisici e output localizzati. Definire luogo, prerequisiti, ricette e progressione prima dell'implementazione.
- T3 — Requisiti delle attività: armi da caccia per caccia, reti e barche per pesca, ceste per raccolta colture, attrezzi agricoli per agricoltura. Regole di assegnazione e disponibilità da approvare; non inventare sistemi di munizioni o durabilità.
Gate proposto: produzione senza duplicazione delle risorse, attività sbloccate soltanto con attrezzature richieste, catalogo essenziale, compatibilità con inventari fisici e skill. Nessuna assegnazione esecutiva automatica.

### T4 — Deposito dei prodotti finiti (addendum 18 dicembre)
Il deposito deve ospitare anche gli attrezzi artigianali. Estendere gli inventari localizzati a tali categorie e alla consegna/prelievo fisico, senza duplicazioni o equipaggiamento gratuito. Collegare T2 e T3 mediante il ciclo proposto deposito → bottega → deposito → utilizzatore. Bottega come edificio neutro specializzato è interpretazione da confermare; fabbricazione all'aperto, collocazione barche e gestione equipaggiamento restano aperte. Nessun incarico esecutivo.

### T5 — Prima specializzazione: laboratorio artigianale e artigiano (addendum 18 dicembre)
Confermata la destinazione del primo edificio neutro a laboratorio artigianale mediante la specializzazione del villager gestore. Il laboratorio produce le attrezzature pratiche aggregate T1–T4 attraverso abilità artigianale e logistica fisica; definire prima accesso alla specializzazione, gestione dell'edificio, ricette e produzione. Separare in futuro artista e fabbro, senza implementarli in questa fase. Le armi da caccia primitive in legna e pietra sono prodotti dell'artigiano. L'eventuale spazio necessario per le barche è aperto. Specifica GAMEPLAY_NOTES.md §18. Gate proposto: funzione riconoscibile dal gestore qualificato, produzione verificabile senza duplicazioni, consegna al deposito, persistenza; nessuna assegnazione esecutiva.

### T6 — Apprendimento artigianale (19 dicembre 2026)
Il giovane deve sviluppare l'abilità attraverso la pratica prima di acquisire la specializzazione. Aggiornare T2/T5: definire prima un percorso iniziale praticabile senza artigiani già qualificati, poi soglia e nomina del gestore. Non inventare skill iniziali, soglie, attività di addestramento o bonus. Gate proposto: una nuova partita deve poter sviluppare il primo artigiano senza dipendenze circolari.

## 15. Estensione early game — quattro dimensioni degli edifici
Decisione progettuale GAMEPLAY_NOTES.md §19. Sostituisce le tre classi precedenti del catalogo neutro: nuovo Piccolo = capannina grande quanto una singola delle quattro capanne residenziali; vecchio Piccolo → Medio, vecchio Medio → Grande, vecchio Grande → Epico. Conservare le dimensioni reali dei modelli preesistenti. Materiale e prestigio indipendenti; compatibilità con V4 (HP/solidità).
- D1 — Audit di catalogo, identificatori, geometrie, footprint e compatibilità save; definire migrazione che non trasformi un vecchio piccolo in una nuova capannina.
- D2 — Nuovo modello neutro piccolo basato sulla scala della singola capanna residenziale, con posizionamento, collisioni, accessi e schede coerenti; riclassificare i tre modelli precedenti. Costi, capienza, tempi, espansione e varianti ancora da approvare.
- D3 — Verifica di salvataggi, catalogo, costruzione con logistica e corretta distinzione tra capanna residenziale ed edificio neutro piccolo.
Sequenza proposta da coordinare con T5/T6 e V4, non ordine esecutivo né nuova versione assegnata.

## 16. Estensione early game — crafting con coda e deposito interno
Specifiche GAMEPLAY_NOTES.md §20. Integra T2–T6 e T4 nel primo laboratorio artigianale, dopo definizione del percorso di apprendimento e delle ricette. Sequenza tecnica proposta, non incarico esecutivo.
- C1 — Coda di crafting: ordini di produzione dell'artigiano, lavorazione e completamento distinti; prodotti realizzati aggiunti una sola volta all'inventario interno del laboratorio, non al deposito esterno. Definire operazioni sulla coda e prerequisiti.
- C2 — Inventario locale del laboratorio: giacenze effettive e capacità da definire; scheda contestuale con coda, progresso e prodotti presenti. Proposta da approvare: sospensione a deposito interno pieno e ripresa quando si libera spazio, senza perdere ordini o duplicare prodotti.
- C3 — Ritiro e consegna: artigiano o altro villager incaricato preleva dal laboratorio entro capacità personale, percorre il tragitto e deposita nel punto di raccolta/magazzino del villaggio. Nessun trasferimento automatico a distanza. Definire modalità manuale/automatica del ritiro, input e gestione delle barche.
- C4 — Gate proposto: verificare consumo materiali e produzione una sola volta, prelievi concorrenti, più viaggi, sospensione/ripresa della coda, riassegnazione, riposo, salvataggio/ricarica durante produzione e trasporto e disponibilità esterna solo dopo consegna. Preservare logistica fisica, skill e interfaccia contestuale.
Nessuna versione o incarico esecutivo assegnato. Le regole di capienza, pieno e approvvigionamento input restano da confermare.

### C5 — Logistica produttiva in entrata e uscita (conferma 19 dicembre)
Requisito confermato, integra C1–C4: prima di avviare una lavorazione, gli input della ricetta devono essere fisicamente presenti nell'inventario interno dell'edificio produttivo. Prelievo dal deposito, carico personale, viaggio e consegna reale; la produzione usa gli input locali e deposita gli output localmente, che vengono poi ritirati e trasportati al deposito. Generalizzare il modello per le future specializzazioni senza implementarle adesso. Verificare che un ordine senza input locali non produca, che il rifornimento abiliti la lavorazione, che input e output non siano duplicati e che siano persistenti durante produzione e trasporto. Capienze, ricette, regole di rifornimento e comportamento a deposito pieno ancora da definire. Specifica GAMEPLAY_NOTES.md §21. Nessun incarico esecutivo assegnato.

## 17. Amministrazione del villaggio — checkpoint 0.60
G1 (prototipo): registro abitanti e lealtà persistenti, G2 (prototipo): tributo alimentare in natura e riserva fisica separata, G3: controllo dal totem, salvataggi e conservazione delle scorte. Specifica provvisoria GAMEPLAY_NOTES §22 e README.me; 75/75 fixture via adattatore JS. Non dichiarare complete tasse personali, economia, conseguenze della lealtà o cittadinanza. C5 risulta già implementata nella 0.55: input consegnati al laboratorio prima della lavorazione. La base economica T1–T6, C1–C5, A1–A4 è disponibile in prototipo 0.59; consolidare QA browser/mobile e bilanciamento, poi affrontare distribuzione alimentare, capacità depositi, residenze/prestigio e navigazione reale. Non riattivare automaticamente Codex.

## 18. Stoccaggio e distribuzione alimentare
S1 (0.61): capacità condivisa e pesi, S2: scarico parziale e reindirizzamento/attesa senza perdita, S3: upgrade progressivi del magazzino e indicatore, S4: compatibilità save. Implementazione prototipale con 82/82 fixture JS; ampliamento planimetrico, QA mappa reale e bilanciamento restano aperti. Prossimo incremento 0.62: distribuzione alimentare automatizzata con trasporto effettivo, assegnazioni e protezione delle riserve; non accredito comune né cibo gratuito. 0.63 navigazione reale successiva.

## 19. Distribuzione alimentare — checkpoint 0.62
F1: incarichi ricorrenti espliciti a giovani liberi; F2: priorità fame/deficit e consegne fisiche agli edifici occupati; F3: prelievo personale automatico disattivabile quando libero; F4: controllo UI, save e riserve protette. Prototipo verificato con 86/86 fixture JS; collaudo reale e bilanciamento aperti. Prossimo incremento 0.63 varo e navigazione reale (pesca costiera già disponibile).


## 20. Checkpoint integrato 0.63–0.66 — 20 dicembre 2026
Il progettista ha autorizzato la prosecuzione senza prove intermedie: unica candidata 0.66. 0.63 navigazione prototipale reale (varo/rotte locali/pesca/ritorno alla riva); 0.64 assegnazione residenze fisiche e priorità riposo, con complessi modulari esistenti; 0.65 costruzione delle 12 varianti timber e prestigio con capacità artigianale differenziata, ampliamento dei magazzini con riserva d'ingombro; 0.66 consolidamento, migrazioni e test nativi. Dettagli/provvisorietà in README.me. 92/92 test Node; browser/mappa effettiva, smartphone e bilanciamento empirico di una partita lunga ancora da verificare. Argilla/pietra generiche, nuove tipologie di espansione e navigazione di lungo raggio non introdotte. Attendere feedback del progettista sulla candidata unica prima di estendere il perimetro.
