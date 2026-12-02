[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/freysiatiara/best-racing-game-20261202/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/freysiatiara/best-racing-game-20261202/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# EMBER CIRCUIT — Sunset Grand Prix

A complete, original top-down racing game: 3 laps, 4 cars, 1 hairpin, 2 boost pads,
and a bridge over the S-curves — on a circuit you can recognise from a single
screenshot. Race the sunset against three rivals (Nova, Kai, Mira), brake early for
the hairpin, ride the boost pads, and stay off the grass: it caps you at 175 km/h.

## The race

- **Track:** a closed circuit with a long main straight, a fast right sweeper, a far
  left hairpin, an S-curve along the bottom, and a raised bridge deck — red/white
  kerbs on the corners, a checkered start/finish line, grandstands, trees, and
  tyre marks where cars drift.
- **Cars:** you (orange #7) against three AI rivals who brake for corners, lift off
  rather than shunt the car ahead, and keep the field within a second of each other.
- **Rules:** 3 laps, checkpoints at each quarter so cutting the track never counts.
  Lap timer, best lap, live position (1st–4th) with the gap to the car ahead, speed
  in km/h, and a positions tower. Off-track driving slows you down; boost pads throw
  you toward 320 km/h.
- **Feel:** a 3-2-1-GO countdown, drift with smoke and skid marks, brake lights,
  and a generated Web Audio engine hum that follows your speed — no audio files,
  no network requests, nothing loaded from outside the game folder.

## Controls

- **↑ / W** accelerate, **↓ / S** brake and reverse, **← → / A D** steer
- **Space / Enter** or click — start the race, race again after the finish
- **P / Esc** — pause and resume

## How to run it

Serve the `game/` folder with any static server and open `index.html` in desktop
Chrome. For example, from this directory:

```sh
node serve.ts
```

then open http://localhost:8080. The game plays fully offline.

## Screenshots

`1-start.jpg` is the title over the grid; `2-play.jpg` is mid-race on lap 2;
`3-boost.jpg` is the field crossing a boost pad at 249 km/h; `4-finish.jpg` is
the results panel after 3 laps. All four are real renders of the game's own code.

## License

MIT — see `LICENSE`.
