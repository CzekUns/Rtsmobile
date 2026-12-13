# Early Game — progresso
Base main: 25b08988df9479870505b348c94919c28fa0cb95. Branch early-game-p1-p6.
## Audit
Letti integralmente GAMEPLAY_NOTES e EARLY_GAME_ROADMAP. AGENTS.md root/progetto/docs/tools non presenti (404). Entry point Gaia 0.33, index.html legacy 2D escluso. Motore: coordinate AEQD, griglia 5 m, mappa statica 64 m con fallback nazionale, singolo manichino 1,75 m, raccolta globale e costruzione istantanea; segmentWalkable campiona ogni 2,5 m max 2048 campioni e dipende da inspectAt/occupied. I moduli root skills/character/contextual-ui/touch-modifier/agriculture sono accoppiati a Game.prototype, tile e vecchie entità: riutilizzare i concetti, non importare. Agricoltura fuori perimetro.
Baseline statica: codice e UI ispezionati; browser reale, FPS e dispositivo fisico non verificati in questa sessione. Non modificare la geografia o gli altri progetti. Nessuna dichiarazione di DoD senza test browser.
