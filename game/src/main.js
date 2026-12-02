// Boot and the one loop: input is read every frame, the race advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, countdown, play, paused and race
// over. The engine sound follows the player's speed while racing.
//
// ?seed=N fixes the scenery and AI wobble. ?shot=start|play|boost|finish (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createTrack } from './track.js';
import { createRace, EVENT_BOOST, EVENT_FINISH, EVENT_LAP } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_COUNTDOWN, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const track = createTrack();
const race = createRace(track, createRandom(seed));
// Debug handle for the play test: lets a test read lap, speed and phase live.
window.__race = race;
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, race);
  let painted = 0;
  function paint() {
    renderer.draw(race, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastCount = 4;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    audio.unlock();
    race.startCountdown();
    screen = SCREEN_COUNTDOWN;
    lastCount = 4;
    announce('Ember Circuit. Three laps, four cars. Get ready.');
  }

  function endRace() {
    if (screen === SCREEN_OVER) return;
    screen = SCREEN_OVER;
    audio.finish();
    if (best === 0 || race.player.finishMs < best) {
      best = race.player.finishMs;
      saveBest(best);
    }
    announce(`Race complete. You finished ${race.positionOf(race.player)} of 4.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startRace();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.idle();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Racing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const control = { steer: input.steer(), throttle: input.throttle(), brake: input.brake() };
    const events = race.step(STEP, control);
    if (events & EVENT_LAP) {
      audio.lap();
      announce(`Lap ${race.player.lap} of 3.`);
    }
    if (events & EVENT_BOOST) audio.boost();
    if (race.state.phase === 'finished' && screen !== SCREEN_OVER) endRace();
    if (events & EVENT_FINISH) endRace();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_COUNTDOWN) {
      const count = Math.ceil(race.state.countdownMs / 1000);
      if (count !== lastCount) {
        lastCount = count;
        audio.count(count <= 0);
      }
      race.step(STEP, { steer: 0, throttle: 0, brake: false });
      // Never let the countdown bank up sim time: the race must start from rest.
      accumulator = 0;
      if (race.state.phase === 'race') {
        screen = SCREEN_PLAY;
        audio.count(true);
        announce('Go!');
      }
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
      const player = race.player;
      const speedRatio = Math.min(1, Math.hypot(player.vx, player.vy) / 580);
      audio.engine(speedRatio, player.drifting, player.boosting);
    } else {
      accumulator = 0;
      if (screen !== SCREEN_TITLE) audio.idle();
    }
    renderer.draw(race, screen, best);
  }

  // Leaving the tab pauses a running race rather than letting it run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.idle();
      announce('Paused.');
    }
  });

  announce('Ember Circuit. Press Space or click to race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
