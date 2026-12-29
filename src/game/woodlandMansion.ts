// src/game/woodlandMansion.ts
// 森の洋館：ダークフォレストに建つ3階建ての大きな館（玄関・図書室・屋根裏の宝物室・宝箱3個）
import type { BiomeType, BlockType } from "./survivalTerrain";

const CHUNK_WIDTH = 16;
const CHUNK_HEIGHT = 64;
export const MANSION_REGION_CHUNKS = 24;
export const MANSION_WIDTH_CHUNKS = 3;

function idx(lx: number, y: number): number {
  return y * CHUNK_WIDTH + lx;
}

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export interface WoodlandMansionInfo {
  region: number;
  startChunk: number;
  floorY: number;
  chests: { tx: number; ty: number }[];
}

function getMansionFloorY(startChunk: number, seed: number): number {
  const r = hash2(startChunk, 131, seed + 701);
  return 20 + Math.floor(r * 3); // y=20..22 の安定した高さ
}

export function getWoodlandMansionInfo(
  cx: number,
  seed: number,
  getBiome: (c: number) => BiomeType,
  isBlocked: (c: number) => boolean,
): WoodlandMansionInfo | null {
  const region = Math.floor(cx / MANSION_REGION_CHUNKS);
  const startMin = region * MANSION_REGION_CHUNKS;
  const startMax = startMin + MANSION_REGION_CHUNKS - MANSION_WIDTH_CHUNKS;

  // このリージョン内の候補から、ダークフォレストで邪魔のない3チャンクを探す
  for (let start = startMin; start <= startMax; start++) {
    const pick = hash2(start, 257, seed + 733);
    if (pick > 0.35 && start !== startMin) continue;
    let ok = true;
    let hasDarkForest = false;
    for (let c = start; c < start + MANSION_WIDTH_CHUNKS; c++) {
      if (c === 0 || isBlocked(c)) { ok = false; break; }
      if (getBiome(c) === "dark_forest") hasDarkForest = true;
    }
    if (!ok || !hasDarkForest) continue;
    if (cx < start || cx >= start + MANSION_WIDTH_CHUNKS) return null;

    const floorY = getMansionFloorY(start, seed);
    return {
      region,
      startChunk: start,
      floorY,
      chests: [
        { tx: start * CHUNK_WIDTH + 6, ty: floorY - 1 }, // 1階 西の部屋
        { tx: (start + 1) * CHUNK_WIDTH + 8, ty: floorY - 6 }, // 2階 図書室
        { tx: (start + 2) * CHUNK_WIDTH + 9, ty: floorY - 11 }, // 3階 屋根裏宝物室
      ],
    };
  }
  return null;
}

export function isWoodlandMansionChestAt(
  tx: number,
  ty: number,
  seed: number,
  getBiome: (c: number) => BiomeType,
  isBlocked: (c: number) => boolean,
): boolean {
  if (!Number.isInteger(tx) || !Number.isInteger(ty)) return false;
  const info = getWoodlandMansionInfo(Math.floor(tx / CHUNK_WIDTH), seed, getBiome, isBlocked);
  return info !== null && info.chests.some((c) => c.tx === tx && c.ty === ty);
}

function set(blocks: BlockType[], lx: number, y: number, type: BlockType): void {
  if (lx < 0 || lx >= CHUNK_WIDTH || y <= 0 || y >= CHUNK_HEIGHT - 1) return;
  blocks[idx(lx, y)] = type;
}

export function stampWoodlandMansion(
  cx: number,
  seed: number,
  blocks: BlockType[],
  surfaceY: number[],
  getBiome: (c: number) => BiomeType,
  isBlocked: (c: number) => boolean,
): void {
  const info = getWoodlandMansionInfo(cx, seed, getBiome, isBlocked);
  if (!info) return;

  const part = cx - info.startChunk;
  const fy = info.floorY;

  // 丸石の土台（地面までしっかり埋める）
  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    const ground = Math.min(CHUNK_HEIGHT - 2, Math.max(fy + 3, (surfaceY[lx] ?? fy) + 2));
    for (let y = fy; y <= ground; y++) {
      set(blocks, lx, y, y === fy ? "cobblestone" : hash2(cx * 16 + lx, y, seed + 17) < 0.2 ? "mossy_cobblestone" : "cobblestone");
    }
    // 建物の中を空にしてから3階分の床・天井を作る
    for (let y = fy - 14; y < fy; y++) set(blocks, lx, y, "air");
    set(blocks, lx, fy, "dark_oak_planks");
    set(blocks, lx, fy - 5, "dark_oak_planks");
    set(blocks, lx, fy - 10, "dark_oak_planks");
    // 1階の赤いじゅうたん
    set(blocks, lx, fy - 1, "red_wool");
  }

  // 上階へ登るための吹き抜け
  if (part === 0) {
    for (let lx = 10; lx <= 12; lx++) set(blocks, lx, fy - 5, "air");
    set(blocks, 9, fy - 2, "dark_oak_planks");
    set(blocks, 10, fy - 3, "dark_oak_planks");
    set(blocks, 11, fy - 4, "dark_oak_planks");
  } else if (part === 2) {
    for (let lx = 3; lx <= 5; lx++) set(blocks, lx, fy - 10, "air");
    set(blocks, 2, fy - 7, "dark_oak_planks");
    set(blocks, 3, fy - 8, "dark_oak_planks");
    set(blocks, 4, fy - 9, "dark_oak_planks");
  }

  // 三角の屋根（ダークオークの板材）
  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    const distFromEdge = part === 0 ? lx : part === 2 ? CHUNK_WIDTH - 1 - lx : CHUNK_WIDTH;
    const roofH = Math.min(4, Math.floor(distFromEdge / 2));
    for (let h = 0; h <= roofH; h++) {
      set(blocks, lx, fy - 11 - h, h === roofH ? "dark_oak_log" : "dark_oak_planks");
    }
    if (part === 1) {
      set(blocks, lx, fy - 14, "dark_oak_planks");
      set(blocks, lx, fy - 15, "dark_oak_log");
    }
  }

  // 外壁と太い柱
  if (part === 0) {
    for (let y = fy - 10; y < fy; y++) {
      set(blocks, 0, y, y === fy - 3 || y === fy - 4 || y === fy - 7 || y === fy - 8 ? "glass" : "dark_oak_log");
      set(blocks, 15, y, "dark_oak_log");
    }
    // 玄関のドア用の吹き抜け
    set(blocks, 0, fy - 1, "air");
    set(blocks, 0, fy - 2, "air");
    set(blocks, 0, fy - 3, "air");
    set(blocks, 6, fy - 1, "chest");
    set(blocks, 4, fy - 4, "lantern");
    set(blocks, 12, fy - 4, "lantern");
    set(blocks, 6, fy - 9, "lantern");
  } else if (part === 1) {
    // 中央：2階は本棚だらけの図書室
    for (let lx = 2; lx <= 13; lx += 3) {
      set(blocks, lx, fy - 6, "bookshelf");
      set(blocks, lx, fy - 7, "bookshelf");
      set(blocks, lx, fy - 8, "bookshelf");
    }
    // シャンデリアと窓
    for (let lx = 4; lx <= 12; lx += 4) {
      set(blocks, lx, fy - 4, "lantern");
      set(blocks, lx, fy - 9, "lantern");
    }
    set(blocks, 8, fy - 6, "chest");
  } else {
    // 東の端：外壁＋3階に屋根裏の宝物室
    for (let y = fy - 10; y < fy; y++) {
      set(blocks, 15, y, y === fy - 3 || y === fy - 4 || y === fy - 7 || y === fy - 8 ? "glass" : "dark_oak_log");
    }
    set(blocks, 15, fy - 1, "air");
    set(blocks, 15, fy - 2, "air");
    set(blocks, 15, fy - 3, "air");
    set(blocks, 9, fy - 11, "chest");
    set(blocks, 9, fy - 13, "lantern");
    set(blocks, 6, fy - 4, "lantern");
    set(blocks, 11, fy - 9, "lantern");
  }
}
