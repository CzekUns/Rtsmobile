# Ver Sacrum DEF — Tranche 1 (CORE-10) browser evidence

Data: 29 dicembre 2026. Incarico VS-2026-12-29-18, Tranche 1 (CORE P0).

Runner usato: `tools/test_early_browser_066_systems.mjs` (sessione browser continua, comandi reali dell'interfaccia, sola lettura `?earlyTest=1`). Una sola partita per combinazione, dal nuovo spawn al save/reload finale, senza iniezione di risorse.

Coperto in ogni sessione: nuova partita 5 giovani / 0 risorse, punto di raccolta gratuito, raccolta legna fisica, pratica artigianale fino a 3,00, piante selvatiche, fibre, totem neutro con 10 legna, fondazione villaggio 20×20, rinomina, tributo 10% con riscossione e rilascio, laboratorio artigianale (edificio Medio economico in legno, gestore, coda Ceste, trasportatore, consegna), incarico distribuzione alimentare, save/reload con villaggio, aliquota, gestore, attrezzo e incarico conservati.

Combinazioni (4/4 PASS, zero errori console, zero richieste fallite):
- desktop 1280×720, schema Seven Kingdom — seed 3461436966 — PASS
- desktop 1280×720, schema Ver Sacrum (legacy) — seed 1268655210 — PASS
- touch 873×393, schema Seven Kingdom — seed 1171402334 — PASS
- touch 873×393, schema Ver Sacrum (legacy) — seed 288122173 — PASS

Non coperto in browser (gap noti, fixture Node PASS): pietra e magazzino (affioramento ~450 m dallo spawn), caccia, campi/coltivazione, varo e navigazione (mare lontano), gruppi numerosi oltre 5, lotto abitativo, smartphone fisico. Questi restano per Tranche 2/3.
