// One race car: arcade physics with a velocity vector, so steering hard at speed
// slides the tail out (a drift), and grass drags the car down. The same car is driven
// by the player (input) or by the autopilot (AI), which only differ in what steering
// and throttle they ask for.

import { BOOST, CAR } from './config.js';

export const EVENT_BOOST = 1;

/**
 * `driver` is { name, color, dark, number, ai } plus, for AI cars, a target top
 * speed and a lateral offset from the racing line. `start` is { x, y, angle, s }.
 */
export function createCar(driver, start) {
  const car = {
    driver,
    x: start.x,
    y: start.y,
    heading: start.angle,
    vx: 0,
    vy: 0,
    steer: 0,
    throttle: 0,
    braking: false,
    boosting: false,
    drifting: false,
    offTrack: false,
    boostTimer: 0,
    /** Centreline sample nearest the car, for lap math. */
    sample: 0,
    s: start.s,
    sPrev: start.s,
    lap: 1,
    nextCheckpoint: 0,
    finished: false,
    finishMs: 0,
    lapStartMs: 0,
    lapTimes: [],
    bestLapMs: 0,
    progress: 0,
  };

  /** One fixed step. `control` is { steer (-1..1), throttle (0..1), brake (bool) }. */
  function step(dt, control, onTrack) {
    const fx = Math.cos(car.heading);
    const fy = Math.sin(car.heading);
    // Split the velocity into forward and sideways parts.
    let forward = car.vx * fx + car.vy * fy;
    let lateral = -car.vx * fy + car.vy * fx;

    const grip = car.drifting ? CAR.gripDrift : onTrack ? CAR.gripTrack : CAR.gripGrass;
    lateral *= Math.exp(-grip * dt);

    const top = car.boosting ? BOOST.maxSpeed : onTrack ? CAR.maxSpeed : CAR.grassMaxSpeed;
    const accel = onTrack ? CAR.accel : CAR.accel * 0.55;
    if (control.throttle > 0) forward += control.throttle * accel * dt;
    if (car.boosting) forward += BOOST.accel * dt;
    if (control.brake) {
      if (forward > 20) forward -= CAR.brake * dt;
      else forward = Math.max(-CAR.reverseMax, forward - CAR.accel * 0.6 * dt);
    }
    forward -= forward * CAR.drag * dt;
    if (forward > top) forward = top;
    if (forward < -CAR.reverseMax) forward = -CAR.reverseMax;
    car.braking = control.brake && forward > 20;

    // Steering bites harder the faster the car goes, and reverses when reversing.
    const speedFactor = Math.min(1, Math.abs(forward) / 240);
    const steerRate = CAR.turnRate * speedFactor * (forward < 0 ? -1 : 1);
    car.heading += control.steer * steerRate * dt;
    car.steer = control.steer;
    car.throttle = control.throttle;

    // A hard steer at speed is a drift: the tail steps out and the car bleeds speed.
    car.drifting = Math.abs(control.steer) > 0.75 && Math.abs(forward) > CAR.driftSpeed && onTrack;
    if (car.drifting) forward -= 26 * dt;

    const nx = Math.cos(car.heading);
    const ny = Math.sin(car.heading);
    car.vx = nx * forward - ny * lateral;
    car.vy = ny * forward + nx * lateral;
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    if (car.boostTimer > 0) car.boostTimer -= dt;
    car.boosting = car.boostTimer > 0;
    return Math.abs(forward);
  }

  /** Speed in px/s, for the HUD and the AI. */
  function speed() {
    return Math.hypot(car.vx, car.vy);
  }

  return { car, step, speed };
}

/** Wrap an angle difference into [-PI, PI]. */
function angleDiff(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * The AI driver: pure pursuit of a point ahead on the racing line, braking for sharp
 * corners, full throttle on the straights. `track` is the circuit, `car` the car it
 * drives, `topSpeed` its own ceiling, `offset` its lateral line choice.
 */
export function autopilot(track, car, topSpeed, offset) {
  const lookahead = 110 + Math.min(90, Math.hypot(car.vx, car.vy) * 0.22);
  const target = track.pointAt(car.s + lookahead);
  // Slide the aim point sideways so cars on the same line do not stack up.
  const aimX = target.x - Math.sin(target.angle) * offset;
  const aimY = target.y + Math.cos(target.angle) * offset;
  const wantAngle = Math.atan2(aimY - car.y, aimX - car.x);
  const turn = angleDiff(wantAngle, car.heading);
  const steer = Math.max(-1, Math.min(1, turn * 2.4));

  // How sharp is the road ahead? Brake early for a hairpin, flat out for a sweeper.
  let sharp = 0;
  for (let probe = 60; probe <= 260; probe += 40) {
    sharp = Math.max(sharp, Math.abs(track.curvature(track.pointAt(car.s + probe).index)));
  }
  const cornerSpeed = sharp > 0.0045 ? 170 : sharp > 0.0028 ? 235 : topSpeed;
  const speed = Math.hypot(car.vx, car.vy);
  const throttle = speed < cornerSpeed ? 1 : 0.25;
  return { steer, throttle, brake: speed > cornerSpeed + 40 };
}
