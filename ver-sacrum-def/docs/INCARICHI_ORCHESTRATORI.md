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
- Stato: Completato
- Deploy 0.43 verificato SUCCESS: #50265094938.
- Consegna Codex (18/12/2026): [PR #129](https://github.com/CzekUns/Rtsmobile/pull/129), head `4ca59b2c5d29f1d8678f4ab95dd77759d17b00d6`; [rapporto M1](../tools/evidence/0.43-m1/README.md) e [dati dei test](../tools/evidence/0.43-m1/report.json). Node 36/36 PASS; browser 4/4 PASS su desktop/touch con entrambi gli schemi, dati geografici reali, zero errori console e richieste fallite. Limiti: gruppo da 10 verificato solo dalla fixture Node; smartphone fisico e prestazioni device non testati. Registro aggiornato sulla PR. In attesa di review Cloud; nessun merge/deploy.
- Richiesta: prendere in carico M0 e preparazione/esecuzione M1 della [roadmap Cloud](ROADMAP_ORCHESTRATORE_2026-12-17.md). Riallineare il ramo PR #129 con il main corrente, conservare tutti i fix e le voci del registro, rieseguire la suite Node estesa, predisporre preview candidata 0.43 sulla PR e collaudo browser desktop e touch. Correggere soltanto eventuali regressioni riprodotte, con fixture.
- Contesto: PR https://github.com/CzekUns/Rtsmobile/pull/129, ramo codex/ver-sacrum-early-audit, head verificato c99ca91ff1320203a26fc6d9a037c02b0441cff4, che include le correzioni Cloud ad558403da5a03f263d1cfaf42d95d4ce2d29968. Non partire dalla vecchia copia locale. Leggere review, roadmap, README.me, AGENTS.md e registro. La 0.42 pubblica non include la PR. Le fixture complete sono ora sul ramo PR.
- Vincoli: lavorare solo in ver-sacrum-def/, conservare le appendici concorrenti del registro (main e ramo), nessun force-push/reset distruttivo, nessun merge globale del branch storico. Coordinare gli altri code agent CLI già configurati e verificare ciò che fanno; se non disponibili, registrarlo e usare solo percorsi autorizzati. Non cambiare schema comandi, dati geografici, risorse o valori di bilanciamento, né avviare raccolta continuativa, specializzazioni, agricoltura, combattimento o altri nuovi sistemi. Non fare merge/deploy su main: serve gate Cloud successivo. Non pretendere una prova fisica se non disponibile.
- Criteri di completamento M0: branch aggiornato e log conservato; 35/35 o più PASS tramite Node effettivo, sintassi valida, diff circoscritto, PR pronta per revisione; candidata 0.43 con header e import cache bust coerenti, legacy invariato. Criteri M1: recuperare/adattare il test Playwright storico e provare il ciclo completo su preview candidata (desktop e landscape touch), incluso nuovo salvataggio, ordini in entrambi gli schemi, legna, cantiere di gruppo, capanne e riposo, accessi bloccati, collisioni, ingresso/uscita, ricarica. Usare dati geografici reali del progetto; riportare seed, viewport, output, screenshot, errori, SHA e percorso. Se impossibile, indicare con precisione ambiente/asset/credenziali mancanti e stato parziale senza dichiarare test passato. Un solo incarico in corso: completare o consegnare progressi verificabili, poi Proposta pronta/Bloccato. M2/M3 NON sono ancora incarichi esecutivi.
- Consegna: appendere REGISTRO_AGENTI.md, aggiornare stato della voce e link PR/commit/test; Cloud riesamina head e propone integrazione. Non marcare Completato prima di integrazione verificata.

#### Esito Cloud — 18 dicembre 2026
PR #129 integrata su main al merge ccecbfed7ca52111d10ef576163e2a10b007e1f3, dopo verifica 36/36 fixture JS, cinque casi decode da 0.42 e correzione cache shader (fc5e2bb). Deploy https://github.com/CzekUns/Rtsmobile/actions/runs/50265094938 in coda alla verifica. Stato della consegna: integrata, pubblicazione da verificare; prova fisica ancora aperta.

### VS-2026-12-18-03 — Early Game 0.44: raccolta continuativa e autonomia
- Assegnato a: Codex
- Stato: Completato
- Deploy 0.44 verificato SUCCESS: #50307809269.
- Review Cloud: 45/45 fixture JS dopo fix eea54d5 e 7e9923f; merge 3fc9ffbae35483f79470b08117dea1a495552763; Actions #50307809269 in corso. Browser precedente 4/4; riposo/reload e smartphone da verificare come indicato nel registro.
- Consegna Codex (18/12/2026): [PR #130](https://github.com/CzekUns/Rtsmobile/pull/130), head `074f564f42c3e3eda95ca1a175f0d62298323846`; [rapporto QA 0.44](../tools/evidence/0.44-targeted/README.md) e [dati dei test](../tools/evidence/0.44-targeted/report.json). Node 43/43 PASS; browser mirato 4/4 PASS su desktop/touch nei due schemi con geografia reale, zero errori console/richieste fallite. Riposo e save/reload coperti da Node, non dal browser; smartphone fisico e prestazioni device non verificati. Registro aggiornato sulla PR. In attesa di review Cloud; nessun merge/deploy.
- Presa in carico: 18/12/2026. Deploy 0.43 run #50265094938 SUCCESS; header pubblico 0.43 e import `?v=043` verificati. Base `main` 3b25a6cb224889045113ecb8278d7e47b7b9a336; worktree separato `codex/vs-044-wood-loop`. Coding delegato a CLI; PR e test da pubblicare.
- Richiesta: dopo aver verificato che la 0.43 è effettivamente pubblicata (header e moduli aggiornati), implementare una sola nuova meccanica: ordine persistente di raccolta della legna che ripete autonomamente cicli di lavoro, riposo e ripresa. Non ripetere l'intero audit M0/M1 se non ci sono regressioni. Il progettista ha autorizzato il passaggio a nuove meccaniche Early Game; questo è il primo incremento proposto da Cloud, coerente con stamina e autonomia dei villager.
- Base: main dopo merge PR #129 ccecbfed7ca52111d10ef576163e2a10b007e1f3; leggere README.me, AGENTS.md, REGISTRO_AGENTI.md, GAMEPLAY_NOTES.md e roadmap Cloud. Lavorare su un nuovo ramo dedicato da main aggiornato, non sul vecchio ramo audit. Se deploy fallisce, documentare causa, coordinare correzione minima con Cloud e non integrare 0.44 prima della baseline pubblicata.
- Specifica provvisoria: un ordine contestuale su bosco avvia avvicinamento e cicli consecutivi di raccolta. Conservare costo temporale e rendimento esistenti (4 secondi, massimo 5 legna/ciclo, limite zona 20, cooldown 5 minuti), consumo stamina solo per lavoro, HP separati. Ogni ciclo completato accredita risorsa e skill una sola volta. A stamina zero mantenere destinazione, ciclo residuo e intento di raccolta; cercare riparo, altrimenti recuperare a terra, poi riprendere automaticamente. Non richiedere nuovi tap per ogni ciclo. Con zona esaurita terminare l'ordine in modo esplicito, segnalando la causa; non inventare migrazione verso altri boschi, attesa infinita o rigenerazione accelerata. Questa regola di esaurimento è un default temporaneo, non bilanciamento definitivo. Ordine esplicito di stop o riassegnazione interrompe la raccolta, deselezione no; non riprendere un ordine annullato dopo riposo. Gruppi rispettano destinazioni distinte e cap di zona condiviso.
- UI: mostrare nella scheda contestuale raccolta in corso, riposo/ordine sospeso ed eventuale esaurimento; nessun nuovo menu globale o redesign. Mantenere entrambe le modalità comandi. Non modificare terreno, numero iniziale, statistiche, tempi, catalogo, specializzazioni, agricoltura o combattimento.
- Test: aggiornare fixture che assumono un singolo ciclo senza indebolire le verifiche di risorse, skill, collisioni e cantieri. Verificare almeno due cicli automatici, esaurimento concorrente zona, stop/riassegnazione, deselezione, riposo esterno/interno e ripresa di ciclo parziale, save/reload durante raccolta e riposo senza doppio accredito, compatibilità save 0.43 (specificare migrazione ordini legacy se necessaria), più raccoglitori senza sovrapposizioni. Usare tick a frequenze diverse; eseguire suite Node e test browser mirati su mappa reale desktop e touch nei due schemi. Non dichiarare test fisico se non svolto.
- Consegna: candidata 0.44 su PR separata, import versionati coerentemente, nessun merge/deploy autonomo. Aggiornare README.me per la nuova regola se implementata, appendere registro con decisioni, SHA e test effettivi. Coordinare gli agenti CLI disponibili. Proposta pronta solo con evidenze; Bloccato se manca un prerequisito. Nessun ulteriore sviluppo oltre questo incarico senza nuova indicazione.

### VS-2026-12-18-04 — Early Game 0.45: costruzione cooperativa delle capanne
- Assegnato a: Codex
- Stato: Integrata da Cloud nella 0.52 — QA browser residua, non riprendere vecchio incarico
- Richiesta: dopo verifica della pubblicazione 0.44, estendere il sistema già implementato di squadra di costruzione agli ampliamenti e miglioramenti delle singole capanne nel lotto residenziale. È una prosecuzione circoscritta della richiesta del progettista di assegnare più paesani alla costruzione e della crescita progressiva degli alloggi prevista dal game designer. Non introdurre nuovi sistemi di economia o specializzazione.
- Base: main aggiornato dopo merge #130 3fc9ffbae35483f79470b08117dea1a495552763. Verificare Actions #50307809269/header pubblico 0.44, correggere eventuali regressioni con priorità. Leggere AGENTS.md, README.me, registro e roadmap. Ramo dedicato, nuovo PR. Conservare tutte le correzioni Cloud e le 45 fixture.
- Specifica: oggi housingJob ha builderId singolo. Estendere con squadra e contributi effettivi sul modello dei cantieri; un solo lavoro attivo per lotto, un solo costo per aggiunta o upgrade. Selezione di gruppo con almeno un qualificato per avviare; aiutanti aggiunti tramite ordine contestuale al lotto durante lavoro attivo (distinguere ingresso da assistenza: fornire comando esplicito nella scheda se serve a evitare ambiguità; non togliere la possibilità di entrare/riposare). Ogni operaio lavora solo dopo arrivo in posizione distinta, contribuisce al progresso durante lavoro effettivo, riposa e riprende se esaurito, guadagna skill una sola volta al completamento se ha contribuito. Rimuovere/ridirigere un lavoratore non annulla il job degli altri; senza operai job sospeso, riprendibile; annullamento esplicito rimborsa una volta. Completamento libera ordini attivi/sospesi di quel job. Preservare capienza, accessi alle capanne e ciclo di recupero mentre il lavoro è attivo. Migrare housingJob legacy builderId singolo senza perdere progresso o risorse. Non modificare durata unitaria, costi, capienza, catalogo, numero iniziale, terreno o controlli. Usare modello esistente, niente nuovo menu globale.
- Test: 45 fixture precedenti preservate o aggiornate solo quando l'assunzione singolo builder è superata. Nuovi test per avvio con gruppo, aggiunta/rimozione e stop/ripresa, accelerazione teorica in base al lavoro effettivo, costo unico, skill dei contributori, riposo/ingresso durante lavori, capacità e accessi, ricarica durante job e riposo, migrazione save 0.44, nessun overlap. Node e browser mirato desktop/touch nei due schemi con mappa reale; aggiornare setup raccolta del test storico quando necessario senza indebolire le verifiche. Controllare anche ciclo riposo/ripresa e reload della 0.44 se riproducibili durante questa prova. Smartphone fisico non dichiarato verificato se non svolto.
- Consegna: candidata 0.45, import cache bust coerenti, nuova PR senza merge/deploy autonomo. Aggiornare README.me e appendere REGISTRO_AGENTI.md, riportare SHA, output e limiti. Delegare agli agenti CLI disponibili e controllarne i risultati. Stato Proposta pronta solo con evidenze, Bloccato se manca prerequisito. Nessuna altra nuova feature.

### VS-2026-12-18-05 — Prototipo logistica fisica L1–L3
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #131, collaudo residuo rinviato
- Richiesta del progettista: Cloud implementa l'aggiornamento GAMEPLAY_NOTES §9 e EARLY_GAME_ROADMAP §10; Codex e agenti CLI collaudano la proposta. Incarico 04 separato, sospeso prima della presa in carico per evitare sovrapposizioni; non cancellato. Valori numerici e migrazione ancora aperti: prototipo isolato su ramo, nuove partite con logistica, vecchie partite mantenute in modalità legacy, nessun merge automatico. Non anticipare altri materiali o sistemi. La consegna QA sarà voce separata.

- Consegna Cloud: [PR #131](https://github.com/CzekUns/Rtsmobile/pull/131), ramo `cloud/ver-sacrum-logistics`, head 6bb1b8205f27d2117acb44e4f1e6a3e1e74911c6. Candidata 0.46, distinta dalla 0.45 riservata alla cooperazione residenziale. README.me §14 e registro sul ramo. Smoke sintetico singolo lavoratore PASS: 20 legna depositate attraverso viaggi con capacità 4, 5 consegnate al cantiere prima della costruzione, 15 residue; nessun accredito globale. 45/45 fixture precedenti tramite adattatore JS, sintassi e DOM verificati. Non testato browser; 0.44 pubblica invariata.

### VS-2026-12-18-06 — QA indipendente della logistica fisica 0.46
- Assegnato a: Codex
- Stato: Sospeso — quote ridotte; integrata con QA Cloud parziale autorizzata dal progettista
- Richiesta del progettista: Cloud ha svolto implementazione; Codex orchestra gli agenti CLI disponibili per collaudo indipendente, revisione tecnica e correzione di regressioni riprodotte, non per riscrivere il gameplay. Leggere AGENTS.md, GAMEPLAY_NOTES.md §9, EARLY_GAME_ROADMAP.md §10, README.me §14 sulla candidata e REGISTRO_AGENTI.md. Base effettiva da recuperare: PR #131, `cloud/ver-sacrum-logistics`, head 6bb1b8205f27d2117acb44e4f1e6a3e1e74911c6 o eventuale successiva head verificata. Usare worktree separato. Non partire dal main 0.44 per i test della candidata. Coordinare Freebuff/OpenCode/Antigravity o altri CLI effettivamente disponibili; registrare chi fa cosa. Conservare il lavoro di Cloud e i salvataggi legacy. Non riattivare VS-2026-12-18-04 durante questo incarico.
- Prima verifica: suite Node esistente (45 fixture); node --check; diff check; revisione del modello di conservazione delle quantità e dei percorsi, senza cambiare costi/bilanciamento. Il main ha modifiche documentali concorrenti; se occorre riallineare il ramo, preservare tutte le appendici e non fare reset/force push. Non interpretare la bozza PR come autorizzazione al merge.
- Nuove fixture obbligatorie: creazione punto gratuito su terreno valido, rifiuto senza punto e con punto irraggiungibile, capacità monotona con STR e limite di carico, fatica relativa a parità di percorso/carico, nessuna legna spendibile globalmente, raccolta/deposito solo all'arrivo, più viaggi con cap 20 della zona; concorrenza 2–5 raccoglitori e 2–5 costruttori, più punti e cantieri con scorte contese, nessuna risorsa negativa o duplicata, niente avanzamento prima della consegna completa, attesa e ripresa quando arrivano materiali, annullamento senza rimborso virtuale, stop/riassegnazione mantenendo il carico, esaurimento stamina e riposo/ripresa in raccolta/trasporto/cantiere, accessi bloccati, collisioni e ricalcolo bounded; capanne e upgrade singolo lavoratore, ingresso/riposo; encode/decode durante ciascuna fase, validazione riferimenti/quantità, conservazione esatta del salvataggio legacy. Testare comportamenti a diverse frequenze, non indebolire i 45 test precedenti per farli passare. Ricercare casi di attesa infinita o scarico da posizione errata; non simulare successo.
- Browser con mappa reale: desktop e touch landscape, schemi Seven Kingdom e Ver Sacrum; nuova partita, designazione punto a terra, visibilità/selezione scorte e carichi individuali, raccolta, trasferimenti reali, piazzamento cantiere e approvvigionamento completo, costruzione, stop/reload/riposo, ripresa partita legacy separata e nuova partita che non sovrascrive la vecchia. Aggiornare runner storico o creare uno mirato; conservare report, seed, viewport, errori console e richieste fallite. Misurare prestazioni solo se effettivamente testate; dichiarare se smartphone fisico non disponibile.
- Vincoli: correzioni minime con fixture; numeri, scelte di capienza, comportamento annullamento e riposo sono provvisori documentati, non bilanciamento definitivo. Se serve una decisione nuova, segnalarla invece di inventare regole. Non introdurre altri materiali, magazzini costruiti, nuove specializzazioni, agricoltura o cooperazione delle capanne. Nessun merge/deploy. Se un caso non può essere verificato, motivare il blocco e indicare esattamente il punto.
- Consegna: mantenere PR #131 come proposta o aprire PR di fix verso ramo candidato se necessario; pubblicare test e report, aggiornare stato e registro con SHA reali, agenti coinvolti, risultati, problemi e prossimo passo. Stato Proposta pronta solo con evidenze indipendenti; Bloccato in caso di prerequisito mancante. Cloud riesaminerà prima dell'integrazione.

### VS-2026-12-18-07 — Candidata 0.47: totem neutro e fondazione
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #132, collaudo residuo rinviato
- Richiesta del progettista: implementare direttamente V2 (GAMEPLAY_NOTES §10); non sovrapporsi a QA 0.46 (VS-06). Ramo dedicato cloud/ver-sacrum-village-047 derivato dalla head 6bb1b8205f27d2117acb44e4f1e6a3e1e74911c6 della PR #131, nuova PR stacked verso cloud/ver-sacrum-logistics. Prima di integrare riallineare alle correzioni QA e main; nessun deploy autonomo. Codex mantiene la priorità VS-06. Valori costo/tempo e politica nome/confine provvisori documentati. Niente sentieri, Agilità, magazzini, religioni o combattimento in questa fase.

- Consegna: [PR #132](https://github.com/CzekUns/Rtsmobile/pull/132), head 86bdb47b9253e7d5dfa4913b2585fbcb0b4b511b, ramo cloud/ver-sacrum-village-047 verso cloud/ver-sacrum-logistics. 47/47 fixture tramite adattatore JS, smoke sintetico, sintassi e DOM verificati. Non browser/Node nativo. 10 legna/30 s provvisori; fondazione al completamento, area 20×20, nome persistente, piazza aperta salvo palo, un solo villaggio. Nessun merge/deploy.

### VS-2026-12-18-08 — QA indipendente fondazione 0.47
- Assegnato a: Codex
- Stato: Sospeso — collaudo residuo sulla 0.47 integrata
- Richiesta: dopo consegna QA della 0.46 e via libera Cloud, riallineare PR #132 alle correzioni logistica effettive, poi collaudare la fondazione. Se main/logistica avanzano preservare tutte le appendici di documentazione e registro, evitare force-push; coordinare con Cloud prima di eventuale cambio base della PR. Non alterare la PR #131 mentre i suoi test sono in corso. Il nuovo incarico non sostituisce VS-06. Nessun merge/deploy autonomo.
- Base: cloud/ver-sacrum-village-047 head 86bdb47b9253e7d5dfa4913b2585fbcb0b4b511b, leggere README.me §15 del ramo e GAMEPLAY_NOTES §10 su main. Verificare che i fix logistica siano inclusi e che il numero di versione/cache sia coerente. Non ripetere tutte le prove browser logistica se già documentate sul codice identico, ma rieseguire la suite Node consolidata.
- Test: 47 fixture attuali più test QA logistica; nessun villaggio prima del completamento; validazione terreno 2×2, acqua/bosco/lotto occupato/unità/deposito, richiesta di legna depositata, trasporti concorrenti e multi-viaggio, progresso zero prima della consegna, annullamento senza duplicazioni; unico totem, nome persistente e validazione salvataggio, area esatta 20×20 e inclusione/esclusione ai confini (solo edifici preesistenti completamente compresi), nessun ingresso/gestore, cammino sulla piazza e ostacolo del palo, riposo/ricarica durante approvvigionamento e lavoro, compatibilità legacy. Browser desktop e touch landscape in entrambi gli schemi, con geografia reale; verificare modello, pendenze, ghost, nome e comandi senza regressioni. Registrare risultati e limiti.
- Vincoli: correzioni minime riprodotte, valori provvisori immutati salvo necessità concordata, nessun sentiero, Agilità, religione, magazzino o altro sistema. Pubblicare report/fixture e aggiornare registro sul ramo; attendere revisione Cloud. Non avviare prima del rilascio del gate.

#### Esito integrazione Cloud — 18 dicembre 2026
Su autorizzazione esplicita del progettista, durante standby Codex: PR #131 merge aaed7697efe696cc4d763b59d8e4c896862736e2, PR #132 retarget main e merge ff84bbd3d02e6a016ed92ff01da9d8371409e357. 47/47 fixture con adattatore JS, smoke precedenti e test sintetici concorrenti; browser/Node nativo e smartphone non verificati. Documenti riconciliati senza perdita di appendici. Deploy #50343386494 pending alla verifica. VS-06/08 sospesi: quando Codex torna disponibile, leggere il main aggiornato e attendere incarico nuovo mirato ai test residui, non riprendere i vecchi rami o duplicare i merge. VS-04 resta sospeso; nessun nuovo sviluppo assegnato.

### VS-2026-12-19-09 — Candidata cumulativa 0.52 (Cloud)
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #135, deploy da verificare; QA residua
- Mobilità, pietra, magazzini, capanne cooperative (recupero VS-04), complessi residenziali di base e attributi strutturali neutri. Ramo cloud/ver-sacrum-mobility-stone-051; 63/63 fixture JS, sintassi/DOM verificati; no browser o Node nativo. Parametri provvisori documentati nel README.me e nel registro. T1–T6 e A1–A4 restano da sviluppare secondo regole approvate, non inventare valori. Codex sospeso; non avviare vecchi incarichi.

- Esito VS-09: PR #135 merged, 28d640c9bf0b53d636e3174b33e8ad4fd6360015, deploy #50466800881 inizialmente in coda. 63/63 fixture JS; collaudo browser da riprendere su main aggiornato. Non riattivare automaticamente Codex.

### VS-2026-12-19-10 — Artigianato e attrezzature 0.55
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #136, deploy da verificare; QA residua
- T1/T2/T4/T5/T6; pratica iniziale, qualifica, laboratorio gestito, produzione di cinque categorie e deposito/prelievo fisici, fibre. T3 parziale: attrezzi trasportabili, attività alimentari ancora assenti. Ramo cloud/ver-sacrum-craft-055. 67/67 fixture JS, sintassi/DOM verificati; inclusa coda con deposito interno C1–C4; QA browser ancora aperta, valori e ricette provvisori documentati. Codex sospeso.

- Esito VS-10: PR #136 merged, 196db2dad949c84c1114351f21f77b531596ea9d, deploy #50468401340 inizialmente pending. C1–C4 integrate; T3/A1–A4 ancora da completare. Nessuna riattivazione Codex.

### VS-2026-12-19-11 — Fauna e alimentazione 0.58
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #137, deploy da verificare; QA residua
- A1–A3 prototipali e T3 caccia/pesca: fauna locale, raccolta spontanea, caccia/pesca/molluschi, trasporto e consumo razioni, fame non letale, residenti. Ramo cloud/ver-sacrum-food-058. 70/70 fixture JS; sintassi/DOM verificati. Densità, rese, peso e fame provvisori; pesca costiera, navigazione non implementata. A4 e attrezzi agricoli ancora aperti. Codex sospeso.

- Esito VS-11: PR #137 merged, c90ab7552407eabcb0123652bddcee5211c30eb5, deploy #50469487640 inizialmente in_progress. A1–A3 prototipali, A4 ancora da completare; QA browser aperta.

### VS-2026-12-19-12 — Prime coltivazioni 0.59
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #138, deploy #50470220449 success; QA browser residua
- A4 e T3 residua: sementi, semina con attrezzi, maturazione, raccolta con ceste, risemina e logistica. Ramo cloud/ver-sacrum-farms-059. 72/72 fixture JS, sintassi/DOM verificati; QA reale aperta. Ricette/tempi/resi provvisori. Tasse/lealtà ancora senza regole, non dichiarare concluse. Codex sospeso.


**Esito VS-12:** 0.59 — PR #138 integrata in main (`2288e05f74c7e8b6922e49e8960fd8a2a0c8fe6d`); deploy Pages #50470220449 concluso con successo. Suite logica 72/72 tramite adapter JS; sintassi e riferimenti DOM verificati. Browser/mobile e Node nativo non verificati. Parametri agricoli provvisori; tasse/lealtà non definite, navigazione/varo reale, bilanciamento e rifiniture ancora aperti.

### VS-2026-12-19-13 — Amministrazione del villaggio 0.60
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #139, deploy completato con successo; QA residua
- Ripresa dalla 0.59 già pubblicata, C5 verificata nel codice. Registro abitanti, lealtà e tributo in natura prototipali dal totem, riserva locale senza trasferimenti virtuali. Ramo cloud/ver-sacrum-governance-060. 75/75 fixture via adattatore JS, sintassi/DOM verificati; QA browser/mobile e Node nativo aperta. Valori e regole provvisori documentati, niente economia monetaria o sanzioni. Codex rimane sospeso.

- Esito VS-13: PR #139 merged, 2ee5a22c3c0ba4e28766a5518b16ffa131beeba3, deploy #50474713743 completato con successo. 75/75 fixture JS; collaudo browser/mobile e bilanciamento ancora aperti. Non riattivare automaticamente Codex.

### VS-2026-12-19-14 — Magazzini e stoccaggio 0.61
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #140, deploy completato con successo; QA residua
- Ramo cloud/ver-sacrum-storage-061. Capienze ponderate, scarichi parziali, attesa/reindirizzamento, upgrade sullo stesso pad, UI riempimento, eccedenze conservate. 82/82 fixture JS, sintassi/DOM verificati; QA reale aperta. Codex sospeso.

- Esito VS-14: PR #140 merged, 6f5e5a0673f8deae08f59a361992f65aba7c89cb, deploy #50478047094 completato con successo. 82/82 fixture JS; collaudo browser/mobile e bilanciamento aperti. Prossimo incremento 0.62. Non riattivare automaticamente Codex.

### VS-2026-12-19-15 — Distribuzione alimentare 0.62
- Assegnato a: Orchestratore Cloud
- Stato: Integrata — PR #141, deploy completato con successo; QA residua
- Ramo cloud/ver-sacrum-food-distribution-062. Incarichi alimentari ricorrenti, prelievo personale da libero, priorità fame e deficit, consegne fisiche e riserve escluse. 86/86 fixture JS, sintassi/DOM verificati; QA reale aperta. Codex sospeso.

- Esito VS-15: PR #141 merged, 685c42ff2c5566d54cb0ecdc8419b5681a7d393c, deploy #50497094183 completato con successo. 86/86 fixture JS; collaudo browser/mobile e bilanciamento aperti. Prossimo incremento 0.63. Non riattivare automaticamente Codex.
