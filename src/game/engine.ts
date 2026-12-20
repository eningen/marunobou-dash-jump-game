export type Platform = { x: number; y: number; w: number; checkpoint?: boolean };
export type Wall = { x: number; y: number; w: number; h: number };
export type Level = {
  name: string;
  subtitle: string;
  difficulty: string;
  platforms: Platform[];
  walls?: Wall[];
  length: number;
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
    name: "ウォールクライム", subtitle: "壁を蹴って、空へ。", difficulty: "EXPERT", length: 2930,
    walls: [
      { x: 1000, y: 110, w: 24, h: 220 }, { x: 1116, y: 190, w: 24, h: 190 },
      { x: 1700, y: 215, w: 24, h: 225 }, { x: 2560, y: 90, w: 24, h: 270 },
      { x: 2664, y: 170, w: 24, h: 270 },
    ],
    platforms: [
      { x: 0, y: 430, w: 230 }, { x: 390, y: 365, w: 110 }, { x: 620, y: 295, w: 100 },
      { x: 830, y: 380, w: 310, checkpoint: true }, { x: 1140, y: 190, w: 170 },
      { x: 1440, y: 250, w: 100 }, { x: 1724, y: 440, w: 220 },
      { x: 1960, y: 220, w: 190, checkpoint: true }, { x: 2380, y: 440, w: 308 },
      { x: 2688, y: 180, w: 280 },
    ],
  },
 ];
export type GameState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  jumps: number;
  grounded: boolean;
  coyote: number;
  dash: number;
  cooldown: number;
  flight: number;
  facing: number;
  time: number;
  deaths: number;
  checkpoint: number;
  won: boolean;
  trail: { x: number; y: number }[];
  wallKick: number; wallDir: number; wallSide: number; wallKicks: number;
};
export type Input = { left: boolean; right: boolean; jump: boolean; dash: boolean };
export function createGame(): GameState {
  return {
    x: 90,
    y: 398,
    vx: 0,
    vy: 0,
    jumps: 0,
    grounded: true,
    coyote: 0.1,
    dash: 0,
    cooldown: 0,
    flight: 0,
    facing: 1,
    time: 0,
    deaths: 0,
    checkpoint: 0,
    won: false,
    trail: [], wallKick: 0, wallDir: 0, wallSide: 0, wallKicks: 0,
  };
}
export function respawn(s: GameState, level: Level) {
  const p = level.platforms[s.checkpoint] ?? level.platforms[0]!;
  s.x = p.x + 50;
  s.y = p.y - 32;
  s.vx = 0;
  s.vy = 0;
  s.jumps = 0;
  s.dash = 0;
  s.cooldown = 0;
  s.flight = 0;
  s.grounded = true;
  s.trail = [];
  s.wallKick = 0; s.wallDir = 0; s.wallSide = 0;
  s.deaths++;
}
export const WALL_KICK_VX = 440, WALL_KICK_VY = -520, WALL_KICK_LOCK = 0.16;
function wallContact(s: GameState, walls: Wall[]) {
  for (const w of walls) {
    if (s.y + 32 <= w.y || s.y >= w.y + w.h) continue;
    if (Math.abs(s.x - (w.x + w.w)) <= 1.5) return -1;
    if (Math.abs(s.x + 24 - w.x) <= 1.5) return 1;
  }
  return 0;
}
export function step(s: GameState, input: Input, level: Level, dt: number) {
  if (s.won) return;
  s.time += dt; const walls = level.walls ?? [];
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.coyote = s.grounded ? 0.1 : Math.max(0, s.coyote - dt);
  const contact = wallContact(s, walls);
  if (input.jump) {
    if (contact && !s.grounded) {
      s.vy = WALL_KICK_VY; s.facing = -contact; s.wallDir = -contact;
      s.wallKick = WALL_KICK_LOCK; s.grounded = false; s.coyote = 0;
      s.dash = 0; s.jumps = 1; s.wallKicks++;
    } else if (s.jumps < 2 || s.coyote > 0) {
      s.vy = -510; s.jumps = s.grounded || s.coyote > 0 ? 1 : s.jumps + 1;
      s.grounded = false; s.coyote = 0; s.dash = 0; s.wallKick = 0;
    }
  }
  if (input.dash && s.cooldown === 0) { s.dash = 0.16; s.cooldown = 0.85; s.wallKick = 0; }
  const direction = Number(input.right) - Number(input.left);
  if (direction && s.wallKick === 0) s.facing = direction;
  if (s.wallKick > 0) { s.wallKick = Math.max(0, s.wallKick - dt); s.vx = s.wallDir * WALL_KICK_VX; s.dash = 0; }
  else s.vx = s.dash > 0 ? s.facing * 780 : direction * 265;
  if (s.flight > 0) { s.flight = Math.max(0, s.flight - dt); s.dash = 0; s.vy = -80; }
  else if (s.dash > 0) { s.dash = Math.max(0, s.dash - dt); s.vy = 0; }
  else s.vy = Math.min(s.vy + 1350 * dt, 850);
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
  for (const w of walls) {
    if (s.x + 24 <= w.x || s.x >= w.x + w.w) continue;
    if (s.vy >= 0 && oldBottom <= w.y + 1 && s.y + 32 >= w.y) {
      s.y = w.y - 32; s.vy = 0; s.grounded = true; s.jumps = 0; s.wallKick = 0;
    } else if (s.vy < 0 && oldTop >= w.y + w.h - 1 && s.y <= w.y + w.h) { s.y = w.y + w.h; s.vy = 0; }
  }
  level.platforms.forEach((p, i) => {
    if (s.vy >= 0 && oldBottom <= p.y + 1 && s.y + 32 >= p.y && s.x + 24 > p.x && s.x < p.x + p.w) {
      s.y = p.y - 32; s.vy = 0; s.grounded = true; s.jumps = 0; s.wallKick = 0;
      if (p.checkpoint) s.checkpoint = i;
    }
  });
  if (s.y > 660) respawn(s, level);
  if (s.x > level.length - 40 && s.grounded) s.won = true;
  s.wallSide = wallContact(s, walls); s.trail.unshift({ x: s.x, y: s.y });
  if (s.trail.length > 12) s.trail.pop();
}
export function formatTime(time: number) {
  return `${Math.floor(time / 60)
    .toString()
    .padStart(2, "0")}:${(time % 60).toFixed(2).padStart(5, "0")}`;
}
