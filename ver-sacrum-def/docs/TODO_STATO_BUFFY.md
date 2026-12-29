# Ver Sacrum DEF — Stato TODO MASTER per Buffy (Freebuff)

Tranche 0 — inventario. Data: 29 dicembre 2026. Incarico VS-2026-12-29-18. Base: main `fcf2bfd` (0.66 + PR #143/#144 integrate). Fonte ticket: [TODO_COMPLETA_BUFFY.md](TODO_COMPLETA_BUFFY.md).

Legenda stato: **PASS(N)** = fixture Node verdi, nessuna prova browser dedicata; **PASS(N+B)** = fixture Node e sessione browser reale PR #143/#144; **PARZIALE** = parte verificata, gap elencato; **PROPOSTA** = decisione progettuale mancante, nessun codice; **TODO** = non ancora fatto; **BLOCCO** = serve prova fisica o hardware non disponibile.

L'inventario deriva dalla lettura di `early-game.mjs`, `gaia-early-preview.mjs`, `tools/test_early_game.mjs` e dai report in `tools/evidence/`. Nessun test nuovo eseguito oltre alla suite Node e `node --check` su questa head.

## CORE — P0 partita verticale

| ID | Tipo | Stato | Evidenza / gap | Prossimo passo |
|---|---|---|---|---|
| CORE-01 | V,Q | PARZIALE | Fixture P1 + browser nuova partita 5 giovani, zero risorse. Non verificati in browser zoom 20 m, rilievi e distanza dai villaggi già sviluppati. | Sessione browser dedicata mappa/zoom (tranche 1). |
| CORE-02 | V,Q | PASS(N+B) | Fixture P1 (ID, stat, skill, Total Level, seed) + scheda giovane in browser. | — |
| CORE-03 | V,Q | PASS(N+B) | Fixture gesture, due schemi in browser desktop/touch. Gruppi numerosi e pausa ordine da verificare in sessione continua. | Tranche 1. |
| CORE-04 | V,Q | PARZIALE | Fixture movimento, ostacoli, AGI/carico, gruppi 5/10, accessi. Gruppo 20 non in fixture; nessuna prova browser di 20 unità. | Aggiungere fixture 20 e sessione browser (tranche 2/4). |
| CORE-05 | V,Q | PASS(N+B) | Browser PR #143: punto gratuito, raccolta legna, carico, scarico, skill; fixture capacità/carico. | — |
| CORE-06 | V,Q | PASS(N+B) | Fixture 0.47/0.48; browser PR #144: totem fisico, fondazione, nome, area 20×20, sentieri. | — |
| CORE-07 | V,Q | PARZIALE | Fixture lotto, upgrade, squadra, accessi, riposo, residenza 0.64. Nessuna prova browser di capanne/lotti. | Sessione browser abitazioni (tranche 1). |
| CORE-08 | V,Q | PARZIALE | Fixture 0.55 (pratica, gestore, coda, stock interno, trasporto); browser PR #144: pratica, laboratorio, coda Ceste, consegna. Uso reale della cesta legato a CORE-09 non in browser. | Sessione continua tranche 1. |
| CORE-09 | V,Q | PARZIALE | Fixture 0.58/0.59 (semi, campo, crescita, raccolta con cesta, risemina, fame/distribuzione). Browser PR #144: piante selvatiche e incarico distribuzione; mancano campo e raccolta in browser. | Sessione continua tranche 1. |
| CORE-10 | Q | PASS(N+B) | Sessione browser continua desktop 1280×720 e touch 873×393, schemi Seven Kingdom e Ver Sacrum (4/4 PASS, zero errori console/richieste): seed 3461436966, 1268655210, 1171402334, 288122173; evidenza `tools/evidence/0.66-core/`. Copre spawn→depot→legna→pratica→cibo selvatico→fibre→totem→tributo→laboratorio→consegna→distribuzione→save/reload. Gap residui (pietra, campi, caccia, barca, alloggi, 20 unità) restano tracciati nei rispettivi ID. | — |

## LOG — logistica e depositi

| ID | Tipo | Stato | Evidenza / gap | Prossimo passo |
|---|---|---|---|---|
| LOG-01 | V,Q | PARZIALE | Legna in browser PR #143/#144; pietra solo fixture 0.51. Cap zona/esaurimento in browser; ripristino cooldown non in browser. | Browser pietra su affioramento reale (~450 m). |
| LOG-02 | V,Q | PASS(N+B) | Fixture conservazione per tutte le fasi; browser legna/totem/craft. Pietra e concorrenza estrema solo fixture. | Tranche 2 per pietra in browser. |
| LOG-03 | V,Q | PASS(N+B) | Fixture cantiere, prelievi, rimborso; browser totem e laboratorio con consegna fisica. | — |
| LOG-04 | V,Q | PASS(N) | Fixture 0.61: capacità, scarico parziale, secondo deposito, attesa, eccedenza, tributo. Nessun browser su deposito pieno. | Browser magazzini (tranche 2). |
| LOG-05 | V,Q | PASS(N) | Fixture 0.52/0.65: upgrade, costi, capienza dopo completamento, ingombro 2–5 m, annullamento. Nessun browser. | Browser magazzino (tranche 2). |
| LOG-06 | C,Q | PARZIALE | Fixture coprono raccolta, campo e output in attesa di spazio. Non verificate tutte le ritentative di caccia, pesca, razioni e upgrade a deposito pieno. | Audit dei flussi con fixture mirate (tranche 2). |
| LOG-07 | P | PROPOSTA | Magazzino coperto e ampliamento planimetrico reale: oggi solo raggio e scaffalature. Serve proposta di opzioni. | Proposta per il progettista. |

## BLD — villaggio, costruzione, residenze, materiali

| ID | Tipo | Stato | Evidenza / gap | Prossimo passo |
|---|---|---|---|---|
| BLD-01 | V,Q | PARZIALE | Fixture 0.49: quattro dimensioni, ID legacy, footprint. Browser PR #144 edificio Medio economico; tranche 2 browser edificio di dimensione Media (seed 3533644348). Restano piccolo/grande/epico in browser. | Browser altre dimensioni (tranche 2). |
| BLD-02 | V,Q | PASS(N+B) | Fixture gestore/revoca/funzione; browser gestore artigiano e funzione craft. | — |
| BLD-03 | V,Q | PARZIALE | Fixture 0.65: 12 varianti legno costruibili con costi fisici. Browser solo una variante; argilla/pietra solo anteprima. | Browser 12 varianti (tranche 2). |
| BLD-04 | V,Q | PASS(N) | Fixture solidità/difesa/HP; controllo pannello solo indiretto. | Verifica scheda in browser (tranche 2). |
| BLD-05 | V,Q | PARZIALE | Fixture lotto, complessi, capienza, residenza 0.64, riposo. Tranche 2 browser: lotto residenziale costruito e completato (seed 3533644348); ingresso/riposo in abitazione non ancora in browser. | Browser ingresso/riposo abitazione (tranche 2/4). |
| BLD-06 | P | PROPOSTA | Edifici in argilla/pietra a secco: costi e filiere non definiti. | Proposta per il progettista. |
| BLD-07 | P | PROPOSTA | Espansioni, torri, mura, pozzi: idee fuori perimetro early game approvato. | Non implementare; solo analisi se richiesta. |
| BLD-08 | P | PROPOSTA | Albereto: alternativa struttura agricola o risorsa naturale non decisa. | Proposta per il progettista. |

## CRAFT — artigianato e oggetti

| ID | Tipo | Stato | Evidenza / gap | Prossimo passo |
|---|---|---|---|---|
| CRAFT-01 | V,Q | PASS(N+B) | Fixture 0.55; browser pratica fino a 3,00 e gestore artigiano. | — |
| CRAFT-02 | V,Q | PASS(N+B) | Fixture cinque ricette aggregate; browser ricetta Ceste. | — |
| CRAFT-03 | V,Q | PASS(N+B) | Fixture coda, stock interno, pausa a pieno, ripresa, cancel, save. Browser coda Ceste. | — |
| CRAFT-04 | V,Q | PASS(N+B) | Fixture input/output fisici; browser trasportatore input/prodotti e consegna. | — |
| CRAFT-05 | V,Q | PASS(N) | Fixture gating attrezzi per caccia/pesca/campo. Non in browser. | Tranche 2/3 browser. |
| CRAFT-06 | P | PROPOSTA | Usura, fabbricazione all'aperto, assistenti, barche, ruolo trasportatore: non decisi. | Proposta per il progettista. |

## FOOD — ambiente, cibo, agricoltura, pesca

| ID | Tipo | Stato | Evidenza / gap | Prossimo passo |
|---|---|---|---|---|
| FOOD-01 | V,Q | PASS(N) | Fixture 0.56 fauna deterministica, habitat, movimento, persistenza. Nessun browser. | Browser fauna su mappa reale (tranche 3). |
| FOOD-02 | V,Q | PASS(N) | Fixture caccia con armi, gruppo, conservazione. Nessun browser. | Browser caccia (tranche 3). |
| FOOD-03 | V,Q | PASS(N+B) | Fixture raccolta spontanea; browser piante selvatiche e fibre. | — |
| FOOD-04 | V,Q | PASS(N) | Fixture 0.59 semina, crescita, raccolta con cesta, risemina. Browser mancante. | Sessione continua tranche 1. |
| FOOD-05 | V,Q | PASS(N+B) | Fixture 0.58/0.62 consumo, trasporto, riserva fiscale; browser incarico distribuzione. Campo/fame in browser da verificare in sessione continua. | Tranche 1/3. |
| FOOD-06 | V,Q | PASS(N) | Fixture pesca costiera e molluschi, requisiti. Nessun browser. | Browser costa reale (tranche 3). |
| FOOD-07 | V,Q | PASS(N) | Fixture 0.63 varo, rotta, pesca, rientro, save. Nessun browser. | Browser costa reale (tranche 3). |
| FOOD-08 | P | PROPOSTA | Conservazione, diete, stagioni, malattie, fame letale: non decisi o esclusi. | Non implementare. |

## GOV — amministrazione e autonomia

| ID | Tipo | Stato | Evidenza / gap | Prossimo passo |
|---|---|---|---|---|
| GOV-01 | V,Q | PASS(N+B) | Fixture 0.60 villaggio, registro, lealtà; browser totem, fondazione, rinomina. | — |
| GOV-02 | V,Q | PASS(N+B) | Fixture 0.60/0.61 tributo e riserva; browser aliquota 10%, riscossione, rilascio. | — |
| GOV-03 | V,Q | PASS(N) | Fixture lealtà limiti, fame e tributo. Non in browser. | Tranche 3 verifica scheda. |
| GOV-04 | V,Q | PASS(N+B) | Fixture 0.62 priorità, doppio addetto, carico conservato; browser incarico distribuzione. | — |
| GOV-05 | P | PROPOSTA | Tasse individuali, effetti lealtà, residenza permanente, cittadinanza, perdita totem, più villaggi, crescita: non definite. | Proposta per il progettista. |

## UI, SAVE, QA

| ID | Tipo | Stato | Evidenza / gap | Prossimo passo |
|---|---|---|---|---|
| UI-01 | V,Q | PARZIALE | Browser: schede giovane, totem, laboratorio, punto di raccolta, cantiere. Mancano in browser schede campo, barca, magazzino, abitazione, gruppo numeroso. | Tranche 1–3. |
| UI-02 | V,Q | PARZIALE | Browser desktop e touch emulato con dati geografici e GPU reale; nessuna misura prestazioni; smartphone fisico non provato. | Misure QA-04; prova fisica BLOCCO. |
| UI-03 | V,Q | PASS(B emulato) | Touch 873×393 e desktop 1280×720, due schemi, zero errori console. Smartphone fisico non provato. | BLOCCO: serve dispositivo del progettista. |
| SAVE-01 | V,Q | PARZIALE | Fixture roundtrip e migrazioni 0.43–0.66; browser reload in flusso base, totem e laboratorio. Reload durante barca, caccia, campo, coda a metà non in browser. | Tranche 1–3. |
| SAVE-02 | V,Q | PASS(N+B) | Fixture separazione save legacy/logistico e nuova partita; browser nuova partita e reload. | — |
| QA-01 | Q | PASS | `node --test tools/test_early_game.mjs` 92/92 PASS su questa head; `node --check` PASS. | Ripetere su ogni PR. |
| QA-02 | Q | PARZIALE | 6 sessioni browser reali (PR #143/#144). Mancano pietra/magazzino, caccia, campi, varo, 4 dimensioni × 3 prestigi, 20 unità. | Aggiungere runner per tranche 2–3. |
| QA-03 | Q | TODO | Nessuna sessione continua lunga con statistiche di tempi e blocchi. | Dopo tranche 1. |
| QA-04 | Q | TODO | Nessuna misura prestazioni, memoria o accessibilità. | Tranche 4. |

## Conteggio

- PASS(N+B): 18; PASS(N): 11; PASS(B emulato): 1; PASS: 1; PARZIALE: 13; PROPOSTA: 7; TODO: 2. Totale 53.
- Blocchi: solo UI-03/UI-02 per smartphone fisico (BLOCCO hardware); tutte le voci [P] restano bloccate a decisione del progettista.
- Nessun bug di gioco riprodotto in questa tranche.

## Prossimo passo

Tranche 1 completata per CORE-10: sessione browser continua eseguita su 4 combinazioni (tutte PASS). Evidenza in `tools/evidence/0.66-core/`. Nessun bug riprodotto. Gap residui (pietra/magazzino, caccia, campi, barca, alloggi, 20 unità) restano per Tranche 2/3.
