import { farGravityScale, farLandsWarp } from "./farLands";
export type Platform = {
  x: number;
  y: number;
  w: number;
  checkpoint?: boolean;
  /** タイマー足場: 触れると timerDelay 秒後に3秒間消える（省略時は5秒） */
  timer?: boolean;
  timerDelay?: number;
  /** トゲ床: 上面のトゲに触れるとミス */
  spikes?: boolean;
  /** 見えないけど乗れる足場 */
  ghost?: boolean;
  conveyor?: number;
  move?: { dx: number; dy: number; speed: number };
};
export type Wall = {
  x: number;
  y: number;
  w: number;
  h: number;
  /** トゲ壁: 側面に触れるとミス（壁キック不可） */
  spikes?: boolean;
  turret?: boolean;
};
export type JumpPad = { x: number; y: number; w: number; vx?: number; vy?: number };
/** 紫のひし形ダイヤ（ステージ7）。触れると回収（ミスしても復活しない） */
export type Diamond = { x: number; y: number };
export type DashRing = { x: number; y: number; r?: number; vx: number; vy: number };
export type BounceOrb = { x: number; y: number; r?: number; vy?: number };
export type HollowDef = {
  x: number;
  y: number;
  range: number;
  minX: number;
  maxX: number;
  speed?: number;
};
export type HollowState = {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  facing: number;
  chasing: boolean;
  stealth: boolean;
  stealthTimer: number;
  stealthCooldown: number;
};
export const HOLLOW_SPEED = 185;
export const HOLLOW_RADIUS = 16;
export const HOLLOW_STEALTH_DURATION = 5;
export const HOLLOW_STEALTH_COOLDOWN = 10;

export type Level = {
  name: string;
  subtitle: string;
  difficulty: string;
  platforms: Platform[];
  walls?: Wall[];
  jumpPads?: JumpPad[];
  diamonds?: Diamond[];
  dashRings?: DashRing[];
  orbs?: BounceOrb[];
  hollows?: HollowDef[];
  length: number;
  noGoal?: boolean;
  farLands?: boolean;
};
export const levels: Level[] = [
  {
    name: "ルーフトップ",
    subtitle: "街の屋根を、軽やかに。",
    difficulty: "EASY",
    length: 2500,
    platforms: [
      { x: 0, y: 430, w: 330 },
      { x: 420, y: 370, w: 180 },
      { x: 700, y: 310, w: 150 },
      { x: 950, y: 395, w: 220, checkpoint: true },
      { x: 1270, y: 325, w: 160 },
      { x: 1530, y: 260, w: 140 },
      { x: 1770, y: 340, w: 230, checkpoint: true },
      { x: 2100, y: 280, w: 130 },
      { x: 2320, y: 380, w: 260 },
    ],
  },
  {
    name: "スカイライン",
    subtitle: "雲の上へ、もう一歩。",
    difficulty: "NORMAL",
    length: 2800,
    platforms: [
      { x: 0, y: 430, w: 280 },
      { x: 400, y: 330, w: 130 },
      { x: 660, y: 240, w: 130 },
      { x: 920, y: 350, w: 180, checkpoint: true },
      { x: 1240, y: 260, w: 110 },
      { x: 1500, y: 360, w: 110 },
      { x: 1760, y: 230, w: 170, checkpoint: true },
      { x: 2070, y: 320, w: 110 },
      { x: 2340, y: 230, w: 110 },
      { x: 2620, y: 370, w: 260 },
    ],
  },
  {
    name: "ミッドナイト",
    subtitle: "限界の、その先へ。",
    difficulty: "HARD",
    length: 3100,
    platforms: [
      { x: 0, y: 430, w: 250 },
      { x: 420, y: 320, w: 100 },
      { x: 700, y: 230, w: 90 },
      { x: 970, y: 350, w: 160, checkpoint: true },
      { x: 1310, y: 250, w: 80 },
      { x: 1600, y: 360, w: 80 },
      { x: 1890, y: 230, w: 140, checkpoint: true },
      { x: 2200, y: 340, w: 80 },
      { x: 2490, y: 240, w: 80 },
      { x: 2790, y: 330, w: 90 },
      { x: 3030, y: 380, w: 180 },
    ],
  },
  {
    name: "ウォールクライム",
    subtitle: "壁を蹴って、空へ。",
    difficulty: "EXPERT",
    length: 2930,
    walls: [
      { x: 1000, y: 110, w: 24, h: 220 },
      { x: 1116, y: 190, w: 24, h: 190 },
      { x: 1700, y: 215, w: 24, h: 225 },
      { x: 2560, y: 90, w: 24, h: 270 },
      { x: 2664, y: 170, w: 24, h: 270 },
    ],
    platforms: [
      { x: 0, y: 430, w: 230 },
      { x: 390, y: 365, w: 110 },
      { x: 620, y: 295, w: 100 },
      { x: 830, y: 380, w: 310, checkpoint: true },
      { x: 1140, y: 190, w: 170 },
      { x: 1440, y: 250, w: 100 },
      { x: 1724, y: 440, w: 220 },
      { x: 1960, y: 220, w: 190, checkpoint: true },
      { x: 2380, y: 440, w: 308 },
      { x: 2688, y: 180, w: 280 },
    ],
  },
  // ---- ステージ5: 消える足場とトゲの罠 ----
  {
    name: "バニッシュ・スパイク",
    subtitle: "消える足場、迫るトゲ。",
    difficulty: "MASTER",
    length: 4220,
    walls: [
      { x: 2206, y: 320, w: 24, h: 70, spikes: true },
      { x: 3680, y: 285, w: 24, h: 70, spikes: true },
    ],
    platforms: [
      { x: 0, y: 430, w: 240 },
      { x: 300, y: 430, w: 110, spikes: true },
      { x: 450, y: 415, w: 200 },
      { x: 730, y: 365, w: 130 },
      { x: 930, y: 395, w: 200, checkpoint: true },
      { x: 1180, y: 385, w: 160, timer: true },
      { x: 1400, y: 375, w: 160, timer: true },
      { x: 1620, y: 360, w: 160, timer: true },
      { x: 1840, y: 390, w: 510, checkpoint: true },
      { x: 2370, y: 320, w: 280 },
      { x: 2700, y: 300, w: 150, timer: true },
      { x: 2920, y: 315, w: 320, timer: true },
      { x: 3280, y: 375, w: 120, spikes: true },
      { x: 3420, y: 355, w: 440, checkpoint: true },
      { x: 3860, y: 285, w: 360 },
    ],
  },
  {
    name: "パルス・カタパルト",
    hollows: [{ x: 2520, y: 240, range: 360, minX: 2150, maxX: 2780 }],
    subtitle: "1秒の足場、迫る追尾トゲ。",
    difficulty: "CHALLENGER",
    length: 5120,
    walls: [
      { x: 1320, y: 250, w: 28, h: 90, turret: true },
      { x: 2700, y: 220, w: 28, h: 90, turret: true },
      { x: 4120, y: 210, w: 28, h: 90, turret: true },
      { x: 3380, y: 150, w: 24, h: 220 },
    ],
    jumpPads: [
      { x: 1940, y: 410, w: 70, vx: 480, vy: -710 },
      { x: 3660, y: 400, w: 70, vx: 500, vy: -720 },
    ],
    platforms: [
      { x: 0, y: 430, w: 260 },
      { x: 340, y: 400, w: 120, timer: true, timerDelay: 1 },
      { x: 530, y: 370, w: 120, timer: true, timerDelay: 1 },
      { x: 720, y: 340, w: 120, timer: true, timerDelay: 1 },
      { x: 920, y: 390, w: 220, checkpoint: true },
      { x: 1210, y: 370, w: 100, timer: true, timerDelay: 1 },
      { x: 1390, y: 350, w: 110 },
      { x: 1570, y: 320, w: 110, timer: true, timerDelay: 1 },
      { x: 1750, y: 380, w: 220, checkpoint: true },
      { x: 2020, y: 440, w: 320, spikes: true },
      { x: 2400, y: 330, w: 180 },
      { x: 2640, y: 380, w: 220, checkpoint: true },
      { x: 2930, y: 340, w: 110, timer: true, timerDelay: 1 },
      { x: 3110, y: 310, w: 110, timer: true, timerDelay: 1 },
      { x: 3230, y: 440, w: 140, spikes: true },
      { x: 3410, y: 370, w: 220, checkpoint: true },
      { x: 3740, y: 440, w: 300, spikes: true },
      { x: 4160, y: 320, w: 120, timer: true, timerDelay: 1 },
      { x: 4350, y: 300, w: 120, timer: true, timerDelay: 1 },
      { x: 4540, y: 380, w: 200, checkpoint: true },
      { x: 4800, y: 340, w: 320 },
    ],
  },
  // ---- ステージ7: ライトニング・パルクール（壁キック＋紫のダイヤ） ----
  {
    name: "ライトニング・パルクール",
    hollows: [{ x: 1680, y: 150, range: 380, minX: 1320, maxX: 2140 }],
    subtitle: "壁を蹴って、稲妻のように。",
    difficulty: "MASTER",
    length: 5660,
    walls: [
      { x: 990, y: 165, w: 24, h: 200 }, // 煙突A・左壁（右面 1014）
      { x: 1106, y: 225, w: 24, h: 190 }, // 煙突A・右壁（左面 1106）
      { x: 2320, y: 140, w: 24, h: 200 }, // 煙突B・左壁（右面 2344）
      { x: 2436, y: 200, w: 24, h: 190 }, // 煙突B・右壁（左面 2436）
      { x: 2976, y: 250, w: 24, h: 220 }, // 壁キック台1（右面 3000・P11の左端）
      { x: 4040, y: 80, w: 24, h: 200 }, // 煙突C・左壁（右面 4064）
      { x: 4156, y: 170, w: 24, h: 160 }, // 煙突C・右壁（左面 4156）
      { x: 4676, y: 200, w: 24, h: 250 }, // 壁キック台2（右面 4700・P17の左端）
    ],
    platforms: [
      { x: 0, y: 430, w: 260 }, // 0 スタート
      { x: 360, y: 395, w: 160 }, // 1
      { x: 600, y: 350, w: 140 }, // 2
      { x: 800, y: 415, w: 330, checkpoint: true }, // 3 CP1 煙突A入口
      { x: 1130, y: 225, w: 190 }, // 4 煙突A出口
      { x: 1380, y: 285, w: 170 }, // 5
      { x: 1650, y: 230, w: 170 }, // 6
      { x: 1890, y: 300, w: 160 }, // 7
      { x: 2130, y: 390, w: 330, checkpoint: true }, // 8 CP2 煙突B入口
      { x: 2460, y: 200, w: 190 }, // 9 煙突B出口
      { x: 2710, y: 300, w: 170 }, // 10 壁キック台1への助走
      { x: 3000, y: 470, w: 240 }, // 11 壁キック台1
      { x: 3260, y: 260, w: 270, checkpoint: true }, // 12 CP3 壁キック台1の着地
      { x: 3600, y: 220, w: 170 }, // 13
      { x: 3850, y: 330, w: 330, checkpoint: true }, // 14 CP4 煙突C入口
      { x: 4180, y: 170, w: 190 }, // 15 煙突C出口
      { x: 4440, y: 210, w: 160 }, // 16 壁キック台2への助走
      { x: 4700, y: 450, w: 240 }, // 17 壁キック台2
      { x: 5000, y: 230, w: 300, checkpoint: true }, // 18 CP5 壁キック台2の着地
      { x: 5360, y: 300, w: 300 }, // 19 ゴール
    ],
    diamonds: [
      // 序盤（4個）
      { x: 332, y: 292 }, // スタート→P1のジャンプ頂点
      { x: 590, y: 250 }, // P1→P2のジャンプ頂点
      { x: 1038, y: 262 }, // 煙突Aの中央（壁キック中）
      { x: 1250, y: 160 }, // P4出口の上（小さくジャンプ）
      // 中盤（4個）
      { x: 1958, y: 190 }, // P7の上（ジャンプ）
      { x: 2364, y: 236 }, // 煙突Bの中央（壁キック中）
      { x: 2540, y: 84 }, // 煙突Bを抜けた先の空中
      { x: 3210, y: 146 }, // 壁キック台1の二段ジャンプ頂点
      // 終盤（4個）
      { x: 3658, y: 82 }, // P13の上（ジャンプ）
      { x: 4094, y: 200 }, // 煙突Cの中央（壁キック中）
      { x: 4290, y: 70 }, // P15出口の上（ジャンプ）
      { x: 5140, y: 96 }, // P18の上（ジャンプ）
    ],
  },
  // ---- ステージ8: ネオン・オーバードライブ ----
  {
    name: "ネオン・オーバードライブ", hollows: [{ x: 4620, y: 240, range: 400, minX: 4380, maxX: 5050 }], subtitle: "加速して、飛んで、全部ぶち抜く。", difficulty: "HYPER", length: 8600,
    walls: [{ x: 3530, y: 130, w: 24, h: 220 }, { x: 3646, y: 190, w: 24, h: 220 }, { x: 3820, y: 170, w: 28, h: 90, turret: true }, { x: 5830, y: 260, w: 24, h: 110, spikes: true }, { x: 6860, y: 190, w: 28, h: 90, turret: true }],
    jumpPads: [{ x: 600, y: 416, w: 60, vx: 520, vy: -700 }, { x: 4940, y: 336, w: 60, vx: 560, vy: -720 }, { x: 7020, y: 376, w: 60, vx: 560, vy: -740 }],
    dashRings: [{ x: 840, y: 245, r: 34, vx: 660, vy: -180 }, { x: 1090, y: 210, r: 34, vx: 680, vy: -120 }, { x: 2470, y: 185, r: 34, vx: 680, vy: -160 }, { x: 5200, y: 175, r: 34, vx: 720, vy: -140 }, { x: 5980, y: 170, r: 34, vx: 680, vy: -160 }, { x: 7470, y: 175, r: 34, vx: 720, vy: -160 }, { x: 7740, y: 155, r: 34, vx: 740, vy: -150 }, { x: 8000, y: 195, r: 34, vx: 760, vy: -120 }],
    orbs: [{ x: 1870, y: 270, r: 22, vy: -610 }, { x: 2070, y: 215, r: 22, vy: -620 }, { x: 2270, y: 260, r: 22, vy: -640 }, { x: 5690, y: 200, r: 22, vy: -610 }, { x: 7260, y: 195, r: 22, vy: -600 }],
    platforms: [{ x: 0, y: 430, w: 260 }, { x: 320, y: 430, w: 340, conveyor: 260 }, { x: 1290, y: 310, w: 260, checkpoint: true }, { x: 1620, y: 370, w: 120, move: { dx: 0, dy: -65, speed: 1.8 } }, { x: 1820, y: 455, w: 820, spikes: true }, { x: 2720, y: 330, w: 280, checkpoint: true }, { x: 3080, y: 330, w: 150, timer: true, timerDelay: 1.5 }, { x: 3300, y: 300, w: 130, timer: true, timerDelay: 1.2 }, { x: 3490, y: 430, w: 300 }, { x: 3670, y: 200, w: 250 }, { x: 4000, y: 270, w: 140, move: { dx: 70, dy: 0, speed: 1.6 } }, { x: 4230, y: 300, w: 120, timer: true, timerDelay: 1.0 }, { x: 4410, y: 350, w: 260, checkpoint: true }, { x: 4720, y: 350, w: 280, conveyor: 280 }, { x: 5420, y: 240, w: 150, move: { dx: 0, dy: 70, speed: 2.0 } }, { x: 6180, y: 320, w: 260, checkpoint: true }, { x: 6510, y: 320, w: 260, conveyor: 300 }, { x: 6910, y: 390, w: 180, timer: true, timerDelay: 1.0 }, { x: 7160, y: 455, w: 1020, spikes: true }, { x: 8220, y: 310, w: 420, checkpoint: true }],
    diamonds: [{ x: 960, y: 170 }, { x: 1410, y: 210 }, { x: 1965, y: 175 }, { x: 2170, y: 140 }, { x: 2580, y: 120 }, { x: 3590, y: 120 }, { x: 4860, y: 250 }, { x: 5560, y: 130 }, { x: 7600, y: 105 }, { x: 7870, y: 115 }],
  },
 ];
export type TimerPhase = "idle" | "counting" | "gone";
export type PlatformTimer = { phase: TimerPhase; remaining: number };
export type FireDragon = { x: number; y: number; vx: number; dir: number; age: number };
export const DRAGON_COOLDOWN = 2.5;
export const DRAGON_DURATION = 1.1;
export const DRAGON_SPEED = 680;
export const DRAGON_STUN_TIME = 4;
export type GameState = {
  x: number; y: number; vx: number; vy: number; jumps: number; grounded: boolean;
  coyote: number; dash: number; cooldown: number; flight: number; facing: number;
  time: number; deaths: number; checkpoint: number; won: boolean;
  trail: { x: number; y: number }[];
  wallKick: number; wallDir: number; wallSide: number; wallKicks: number;
  /** タイマー足場の状態（足場インデックスごとに独立）。createGame / respawn で初期化。 */
  timers: Record<number, PlatformTimer>;
  padBoosts: number;
  /** 回収済みダイヤのインデックス（ステージ7）。新しいランで初期化、ミスでは維持。 */
  diamonds: number[];
  /** 回収エフェクト（描画用） */
  diamondFx: { index: number; x: number; y: number; at: number }[];
  ringBoost: number; ringVx: number; ringVy: number;
  ringsUsed: number; orbsUsed: number;
  ringCooldowns: Record<number, number>;
  orbCooldowns: Record<number, number>;
  burstFx: { x: number; y: number; color: string; at: number }[];
  fireDragons: FireDragon[];
  dragonCooldown: number;
  dragonUses: number;
  turretStun: Record<number, number>;
  hollows: HollowState[];
};
export type Input = { left: boolean; right: boolean; jump: boolean; dash: boolean; jumpHeld?: boolean };
export const WALL_KICK_VX = 440;
export const WALL_KICK_VY = -520;
export const WALL_KICK_LOCK = 0.16;
export const PLATFORM_TIMER = 5;
export function platformPos(p: Platform, time: number) {
  if (!p.move) return { x: p.x, y: p.y };
  const wave = Math.sin(time * p.move.speed);
  return { x: p.x + p.move.dx * wave, y: p.y + p.move.dy * wave };
}
export type TurretPhase = "idle" | "warn" | "fire";
export function turretPhase(s: GameState, index: number): TurretPhase {
  const cycle = (s.time + index * 0.9) % 3;
  return cycle >= 2.5 ? "fire" : cycle >= 1.8 ? "warn" : "idle";
}
export const PLATFORM_RESPAWN = 3;
export const SPIKE_H = 14;
export const RUN_SPEED = 265;
export const DASH_SPEED = 780;
export const RAY_SPEED = 340;
export const MARUNOSUKE_SPEED = 370;
export const BASE_JUMP_VY = -510;
export const MARUNOSUKE_JUMP_VY = -565;
export const BASE_GRAVITY = 1350;
export const MARUNOSUKE_GRAVITY = 1100;
export const DIAMOND_SIZE = 28;
export function createGame(): GameState {
  return {
    x: 90, y: 398, vx: 0, vy: 0, jumps: 0, grounded: true, coyote: 0.1,
    dash: 0, cooldown: 0, flight: 0, facing: 1, time: 0, deaths: 0,
    checkpoint: 0, won: false, trail: [], wallKick: 0, wallDir: 0,
    wallSide: 0, wallKicks: 0, timers: {}, padBoosts: 0, diamonds: [], diamondFx: [],
    ringBoost: 0, ringVx: 0, ringVy: 0, ringsUsed: 0, orbsUsed: 0, ringCooldowns: {}, orbCooldowns: {}, burstFx: [], fireDragons: [], dragonCooldown: 0, dragonUses: 0, turretStun: {}, hollows: [],
  };
}
export function respawn(s: GameState, level: Level) {
  const p = level.platforms[s.checkpoint] ?? level.platforms[0]!;
  s.x = p.x + 50; s.y = p.y - 32; s.vx = 0; s.vy = 0; s.jumps = 0;
  s.dash = 0; s.cooldown = 0; s.flight = 0; s.grounded = true; s.trail = [];
  s.wallKick = 0; s.wallDir = 0; s.wallSide = 0; s.timers = {}; s.fireDragons = []; s.dragonCooldown = 0; s.turretStun = {}; s.ringBoost = 0; s.ringVx = 0; s.ringVy = 0; s.ringCooldowns = {}; s.orbCooldowns = {}; s.burstFx = []; s.deaths++;
  // ホロウも初期位置・通常状態にリセット
  s.hollows = (level.hollows ?? []).map((h) => ({ x: h.x, y: h.y, homeX: h.x, homeY: h.y, facing: -1, chasing: false, stealth: false, stealthTimer: 0, stealthCooldown: HOLLOW_STEALTH_COOLDOWN }));
  // 回収済みダイヤ（s.diamonds）は復活させない
}
export function timerPhase(s: GameState, index: number): TimerPhase {
  return s.timers[index]?.phase ?? "idle";
}
export function timerRemaining(s: GameState, index: number, delay = PLATFORM_TIMER): number {
  return s.timers[index]?.remaining ?? delay;
}
function timerOf(s: GameState, index: number, delay = PLATFORM_TIMER): PlatformTimer {
  let t = s.timers[index];
  if (!t) { t = { phase: "idle", remaining: delay }; s.timers[index] = t; }
  return t;
}
// 壁キック専用の壁（金色）。トゲ壁は壁キック対象外。
function wallContact(s: GameState, walls: Wall[]) {
  for (const w of walls) {
    if (w.spikes || w.turret) continue;
    if (s.y + 32 <= w.y || s.y >= w.y + w.h) continue;
    if (Math.abs(s.x - (w.x + w.w)) <= 1.5) return -1;
    if (Math.abs(s.x + 24 - w.x) <= 1.5) return 1;
  }
  return 0;
}
function touchesSpikes(s: GameState, level: Level) {
  for (const p of level.platforms) {
    if (!p.spikes) continue;
    if (s.x + 24 > p.x && s.x < p.x + p.w && s.y + 32 > p.y - SPIKE_H && s.y < p.y) return true;
  }
  for (const w of level.walls ?? []) {
    if (!w.spikes) continue;
    if (s.x + 24 > w.x - 0.5 && s.x < w.x + w.w + 0.5 &&
      s.y + 32 > w.y + 0.5 && s.y < w.y + w.h - 0.5) return true;
  }
  return false;
}
export function triggerFireDragon(s: GameState): boolean {
  if (s.won || s.dragonCooldown > 0) return false;
  const dir = s.facing >= 0 ? 1 : -1;
  s.fireDragons.push({ x: s.x + (dir > 0 ? 24 : -24), y: s.y + 10, vx: dir * DRAGON_SPEED, dir, age: 0 });
  s.dragonCooldown = DRAGON_COOLDOWN; s.dragonUses += 1;
  s.burstFx.push({ x: s.x + 12, y: s.y + 14, color: "#ff6b35", at: s.time }); return true;
}
export function step(s: GameState, input: Input, level: Level, dt: number, runSpeed = RUN_SPEED, jumpVy = BASE_JUMP_VY, gravity = BASE_GRAVITY) {
  if (s.won) return;
  s.time += dt;
  const walls = level.walls ?? [];
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.dragonCooldown = Math.max(0, s.dragonCooldown - dt);
  for (const [key, value] of Object.entries(s.turretStun)) { const next = value - dt; if (next <= 0) delete s.turretStun[Number(key)]; else s.turretStun[Number(key)] = next; }
  for (const d of s.fireDragons) { d.x += d.vx * dt; d.age += dt; walls.forEach((w, i) => { if (!w.turret) return; if (d.x + 36 > w.x && d.x - 16 < w.x + w.w && d.y + 24 > w.y && d.y - 24 < w.y + w.h) { s.turretStun[i] = DRAGON_STUN_TIME; s.burstFx.push({ x: w.x + w.w / 2, y: w.y + w.h / 2, color: "#ff9b45", at: s.time }); } }); }
  if (s.fireDragons.length > 0) s.fireDragons = s.fireDragons.filter((d) => d.age < DRAGON_DURATION);
  for (const [key, value] of Object.entries(s.ringCooldowns)) { const next = value - dt; if (next <= 0) delete s.ringCooldowns[Number(key)]; else s.ringCooldowns[Number(key)] = next; }
  for (const [key, value] of Object.entries(s.orbCooldowns)) { const next = value - dt; if (next <= 0) delete s.orbCooldowns[Number(key)]; else s.orbCooldowns[Number(key)] = next; }
  s.coyote = s.grounded ? 0.1 : Math.max(0, s.coyote - dt);
  // Timer runs by game dt, independent of frame rate.
  level.platforms.forEach((p, i) => {
    if (!p.timer) return;
    const delay = p.timerDelay ?? PLATFORM_TIMER;
    const t = timerOf(s, i, delay);
    if (t.phase === "idle") return;
    t.remaining -= dt;
    if (t.phase === "counting" && t.remaining <= 1e-9) {
      t.phase = "gone"; t.remaining = PLATFORM_RESPAWN;
    } else if (t.phase === "gone" && t.remaining <= 1e-9) {
      t.phase = "idle"; t.remaining = delay;
    }
  });
  const contact = wallContact(s, walls);
  if (input.jump) {
    if (contact && !s.grounded) {
      s.vy = WALL_KICK_VY; s.facing = -contact; s.wallDir = -contact;
      s.wallKick = WALL_KICK_LOCK; s.grounded = false; s.coyote = 0;
      s.dash = 0; s.jumps = 1; s.wallKicks++;
    } else if (s.jumps < 2 || s.coyote > 0) {
      s.vy = jumpVy; s.jumps = s.grounded || s.coyote > 0 ? 1 : s.jumps + 1;
      s.grounded = false; s.coyote = 0; s.dash = 0; s.wallKick = 0;
    }
  }
  if (input.dash && s.cooldown === 0) { s.dash = 0.16; s.cooldown = 0.85; s.wallKick = 0; }
  const direction = Number(input.right) - Number(input.left);
  if (direction && s.wallKick === 0) s.facing = direction;
  if (s.ringBoost > 0) { s.vx = s.ringVx; s.vy = s.ringVy; s.ringBoost = Math.max(0, s.ringBoost - dt); }
  else {
    if (s.wallKick > 0) { s.wallKick = Math.max(0, s.wallKick - dt); s.vx = s.wallDir * WALL_KICK_VX; s.dash = 0; }
    else s.vx = s.dash > 0 ? s.facing * DASH_SPEED : direction * runSpeed;
    if (s.flight > 0) { s.flight = Math.max(0, s.flight - dt); s.dash = 0; s.vy = -80; }
    else if (s.dash > 0) { s.dash = Math.max(0, s.dash - dt); s.vy = 0; }
    else s.vy = Math.min(s.vy + gravity * farGravityScale(s, level) * dt, 850);
  }
  if (s.grounded) { for (const platform of level.platforms) { const pos = platformPos(platform, s.time); if (platform.conveyor && Math.abs(s.y + 32 - pos.y) < 1 && s.x + 24 > pos.x && s.x < pos.x + platform.w) { s.vx += platform.conveyor; break; } } }
  const oldBottom = s.y + 32, oldTop = s.y, oldX = s.x;
  s.x = Math.max(0, s.x + s.vx * dt);
  for (const w of walls) {
    if (s.y + 32 <= w.y || s.y >= w.y + w.h || s.x + 24 <= w.x || s.x >= w.x + w.w) continue;
    if (oldX + 24 <= w.x) s.x = w.x - 24;
    else if (oldX >= w.x + w.w) s.x = w.x + w.w;
    else s.x = s.wallDir < 0 ? w.x + w.w : w.x - 24;
    s.wallKick = 0; s.dash = 0;
  }
  s.y += s.vy * dt; s.grounded = false;
  for (const pad of level.jumpPads ?? []) if (s.vy >= 0 && s.x + 24 > pad.x && s.x < pad.x + pad.w && oldBottom <= pad.y + 2 && s.y + 32 >= pad.y) { s.y = pad.y - 32; s.vy = pad.vy ?? -680; s.vx = pad.vx ?? 440; s.grounded = false; s.coyote = 0; s.dash = 0; s.jumps = 1; s.wallKick = 0; s.padBoosts++; }
  for (const w of walls) {
    if (s.x + 24 <= w.x || s.x >= w.x + w.w) continue;
    if (s.vy >= 0 && oldBottom <= w.y + 1 && s.y + 32 >= w.y) {
      s.y = w.y - 32; s.vy = 0; s.grounded = true; s.jumps = 0; s.wallKick = 0;
    } else if (s.vy < 0 && oldTop >= w.y + w.h - 1 && s.y <= w.y + w.h) {
      s.y = w.y + w.h; s.vy = 0;
    }
  }
  let carriedBy: Platform | undefined;
  level.platforms.forEach((p, i) => {
    if (p.timer && timerPhase(s, i) === "gone") return;
    const pos = platformPos(p, s.time), prev = platformPos(p, s.time - dt);
    if (s.vy >= 0 && oldBottom <= prev.y + 1 && s.y + 32 >= pos.y && s.x + 24 > pos.x && s.x < pos.x + p.w) {
      s.y = pos.y - 32; s.vy = 0; s.grounded = true; s.jumps = 0; s.wallKick = 0; carriedBy = p; s.x += pos.x - prev.x;
      if (p.checkpoint) s.checkpoint = i;
    }
  });

  level.platforms.forEach((p, i) => {
    if (!p.timer) return;
    const delay = p.timerDelay ?? PLATFORM_TIMER;
    const t = timerOf(s, i, delay);
    if (t.phase !== "idle") return;
    if (s.grounded && Math.abs(s.y + 32 - p.y) < 0.5 && s.x + 24 > p.x && s.x < p.x + p.w) {
      t.phase = "counting"; t.remaining = delay;
    }
  });
  for (let i = 0; i < (level.dashRings ?? []).length; i++) { const ring = level.dashRings![i]!; const r = ring.r ?? 34; if (s.ringCooldowns[i] || Math.hypot(s.x + 12 - ring.x, s.y + 16 - ring.y) > r + 18) continue; s.ringBoost = 0.22; s.ringVx = ring.vx; s.ringVy = ring.vy; s.jumps = 0; s.cooldown = 0; s.grounded = false; s.coyote = 0; s.wallKick = 0; s.dash = 0; s.ringsUsed++; s.ringCooldowns[i] = 0.35; s.burstFx.push({ x: ring.x, y: ring.y, color: "#67e8f9", at: s.time }); }
  for (let i = 0; i < (level.orbs ?? []).length; i++) { const orb = level.orbs![i]!; const r = orb.r ?? 22; if (s.orbCooldowns[i] || Math.hypot(s.x + 12 - orb.x, s.y + 16 - orb.y) > r + 18) continue; s.vy = orb.vy ?? -610; s.jumps = 0; s.cooldown = 0; s.grounded = false; s.coyote = 0; s.wallKick = 0; s.dash = 0; s.orbsUsed++; s.orbCooldowns[i] = 0.35; s.burstFx.push({ x: orb.x, y: orb.y, color: "#ff79c6", at: s.time }); }
  s.burstFx = s.burstFx.filter((fx) => s.time - fx.at <= 0.45);
  // 紫のダイヤ回収（1回のランで同じダイヤは1度だけ。ミスしても復活しない）
  const gems = level.diamonds;
  if (gems) {
    for (let i = 0; i < gems.length; i++) {
      if (s.diamonds.includes(i)) continue;
      const d = gems[i]!;
      if (s.x + 24 > d.x && s.x < d.x + DIAMOND_SIZE && s.y + 32 > d.y && s.y < d.y + DIAMOND_SIZE) {
        s.diamonds.push(i);
        s.diamondFx.push({ index: i, x: d.x + DIAMOND_SIZE / 2, y: d.y + DIAMOND_SIZE / 2, at: s.time });
      }
    }
    if (s.diamondFx.length > 0 && s.time - s.diamondFx[0]!.at > 0.8) {
      s.diamondFx = s.diamondFx.filter((fx) => s.time - fx.at <= 0.8);
    }
  }
  const hDefs = level.hollows ?? [];
  if (s.hollows.length !== hDefs.length) {
    s.hollows = hDefs.map((h) => ({
      x: h.x, y: h.y, homeX: h.x, homeY: h.y, facing: -1,
      chasing: false, stealth: false, stealthTimer: 0,
      stealthCooldown: HOLLOW_STEALTH_COOLDOWN,
    }));
  }
  let hollowHit = false;
  for (let i = 0; i < hDefs.length; i++) {
    const def = hDefs[i]!;
    const h = s.hollows[i]!;
    if (h.stealth) {
      h.stealthTimer -= dt;
      if (h.stealthTimer <= 0) {
        h.stealth = false; h.stealthTimer = 0;
        h.stealthCooldown = HOLLOW_STEALTH_COOLDOWN;
      }
    } else {
      h.stealthCooldown -= dt;
      if (h.stealthCooldown <= 0) {
        h.stealth = true; h.stealthTimer = HOLLOW_STEALTH_DURATION;
        h.stealthCooldown = 0;
      }
    }
    const px = s.x + 12, py = s.y + 16;
    const dx = px - h.x, dy = py - h.y;
    const dist = Math.hypot(dx, dy);
    const inBounds = px >= def.minX && px <= def.maxX;
    h.chasing = dist <= def.range && inBounds;
    if (h.chasing && dist > 1) {
      const spd = def.speed ?? HOLLOW_SPEED;
      h.x += (dx / dist) * spd * dt;
      h.y += (dy / dist) * spd * dt;
      h.x = Math.max(def.minX, Math.min(def.maxX, h.x));
      h.facing = dx >= 0 ? 1 : -1;
    }
    if (Math.hypot(px - h.x, py - h.y) < HOLLOW_RADIUS + 14) hollowHit = true;
  }
  const turretHit = (level.walls ?? []).some((w, i) => w.turret && !((s.turretStun[i] ?? 0) > 0) && turretPhase(s, i) === "fire" && s.y + 32 > w.y + w.h / 2 - 14 && s.y < w.y + w.h / 2 + 14 && s.x + 24 > w.x - 140 && s.x < w.x + w.w + 140);
  if (touchesSpikes(s, level) || turretHit || hollowHit || s.y > 660) respawn(s, level);
  if (!level.noGoal && s.x > level.length - 40 && s.grounded) s.won = true;
  if (level.farLands) farLandsWarp(s);
  s.wallSide = wallContact(s, walls);
  s.trail.unshift({ x: s.x, y: s.y });
  if (s.trail.length > 12) s.trail.pop();
}
export function formatTime(time: number) {
  return `${Math.floor(time / 60).toString().padStart(2, "0")}:${(time % 60).toFixed(2).padStart(5, "0")}`;
}