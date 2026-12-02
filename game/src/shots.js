// The screenshot scenes behind ?shot=start|play|boost|finish. Each one plays the real
// rules forward from a fresh race, the player steered by the same autopilot that drives
// the AI cars, so the frame is what a real race looks like and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import { autopilot } from './car.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 18;
const BOOST_SECONDS = 0.45;
const FINISH_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** Put a car on the track at distance `s`, rolling at `speed` px/s. */
function placeAt(race, car, s, speed) {
  const p = race.state.track.pointAt(s);
  car.x = p.x;
  car.y = p.y;
  car.heading = p.angle;
  car.vx = Math.cos(p.angle) * speed;
  car.vy = Math.sin(p.angle) * speed;
  car.sample = p.index;
  car.s = p.s;
  car.sPrev = p.s;
}

function raceSeconds(race, seconds) {
  for (let index = 0; index < seconds / SAMPLE; index += 1) {
    const player = race.player;
    race.step(SAMPLE, autopilot(race.state.track, player, 385, 0));
    if (race.state.phase !== 'race') break;
  }
}

/**
 * Set `race` to the named scene and return the screen to draw over it and the best
 * race time to show. Start is the title over the grid; play is mid-race on lap 1;
 * boost is the player crossing a boost pad; finish is the results panel.
 */
export function stageShot(name, race) {
  race.reset();
  const track = race.state.track;
  if (name !== 'play' && name !== 'boost' && name !== 'finish') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  race.state.phase = 'race';
  race.state.raceMs = 0;
  for (const car of race.state.cars) car.lapStartMs = 0;

  if (name === 'boost') {
    // Line the field up just before the first boost pad, rolling at speed, then
    // hold full throttle so the player crosses the pad with the boost flame lit.
    const padS = track.boostAt[0];
    for (let index = 0; index < race.state.cars.length; index += 1) {
      placeAt(race, race.state.cars[index], padS - 130 - index * 26, 320 - index * 12);
    }
    for (let index = 0; index < BOOST_SECONDS / SAMPLE; index += 1) {
      race.step(SAMPLE, { steer: 0, throttle: 1, brake: false });
      if (race.state.phase !== 'race') break;
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'play') {
    raceSeconds(race, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // Finish: drive the whole race until the player crosses the line on lap 3.
  raceSeconds(race, FINISH_LIMIT_SECONDS);
  return { screen: race.state.phase === 'finished' ? SCREEN_OVER : SCREEN_PLAY, best: race.player.finishMs };
}
