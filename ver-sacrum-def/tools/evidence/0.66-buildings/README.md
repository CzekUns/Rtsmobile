# Ver Sacrum DEF — Tranche 2 browser evidence (edifici e lotto residenziale)

Data: 29 dicembre 2026. Incarico VS-2026-12-29-18, Tranche 2 (LOG/BLD/CRAFT).

Runner nuovo: `tools/test_early_browser_066_buildings.mjs`. Sessione browser reale, comandi reali dell'interfaccia, sola lettura `?earlyTest=1`, nessuna iniezione di risorse.

Coperto:
- nuova partita 5 giovani / 0 risorse, punto di raccolta gratuito, raccolta legna fisica (18 legna depositate);
- edificio neutro di dimensione **Media** (small/basic/timber) completato con consegna fisica;
- **lotto residenziale** (5 legna) completato;
- ingresso e uscita dal costruttore nell'edificio Medio, pannello con occupanti;
- save/reload con edifici conservati.

Combinazioni eseguite:
- desktop 1280×720, schema Seven Kingdom — seed 3533644348 — PASS

Non ancora eseguite in questa tranche: touch 873×393, schema Ver Sacrum (legacy). Gap ancora aperti: pietra/magazzino (~450 m), 4 dimensioni × 3 prestigi completi, caccia, campi, barca, smartphone fisico.
