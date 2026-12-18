# Ver Sacrum DEF 0.44 — QA browser mirata

La candidata 0.44 è stata provata localmente il 18 dicembre 2026 con `tools/test_early_browser_044.mjs`, Chromium 149 headed con GPU hardware, Three.js 0.170.0 e i dati geografici reali del progetto. Server: `http://127.0.0.1:8001/ver-sacrum-def/early-preview.html?earlyTest=1`. Il sito pubblico resta alla 0.43; questa prova non certifica un deploy 0.44.

| Viewport e schema | Seed | Esito |
|---|---:|---|
| Desktop 1280×720, Seven Kingdom | 4002390891 | PASS |
| Desktop 1280×720, Ver Sacrum | 1473360436 | PASS |
| Touch landscape 873×393, Seven Kingdom | 734686800 | PASS |
| Touch landscape 873×393, Ver Sacrum | 824335650 | PASS |

In ogni prova: nuova partita con 5 giovani e zero legna; ordine contestuale di raccolta, due cicli automatici fino a 10 legna e +0,50 skill; stamina consumata soltanto dal lavoro e HP invariati; testo della scheda; stop esplicito senza ulteriore accredito; ripresa con cap zona a 20 e arresto con causa «zona esaurita». Zero errori console/pagina e richieste fallite. Tempi, controlli e percorsi degli screenshot sono in [report.json](report.json). Le 16 immagini finali restano nel checkout locale, fuori dalla PR.

La suite Node 43/43 copre anche riposo all'aperto e al coperto, ripresa del ciclo parziale, save/reload, compatibilità dei salvataggi 0.43, cap condiviso e frequenze 15/30/60/120 Hz. Riposo e reload non sono stati ripetuti nel browser. Smartphone fisico e prestazioni del dispositivo non verificati.

Il test M1 completo della 0.43 è rimasto invariato. Un tentativo iniziale di riusarlo sulla 0.44 ha raggiunto il lotto con un costruttore già a 0,8 stamina, rendendo obsoleta la preparazione del suo scenario abitativo. Il nuovo runner isola la meccanica richiesta senza classificare quel timeout come difetto di gioco.
