// サバイバルワールドのキャンプ場
// 本家Minecraftの野営地（テント・焚き火・丸太のいす・樽・干し草・ランタン）を
// 横スクロールの2Dワールド向けに1チャンク幅でまとめたもの
import type { BiomeType, BlockType } from "./survivalTerrain";

const W = 16;
const H = 64;
export const CAMPSITE_REGION_CHUNKS = 10;
/** テントなどを建てる範囲の左端（チャンク内の列） */
const SITE_LEFT = 2;
const SITE_WIDTH = 12;

// 本家ではタイガや平原などに点在する焚き火の野営地。森・桜の林・サバンナにも置く
export const CAMPSITE_BIOMES: ReadonlySet<BiomeType> = new Set(["plains", "forest", "taiga", "cherry_grove", "savanna"]);

export interface CampsiteInfo {
  cx: number;
  /** サイトの左端タイルX */
  originX: number;
  /** サイトの地面のタイルY（この行の上にテントやキャンプ用品が載る） */
  floorY: number;
  chest: { tx: number; ty: number };
}

function rand(a: number, b: number, seed: number): number {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 区画（10チャンク）ごとに1つだけキャンプ場の候補チャンクを抽選する */
export function getCampsiteCandidateChunk(region: number, seed: number): number | null {
  if (rand(region, 31, seed) >= 0.7) return null;
  return region * CAMPSITE_REGION_CHUNKS + 1 + Math.floor(rand(region, 32, seed) * (CAMPSITE_REGION_CHUNKS - 4));
}

/** このチャンクにキャンプ場が建つなら、その位置とチェストの座標を返す */
export function getCampsiteLayout(
  cx: number,
  seed: number,
  biomeOf: (cx: number) => BiomeType,
  heightOf: (x: number, biome: BiomeType) => number,
): CampsiteInfo | null {
  const candidate = getCampsiteCandidateChunk(Math.floor(cx / CAMPSITE_REGION_CHUNKS), seed);
  if (candidate !== cx) return null;
  const biome = biomeOf(cx);
  if (!CAMPSITE_BIOMES.has(biome)) return null;
  const originX = cx * W + SITE_LEFT;
  let sum = 0;
  for (let i = 0; i < SITE_WIDTH; i++) sum += heightOf(originX + i, biome);
  const floorY = Math.round(sum / SITE_WIDTH);
  if (floorY < 10 || floorY > H - 12) return null;
  return { cx, originX, floorY, chest: { tx: originX + 1, ty: floorY - 1 } };
}

export function stampCampsite(
  info: CampsiteInfo,
  seed: number,
  blocks: BlockType[],
  surfaceY: number[],
  biome: BiomeType,
): void {
  const { cx, originX, floorY } = info;
  const left = originX - cx * W;
  const put = (rx: number, dy: number, type: BlockType): void => {
    const lx = left + rx;
    const y = floorY + dy;
    if (lx < 0 || lx >= W || y < 0 || y >= H) return;
    blocks[y * W + lx] = type;
  };
  const putIfAir = (rx: number, dy: number, type: BlockType): void => {
    const lx = left + rx;
    const y = floorY + dy;
    if (lx < 0 || lx >= W || y < 0 || y >= H) return;
    if (blocks[y * W + lx] === "air") blocks[y * W + lx] = type;
  };

  // 1) 地面を平らにして足場を作る（キャンプ場の地面はそのバイオームの地表に合わせる）
  const ground: BlockType = biome === "snow" ? "snow" : biome === "taiga" ? "podzol" : biome === "savanna" ? "grass" : "grass";
  const under: BlockType = biome === "savanna" ? "coarse_dirt" : "dirt";
  for (let rx = 0; rx < SITE_WIDTH; rx++) {
    for (let dy = -14; dy <= -1; dy++) put(rx, dy, "air");
    put(rx, 0, ground);
    for (let d = 1; d <= 3; d++) put(rx, d, under);
    const lx = left + rx;
    if (lx >= 0 && lx < W) surfaceY[lx] = floorY;
  }

  // 2) 白いテント（左）: 中にチェストを置く
  put(0, -1, "white_wool"); put(2, -1, "white_wool");
  put(0, -2, "white_wool"); put(2, -2, "white_wool");
  put(0, -3, "white_wool"); put(1, -3, "white_wool"); put(2, -3, "white_wool");
  put(1, -4, "red_wool");
  put(1, -1, "chest");

  // 3) オレンジ色のテント（右）: 中に樽を置く
  put(9, -1, "orange_wool"); put(11, -1, "orange_wool");
  put(9, -2, "orange_wool"); put(11, -2, "orange_wool");
  put(9, -3, "orange_wool"); put(10, -3, "orange_wool"); put(11, -3, "orange_wool");
  put(10, -4, "yellow_wool");
  put(10, -1, "barrel");

  // 4) 中央の焚き火といす、干し草、樽、ランタンの支柱
  const fire: BlockType = rand(cx, 41, seed) < 0.25 ? "soul_campfire" : "campfire";
  put(3, -1, "hay_block"); put(3, -2, "hay_block");
  put(4, -1, "spruce_wall");
  put(5, -1, fire);
  put(6, -1, "spruce_wall");
  put(7, -1, "barrel");
  put(8, -1, "oak_fence"); put(8, -2, "oak_fence"); put(8, -3, "lantern");

  // 5) 足元の飾り（桜の林では花びら、タイガ・森では苔）
  for (let rx = 0; rx < SITE_WIDTH; rx++) {
    const r = rand(originX + rx, 43, seed);
    if (biome === "cherry_grove" && r < 0.3) putIfAir(rx, -1, "pink_petals");
    else if ((biome === "taiga" || biome === "forest") && r < 0.22) putIfAir(rx, -1, "moss_carpet");
  }
}
