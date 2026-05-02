export interface TableLayout { x: number; y: number; w: number; h: number; }
export interface Paddle { x: number; y: number; vx: number; vy: number; prevX: number; prevY: number; radius: number; color: string; }
export interface TrailPoint { x: number; y: number; }
export interface Puck { x: number; y: number; vx: number; vy: number; radius: number; trail: TrailPoint[]; lastTouch: number | null; }
export interface ShotClock { active: boolean; timeLeft: number; side: number | null; }
export interface Landmark { x: number; y: number; z: number; }
export interface HandPosition { x: number; y: number; landmarks: Landmark[]; }
export interface GameConfig {
  puckRadius: number; paddleRadius: number; maxPuckSpeed: number;
  wallRestitution: number; puckFriction: number; serveSpeed: number;
  aiSpeed: number; aiErrorRange: number; aiReactDelay: number;
}

export type GamePhase = 'MENU' | 'SETUP' | 'COUNTDOWN' | 'SERVING' | 'PLAYING' | 'GOAL' | 'GAMEOVER';
export type GameMode = 'solo' | 'duo';

export interface GameState {
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  videoEl: HTMLVideoElement | null;
  setupCanvas: HTMLCanvasElement | null;

  mode: GameMode;
  phase: GamePhase;
  cameraBg: boolean;

  T: TableLayout;
  readonly cx: number;
  readonly cy: number;

  GOAL_H: number;
  readonly goalTop: number;
  readonly goalBottom: number;
  GOAL_DEPTH: number;

  paddles: Paddle[] | null;
  puck: Puck | null;

  score: [number, number];
  WIN_SCORE: number;

  possession: number | null;
  serveTimer: number;
  SERVE_DELAY: number;

  shotClock: ShotClock;
  SHOT_CLOCK_DURATION: number;

  handPositions: [HandPosition | null, HandPosition | null];
  rawHands: Landmark[][];

  lastTime: number;
  goalTimer: number;
  GOAL_PAUSE: number;
  goalScorerIdx: number;
  countdownStep: number;
  countdownTimer: number;

  C: GameConfig;

  initObjects(): void;
  resetForServe(playerIdx: number): void;
  launchPuck(playerIdx: number): void;
}

const G: GameState = {
  canvas: null,
  ctx: null,
  videoEl: null,
  setupCanvas: null,

  mode: 'solo',
  phase: 'MENU',
  cameraBg: false,

  T: { x: 80, y: 50, w: 1120, h: 620 },
  get cx() { return this.T.x + this.T.w / 2; },
  get cy() { return this.T.y + this.T.h / 2; },

  GOAL_H: 204,
  get goalTop()    { return this.cy - this.GOAL_H / 2; },
  get goalBottom() { return this.cy + this.GOAL_H / 2; },
  GOAL_DEPTH: 38,

  paddles: null,
  puck: null,

  score: [0, 0],
  WIN_SCORE: 7,

  possession: null,
  serveTimer: 0,
  SERVE_DELAY: 2200,

  shotClock: { active: false, timeLeft: 7000, side: null },
  SHOT_CLOCK_DURATION: 7000,

  handPositions: [null, null],
  rawHands: [],

  lastTime: 0,
  goalTimer: 0,
  GOAL_PAUSE: 2400,
  goalScorerIdx: -1,
  countdownStep: 0,
  countdownTimer: 0,

  C: {
    puckRadius: 20,
    paddleRadius: 40,
    maxPuckSpeed: 17,
    wallRestitution: 0.90,
    puckFriction: 0.9990,
    serveSpeed: 6.5,
    aiSpeed: 10.5,
    aiErrorRange: 16,
    aiReactDelay: 80,
  },

  initObjects() {
    const { T, cx, cy, C } = this;
    this.paddles = [
      { x: T.x + 170,         y: cy, vx: 0, vy: 0, prevX: 0, prevY: 0, radius: C.paddleRadius, color: '#00e5ff' },
      { x: T.x + T.w - 170,   y: cy, vx: 0, vy: 0, prevX: 0, prevY: 0, radius: C.paddleRadius, color: '#ff2d87' },
    ];
    this.puck = { x: cx, y: cy, vx: 0, vy: 0, radius: C.puckRadius, trail: [], lastTouch: null };
    this.score = [0, 0];
    this.possession = null;
    this.shotClock = { active: false, timeLeft: this.SHOT_CLOCK_DURATION, side: null };
    this.handPositions = [null, null];
    this.rawHands = [];
  },

  resetForServe(playerIdx: number) {
    const { T, cx, cy } = this;
    const p = this.puck!;
    p.vx = 0; p.vy = 0; p.trail = [];
    p.x = playerIdx === 0 ? T.x + 220 : T.x + T.w - 220;
    p.y = cy;
    this.possession = playerIdx;
    this.serveTimer = 0;
    this.shotClock = { active: false, timeLeft: this.SHOT_CLOCK_DURATION, side: null };
    this.phase = 'SERVING';
  },

  launchPuck(playerIdx: number) {
    const angle = playerIdx === 0
      ? (Math.random() * 0.5 - 0.25)
      : (Math.PI + Math.random() * 0.5 - 0.25);
    this.puck!.vx = Math.cos(angle) * this.C.serveSpeed;
    this.puck!.vy = Math.sin(angle) * this.C.serveSpeed;
    this.possession = null;
    this.phase = 'PLAYING';
  },
};

export default G;
