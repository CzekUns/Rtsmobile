# Verifica browser 0.66 — flusso logistico early game

Data: 28 dicembre 2026. Agente: Buffy (Freebuff).
URL testato: `http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1` (copia locale di `main` 5ec4849, stessi file della 0.66 pubblicata; dati geografici reali statici scaricati dal sito GitHub Pages).

Comando: `BROWSER_GPU=gl BROWSER_HEADLESS=true CI=true node tools/test_early_browser_066.mjs` (da `ver-sacrum-def/`, con `playwright@1.57.0` e `three@0.170.0` in `node_modules`).

Risultato: 4/4 PASS — desktop 1280×720 e touch 873×393, schemi Seven Kingdom e Ver Sacrum.
Ambiente: Chromium 143 headless con GPU reale via ANGLE/OpenGL (Mesa Intel HD Graphics 4400), `BROWSER_GPU=gl`. Con SwiftShader software il gioco gira in slow motion (circa 1 fps): non usare quella modalità per prove temporizzate.

Scenari verificati per ogni combinazione (solo comandi reali UI, `earlyTest` in sola lettura):
1. Nuova partita logistica: 5 giovani, 0 punti di raccolta, 0 edifici, scorta globale 0.
2. Selezione giovane e scheda contestuale (Total Level, Costruzione, Stamina).
3. Designazione di un punto di raccolta a terra con conferma nativa.
4. Raccolta legna su bosco reale: ordine contestuale, trasporto personale, deposito fisico al punto (nessun accredito alla scorta globale).
5. Stop dell'ordine continuativo da scheda e costruzione dell'edificio neutro predefinito (Piccolo/Medio in legno economico): prelievo fisico dal deposito, consegna al cantiere, completamento; il deposito cala esattamente del costo non già trasportato dal costruttore.
6. Ingresso nell'edificio, assegnazione gestione, save/reload con ripresa coerente (seed, deposito, edificio, gestore, occupante), uscita.

Seed, tempi, schermate e richieste fallite sono in `report.json`. Nessun errore di pagina/console e nessuna richiesta fallita in tutte e quattro le sessioni.

Note e limiti:
- I test browser precedenti (`test_early_browser.mjs` 0.43 e `test_early_browser_044.mjs`) restano storici: il primo si aspetta la scorta comune della 0.43 e non vale per la 0.66 logistica.
- Non coperti da questo runner: totem/fondazione, pietra, magazzini e upgrade, artigianato, fauna/cibo, governo, distribuzione alimentare, navigazione, gruppi numerosi, smartphone fisico. Sono coperti solo dalle fixture Node esistenti (92/92 PASS) o restano aperti.
- Dati geografici (`data/geography-*`, `data/local`, `data/world64`), `node_modules` e screenshot PNG restano solo nel checkout locale, non nel repository.
