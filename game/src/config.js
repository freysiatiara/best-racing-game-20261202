// Ember Circuit — every tuning number, colour and track point in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Laps in a race, and the cars on the grid (player first). */
export const LAPS = 3;
export const GRID = [
  { name: 'YOU', color: '#ff6b35', dark: '#c24a1d', number: 7 },
  { name: 'NOVA', color: '#19c2d8', dark: '#0e7d8f', number: 12 },
  { name: 'KAI', color: '#8b5cf6', dark: '#5b34b8', number: 23 },
  { name: 'MIRA', color: '#a3e635', dark: '#65a30d', number: 44 },
];

/** Car physics: pixel units, speed shown as km/h = px/s * KMH. */
export const CAR = {
  length: 30,
  width: 16,
  accel: 280,
  brake: 520,
  reverseMax: 130,
  /** Top speed on tarmac, px/s. */
  maxSpeed: 380,
  /** Top speed on grass. */
  grassMaxSpeed: 175,
  /** How fast the car turns, rad/s at full lock and full speed. */
  turnRate: 2.9,
  /** Lateral grip: how fast sideways slide is killed, per second. */
  gripTrack: 9,
  gripGrass: 4.5,
  gripDrift: 2.2,
  /** Steering hard above this speed starts a drift. */
  driftSpeed: 270,
  drag: 0.12,
};

/** Boost pads: speed added per second while on one, and the raised cap. */
export const BOOST = { accel: 520, maxSpeed: 580 };

/** km/h shown per px/s of speed. */
export const KMH = 0.55;

/** The circuit: a closed Catmull-Rom loop through these control points. The shape is
 *  deliberate — a long main straight, a fast right sweeper, a hairpin at the far left,
 *  and an S-curve along the bottom — so the track reads from one screenshot. */
export const TRACK_POINTS = [
  { x: 640, y: 118 },
  { x: 940, y: 108 },
  { x: 1120, y: 196 },
  { x: 1150, y: 372 },
  { x: 1030, y: 516 },
  { x: 830, y: 566 },
  { x: 650, y: 486 },
  { x: 480, y: 566 },
  { x: 300, y: 522 },
  { x: 178, y: 402 },
  { x: 196, y: 224 },
  { x: 380, y: 128 },
];

export const TRACK = {
  halfWidth: 48,
  /** Samples per spline segment; 12 segments * 48 = 576 centreline samples. */
  subdivisions: 48,
  /** Boost pads sit at these fractions of a lap. */
  boostAt: [0.12, 0.58],
  /** The bridge section: a fraction range drawn as a raised deck. */
  bridgeFrom: 0.62,
  bridgeTo: 0.7,
};

export const PALETTE = {
  backdrop: '#0d1a12',
  grassA: '#2f7a33',
  grassB: '#2a6e2f',
  asphalt: '#3b3f47',
  asphaltBridge: '#4a4f59',
  edge: '#e8e6df',
  kerbRed: '#d43d2a',
  kerbWhite: '#f2efe6',
  centreDash: '#c9cdd6',
  boost: '#22d3ee',
  boostGlow: 'rgba(34, 211, 238, 0.35)',
  tree: '#1d5c26',
  treeLight: '#2f8a3a',
  stand: '#7c5a3a',
  standRoof: '#b8452f',
  tyre: 'rgba(20, 20, 24, 0.55)',
  smoke: 'rgba(220, 220, 220, 0.5)',
  panel: 'rgba(10, 14, 20, 0.78)',
  panelEdge: 'rgba(255, 255, 255, 0.14)',
  text: '#f4f1e8',
  muted: '#a8b0a4',
  accent: '#ffb347',
  gold: '#f2c94c',
  green: '#4ade80',
  red: '#ef4444',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best race time is kept between visits (this browser only). */
export const BEST_KEY = 'ember-circuit.best-ms';
