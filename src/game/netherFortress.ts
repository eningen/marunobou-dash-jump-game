// ネザー要塞：高い柱の橋・2階建ての中央砦・見張り台・宝箱2個
import type { BlockType } from "./survivalTerrain";

const CHUNK_WIDTH = 16;
const CHUNK_HEIGHT = 64;
export const FORTRESS_REGION_CHUNKS = 12;
export const FORTRESS_WIDTH_CHUNKS = 3;
const FORTRESS_DECK_Y = 30;

function idx(lx: number, y: number): number { return y * CHUNK_WIDTH + lx; }
function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export interface NetherFortressInfo {
  region: number; startChunk: number; deckY: number; chests: { tx: number; ty: number }[];
}
export function getFortressStartChunk(region: number, seed: number): number {
  const maxOffset = FORTRESS_REGION_CHUNKS - FORTRESS_WIDTH_CHUNKS;
  const offset = Math.floor(hash2(region, 91, seed + 503) * (maxOffset + 1));
  return region * FORTRESS_REGION_CHUNKS + offset;
}
export function getNetherFortressInfo(cx: number, seed: number): NetherFortressInfo | null {
  const region = Math.floor(cx / FORTRESS_REGION_CHUNKS);
  const startChunk = getFortressStartChunk(region, seed);
  if (cx < startChunk || cx >= startChunk + FORTRESS_WIDTH_CHUNKS) return null;
  if (startChunk <= 0 && startChunk + FORTRESS_WIDTH_CHUNKS - 1 >= 0) return null;
  return { region, startChunk, deckY: FORTRESS_DECK_Y, chests: [
    { tx: (startChunk + 1) * CHUNK_WIDTH + 8, ty: FORTRESS_DECK_Y - 1 },
    { tx: (startChunk + 2) * CHUNK_WIDTH + 11, ty: FORTRESS_DECK_Y - 6 },
  ] };
}
export function isNetherFortressChestAt(tx: number, ty: number, seed: number): boolean {
  if (!Number.isInteger(tx) || !Number.isInteger(ty)) return false;
  const info = getNetherFortressInfo(Math.floor(tx / CHUNK_WIDTH), seed);
  return info !== null && info.chests.some((c) => c.tx === tx && c.ty === ty);
}
function set(blocks: BlockType[], lx: number, y: number, type: BlockType): void {
  if (lx < 0 || lx >= CHUNK_WIDTH || y <= 0 || y >= CHUNK_HEIGHT - 1) return;
  blocks[idx(lx, y)] = type;
}
function pillar(blocks: BlockType[], lx: number, fromY: number, toY: number): void {
  for (let y = fromY; y <= toY; y++) set(blocks, lx, y, y === fromY ? "red_nether_bricks" : "nether_bricks");
}
export function stampNetherFortress(cx: number, seed: number, blocks: BlockType[], surfaceY: number[]): void {
  const info = getNetherFortressInfo(cx, seed);
  if (!info) return;
  const part = cx - info.startChunk, dy = info.deckY;
  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    set(blocks, lx, dy, "nether_bricks"); set(blocks, lx, dy + 1, "nether_bricks");
    for (let y = dy - 4; y < dy; y++) set(blocks, lx, y, "air");
  }
  const pillarCols = part === 1 ? [1, 14] : [2, 13];
  for (const px of pillarCols) {
    const floor = Math.min(CHUNK_HEIGHT - 2, (surfaceY[px] ?? 42) + 2);
    pillar(blocks, px, dy + 2, floor);
    if (px + 1 < CHUNK_WIDTH) pillar(blocks, px + 1, dy + 2, floor);
  }
  if (part === 0) {
    for (let lx = 0; lx < CHUNK_WIDTH; lx++) if (lx % 2 === 0) set(blocks, lx, dy - 1, "nether_brick_fence");
    for (let y = dy - 6; y < dy; y++) { set(blocks, 13, y, "nether_bricks"); set(blocks, 14, y, "nether_bricks"); }
    for (let lx = 12; lx <= 15; lx++) set(blocks, lx, dy - 6, "red_nether_bricks");
    set(blocks, 13, dy - 5, "glowstone");
    for (let i = 0; i < 6; i++) {
      const lx = 1 + i, stepY = dy + 6 - i;
      set(blocks, lx, stepY, "nether_bricks");
      for (let clearY = stepY - 1; clearY >= stepY - 3; clearY--) set(blocks, lx, clearY, "air");
    }
  } else if (part === 1) {
    for (let lx = 1; lx <= 14; lx++) {
      for (let y = dy - 8; y < dy; y++) set(blocks, lx, y, "air");
      set(blocks, lx, dy - 5, lx === 4 || lx === 11 ? "air" : "nether_bricks");
      set(blocks, lx, dy - 9, lx % 2 === 0 ? "chiseled_nether_bricks" : "red_nether_bricks");
    }
    for (let lx = 1; lx <= 14; lx += 2) set(blocks, lx, dy - 10, "nether_bricks");
    for (let y = dy - 4; y < dy; y++) if (y <= dy - 3) {
      set(blocks, 1, y, "nether_bricks"); set(blocks, 14, y, "nether_bricks");
    }
    for (let y = dy - 8; y <= dy - 6; y++) {
      set(blocks, 1, y, y === dy - 7 ? "nether_brick_fence" : "nether_bricks");
      set(blocks, 14, y, y === dy - 7 ? "nether_brick_fence" : "nether_bricks");
    }
    set(blocks, 4, dy - 4, "glowstone"); set(blocks, 11, dy - 4, "glowstone"); set(blocks, 8, dy - 8, "glowstone");
    set(blocks, 8, dy - 1, "chest");
    set(blocks, 4, dy - 2, "nether_bricks"); set(blocks, 5, dy - 3, "nether_bricks");
    set(blocks, 11, dy - 2, "nether_bricks"); set(blocks, 10, dy - 3, "nether_bricks");
  } else {
    for (let lx = 0; lx < 8; lx++) if (lx % 2 === 0) set(blocks, lx, dy - 1, "nether_brick_fence");
    for (let lx = 8; lx <= 14; lx++) {
      for (let y = dy - 10; y < dy; y++) set(blocks, lx, y, "air");
      set(blocks, lx, dy - 5, "nether_bricks");
      set(blocks, lx, dy - 10, lx % 2 === 0 ? "red_nether_bricks" : "nether_bricks");
    }
    for (let y = dy - 9; y < dy; y++) {
      set(blocks, 14, y, "nether_bricks");
      if (y <= dy - 6) set(blocks, 8, y, y === dy - 7 ? "nether_brick_fence" : "nether_bricks");
    }
    for (let i = 0; i < 5; i++) set(blocks, 4 + i, dy - 1 - i, "nether_bricks");
    set(blocks, 11, dy - 9, "glowstone"); set(blocks, 11, dy - 6, "chest");
  }
}
