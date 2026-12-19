# Ver Sacrum DEF — Appunti gameplay e roadmap integrazioni

> 12 dicembre 2026 | Documento di progettazione in evoluzione

Scopo: raccogliere le decisioni espresse dal progettista nella discussione dell’11–12 dicembre 2026. Non costituisce un ordine di implementazione. La sequenza delle integrazioni e le priorità della roadmap saranno definite successivamente.

## 1. Personaggi iniziali

La partita inizia con N giovani, ciascuno con livelli delle skill assegnati casualmente. Il numero N e la distribuzione dei livelli iniziali non sono ancora definiti.

## 2. Sistema delle skill

Ogni skill ha un livello individuale, con cap attuale a 100,00 e precisione di due decimali. Ogni skill ha un avanzamento di livello proprio. Il Total Level è la somma dei livelli di tutte le skill del personaggio, non una media. Non è stato stabilito un cap complessivo del Total Level.

## 3. Statistiche primarie

Le statistiche primarie inizialmente previste sono Forza (STR), Intelligenza (INT) e Stamina (STA). Ciascuna ha per ora un cap a 100 e utilizza valori interi, senza decimali. Le statistiche sono distinte dalle skill.

## 4. Attributi derivati

Gli attributi derivati non sono skill. Il primo attributo previsto è HP (punti vita), derivato da Forza e Stamina. La formula esatta e gli altri attributi devono ancora essere definiti.

## 5. Sistema degli edifici

### 5.1 Edifici neutri e caratteristiche costruttive

Gli edifici generici vengono costruiti scegliendo materiale (ad esempio legno o pietra), grandezza (piccolo, medio, grande) e prestigio o qualità (economico, medio, ricco). La destinazione d’uso non è fissata alla costruzione: dipende dal villager che gestisce l’edificio e dalla sua specializzazione.

Esempi: un villager specializzato come fabbro adibisce l’edificio a fucina; un villager specializzato nelle arti militari lo adibisce a scuola militare. La destinazione è quindi legata alla gestione e non necessariamente permanente. Le regole di assegnazione e cambio di funzione sono da definire.

### 5.2 Espansioni

Alcune strutture possono ricevere espansioni, ad esempio una torretta, un campo adiacente, una recinzione esterna o un secondo padiglione adiacente. Compatibilità, costi e condizioni delle espansioni rimangono da definire.

### 5.3 Costruzioni specifiche ed elementi esterni

Le costruzioni a funzione prestabilita sono distinte dagli edifici neutri: fortificazioni in generale, mura, torri e altri elementi esterni come pozzi e totem. L’elenco non è esaustivo.

### 5.4 Strutture agricole

I campi coltivati sono tipi di edifici a sé e devono seguire la struttura agricola già presente nel codice. Esempi: campo seminato e albereto. Resta da decidere se l’albereto sia una costruzione agricola o una risorsa già presente sul terreno da sfruttare. La compatibilità con il codice esistente dovrà essere verificata prima dell’integrazione.

## 6. Interfaccia utente

### 6.1 Plancia minimalista

La plancia deve contenere esclusivamente ciò che è realmente necessario, privilegiando la visibilità della mappa e la facilità d’uso. Quando non è selezionato nulla, restano solo i comandi generali indispensabili. L’interfaccia riprende l’esperienza degli altri RTS, anche su smartphone orizzontale.

### 6.2 Schede contestuali

Tutte le informazioni e le azioni vengono raccolte nelle schede delle unità e delle strutture, visualizzate solo quando l’elemento è selezionato. Le schede possono essere ampie: la leggibilità non deve essere sacrificata per ridurre le dimensioni del pannello.

Scheda villager: statistiche, skill, attributi e azioni disponibili secondo le sue capacità. Scheda edificio: caratteristiche, destinazione d’uso, gestione, attività ed eventuali espansioni. Scheda costruttore: costruzioni realizzabili. Per accedere alle costruzioni bisogna selezionare un costruttore; non deve esistere un menu di costruzione generico sempre visibile sulla plancia.

## 7. Sistema di controllo e selezione

### 7.1 Smartphone e tasto MOD

Il tasto MOD viene mantenuto dall’esperienza degli altri RTS e svolge la funzione del tasto destro del mouse. Senza MOD, quando non ci sono unità selezionate, un tap seleziona una singola unità oppure un edificio. Tenendo premuto MOD e trascinando si attiva un riquadro di selezione multipla. MOD + tap singolo deseleziona ciò che era selezionato (interpretazione del refuso «se selezionare» nella dettatura, già esplicitata negli appunti della discussione).

### 7.2 Ordini contestuali

Quando una o più unità sono già selezionate, il tap successivo senza MOD sulla mappa o su un elemento è un comando di interazione con il bersaglio, non una sostituzione automatica della selezione. Il gioco interpreta l’azione in base alla natura del bersaglio e alle capacità delle unità.

Esempio 1: tap su un villager, poi tap su un edificio, entrambi senza MOD: il villager entra nell’edificio.

Esempio 2: tap su una propria unità, poi tap su un’unità avversaria, entrambi senza MOD: attacco.

Esempio 3: MOD premuto e trascinamento del riquadro per selezionare dieci unità; rilascio del MOD, quindi tap sul terreno: movimento di gruppo verso il punto indicato. Se il tap successivo è su un’unità avversaria: attacco di gruppo.

### 7.3 PC

Su PC le stesse logiche sono gestite dai tasti del mouse: sinistro equivalente al tap senza MOD; destro equivalente al tap con MOD; trascinamento con il destro equivalente alla selezione multipla. Questa mappatura è la conseguenza dell’equivalenza MOD–tasto destro indicata dal progettista.

## 8. Questioni aperte e roadmap

Da definire: numero di giovani iniziali, distribuzione casuale e catalogo delle skill, progressione di skill e statistiche, formula HP e ulteriori attributi; regole di cambio funzione degli edifici, materiali e prestigi disponibili, compatibilità e costi delle espansioni, gestione dell’albereto; contenuti esatti e disposizione delle schede, comportamento delle selezioni nei casi non ancora discussi, ulteriori interazioni contestuali.

Le aree di integrazione individuate sono personaggi e skill, statistiche e attributi, edifici e agricoltura, interfaccia contestuale, controlli smartphone e PC. Non è stato ancora approvato un ordine di implementazione, né una tempistica. Non introdurre meccaniche non concordate; attendere ulteriori indicazioni prima di modificare il gameplay.

## 9. Logistica fisica delle risorse — decisioni del 18 dicembre 2026

Origine: partita testuale di progettazione dell'early game. Queste decisioni del progettista sostituiscono il modello provvisorio di inventario comune descritto nella roadmap P4–P6 e presente nella 0.44. Sono requisiti di design da integrare in una fase successiva, non funzionalità già implementate.

- **Nessun inventario comune:** le risorse raccolte devono essere localizzate. Esistono inventari personali dei villager, inventari dei punti di raccolta e materiali fisicamente consegnati ai cantieri. Eventuali totali riepilogativi sono informazioni derivate, non risorse spendibili da un magazzino virtuale.
- **Punto di raccolta a terra:** prima di raccogliere per l'insediamento il giocatore designa un'area di terreno dove poggiare le cose. Non è un edificio e non richiede costruzione. Senza punto di raccolta i villager non possono depositare quanto trasportano. Non confondere tale punto con un magazzino costruito.
- **Trasporto personale:** la raccolta alimenta il carico individuale. La Forza determina il peso massimo trasportabile; aumentando la Forza aumenta la capacità. Il carico non può eccedere tale capacità.
- **Stamina sotto carico:** il trasporto aumenta l'affaticamento al crescere della percentuale di riempimento (peso trasportato / capacità individuale). A pieno carico l'affaticamento relativo è massimo; a parità di peso un villager più forte è meno carico in proporzione. Non confondere stamina con HP. Formula, unità di peso e coefficienti non definiti.
- **Approvvigionamento obbligatorio per nuove costruzioni:** dopo aver designato il cantiere, i villager incaricati si recano ai punti di raccolta, prelevano i materiali entro il proprio limite di trasporto, li portano e li depositano fisicamente nel cantiere. Possono essere necessari più viaggi e più villager. La fase di approvvigionamento precede il lavoro costruttivo: non si costruisce attingendo a una riserva globale, non si teletrasportano materiali. Il cantiere tiene traccia dei fabbisogni e delle consegne. La distanza fra deposito e cantiere assume valore strategico.
- **UI:** informazioni su carico personale, scorte di un punto e materiali richiesti/consegnati dal cantiere nelle rispettive schede contestuali. Plancia sempre minimalista.

Questioni aperte, da discutere durante la partita testuale: comando e modalità di designazione del punto, dimensione e capienza, punto misto o specifico per risorsa, formula Forza→peso, peso unitario dei materiali, curva di affaticamento e consumo a vuoto, comportamento con carico pieno o deposito assente/pieno, scelta del deposito, prenotazioni e gestione delle consegne concorrenti, regola di avvio lavori a materiali completi o per sottofasi, annullamento e destinazione dei materiali residui, applicabilità a upgrade/ampliamenti, migrazione delle partite con riserva globale. Nessun esempio numerico discusso in chat è un valore approvato.

## 10. Fondazione del villaggio e totem — decisioni del progettista

- Il punto di raccolta a terra può essere ampliato/evoluto in magazzino. Non è necessario avere subito un edificio di deposito.
- Dopo aver raccolto la legna, i giovani possono piazzare un totem neutro. Il piazzamento/fondazione del totem costituisce l'atto di fondazione del villaggio e abilita l'assegnazione di un nome. Prima del totem, le costruzioni e i depositi non costituiscono ancora un villaggio fondato.
- Il totem è il centro del villaggio e rappresenta la futura componente religiosa. Inizialmente è neutro; in futuro saranno possibili tipi differenti. Anche il totem può evolvere. Non introdurre ora religioni, culto, bonus o livelli specifici non concordati.
- Lotto del totem: 2×2 tile interamente liberi e calpestabili prima del piazzamento, con totem al centro e terra battuta circostante. Con tile attuali da 5 m, il lotto è 10×10 m.
- Area iniziale: 20×20 tile centrati sul totem (100×100 m con la griglia attuale). Al piazzamento del totem tutte le costruzioni già presenti nell'area vengono collegate automaticamente mediante piccoli sentieri di terra battuta. I villager prediligono questi percorsi perché permettono maggiore velocità di cammino. L'area è una superficie quadrata complessiva, non un raggio di 20 tile.
- Da definire: costo e modalità effettiva di realizzazione del totem, tempo/nome iniziale, gestione di più villaggi, regole di confine, collegamento di nuove costruzioni dopo la fondazione, percorso e aggiornamento dei sentieri, ostacoli, evoluzioni del totem e del deposito. Non assumere funzioni amministrative o territoriali ulteriori.

## 11. Agilità e velocità di movimento

Aggiungere Agilità alle statistiche primarie. La velocità di cammino cresce in proporzione all'Agilità e diminuisce in funzione della percentuale di riempimento della capacità di trasporto individuale (peso / capacità), non del peso assoluto. La terra battuta aumenta la velocità rispetto al terreno naturale. Il pathfinding deve prediligere i sentieri in funzione del vantaggio di percorrenza, senza obbligare a deviazioni arbitrarie. Restano valide le decisioni sulla stamina sotto carico del §9. Proposta coerente con le altre stat, non ancora specificata esplicitamente: Agilità intera 0–100. Formula di velocità, moltiplicatori, limiti e valori iniziali ancora da definire; nessun coefficiente illustrativo della chat è approvato.

## 12. Attributi strutturali degli edifici

Ogni costruzione di base possiede una tipologia di materiale che determina la solidità strutturale e quindi la difesa dell'edificio. Gli HP strutturali dipendono sia da tale valore sia dalla grandezza. Materiale, dimensione e prestigio devono avere significato nel gameplay oltre all'aspetto. La relazione specifica fra prestigio e attributi, le formule di difesa/HP, la solidità dei diversi materiali e le regole applicabili a strutture speciali rimangono da definire. Non introdurre un sistema di combattimento o danni agli edifici in questa fase di progettazione.

## 13. Risorse primarie e utensili — 18 dicembre 2026
- I giovani raccolgono legna a mani nude nel bosco, aumentando la skill relativa. Introdurre raccolta della pietra con lo stesso ciclo logistico fisico: inventario personale, trasporto e deposito nel punto di raccolta.
- Legna e pietra costituiscono i primi materiali per strumenti e costruzioni. Da definire fonti esatte della pietra, skill, ricette, fabbricazione, effetti degli utensili, pesi, costi e rendimenti. Non introdurre altri materiali o professioni senza decisione.

## 14. Totem come centro gestionale e strutture residenziali modulari
- Il totem è il neurone centrale del villaggio. Tutte le costruzioni realizzate nell'area 20×20 tile centrata sul totem appartengono al villaggio e seguono la sua sorte, anche quelle costruite dopo la fondazione. Questa decisione aggiorna la regola provvisoria 0.47 che associa soltanto le costruzioni presenti alla fondazione. Le conseguenze di distruzione, perdita, conquista, confini parziali o sovrapposti restano da definire: non assumere distruzione automatica.
- Il totem è il luogo di gestione delle tasse e della loyalty (lealtà) degli abitanti, oltre all'identità e al nome del villaggio. Tasse, unità di pagamento, formula e ambito della loyalty, effetti e modalità di gestione sono ancora aperti. Non anticipare economia monetaria, politica o combattimento.
- Le abitazioni hanno un cap e una doppia funzione: riposo dei lavoratori e contenitore di abitanti inerti, disponibili per essere impiegati nei lavori. Distinguere riposo temporaneo con ordine sospeso da inattività residenziale senza ordine. Non confondere gli abitanti inerti con nuovi spawn o reclutamento automatico.
- La struttura residenziale deve poter essere ampliata tile dopo tile, come un complesso abitativo unico; può quindi svolgere anche il ruolo residenziale del villaggio ispirato a Seven Kingdoms, senza sostituire il totem quale centro gestionale. Riutilizzare il lotto abitativo e le capanne esistenti, preservare capienza e recupero stamina; numero di capanne per tile e cap esistente sono baseline tecnica, non nuovi valori approvati. Adiacenza e aggregazione dei tile sono la proposta di rappresentazione; forma, cap per livello, occupazione, assegnazione/rientro, residenza permanente, nascita/reclutamento e rapporti fra riposo e popolazione inerte sono da definire.

## 15. Alimentazione e risorse spontanee — 18 dicembre 2026

Decisione del progettista dalla partita testuale: l'approvvigionamento alimentare è la prossima necessità fondamentale del villaggio. Tre fonti iniziali:
- **Caccia:** branchi di animali selvatici allo stato brado, distribuiti in zone e quantità verosimili per l'Italia dell'ambientazione (circa 1000 a.C.). Non disseminare animali arbitrariamente o uniformemente sulla mappa. Specie, habitat, densità, dimensioni dei gruppi e dinamica di movimento da studiare prima di fissare valori.
- **Risorse marine:** pesca e raccolta di molluschi dal mare, coerenti con disponibilità e accessibilità della costa. Modalità di pesca, strumenti e specie da definire; non assumere imbarcazioni disponibili all'inizio.
- **Piante selvatiche:** colture spontanee da individuare e raccogliere; possibilità di avviare l'agricoltura a partire dalle piante selvatiche. Non dare per scontati semi, campi o colture domestiche iniziali. Meccanismo di passaggio dalla raccolta alla coltivazione da definire.

Il cibo deve seguire la logistica fisica già concordata: carico individuale, trasporto e deposito localizzato, senza inventario comune spendibile. Da decidere necessità alimentari per individuo, frequenza di consumo, fame, effetti della carenza, modalità di consumo e distribuzione (anche agli abitanti inerti), commestibilità e preparazione, conservazione, deperimento, attrezzature necessarie, rischi della caccia, rigenerazione delle risorse e stagionalità. Non fissare formule, specie o sistemi di caccia/agricoltura senza ulteriore progettazione.

## 16. Attrezzature funzionali e produzione artigianale — 18 dicembre 2026

Decisioni del progettista: evitare la proliferazione degli item; rappresentare gli utensili con categorie funzionali aggregate, senza simulare per ora ciascun tipo di attrezzo.
- Caccia: richiede armi da caccia, categoria unica che rappresenta archi, frecce e lance; prodotte con legna e pietra. Non introdurre munizioni o ricette separate per ciascuna arma.
- Pesca: richiede reti e barche. Ricette, materiali, capacità e distinzione fra pesca e raccolta costiera dei molluschi ancora da definire.
- Raccolta delle colture: richiede ceste. Agricoltura: richiede la categoria generica attrezzi agricoli, senza distinguere zappe, forconi ecc.
- Le attrezzature sono prodotte da un artigiano mediante la relativa abilità. Non sono disponibili automaticamente. Applicare la logistica fisica delle risorse e preservare la progressione delle skill.
- Da decidere: abilità esatte (una o più), qualificazione iniziale, luogo di produzione (eventuale edificio neutro gestito dall'artigiano, coerente con il design precedente ma non requisito già approvato), materiali salvo legna e pietra per armi da caccia, ricette, tempi, quantità, peso, equipaggiamento e assegnazione, usura/consumo, gestione delle barche e prerequisiti della raccolta di molluschi. Nessuna nuova formula o oggetto individuale oltre le categorie concordate.

## 17. Deposito dei prodotti artigianali — 18 dicembre 2026
Decisione esplicita: il deposito/punto di raccolta ospita anche gli attrezzi prodotti dagli artigiani, oltre alle materie prime. Estendere l'inventario fisico localizzato alle categorie di attrezzature del §16; nessun inventario comune.
Interpretazione progettuale da confermare: il primo edificio neutro può diventare bottega artigiana tramite il gestore qualificato; non è ancora stabilito se fabbricare all'aperto sia consentito. Ciclo proposto coerente con la logistica: prelievo materie prime dal deposito, trasporto alla bottega, produzione mediante skill, consegna degli attrezzi al deposito, successivo prelievo da parte del lavoratore. Non imporre che le barche siano immagazzinate a terra come utensili portatili; collocazione delle barche, equipaggiamento, quantità, peso e restituzione/usura da definire.

## 18. Prima specializzazione: artigiano e laboratorio artigianale — 18 dicembre 2026
Decisione esplicita del progettista: il laboratorio artigianale è la prima specializzazione funzionale degli edifici e l'artigiano è la corrispondente specializzazione dei villager. Riprendere il modello degli edifici neutri che assumono funzione in base al gestore specializzato: l'edificio gestito da un artigiano è un laboratorio artigianale. Il laboratorio è il luogo della produzione pratica delle attrezzature definite nei §§16–17 (armi da caccia primitive in legna e pietra, reti, barche, ceste, attrezzi agricoli generici); resta da definire se la costruzione/varatura delle barche richieda uno spazio dedicato. Il deposito riceve le attrezzature finite. La funzione laboratorio è confermata; eventuali eccezioni di produzione all'aperto non sono definite.
Distinguere l'artigiano pratico dall'artista, futura specializzazione con funzione differente ancora aperta, e dal fabbro, futura specializzazione per la produzione di armi e altri prodotti della metallurgia. Le armi da caccia primitive restano nel catalogo dell'artigiano; il ruolo futuro del fabbro non le sostituisce automaticamente. Non introdurre ora artista, metallurgia o cataloghi aggiuntivi.
Da definire: nome e soglia della skill, modalità di acquisizione della specializzazione, nomina del gestore, eventuali aiutanti, cambio/rimozione del gestore e conseguenze sulla funzione, ricette, tempi, capacità e ordini di produzione. Non fissare regole numeriche o professioni ulteriori.

## 19. Apprendimento artigianale e nuova scala degli edifici — 19 dicembre 2026
Decisioni esplicite del progettista:
- Il villager deve sviluppare l'abilità artigianale attraverso la pratica; la specializzazione non è già acquisita alla partenza. Restano da definire il valore iniziale della skill, le prime attività che permettono di svilupparla senza un gestore già qualificato, la soglia e la modalità di accesso alla gestione del laboratorio. Non introdurre automaticamente una scuola, un maestro o altri prerequisiti.
- Nuova classificazione dimensionale degli edifici neutri: quattro classi, Piccolo, Medio, Grande, Epico. L'attuale piccolo diventa Medio, l'attuale medio diventa Grande e l'attuale grande diventa Epico, mantenendo le dimensioni fisiche dei modelli corrispondenti. Il nuovo Piccolo è una capannina delle dimensioni di una singola delle quattro capanne del lotto residenziale. È un edificio neutro specializzabile, non un'intera struttura residenziale. Materiale, dimensione e prestigio restano indipendenti; la nuova scala si collega agli attributi strutturali del §12.
- Definire footprint, posizionamento e accessi sub-tile della nuova capannina a partire dal modello residenziale, non assumere misure esatte non verificate. Costi, tempi, capienza, requisiti, disponibilità delle varianti e possibilità di ampliamento ancora aperti. Conservare identità, geometria e dati delle costruzioni già esistenti nei salvataggi: la riclassificazione non è una riduzione/espansione automatica. Da progettare migrazione degli identificatori e compatibilità; non rinominare chiavi legacy alla cieca.

## 20. Coda di crafting e logistica interna del laboratorio — 19 dicembre 2026
Decisioni del progettista:
- Il laboratorio artigianale permette il crafting attraverso una coda di ordini di produzione eseguita dall'artigiano. I prodotti finiti non confluiscono direttamente nel deposito del villaggio: occupano l'inventario interno del laboratorio.
- L'artigiano stesso oppure un altro villager incaricato può recarsi al laboratorio, prelevare i prodotti finiti e portarli fisicamente al deposito/punto di raccolta del villaggio. Il trasporto rispetta inventario personale, capacità basata sulla Forza e penalità di movimento/stamina relative al carico già concordate. Nessun trasferimento virtuale.
- Distinguere coda, lavorazione corrente e giacenza effettiva di prodotti finiti. La coda non equivale a prodotti disponibili; l'output diventa disponibile nel deposito esterno solo dopo consegna.
- Proposte da confermare: inventario interno con capacità finita, produzione sospesa a capienza esaurita senza perdere la coda e ripresa alla liberazione di spazio; approvvigionamento degli input tramite viaggi fisici verso il laboratorio, coerente con la logistica precedente.
- Da definire: capacità interna e suo rapporto con dimensione/materiale/prestigio, eventuale separazione input/output, ricette, quantità e tempi, soglie skill, gestione della coda (modifica, annullamento, ripetizione), modalità di incarico del trasportatore e frequenza dei ritiri, gestione barche, materiali mancanti, riposo e cambio gestore. Non fissare i valori illustrativi della chat né introdurre una professione di trasportatore obbligatoria. Nessuna implementazione autorizzata da questa annotazione.

## 21. Approvvigionamento fisico degli edifici produttivi — 19 dicembre 2026
Conferma esplicita del progettista: le materie prime necessarie al crafting devono essere trasportate fisicamente nell'inventario interno del laboratorio prima della lavorazione. Questa regola di logistica in entrata e in uscita è generale e riutilizzabile per tutti i futuri edifici produttivi, non solo il laboratorio artigianale. Il ciclo è deposito del villaggio → prelievo e trasporto personale → inventario interno (input) → lavorazione della coda → inventario interno (output) → ritiro e trasporto personale → deposito del villaggio. Nessuna produzione con input presenti soltanto altrove, nessun trasferimento virtuale. L'artigiano o altri villager incaricati possono occuparsi della logistica. Distinguere logicamente input e output senza assumere due capienze separate. Rimangono da definire ricette, tempi, capienza, momento di consumo degli input, politica di rifornimento e ritiro, sospensione/ripresa a deposito pieno (ancora proposta).

## 22. Amministrazione iniziale dal totem — proposta prototipale implementata (19 dicembre 2026)
La decisione del progettista del §14 rimane il riferimento: tasse e lealtà si gestiscono dal totem. Dopo l'interruzione della precedente chat, il progettista ha autorizzato la prosecuzione e la definizione dei valori minori provvisori da parte dell'orchestratore. Per la 0.60 si sperimenta un tributo in natura sulle razioni ordinarie dei depositi interamente interni al villaggio: aliquote 0/10/20%, riscossione manuale ogni almeno 60 s di gioco, riserva distinta ma fisicamente nello stesso deposito, liberabile dal totem. Non è un sistema di tassazione dei redditi personali, che non esistono ancora. Nessuna economia monetaria. Gli abitanti che raggiungono il villaggio entrano in un registro persistente, non perdono la lealtà durante le escursioni. La lealtà parte da 60 e varia lentamente con fame e pressione del tributo recente; indice informativo, senza sanzioni né azioni autonome. Dettagli numerici nel README.me. Si tratta di scelte prototipali dell'orchestratore, non di coefficienti approvati individualmente dal progettista; eventuale cambio del modello economico, cittadinanza, effetti di lealtà e uso della riserva richiedono progettazione successiva.

## 23. Stoccaggio differenziato — prototipo 0.61
Autorizzata prosecuzione della proposta dell'orchestratore: capienza condivisa dei depositi (50/150/500/1500/4500 kg per punto di raccolta, Piccolo, Medio, Grande, Epico), conteggio di tutte le scorte fisiche e riserve, scarico parziale e attesa/ripresa quando non esiste spazio raggiungibile. Le quantità pregresse e i rimborsi devono essere conservati anche oltre capienza, ma non accettare ulteriori scarichi che aumentino l'eccedenza. Evoluzione del deposito mediante materiali già fisicamente presenti e costruttore; valori numerici provvisori. Rappresentazione iniziale a scaffalature sul pad originale, non ampliamento planimetrico ancora. Dettagli README.me. Non implica nuove misure degli edifici neutri o pesi storici.

## 24. Distribuzione alimentare — prototipo 0.62
Il progettista autorizza l'incremento successivo alla 0.61. Scelta operativa: incarico ricorrente esplicito di trasportatore alimentare; consegne fisiche alle strutture occupate, priorità per fame e deficit, obiettivo provvisorio 2 razioni per occupante, massimo 4 a viaggio. Un giovane libero può procurarsi le proprie razioni in caso di fame, con opzione disattivabile; non interrompere automaticamente ordini esistenti. Rifornimenti fisici, capienza rispettata, riserve tributarie escluse; non cambiare il modello di consumo. Controlli dalla scheda giovane, edificio e totem. Parametri e limiti nel README.me. Restano aperti rifornimento automatico dei lavoratori già impegnati, residenza permanente e bilanciamento.
