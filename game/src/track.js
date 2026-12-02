// The circuit: a closed Catmull-Rom spline through TRACK_POINTS, sampled into a dense
// centreline with a distance along it, so cars can ask where they are on the lap, how
// far along they are, and whether they are still on the tarmac. No drawing here.

import { TRACK, TRACK_POINTS } from './config.js';

/** One Catmull-Rom segment, t in [0, 1). */
function splinePoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

export function createTrack() {
  const points = TRACK_POINTS;
  const count = points.length;
  const samples = [];
  for (let segment = 0; segment < count; segment += 1) {
    const p0 = points[(segment - 1 + count) % count];
    const p1 = points[segment];
    const p2 = points[(segment + 1) % count];
    const p3 = points[(segment + 2) % count];
    for (let step = 0; step < TRACK.subdivisions; step += 1) {
      samples.push(splinePoint(p0, p1, p2, p3, step / TRACK.subdivisions));
    }
  }
  const total = samples.length;
  // Tangent angle and distance along the lap for every sample.
  const dist = new Float64Array(total + 1);
  for (let index = 0; index < total; index += 1) {
    const a = samples[index];
    const b = samples[(index + 1) % total];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    samples[index].angle = Math.atan2(dy, dx);
    dist[index + 1] = dist[index] + Math.hypot(dx, dy);
  }
  const length = dist[total];

  /** The centreline sample at distance `s` along the lap, with its tangent angle. */
  function pointAt(s) {
    let wrapped = s % length;
    if (wrapped < 0) wrapped += length;
    // Binary search over the cumulative distances.
    let low = 0;
    let high = total;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (dist[mid + 1] < wrapped) low = mid + 1;
      else high = mid;
    }
    const index = low % total;
    const next = (index + 1) % total;
    const span = dist[index + 1] - dist[index] || 1;
    const t = (wrapped - dist[index]) / span;
    const a = samples[index];
    const b = samples[next];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      angle: a.angle,
      index,
      s: wrapped,
    };
  }

  /**
   * The nearest centreline sample to (x, y), searched in a window around `hint` (the
   * car's last sample, so a car never jumps across the track). Returns the sample's
   * distance along the lap, its index, and how far off the centreline the point is.
   */
  function nearest(x, y, hint) {
    const window = 60;
    let bestIndex = hint;
    let bestD2 = Infinity;
    for (let offset = -window; offset <= window; offset += 1) {
      const index = (hint + offset + total) % total;
      const p = samples[index];
      const dx = p.x - x;
      const dy = p.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIndex = index;
      }
    }
    const p = samples[bestIndex];
    // Signed lateral offset: positive is left of the direction of travel.
    const nx = -Math.sin(p.angle);
    const ny = Math.cos(p.angle);
    const off = (x - p.x) * nx + (y - p.y) * ny;
    return { index: bestIndex, s: dist[bestIndex], dist: Math.sqrt(bestD2), off };
  }

  /** Distance along the lap of a sample index. */
  function sOf(index) {
    return dist[((index % total) + total) % total];
  }

  /** Curvature at a sample: the tangent's turn per pixel, for kerbs and AI braking. */
  function curvature(index) {
    const before = samples[(index - 4 + total) % total].angle;
    const after = samples[(index + 4) % total].angle;
    let turn = after - before;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    const span = dist[(index + 4) % total] - dist[(index - 4 + total) % total];
    return turn / (Math.abs(span) || 1);
  }

  /** Scenery that never moves: trees outside the track and the main grandstand. */
  function scatter(random) {
    const trees = [];
    let guard = 0;
    while (trees.length < 46 && guard < 900) {
      guard += 1;
      const x = 30 + random() * 1220;
      const y = 30 + random() * 660;
      let clear = true;
      for (let index = 0; index < total; index += 8) {
        const dx = samples[index].x - x;
        const dy = samples[index].y - y;
        if (dx * dx + dy * dy < (TRACK.halfWidth + 46) * (TRACK.halfWidth + 46)) {
          clear = false;
          break;
        }
      }
      if (clear) trees.push({ x, y, r: 9 + random() * 9, shade: random() });
    }
    return { trees };
  }

  return {
    samples,
    total,
    length,
    pointAt,
    nearest,
    sOf,
    curvature,
    scatter,
    boostAt: TRACK.boostAt.map((fraction) => fraction * length),
    bridgeFrom: TRACK.bridgeFrom * length,
    bridgeTo: TRACK.bridgeTo * length,
    checkpoints: [0.25, 0.5, 0.75].map((fraction) => fraction * length),
  };
}
