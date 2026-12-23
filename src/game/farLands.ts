// src/game/farLands.ts
import type { GameState, Level, Platform } from "./engine";
export const BORDER_BLOCK = 29_999_984;
export const BORDER_X = 12_000_000;
export const PLAYER_W = 24;
export const FAR_START = BORDER_X - 8000;
export const FLOAT_ZONE = { from: FAR_START + 3200, to: FAR_START + 4400, scale: 0.25 };
export const LOOP_ZONE = { from: FAR_START + 4600, len: 800, maxY: 250 };
export const MONOLITH_X = FAR_START + 6500;
export const WATCHER_X = FAR_START + 7400;
export const GHOST_PATH: Platform[] = [
  { x: FAR_START + 4580, y: 240, w: 140, ghost: true },
  { x: FAR_START + 4800, y: 240, w: 140, ghost: true },
  { x: FAR_START + 5020, y: 235, w: 140, ghost: true },
  { x: FAR_START + 5240, y: 240, w: 140, ghost: true },
];
export function blockToX(block: number) { return (block / BORDER_BLOCK) * BORDER_X; }
export function xToBlock(x: number) { return Math.round((x / BORDER_X) * BORDER_BLOCK); }
export function farLandsPlatforms(): Platform[] {
  const F = FAR_START;
  const chunks: Platform[] = Array.from({ length: 8 }, (_, i) => ({ x: F + 1700 + i * 190, y: 330 - (i % 3) * 60 - (i > 4 ? 40 : 0), w: 100 }));
  return [
    { x: F - 300, y: 420, w: 3500, checkpoint: true }, ...chunks,
    { x: F + 3200, y: 420, w: 1200, checkpoint: true },
    { x: F + 3300, y: 300, w: 120 }, { x: F + 3550, y: 190, w: 120 },
    { x: F + 3820, y: 90, w: 140 }, { x: F + 4120, y: 150, w: 160 },
    { x: F + 4400, y: 420, w: 1600, checkpoint: true }, { x: F + 4460, y: 330, w: 80 },
    ...GHOST_PATH.map((p) => ({ ...p })), { x: F + 5420, y: 250, w: 200 },
    { x: F + 6650, y: 340, w: 80 }, { x: F + 6750, y: 250, w: 80 },
    { x: F + 6850, y: 130, w: 320 }, { x: F + 6910, y: 175, w: 200 },
    { x: F + 6970, y: 220, w: 80 },
    { x: F + 6000, y: 420, w: BORDER_X - (F + 6000), checkpoint: true },
  ];
}
export function farGravityScale(s: Pick<GameState, "x">, level: Level) {
  return level.farLands && s.x >= FLOAT_ZONE.from && s.x <= FLOAT_ZONE.to ? FLOAT_ZONE.scale : 1;
}
export function farLandsWarp(s: GameState) {
  const end = LOOP_ZONE.from + LOOP_ZONE.len;
  if (s.y > LOOP_ZONE.maxY && s.x > end && s.x < end + 60) { s.x -= LOOP_ZONE.len; s.trail = []; }
  if (s.x > BORDER_X - PLAYER_W) { s.x = BORDER_X - PLAYER_W; if (s.vx > 0) s.vx = 0; }
}
export function farCheckpointIndex(level: Level, x: number) {
  let idx = -1;
  level.platforms.forEach((p, i) => { if (p.checkpoint && x >= p.x && x <= p.x + p.w) idx = i; });
  return idx;
}
export function parseTeleport(cmd: string): { x: number; y: number; message: string } | null {
  if (cmd === "tp @s farlands" || cmd === "tp @s far") return { x: FAR_START + 100, y: 300, message: "🌌 世界の果て『ファーランズ』へテレポートしました…" };
  if (cmd === "tp @s border") return { x: BORDER_X - 700, y: 300, message: "🧱 ワールドボーダーの手前へテレポートしました" };
  if (cmd === "tp @s spawn") return { x: 90, y: 300, message: "🏠 スポーン地点に戻りました" };
  const m = cmd.match(/^tp @s (\d+)$/);
  if (m) {
    const block = Math.min(Number(m[1]), BORDER_BLOCK);
    const x = Math.min(blockToX(block), BORDER_X - PLAYER_W);
    return { x, y: 300, message: `📍 X: ${block.toLocaleString("en-US")} へテレポート（足場がない場所では落ちます）` };
  }
  return null;
}
export function farJitter(s: Pick<GameState, "x" | "time">) {
  if (s.x < FAR_START) return { x: 0, y: 0 };
  const a = 0.6 + (2.4 * (s.x - FAR_START)) / 8000;
  return { x: Math.sin(s.time * 57.3) * a, y: Math.cos(s.time * 43.1) * a * 0.6 };
}
function inView(x: number, w: number, camera: number) { return x + w > camera - 1200 && x < camera + 2400; }
function sign(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color = "#8ef0c8") {
  ctx.font = "bold 13px monospace"; const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = "rgba(5,10,18,0.75)"; ctx.fillRect(x, y - 16, w, 24);
  ctx.strokeStyle = color; ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.strokeRect(x, y - 16, w, 24);
  ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fillText(text, x + 8, y);
}
export function drawFarLands(ctx: CanvasRenderingContext2D, s: GameState, camera: number) {
  const F = FAR_START, t = s.time; ctx.save(); ctx.textAlign = "left";
  if (inView(5600, 500, camera)) sign(ctx, 5640, 330, "この先は虚無。 tp @s farlands");
  if (inView(F - 300, 1500, camera)) sign(ctx, F + 120, 300, `X: ${xToBlock(F + 120).toLocaleString("en-US")}  ようこそ、世界の果てへ`);
  if (inView(F + 1500, 1800, camera)) {
    for (let i = 0; i < 42; i++) {
      const x = F + 1500 + i * 40, seed = (i * 7919) % 13, top = 420 - (80 + seed * 22), gap = seed % 4 === 0 ? 60 : 0;
      for (let y = top; y < 420; y += 20) {
        if (gap && y > top + 40 && y < top + 40 + gap) continue;
        ctx.globalAlpha = 0.55; ctx.fillStyle = y === top ? "#5fae4a" : (Math.floor(y / 20) + i) % 3 === 0 ? "#6b4a2b" : "#4a3220"; ctx.fillRect(x, y, 38, 19);
      }
    }
    ctx.globalAlpha = 1; sign(ctx, F + 1520, 120, "FAR LANDS ─ 地形生成がバグっている", "#ffd16b");
  }
  if (inView(FLOAT_ZONE.from, FLOAT_ZONE.to - FLOAT_ZONE.from, camera)) {
    ctx.fillStyle = "rgba(150,110,255,0.10)"; ctx.fillRect(FLOAT_ZONE.from, -600, FLOAT_ZONE.to - FLOAT_ZONE.from, 1200);
    ctx.fillStyle = "#c9b5ff";
    for (let i = 0; i < 40; i++) { const px = FLOAT_ZONE.from + ((i * 137) % 1200), py = 560 - ((t * 40 + i * 53) % 640); ctx.globalAlpha = 0.45; ctx.fillRect(px, py, 3, 3); }
    ctx.globalAlpha = 1; sign(ctx, FLOAT_ZONE.from + 30, 380, "重力異常 0.25G", "#c9b5ff");
  }
  if (inView(LOOP_ZONE.from - 200, LOOP_ZONE.len + 400, camera)) {
    for (let k = 0; k < 4; k++) {
      const lx = LOOP_ZONE.from + 100 + k * 200; ctx.fillStyle = "#3a4650"; ctx.fillRect(lx, 330, 6, 90);
      ctx.fillStyle = "#ffe9a8"; ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3 + k); ctx.beginPath(); ctx.arc(lx + 3, 326, 8, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
    sign(ctx, LOOP_ZONE.from + 620, 370, "出口 →"); sign(ctx, LOOP_ZONE.from - 180, 200, "ほんとうの道は 見えない", "#ffd16b");
    if (t % 4 < 0.2) { ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; GHOST_PATH.forEach((p) => ctx.strokeRect(p.x, p.y, p.w, 10)); }
  }
  if (inView(MONOLITH_X - 200, 480, camera)) {
    const bob = Math.sin(t * 1.3) * 8; ctx.shadowColor = "#a77bff"; ctx.shadowBlur = 24; ctx.fillStyle = "#05030a"; ctx.fillRect(MONOLITH_X, 70 + bob, 80, 260); ctx.shadowBlur = 0;
    ctx.fillStyle = "#a77bff"; ctx.font = "bold 12px monospace"; const glyph = "▓▒░ERR0R░▒▓"; ctx.fillText(glyph.slice(0, 1 + (Math.floor(t * 6) % glyph.length)), MONOLITH_X - 6, 55 + bob);
  }
  if (inView(F + 6800, 900, camera)) {
    sign(ctx, F + 6830, 95, "ここに来たのは あなたが初めてではない", "#ff9aa8");
    if (Math.abs(s.x - WATCHER_X) > 380) {
      ctx.fillStyle = "#020204"; ctx.fillRect(WATCHER_X, 340, 24, 24); ctx.fillRect(WATCHER_X - 2, 364, 28, 56);
      ctx.fillStyle = "#ffffff"; ctx.shadowColor = "#ffffff"; ctx.shadowBlur = 8; ctx.fillRect(WATCHER_X + 4, 350, 5, 3); ctx.fillRect(WATCHER_X + 15, 350, 5, 3); ctx.shadowBlur = 0;
    } else { ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.font = "bold 14px monospace"; ctx.fillText("……", WATCHER_X, 380); }
  }
  if (inView(BORDER_X - 500, 800, camera)) {
    const shift = (t * 80) % 24;
    for (let y = -240; y < 600; y += 24) { ctx.fillStyle = Math.abs(y / 24) % 2 === 0 ? "rgba(255,60,90,0.45)" : "rgba(120,60,255,0.35)"; ctx.fillRect(BORDER_X, y + shift, 60, 12); }
    sign(ctx, BORDER_X - 330, 200, `WORLD BORDER  X: ${BORDER_BLOCK.toLocaleString("en-US")}`, "#ff6b7d");
  }
  ctx.restore();
}
