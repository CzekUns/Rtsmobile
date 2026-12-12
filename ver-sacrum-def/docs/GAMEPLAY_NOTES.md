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
