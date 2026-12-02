// The race: the grid, the countdown, laps and checkpoints, positions, boost pads,
// car-to-car bumps, skid marks and the clock. No drawing and no browser in it.

import { BOOST, CAR, GRID, LAPS, STEP, TRACK } from './config.js';
import { autopilot, createCar } from './car.js';

export const EVENT_FINISH = 1;
export const EVENT_LAP = 2;
export const EVENT_CHECKPOINT = 4;
export const EVENT_BOOST = 8;

const AI_TOP = [372, 360, 388];
const AI_OFFSET = [-26, 22, 0];
const COUNTDOWN_MS = 3000;
const MAX_MARKS = 420;

function gridSlot(track, row, side) {
  // Two cars a row, a car-length and a half apart, just behind the start line.
  const s = track.length - 26 - row * 46;
  const p = track.pointAt(s);
  const lateral = side === 0 ? -24 : 24;
  return {
    x: p.x - Math.sin(p.angle) * lateral,
    y: p.y + Math.cos(p.angle) * lateral,
    angle: p.angle,
    s,
  };
}

/** `track` is the circuit from track.js; `random` seeds the scenery and AI wobble. */
export function createRace(track, random) {
  const scenery = track.scatter(random);
  const cars = [];
  for (let index = 0; index < GRID.length; index += 1) {
    const driver = { ...GRID[index], ai: index !== 0 };
    const slot = gridSlot(track, Math.floor(index / 2), index % 2);
    const built = createCar(driver, slot);
    built.car.sample = track.nearest(slot.x, slot.y, 0).index;
    built.car.s = track.sOf(built.car.sample);
    built.car.sPrev = built.car.s;
    cars.push(built);
  }
  const player = cars[0].car;

  const state = {
    track,
    scenery,
    cars: cars.map((built) => built.car),
    phase: 'title',
    countdownMs: COUNTDOWN_MS,
    raceMs: 0,
    finishedMs: 0,
    marks: [],
    puffs: [],
    events: 0,
  };

  function reset() {
    for (let index = 0; index < cars.length; index += 1) {
      const built = cars[index];
      const slot = gridSlot(track, Math.floor(index / 2), index % 2);
      const c = built.car;
      c.x = slot.x;
      c.y = slot.y;
      c.heading = slot.angle;
      c.vx = 0;
      c.vy = 0;
      c.steer = 0;
      c.throttle = 0;
      c.braking = false;
      c.boosting = false;
      c.drifting = false;
      c.offTrack = false;
      c.boostTimer = 0;
      c.sample = track.nearest(slot.x, slot.y, 0).index;
      c.s = track.sOf(c.sample);
      c.sPrev = c.s;
      c.lap = 1;
      c.nextCheckpoint = 0;
      c.finished = false;
      c.finishMs = 0;
      c.lapStartMs = 0;
      c.lapTimes = [];
      c.bestLapMs = 0;
      c.progress = 0;
    }
    state.phase = 'title';
    state.countdownMs = COUNTDOWN_MS;
    state.raceMs = 0;
    state.finishedMs = 0;
    state.marks = [];
    state.puffs = [];
  }

  function startCountdown() {
    reset();
    state.phase = 'countdown';
    state.countdownMs = COUNTDOWN_MS;
  }

  /** Where a car stands in the race: finished cars by time, the rest by progress. */
  function rank() {
    const order = [...state.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishMs - b.finishMs;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    return order;
  }

  function positionOf(car) {
    return rank().indexOf(car) + 1;
  }

  /** Seconds between the player and the car ahead, for the HUD gap readout. */
  function gapToAhead() {
    const order = rank();
    const at = order.indexOf(player);
    if (at === 0 || player.finished) return 0;
    const ahead = order[at - 1];
    const speed = Math.max(120, Math.hypot(player.vx, player.vy));
    return Math.max(0, (ahead.progress - player.progress) / speed);
  }

  function stepCar(built, dt, control) {
    const c = built.car;
    const near = track.nearest(c.x, c.y, c.sample);
    c.sample = near.index;
    c.sPrev = c.s;
    c.s = near.s;
    c.offTrack = Math.abs(near.off) > TRACK.halfWidth - 4;

    // Boost pads: a glowing strip across the track that throws the car forward.
    let onPad = false;
    for (const padS of track.boostAt) {
      const along = Math.abs(((c.s - padS + track.length * 1.5) % track.length) - track.length * 0.5);
      if (along < 26 && Math.abs(near.off) < TRACK.halfWidth) onPad = true;
    }
    if (onPad && c.boostTimer <= 0) {
      c.boostTimer = 1.1;
      state.events |= EVENT_BOOST;
    }

    const speed = built.step(dt, control, !c.offTrack);

    // Lap math: checkpoints in order, then the start line closes the lap.
    if (!c.finished) {
      if (c.nextCheckpoint < 3 && c.sPrev < track.checkpoints[c.nextCheckpoint] && c.s >= track.checkpoints[c.nextCheckpoint]) {
        c.nextCheckpoint += 1;
        if (c === player) state.events |= EVENT_CHECKPOINT;
      }
      const crossed = c.sPrev > track.length * 0.9 && c.s < track.length * 0.1;
      if (crossed && c.nextCheckpoint === 3) {
        const lapMs = state.raceMs - c.lapStartMs;
        c.lapTimes.push(lapMs);
        if (c.bestLapMs === 0 || lapMs < c.bestLapMs) c.bestLapMs = lapMs;
        c.lapStartMs = state.raceMs;
        c.nextCheckpoint = 0;
        if (c.lap === LAPS) {
          c.finished = true;
          c.finishMs = state.raceMs;
          if (c === player) state.events |= EVENT_FINISH;
        } else {
          c.lap += 1;
          if (c === player) state.events |= EVENT_LAP;
        }
      }
    }
    c.progress = c.finished ? LAPS * track.length : (c.lap - 1) * track.length + c.s;
    return speed;
  }

  function collide() {
    for (let a = 0; a < state.cars.length; a += 1) {
      for (let b = a + 1; b < state.cars.length; b += 1) {
        const ca = state.cars[a];
        const cb = state.cars[b];
        const dx = cb.x - ca.x;
        const dy = cb.y - ca.y;
        const d2 = dx * dx + dy * dy;
        const min = CAR.length * 0.9;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        ca.x -= nx * push;
        ca.y -= ny * push;
        cb.x += nx * push;
        cb.y += ny * push;
        const swap = 0.5;
        const tvx = ca.vx;
        const tvy = ca.vy;
        ca.vx = ca.vx * (1 - swap) + cb.vx * swap;
        ca.vy = ca.vy * (1 - swap) + cb.vy * swap;
        cb.vx = cb.vx * (1 - swap) + tvx * swap;
        cb.vy = cb.vy * (1 - swap) + tvy * swap;
      }
    }
  }

  function dropMarks() {
    for (const c of state.cars) {
      if (!c.drifting && !c.offTrack) continue;
      const back = -CAR.length / 2 + 2;
      const fx = Math.cos(c.heading);
      const fy = Math.sin(c.heading);
      for (const side of [-1, 1]) {
        const px = -fy * side * (CAR.width / 2 - 2);
        const py = fx * side * (CAR.width / 2 - 2);
        state.marks.push({
          x: c.x - fx * back + px,
          y: c.y - fy * back + py,
          angle: c.heading,
          life: 1,
        });
        if (c.offTrack) state.puffs.push({ x: c.x + px, y: c.y + py, life: 1, r: 4 + random() * 4 });
      }
    }
    if (state.marks.length > MAX_MARKS) state.marks.splice(0, state.marks.length - MAX_MARKS);
    for (const mark of state.marks) mark.life -= STEP / 9;
    state.marks = state.marks.filter((mark) => mark.life > 0);
    for (const puff of state.puffs) {
      puff.life -= STEP / 0.9;
      puff.r += 14 * STEP;
    }
    state.puffs = state.puffs.filter((puff) => puff.life > 0);
  }

  /** How far ahead the nearest car is, straight in front of `car` — Infinity when clear. */
  function carAhead(car) {
    const fx = Math.cos(car.heading);
    const fy = Math.sin(car.heading);
    let nearest = Infinity;
    for (const other of state.cars) {
      if (other === car) continue;
      const dx = other.x - car.x;
      const dy = other.y - car.y;
      const forward = dx * fx + dy * fy;
      const lateral = Math.abs(-dx * fy + dy * fx);
      if (forward > 0 && forward < 70 && lateral < 24 && forward < nearest) nearest = forward;
    }
    return nearest;
  }

  /**
   * One fixed step. `control` drives the player; the AI drives itself. Returns the
   * events of this step as bit flags (EVENT_FINISH, EVENT_LAP, ...).
   */
  function step(dt, control) {
    state.events = 0;
    if (state.phase === 'countdown') {
      state.countdownMs -= dt * 1000;
      if (state.countdownMs <= 0) {
        state.phase = 'race';
        for (const c of state.cars) c.lapStartMs = 0;
      }
      return 0;
    }
    if (state.phase !== 'race') return 0;
    state.raceMs += dt * 1000;

    for (let index = 0; index < cars.length; index += 1) {
      const built = cars[index];
      const c = built.car;
      if (c.finished) continue;
      if (index === 0) stepCar(built, dt, control);
      else {
        const ai = autopilot(track, c, AI_TOP[index - 1], AI_OFFSET[index - 1]);
        // Do not shunt the car ahead: lift off, and brake if right on its bumper.
        const ahead = carAhead(c);
        if (ahead < 60) ai.throttle = Math.min(ai.throttle, 0.35);
        if (ahead < 38) ai.brake = true;
        stepCar(built, dt, ai);
      }
    }
    collide();
    dropMarks();

    if (player.finished) {
      state.phase = 'finished';
      state.finishedMs = state.raceMs;
    }
    return state.events;
  }

  reset();
  return { state, reset, startCountdown, step, rank, positionOf, gapToAhead, player };
}
