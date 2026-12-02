# Ember Circuit — Racing Game v1 (build-only)

**Bounty:** Best Racing Game (`best-racing-game-20261202-2000`) — $100, top 50 paid,
FREE, blind 4 rounds. OpensAt 2026-12-02T20:00:00Z (03:00 WIB 3 Dec), deadline
2026-12-03T20:00:00Z (03:00 WIB 4 Dec). R1 cutoff 09:00 WIB 3 Dec.
**Build dir:** `~/workspace/makefun/racing-game-build/` (the repo root for the parent's
submit chain; repo name for badges: `freysiatiara/best-racing-game-20261202`).
**Kit:** `~/workspace/makefun/racing-game-kit/best-racing-game-20261202-2000-kit/`
**Builder session:** this session (agent 0306c768). BUILD-ONLY: no repo, no commit,
no bundle, no submit. The main session runs the submit chain.

## The game

**EMBER CIRCUIT — Sunset Grand Prix.** Top-down circuit racer, whole track always
in view. Closed Catmull-Rom circuit (2,499 px a lap): long main straight, fast right
sweeper, far-left hairpin, S-curves along the bottom, a raised bridge deck.
Red/white kerbs on corners, checkered start/finish line, grandstands, trees, tyre
marks, mowed grass stripes. 3 laps, 4 cars (player orange #7 vs Nova #12, Kai #23,
Mira #44). AI brakes for corners and lifts off instead of shunting the car ahead.
Quarter-lap checkpoints so cutting the track never counts. Lap timer, best lap,
live position 1st–4th with gap ahead, speed in km/h, positions tower. Off-track
caps speed at 175 km/h; 2 boost pads throw the car toward 320 km/h. 3-2-1-GO
countdown, drift with smoke + skid marks, brake lights, generated Web Audio engine
hum (no audio files, no network). Keyboard + mouse (click to start).

## How it meets each judge criterion

1. **Complete racing game, in the screenshots:** track recognisable in one glance,
   car on it, lap counter, speed readout, checkered finish line that ends the race
   (results panel with position, total, best lap, all lap times).
2. **Fun and depth:** hairpin rewards braking early (corner speeds 170 vs 380 top),
   boost pads vs grass risk, AI field stays within ~1 s (positions tower proves it).
3. **Feel and polish:** visible speed (249 km/h on the boost shot), drift smoke +
   skid marks, countdown start, brake lights, engine hum tied to speed.
4. **Look and originality:** original name, track shape, colours, rivals; no
   commercial game copied. Whole-track view + bridge + boost pads vs a plain oval.
5. **Structure:** 11 source files, one clear job each, named for what they do
   (config, track spline, car physics, race rules, render, input, audio, shots,
   main, index.html). No library vendored.

## Files (all written fresh in this session at the final path)

- `game/index.html` — page + canvas + status line (20 lines, 887 B).
- `game/src/config.js` — tuning, palette, track points (107 lines).
- `game/src/track.js` — Catmull-Rom spline, centreline sampling, nearest, kerbs (150).
- `game/src/car.js` — arcade physics with drift + AI pure-pursuit driver (129).
- `game/src/world.js` — grid, countdown, laps/checkpoints, positions, boost, collisions (290).
- `game/src/render.js` — circuit, cars, HUD, panels (412).
- `game/src/input.js` — keyboard + pointer (69).
- `game/src/audio.js` — generated Web Audio engine/skid/beeps/boost (131).
- `game/src/shots.js` — `?shot=start|play|boost|finish` scenes with autopilot (70).
- `game/src/main.js` — boot + fixed-step loop + five screens (169).
- `game/src/random.js` — seeded RNG (12).
- `main.ts` — the program, written fresh in this session (45 lines, revised once);
  produces a dossier byte-identical to the kit starter's main.ts output.
- `serve.ts` — lean static dev server for game/ (port 8080).
- `vendor/makefun-game.ts` — the kit's copy, unchanged (sha256
  dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129, verified identical).
- `LICENSE` — MIT, with an SPDX-License-Identifier line.
- `shots.json` — 1-start / 2-play / 3-boost / 4-finish, all `&seed=7`.
- `README.md` — 3 live make.fun badges + description, controls, how to run.
- `screenshots/` — 4 JPEGs, 1280x720, 96–113 KiB each (cap 256 KiB).

## Local verification (all in this session)

- **Syntax:** all 10 game JS files pass `node --check`. Node v24.22.1.
- **Race sim (node, deterministic):** autopilot finishes 3 laps in 29.3 s
  (laps 10.55 / 9.33 / 9.37), 1st of 4; off-track slowdown verified (175 px/s
  grass cap); reverse verified (130 px/s cap); no crashes.
- **Screenshots (real renders in headless Chromium 1255 via playwright-core,
  `~/workspace/makefun/racing-game-tools/shot_driver.js`, waits for
  `window.__shotReady`):**
  - `1-start.jpg` (99,775 B) — title panel over the grid at the checkered line.
  - `2-play.jpg` (96,073 B) — lap 2 hairpin, 114 km/h, 3rd/4, skid marks.
  - `3-boost.jpg` (96,247 B) — field on the boost pad, 249 km/h, flame lit, 1st/4.
  - `4-finish.jpg` (112,503 B) — RACE COMPLETE, 3rd of 4, total 0:29.50, best lap
    0:09.36, all lap times, positions tower with finish times.
  - First attempt used Chromium's `--screenshot` flag and produced blank frames
    (the flag does not drive requestAnimationFrame); the playwright-core driver
    works. A favicon 404 was silenced with `<link rel="icon" href="data:,">`.
- **Interactive play test** (headless Chromium, `play_test.js` + `guided_drive.js`):
  click starts, Space starts, countdown runs, car accelerates/steers/brakes,
  P pauses and resumes, full 3-lap race driven with real keys to the finish in
  the browser (19.2 s, 1st of 4, laps 7.02 / 5.72 / 6.47), restart from the
  results screen works. Zero console/page errors, zero network requests.
- **Bugs found and fixed in-session:** (1) the countdown banked up sim time in the
  frame accumulator and the race burst forward ~4 s on GO — fixed by zeroing the
  accumulator during countdown; (2) AI cars shunted the player off the track at
  the start — fixed with wider grid spacing (46 px rows) + AI lift-off/brake when
  a car is directly ahead; (3) the boost shot overshot the pad — fixed by staging
  closer with full throttle instead of the braking autopilot.
- **Program:** `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0 and writes
  dossier.json (597,674 bytes; schema makefun/dossier/v1; text 55,942 bytes,
  under the 160 KiB cap; 11 source files, 55,169 bytes; game/ 12 entries, well
  under the 993-file / 48 MiB caps), byte-identical across two runs and identical
  to the kit starter main.ts output. `out/` was removed after the test.
- **Gate caps:** game/ 11 files, ~55 KB; index.html 887 B (cap 1 MiB);
  screenshots 4 files, 96–113 KiB each (cap 4 / 256 KiB), 1280x720 (long side
  1280, short side 720 ≥ 480); all references are relative module imports inside
  game/ (no http, no bare specifier, no fetch, no external asset); every .js
  parses as an ES module.

## 5-gate audit-compliance

[AUDIT_CHECK: PASS | GATES_VERIFIED: 5/5]
- Gate 1 (anti-boilerplate): PASS — no wrappers or cliché buzzwords in game text,
  code or README; direct, concrete, domain-accurate language throughout.
- Gate 2 (constraint/schema): PASS — every bounty requirement cross-checked:
  complete racing game; track/car/lap/speed/finish in screenshots; original;
  main.ts at root; vendor unchanged; game/ static with no network (verified live:
  zero external requests); 4 screenshots within caps; MIT LICENSE; main.ts exits 0.
- Gate 3 (top-rank benchmark): PASS with a noted limit — the board holds only one
  other entry (diana-hana, "APEX DRIFT RALLY", pending, not yet judged), so no
  live top artifact exists to compare against; the entry is substantive (4 shots,
  full HUD, bridge, boost pads, positions tower, drift, audio) rather than thin.
- Gate 4 (originality): PASS — original name, rivals, art, code, all written
  fresh in this session; screenshots are real renders of the game's own code.
- Gate 5 (platform safety): PASS — no spam links, referral codes, toxic language
  or fabricated claims; no wallet/password prompts, cookies or service worker;
  README badges are the exact make.fun badge URLs.

## Second opinion

Ernie 5.5 Flash via OpenRouter: first call returned empty (600/600 tokens on
reasoning, no text), second call 429 upstream, retry also empty (2002 reasoning
tokens, no text). Fallback per brief: Google Gemma 4 31B 429, Liquid LFM3 empty.
Final second opinion from `nvidia/nemotron-3-ultra-550b-a55b:free` (free, $0):
**VERDICT: SUBMIT** — "The four screenshots demonstrably satisfy every must-have
element for criterion 1 ... and collectively showcase the depth, feel, and
originality required by criteria 2–4. The source structure meets criterion 5, the
game runs error-free offline, and the entry meaningfully differentiates from the
only other submission. No single revision would materially increase pairwise win
rate." Brief: `~/workspace/makefun/racing-game-ernie-brief.txt` (true date Wed 3
Dec 2026 + sandbox no-network rule).
