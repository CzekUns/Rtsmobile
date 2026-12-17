# Ver Sacrum DEF 0.43 M1 browser QA evidence

Checkout: `ver-sacrum-def/` on local branch `codex/vs-043-review`, base commit `5f638762841acea9f389e3f13497397f61750292`.
Browser run: 2026-12-17 19:36:53-19:42:11 UTC, Playwright Chromium 149.0.7827.55, headed hardware GPU (`ANGLE (Intel, Intel(R) UHD Graphics 600 ... Direct3D11)`).
URL: `http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1` (local HTTP server, real 64 m static geography; Three.js 0.170.0 served from local `node_modules/three/build` via route interception).
Raw capture: `report.json` (contains absolute local screenshot paths). Screenshots are untracked local PNGs in this directory; they are not committed.
Result: **4/4 combinations PASS**, 0 console/page errors, 0 failed requests.

## Viewport/mode runs

| Run | Viewport / input | Control scheme | Seed | Duration |
|---|---|---|---|---|
| desktop-1280x720-seven | 1280x720, mouse | Seven Kingdom | 4070115206 | 77.8 s |
| desktop-1280x720-legacy | 1280x720, mouse | Ver Sacrum | 2049276098 | 79.1 s |
| touch-873x393-seven | 873x393, touch | Seven Kingdom | 756492498 | 71.6 s |
| touch-873x393-legacy | 873x393, touch | Ver Sacrum | 3684935075 | 73.4 s |

## Observed checks (all passed in all 4 runs)

- New game from zero: 5 units, 0 wood, 0 buildings; HP = STR + STA, stamina valid.
- Contextual unit sheet shows Total Level, Costruzione, Stamina; close works.
- Navigation: scheme-appropriate pan, joystick movement and stop, independent minimap zoom (1.5x); touch pinch zooms without selecting/ordering.
- Group box selection and movement: 5/5 selected, 5/5 moved to distinct positions, max speed <= 1.83 m/s, max single sample step <= 0.188 m, minimum spacing >= 1.002 m during movement and >= 2 m after; HP unchanged and stamina not drained while walking.
- Gather: single wood order completes, wood credited once (0 -> 5, stays 5), wood skill +25, work stamina drain about 4, order cleared.
- Construction: invalid lot rejected with `NON EDIFICABILE: Bosco`, no site/spend; valid lot shows `Lotto libero`, reserves 5 wood once, creates site `b1` with crew 1; completes in about 15.2-15.5 s, function `none`, manager null, build skill +25, HP unchanged, total work stamina drain about 19.
- Enter/manage: single builder enters `b1` (occupants 1, funzione neutra), assigned manager; reload/resume restores seed, 0 wood, 1 building, occupant/manager, inside state and exact stamina; exit clears occupant and manager.
- Terrain diagnostic over real 64 m static map (`774 m`, `13.3%`, `Percorribile`, `Edificabile`), render diagnostic reported 28-56 FPS (informational only, no FPS threshold).

## Screenshots

9 per run, named `<run>-<step>.png`: `start`, `wood`, `invalid-lot`, `site`, `complete`, `occupied`, `reloaded`, `exited`, `end` (36 PNGs total, untracked).

## Errors

None: `errors = 0` and `failedRequests = []` for every run.

## Untested M1 scenarios (script does not cover these)

- Multi-builder construction crew (only 1 builder used), adding/removing crew, pause/resume, site cancellation/refund.
- Housing lot and second hut, upgrades, capacity, enter/exit of huts.
- Stamina exhaustion and automatic rest outdoor/indoor, recovery and resume of suspended work.
- Blocked/occupied accesses and retry/fallback around them.
- 10-unit group movement/crowding (only 5 initial units tested), crossings and other crowded cases.
- Selection change without cancelling an active order.
- Save/reload during active construction or rest (reload tested after completion/occupancy).
- Physical smartphone verification and real-device performance.

## Finalization checks run in this pass

- `node --check` passed for `tools/test_early_browser.mjs`, `tools/test_early_game.mjs`, `early-game.mjs`, `gaia-early-preview.mjs`.
- `node --test tools/test_early_game.mjs`: 35 pass, 0 fail.
- Temporary `_debug2.mjs` / `_bench.mjs`: not present.
- No gameplay files changed. Browser QA was not rerun during finalization; this README summarizes the existing `report.json` capture above.
