// src/game/jungleTemple.ts
// ジャングル寺院：ジャングル・竹林に建つ苔むした石の遺跡（2階の祠＋地下の隠し宝物室・宝箱2個）
import type { BiomeType, BlockType } from "./survivalTerrain";

const CHUNK_WIDTH = 16;
const CHUNK_HEIGHT = 64;
export const TEMPLE_REGION_CHUNKS = 20;

function idx(lx: number, y: number): number {
  return y * CHUNK_WIDTH + lx;
}

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export interface JungleTempleInfo {
  region: number;
  chunk: number;
  floorY: number;
  chests: { tx: number; ty: number }[];
}

function getTempleFloorY(cx: number, seed: number): number {
  const r = hash2(cx, 173, seed + 911);
  return 21 + Math.floor(r * 3); // ジャングル地表(21付近)に合わせた高さ
}

function isJungleBiome(biome: BiomeType): boolean {
  return biome === "jungle" || biome === "bamboo_jungle";
}

export function getJungleTempleInfo(
  cx: number,
  seed: number,
  getBiome: (c: number) => BiomeType,
  isBlocked: (c: number) => boolean,
): JungleTempleInfo | null {
  const region = Math.floor(cx / TEMPLE_REGION_CHUNKS);
  const start = region * TEMPLE_REGION_CHUNKS;
  const end = start + TEMPLE_REGION_CHUNKS - 1;

  for (let c = start; c <= end; c++) {
    if (c === 0 || isBlocked(c)) continue;
    if (!isJungleBiome(getBiome(c))) continue;
    if (hash2(c, 311, seed + 977) > 0.5 && c !== end) continue;
    if (cx !== c) return null;

    const floorY = getTempleFloorY(c, seed);
    return {
      region,
      chunk: c,
      floorY,
      chests: [
        { tx: c * CHUNK_WIDTH + 8, ty: floorY - 6 },
        { tx: c * CHUNK_WIDTH + 11, ty: floorY + 3 },
      ],
    };
  }
  return null;
}

export function isJungleTempleChestAt(
  tx: number,
  ty: number,
  seed: number,
  getBiome: (c: number) => BiomeType,
  isBlocked: (c: number) => boolean,
): boolean {
  if (!Number.isInteger(tx) || !Number.isInteger(ty)) return false;
  const info = getJungleTempleInfo(Math.floor(tx / CHUNK_WIDTH), seed, getBiome, isBlocked);
  return info !== null && info.chests.some((c) => c.tx === tx && c.ty === ty);
}

function set(blocks: BlockType[], lx: number, y: number, type: BlockType): void {
  if (lx < 0 || lx >= CHUNK_WIDTH || y <= 0 || y >= CHUNK_HEIGHT - 1) return;
  blocks[idx(lx, y)] = type;
}

function templeStone(wx: number, y: number, seed: number): BlockType {
  const r = hash2(wx, y, seed + 409);
  if (r < 0.34) return "mossy_cobblestone";
  if (r < 0.48) return "mossy_stone_bricks";
  if (r < 0.58) return "cracked_stone_bricks";
  if (r < 0.72) return "stone_bricks";
  return "cobblestone";
}

export function stampJungleTemple(
  cx: number,
  seed: number,
  blocks: BlockType[],
  surfaceY: number[],
  getBiome: (c: number) => BiomeType,
  isBlocked: (c: number) => boolean,
): void {
  const info = getJungleTempleInfo(cx, seed, getBiome, isBlocked);
  if (!info) return;

  const fy = info.floorY;
  const baseWx = cx * CHUNK_WIDTH;

  // 1) 土台（地面までしっかり埋める）と地下の隠し部屋
  for (let lx = 1; lx <= 14; lx++) {
    const ground = Math.min(CHUNK_HEIGHT - 2, Math.max(fy + 5, (surfaceY[lx] ?? fy) + 2));
    for (let y = fy; y <= ground; y++) {
      set(blocks, lx, y, templeStone(baseWx + lx, y, seed));
    }
    for (let y = fy - 9; y < fy; y++) set(blocks, lx, y, "air");
    set(blocks, lx, fy, templeStone(baseWx + lx, fy, seed));
  }

  for (let lx = 3; lx <= 12; lx++) {
    for (let y = fy + 1; y <= fy + 3; y++) set(blocks, lx, y, "air");
    set(blocks, lx, fy + 4, "stone_bricks");
  }
  set(blocks, 3, fy, "air");
  set(blocks, 4, fy, "air");
  set(blocks, 4, fy + 2, "mossy_cobblestone");
  set(blocks, 5, fy + 3, "cobblestone");
  for (let y = fy + 1; y <= fy + 3; y++) {
    set(blocks, 2, y, "chiseled_stone_bricks");
    set(blocks, 13, y, "chiseled_stone_bricks");
  }
  set(blocks, 11, fy + 3, "chest");
  set(blocks, 9, fy + 1, "lantern");
  set(blocks, 7, fy + 2, "cobweb");

  for (let y = fy - 5; y < fy; y++) {
    set(blocks, 1, y, templeStone(baseWx + 1, y, seed));
    set(blocks, 14, y, templeStone(baseWx + 14, y, seed));
  }
  for (let y = fy - 3; y < fy; y++) {
    set(blocks, 1, y, "air");
    set(blocks, 14, y, "air");
  }
  for (let y = fy - 4; y < fy; y++) {
    set(blocks, 6, y, "chiseled_stone_bricks");
    set(blocks, 10, y, "chiseled_stone_bricks");
  }
  set(blocks, 7, fy - 1, "string");
  set(blocks, 8, fy - 1, "string");
  set(blocks, 9, fy - 1, "string");
  set(blocks, 2, fy - 4, "cobweb");
  set(blocks, 13, fy - 4, "cobweb");
  set(blocks, 5, fy - 3, "torch");
  set(blocks, 11, fy - 3, "torch");

  for (let lx = 1; lx <= 14; lx++) set(blocks, lx, fy - 5, templeStone(baseWx + lx, fy - 5, seed));
  for (let lx = 11; lx <= 13; lx++) set(blocks, lx, fy - 5, "air");
  set(blocks, 11, fy - 2, "mossy_cobblestone");
  set(blocks, 12, fy - 3, "cobblestone");
  set(blocks, 13, fy - 4, "mossy_cobblestone");

  for (let lx = 2; lx <= 13; lx++) {
    if (lx === 2 || lx === 13) set(blocks, lx, fy - 6, "mossy_stone_bricks");
    else if (lx >= 4 && lx <= 11) set(blocks, lx, fy - 9, templeStone(baseWx + lx, fy - 9, seed));
  }
  for (let y = fy - 8; y <= fy - 6; y++) {
    set(blocks, 4, y, "chiseled_stone_bricks");
    set(blocks, 11, y, "chiseled_stone_bricks");
  }
  for (let lx = 5; lx <= 10; lx++) set(blocks, lx, fy - 10, lx === 7 || lx === 8 ? "chiseled_stone_bricks" : "mossy_cobblestone");
  set(blocks, 8, fy - 6, "chest");
  set(blocks, 6, fy - 7, "torch");
  set(blocks, 9, fy - 7, "torch");
}
