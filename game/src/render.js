// Drawing only: the circuit, the cars, the HUD and the panels. The 1280x720 playfield
// is scaled to fit the window and centred. Flat canvas shapes and text; the whole
// track is always in view, so one screenshot reads as a racing game at a glance.

import { CAR, FIELD, FONT, KMH, LAPS, PALETTE, TRACK } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Format milliseconds as M:SS.cc. */
export function formatTime(ms) {
  if (!ms || ms <= 0) return '--:--.--';
  const total = Math.floor(ms / 10);
  const minutes = Math.floor(total / 6000);
  const seconds = Math.floor((total % 6000) / 100);
  const centis = total % 100;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

const PLACES = ['1st', '2nd', '3rd', '4th'];

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || 400}:${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || 400} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function panel(x, y, w, h) {
    context.fillStyle = PALETTE.panel;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.beginPath();
    if (context.roundRect) context.roundRect(x, y, w, h, 10);
    else context.rect(x, y, w, h);
    context.fill();
    context.stroke();
  }

  function strokeSamples(track, offset, width, color, dash) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    if (dash) context.setLineDash(dash);
    context.beginPath();
    for (let index = 0; index <= track.total; index += 1) {
      const p = track.samples[index % track.total];
      const x = p.x - Math.sin(p.angle) * offset;
      const y = p.y + Math.cos(p.angle) * offset;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
    context.setLineDash([]);
  }

  function drawGrass() {
    context.fillStyle = PALETTE.grassA;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Mowed stripes, so the grass is not one flat slab.
    context.fillStyle = PALETTE.grassB;
    for (let x = 0; x < FIELD.width; x += 160) context.fillRect(x, 0, 80, FIELD.height);
  }

  function drawTrees(scenery) {
    for (const tree of scenery.trees) {
      context.fillStyle = 'rgba(0, 0, 0, 0.25)';
      context.beginPath();
      context.arc(tree.x + 3, tree.y + 4, tree.r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = tree.shade > 0.5 ? PALETTE.treeLight : PALETTE.tree;
      context.beginPath();
      context.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255, 255, 255, 0.12)';
      context.beginPath();
      context.arc(tree.x - tree.r * 0.3, tree.y - tree.r * 0.3, tree.r * 0.45, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawStands() {
    // Grandstands along the main straight, above the track.
    for (const standX of [380, 560, 740]) {
      context.fillStyle = PALETTE.stand;
      context.fillRect(standX, 30, 130, 34);
      context.fillStyle = PALETTE.standRoof;
      context.fillRect(standX - 4, 22, 138, 10);
      context.fillStyle = 'rgba(255, 255, 255, 0.25)';
      for (let seat = 0; seat < 6; seat += 1) context.fillRect(standX + 10 + seat * 20, 40, 10, 16);
    }
  }

  function drawInfieldMark() {
    // The circuit's name, painted on the infield grass — visible mid-race, hidden
    // behind the title panel on the title screen.
    context.save();
    context.globalAlpha = 0.3;
    text('EMBER CIRCUIT', 640, 340, 34, '#e8f0e4', 'center', 800);
    context.restore();
  }

  function drawKerbs(track) {
    context.lineWidth = 8;
    context.lineCap = 'butt';
    for (let index = 0; index < track.total; index += 1) {
      if (Math.abs(track.curvature(index)) < 0.0022) continue;
      const p = track.samples[index];
      const red = Math.floor(index / 6) % 2 === 0;
      context.strokeStyle = red ? PALETTE.kerbRed : PALETTE.kerbWhite;
      for (const side of [-1, 1]) {
        const ox = -Math.sin(p.angle) * side;
        const oy = Math.cos(p.angle) * side;
        context.beginPath();
        context.moveTo(p.x + ox * (TRACK.halfWidth - 2), p.y + oy * (TRACK.halfWidth - 2));
        context.lineTo(p.x + ox * (TRACK.halfWidth + 7), p.y + oy * (TRACK.halfWidth + 7));
        context.stroke();
      }
    }
  }

  function drawBridge(track) {
    // The raised deck: a shadow, lighter asphalt, and rails on both sides.
    const from = track.pointAt(track.bridgeFrom);
    const to = track.pointAt(track.bridgeTo);
    void from;
    void to;
    context.save();
    context.beginPath();
    const first = track.pointAt(track.bridgeFrom - 4);
    context.moveTo(first.x, first.y);
    for (let s = track.bridgeFrom - 4; s <= track.bridgeTo + 4; s += 8) {
      const p = track.pointAt(s);
      context.lineTo(p.x, p.y);
    }
    context.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    context.lineWidth = TRACK.halfWidth * 2 + 12;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.stroke();
    context.strokeStyle = PALETTE.asphaltBridge;
    context.lineWidth = TRACK.halfWidth * 2;
    context.stroke();
    context.restore();
    // Rails: thin lines just outside the deck edges.
    for (const side of [-1, 1]) {
      context.strokeStyle = '#9aa3ad';
      context.lineWidth = 3;
      context.beginPath();
      let started = false;
      for (let s = track.bridgeFrom; s <= track.bridgeTo; s += 8) {
        const p = track.pointAt(s);
        const x = p.x - Math.sin(p.angle) * side * (TRACK.halfWidth + 7);
        const y = p.y + Math.cos(p.angle) * side * (TRACK.halfWidth + 7);
        if (!started) {
          context.moveTo(x, y);
          started = true;
        } else context.lineTo(x, y);
      }
      context.stroke();
    }
  }

  function drawBoostPads(track) {
    for (const padS of track.boostAt) {
      const p = track.pointAt(padS);
      context.save();
      context.translate(p.x, p.y);
      context.rotate(p.angle);
      context.fillStyle = PALETTE.boostGlow;
      context.fillRect(-16, -TRACK.halfWidth + 6, 32, TRACK.halfWidth * 2 - 12);
      context.fillStyle = PALETTE.boost;
      for (let chevron = 0; chevron < 3; chevron += 1) {
        const cx = -10 + chevron * 10;
        context.beginPath();
        context.moveTo(cx, -30);
        context.lineTo(cx + 8, 0);
        context.lineTo(cx, 30);
        context.lineTo(cx + 5, 0);
        context.closePath();
        context.fill();
      }
      context.restore();
    }
  }

  function drawStartLine(track) {
    const p = track.pointAt(0);
    const square = 12;
    const cols = 8;
    context.save();
    context.translate(p.x, p.y);
    context.rotate(p.angle);
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        context.fillStyle = (row + col) % 2 === 0 ? '#111111' : '#f5f5f5';
        context.fillRect(-square + row * square, -TRACK.halfWidth + col * (TRACK.halfWidth * 2 / cols), square, TRACK.halfWidth * 2 / cols);
      }
    }
    context.restore();
  }

  function drawMarks(state) {
    for (const mark of state.marks) {
      context.save();
      context.globalAlpha = Math.max(0, mark.life) * 0.8;
      context.translate(mark.x, mark.y);
      context.rotate(mark.angle);
      context.fillStyle = PALETTE.tyre;
      context.fillRect(-9, -2, 18, 4);
      context.restore();
    }
    context.globalAlpha = 1;
    for (const puff of state.puffs) {
      context.globalAlpha = Math.max(0, puff.life) * 0.45;
      context.fillStyle = PALETTE.smoke;
      context.beginPath();
      context.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawCar(car) {
    context.save();
    context.translate(car.x, car.y);
    context.rotate(car.heading);
    // Shadow.
    context.fillStyle = 'rgba(0, 0, 0, 0.35)';
    context.beginPath();
    context.ellipse(2, 3, CAR.length / 2 + 2, CAR.width / 2 + 2, 0, 0, Math.PI * 2);
    context.fill();
    // Boost flame.
    if (car.boosting) {
      context.fillStyle = '#ff9d00';
      context.beginPath();
      context.moveTo(-CAR.length / 2, -6);
      context.lineTo(-CAR.length / 2 - 16 - Math.random() * 8, 0);
      context.lineTo(-CAR.length / 2, 6);
      context.closePath();
      context.fill();
    }
    // Body.
    context.fillStyle = car.driver.color;
    context.beginPath();
    if (context.roundRect) context.roundRect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 5);
    else context.rect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width);
    context.fill();
    // Nose stripe and rear wing.
    context.fillStyle = car.driver.dark;
    context.fillRect(CAR.length / 2 - 8, -CAR.width / 2, 8, CAR.width);
    context.fillRect(-CAR.length / 2 - 2, -CAR.width / 2 - 1, 4, CAR.width + 2);
    // Cockpit and helmet.
    context.fillStyle = '#10141c';
    context.beginPath();
    if (context.roundRect) context.roundRect(-3, -6, 10, 12, 3);
    else context.rect(-3, -6, 10, 12);
    context.fill();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(2, 0, 3.5, 0, Math.PI * 2);
    context.fill();
    // Brake lights.
    if (car.braking) {
      context.fillStyle = '#ff2222';
      context.fillRect(-CAR.length / 2 - 1, -CAR.width / 2 + 2, 3, 4);
      context.fillRect(-CAR.length / 2 - 1, CAR.width / 2 - 6, 3, 4);
    }
    context.restore();
    // Number above the car, readable at a glance.
    text(String(car.driver.number), car.x, car.y - CAR.width / 2 - 6, 13, '#ffffff', 'center', 800);
  }

  function drawHud(state, race) {
    const player = race.player;
    const speedKmh = Math.round(Math.hypot(player.vx, player.vy) * KMH);
    // Top-left: lap, race time, best lap.
    panel(16, 14, 250, 92);
    text(`LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 32, 48, 26, PALETTE.text, 'left', 800);
    text(`TIME ${formatTime(state.raceMs)}`, 32, 76, 17, PALETTE.muted, 'left', 600);
    text(`BEST ${formatTime(player.bestLapMs)}`, 32, 98, 17, PALETTE.muted, 'left', 600);
    // Top-centre: the speed, big.
    panel(540, 14, 200, 92);
    text(`${speedKmh}`, 640, 74, 52, PALETTE.text, 'center', 800);
    text('km/h', 640, 96, 15, PALETTE.muted, 'center', 600);
    if (player.offTrack && state.phase === 'race') {
      text('OFF TRACK', 640, 132, 18, PALETTE.red, 'center', 800);
    }
    // Top-right: position and the gap ahead.
    const position = race.positionOf(player);
    panel(1014, 14, 250, 92);
    text(`${PLACES[position - 1]} / 4`, 1248, 52, 30, position === 1 ? PALETTE.gold : PALETTE.text, 'right', 800);
    const gap = race.gapToAhead();
    text(player.finished ? `FINISHED ${formatTime(player.finishMs)}` : position === 1 ? 'LEADING THE RACE' : `GAP AHEAD +${gap.toFixed(1)}s`, 1248, 82, 16, PALETTE.muted, 'right', 600);
    // Bottom-right: the position tower, so the field stays visible.
    const order = race.rank();
    panel(1054, 560, 210, 140);
    text('POSITIONS', 1070, 584, 13, PALETTE.muted, 'left', 700);
    for (let index = 0; index < order.length; index += 1) {
      const c = order[index];
      const y = 608 + index * 22;
      const isPlayer = c === player;
      text(`P${index + 1}`, 1070, y, 16, isPlayer ? PALETTE.accent : PALETTE.text, 'left', 800);
      text(c.driver.name, 1104, y, 16, isPlayer ? PALETTE.accent : PALETTE.text, 'left', 700);
      const gapToLeader = index === 0 ? '' : `+${((order[0].progress - c.progress) / Math.max(120, Math.hypot(c.vx, c.vy))).toFixed(1)}s`;
      text(c.finished ? formatTime(c.finishMs) : gapToLeader, 1248, y, 15, PALETTE.muted, 'right', 600);
    }
    // Bottom-left: controls, small and out of the way.
    text('↑ accelerate · ↓ brake · ← → steer · P pause', 16, 706, 14, 'rgba(255, 255, 255, 0.55)', 'left', 600);
  }

  function drawCountdown(state) {
    const count = Math.ceil(state.countdownMs / 1000);
    context.fillStyle = 'rgba(8, 12, 8, 0.35)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text(count > 0 ? String(count) : 'GO!', FIELD.width / 2, 400, 150, count > 0 ? PALETTE.text : PALETTE.green, 'center', 800);
    text('EMBER CIRCUIT — SUNSET GRAND PRIX', FIELD.width / 2, 470, 26, PALETTE.accent, 'center', 700);
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 34 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    if (context.roundRect) context.roundRect(x, y, width, height, 14);
    else context.rect(x, y, width, height);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center', 800);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 34, 21, PALETTE.muted, 'center', 600);
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.gold, 'center', 700);
  }

  /** Paint one frame: the circuit, then the HUD or a panel for the screen the game is on. */
  function draw(race, screen, bestMs) {
    const state = race.state;
    const track = state.track;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawGrass();
    drawInfieldMark();
    drawTrees(state.scenery);
    drawStands();
    strokeSamples(track, 0, TRACK.halfWidth * 2, PALETTE.asphalt);
    drawBridge(track);
    strokeSamples(track, TRACK.halfWidth - 4, 3, PALETTE.edge);
    strokeSamples(track, -(TRACK.halfWidth - 4), 3, PALETTE.edge);
    strokeSamples(track, 0, 2, PALETTE.centreDash, [14, 18]);
    drawKerbs(track);
    drawBoostPads(track);
    drawStartLine(track);
    drawMarks(state);
    for (const car of state.cars) drawCar(car);

    if (screen === SCREEN_TITLE) {
      drawPanel('EMBER CIRCUIT', [
        'Sunset Grand Prix — 3 laps, 4 cars, one champion.',
        'Brake early for the hairpin, ride the boost pads, mind the grass.',
        bestMs > 0 ? `Best race so far: ${formatTime(bestMs)}` : 'No race yet — set the first time.',
      ], 'Press Space or click to race');
      return;
    }
    drawHud(state, race);
    if (screen === SCREEN_COUNTDOWN) drawCountdown(state);
    else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The race waits for you.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      const player = race.player;
      const position = race.positionOf(player);
      const lines = [
        `You finished ${PLACES[position - 1]} of 4 — total ${formatTime(player.finishMs)}.`,
        `Best lap ${formatTime(player.bestLapMs)} — laps: ${player.lapTimes.map(formatTime).join('  ')}.`,
        bestMs > 0 && player.finishMs < bestMs ? 'New best race time!' : `Best race time: ${formatTime(bestMs)}.`,
      ];
      drawPanel('RACE COMPLETE', lines, 'Press Space or click to race again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
