export type Platform = { x: number; y: number; w: number; checkpoint?: boolean };
export type Level = {
  name: string;
  subtitle: string;
  difficulty: string;
  platforms: Platform[];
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
    trail: [],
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
  s.deaths++;
}
export function step(s: GameState, input: Input, level: Level, dt: number) {
  if (s.won) return;
  s.time += dt;
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.coyote = s.grounded ? 0.1 : Math.max(0, s.coyote - dt);
  let wallJumpDirection = 0;\n  const wallContact = (level.walls ?? []).find((wall) =>
    s.y + 32 > wall.y && s.y < wall.y + wall.h &&
    (Math.abs(s.x + 24 - wall.x) < 3 || Math.abs(s.x - wall.x) < 3)
  );
  if (input.jump && wallContact && !s.grounded) {
    const side = s.x + 12 < wallContact.x ? -1 : 1;
    s.vy = -535;
    s.vx = side * 365;
    s.facing = side;
    s.jumps = 1;
    s.coyote = 0;
    s.dash = 0;
  } else if (input.jump && (s.jumps < 2 || s.coyote > 0)) {
    s.vy = -510;
    s.jumps = s.grounded || s.coyote > 0 ? 1 : s.jumps + 1;
    s.grounded = false;
    s.coyote = 0;
    s.dash = 0;
  }
  if (input.dash && s.cooldown === 0) {
    s.dash = 0.16;
    s.cooldown = 0.85;
  }
  const direction = Number(input.right) - Number(input.left);
  if (direction) s.facing = direction;
  s.vx = wallJumpDirection ? wallJumpDirection * 365 : s.dash > 0 ? s.facing * 780 : direction * 265;
  if (s.flight > 0) {
    s.flight = s.flight - dt < 1e-9 ? 0 : s.flight - dt;
    s.dash = 0;
    s.vy = -80;
  } else if (s.dash > 0) {
    s.dash = Math.max(0, s.dash - dt);
    s.vy = 0;
  } else s.vy = Math.min(s.vy + 1350 * dt, 850);
  const oldBottom = s.y + 32;
  const nextX = Math.max(0, s.x + s.vx * dt);
  const activeWalls = level.walls ?? [];
  let blockedX = nextX;
  for (const wall of activeWalls) {
    const verticalOverlap = s.y + 32 > wall.y && s.y < wall.y + wall.h;
    if (!verticalOverlap) continue;
    if (s.vx > 0 && s.x + 24 <= wall.x && nextX + 24 > wall.x) blockedX = Math.min(blockedX, wall.x - 24);
    if (s.vx < 0 && s.x >= wall.x && nextX < wall.x) blockedX = Math.max(blockedX, wall.x);
    if (Math.abs(blockedX + 24 - wall.x) < 2 || Math.abs(blockedX - wall.x) < 2) {
      s.vx = 0;
    }
  }
  s.x = blockedX;
  s.y += s.vy * dt;
  s.grounded = false;
  level.platforms.forEach((p, index) => {
    if (s.vy >= 0 && oldBottom <= p.y + 1 && s.y + 32 >= p.y && s.x + 24 > p.x && s.x < p.x + p.w) {
      s.y = p.y - 32;
      s.vy = 0;
      s.grounded = true;
      s.jumps = 0;
      if (p.checkpoint) s.checkpoint = index;
    }
  });
  if (s.y > 660) respawn(s, level);
  if (s.x > level.length - 40 && s.grounded) s.won = true;
  s.trail.unshift({ x: s.x, y: s.y });
  if (s.trail.length > 12) s.trail.pop();
}
export function formatTime(time: number) {
  return `${Math.floor(time / 60)
    .toString()
    .padStart(2, "0")}:${(time % 60).toFixed(2).padStart(5, "0")}`;
}
