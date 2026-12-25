import { BASE_GRAVITY, BASE_JUMP_VY, RUN_SPEED, createGame, levels, step } from "./engine";
import { MAX_TICKS } from "./rta";

export type GhostKind = "self" | "world";
export interface GhostData {
  stage: number;
  label: string;
  kind: GhostKind;
  timeMs: number;
  frames: number[];
  runSpeed?: number;
  jumpVy?: number;
  gravity?: number;
}
export interface GhostPoint { t: number; x: number; y: number; facing: number; dash: number; grounded: boolean; }
export interface GhostDrawItem { label: string; kind: GhostKind; point: GhostPoint; }
const STORAGE_PREFIX = "nighthop_self_ghost_v1_";
export function encodeGhostFrames(frames: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < frames.length; i++) {
    const v = frames[i]!;
    const lastIdx = out.length - 2;
    if (lastIdx >= 0 && out[lastIdx] === v) out[lastIdx + 1] = (out[lastIdx + 1] ?? 0) + 1;
    else out.push(v, 1);
  }
  return out;
}
export function decodeGhostFrames(rle: number[], maxTicks = MAX_TICKS): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < rle.length; i += 2) {
    const v = rle[i]!;
    const count = rle[i + 1]!;
    if (!Number.isInteger(v) || v < 0 || v > 15 || !Number.isInteger(count) || count <= 0) break;
    const take = Math.min(count, maxTicks - out.length);
    for (let k = 0; k < take; k++) out.push(v);
    if (out.length >= maxTicks) break;
  }
  return out;
}
export function buildGhostPath(ghost: GhostData): GhostPoint[] {
  const level = levels[ghost.stage];
  if (!level) return [];
  const frames = decodeGhostFrames(ghost.frames);
  if (frames.length === 0) return [];
  const s = createGame();
  const runSpeed = ghost.runSpeed ?? RUN_SPEED;
  const jumpVy = ghost.jumpVy ?? BASE_JUMP_VY;
  const gravity = ghost.gravity ?? BASE_GRAVITY;
  const points: GhostPoint[] = [{ t: 0, x: s.x, y: s.y, facing: s.facing, dash: s.dash, grounded: s.grounded }];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]!;
    step(s, { left: Boolean(f & 1), right: Boolean(f & 2), jump: Boolean(f & 4), dash: Boolean(f & 8) }, level, 1 / 120, runSpeed, jumpVy, gravity);
    if (i % 2 === 1 || i === frames.length - 1 || s.won) {
      points.push({ t: s.time, x: s.x, y: s.y, facing: s.facing, dash: s.dash, grounded: s.grounded });
    }
    if (s.won) break;
  }
  return points;
}
export function sampleGhostPoint(path: GhostPoint[], time: number): GhostPoint | null {
  if (path.length === 0) return null;
  if (time <= 0) return path[0]!;
  const last = path[path.length - 1]!;
  if (time >= last.t) return last;
  let lo = 0, hi = path.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (path[mid]!.t <= time) lo = mid;
    else hi = mid;
  }
  const a = path[lo]!, b = path[hi]!, span = b.t - a.t;
  const k = span > 0 ? Math.max(0, Math.min(1, (time - a.t) / span)) : 0;
  return { t: time, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, facing: a.facing, dash: a.dash, grounded: a.grounded };
}
export function loadSelfGhost(stage: number): GhostData | null {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${stage}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GhostData>;
    if (!parsed || !Array.isArray(parsed.frames) || typeof parsed.timeMs !== "number") return null;
    return { stage, label: "自分", kind: "self", timeMs: parsed.timeMs, frames: parsed.frames,
      ...(typeof parsed.runSpeed === "number" ? { runSpeed: parsed.runSpeed } : {}),
      ...(typeof parsed.jumpVy === "number" ? { jumpVy: parsed.jumpVy } : {}),
      ...(typeof parsed.gravity === "number" ? { gravity: parsed.gravity } : {}) };
  } catch { return null; }
}
export function saveSelfGhost(ghost: GhostData): boolean {
  try {
    const existing = loadSelfGhost(ghost.stage);
    if (existing && existing.timeMs <= ghost.timeMs) return false;
    window.localStorage.setItem(`${STORAGE_PREFIX}${ghost.stage}`, JSON.stringify(ghost));
    return true;
  } catch { return false; }
}
