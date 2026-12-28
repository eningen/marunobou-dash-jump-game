// src/game/survivalTerrain.ts
import { VILLAGE_REGION_CHUNKS, placeVillage, villageLoot, villageStartChunk } from "./village";
import { findMineshaftForChunk, getMineshaftChestTile, stampMineshaft, type MineshaftSpan } from "./mineshaft";
// サバイバルワールド用：Minecraft式のシード付き・チャンク分割ランダム地形生成

export const TILE_SIZE = 40;
export const CHUNK_WIDTH = 16; // 1チャンク = 横16マス = 640px
export const CHUNK_HEIGHT = 64; // 縦64マス = 2560px
export const CHUNK_PX = CHUNK_WIDTH * TILE_SIZE;

// コマンドワールドのファーランドと同じ約12,000,000px（表示座標で右 約9,050）
export const SURVIVAL_BORDER_X = 12_000_000;
export const SURVIVAL_MAX_CHUNK = Math.floor(SURVIVAL_BORDER_X / CHUNK_PX);
export const SURVIVAL_MIN_CHUNK = -SURVIVAL_MAX_CHUNK;

export type BiomeType = "plains" | "forest" | "desert" | "mountains" | "snow";
export type NetherBiomeType = "wastes" | "crimson" | "warped" | "soulsand" | "basalt";

export type BlockType =
  | "air"
  | "grass"
  | "dirt"
  | "stone"
  | "deepslate"
  | "bedrock"
  | "sand"
  | "snow"
  | "wood"
  | "leaves"
  | "cactus"
  | "plank"
  | "coal_ore"
  | "iron_ore"
  | "gold_ore"
  | "diamond_ore"
  | "crafting_table"
  | "stick"
  | "stone_pickaxe"
  | "raw_iron"
  | "iron_ingot"
  | "raw_gold"
  | "gold_ingot"
  | "diamond"
  | "furnace"
  | "iron_pickaxe"
  | "iron_axe"
  | "iron_shovel"
  | "iron_sword"
  | "iron_hoe"
  | "iron_helmet"
  | "iron_chestplate"
  | "iron_leggings"
  | "iron_boots"
  | "chest"
  | "obsidian"
  | "netherrack"
  | "glowstone"
  | "portal"
  | "diamond_pickaxe"
  | "crimson_nylium" | "warped_nylium" | "crimson_stem" | "warped_stem"
  | "nether_wart_block" | "warped_wart_block" | "soul_sand" | "bone_block" | "basalt"
  | "igniter"
  | "bread" | "apple" | "potato" | "wheat" | "emerald"
  | "sandstone" | "sandstone_wall" | "snow_wall" | "spruce_wall" | "spruce_plank" | "plank_wall"
  | "granite" | "diorite" | "andesite" | "gravel" | "tuff" | "coarse_dirt"
  | "cobblestone" | "mossy_cobblestone" | "chiseled_sandstone"
  | "terracotta" | "orange_terracotta" | "blue_terracotta"
  | "cobblestone_slab" | "oak_fence" | "rail" | "torch" | "cobweb" | "water" | "string";

export type Dimension = "overworld" | "nether";

export interface SurvivalChunk {
  cx: number;
  seed: number;
  biome: BiomeType;
  netherBiome?: NetherBiomeType;
  /** [y][x] の順（長さ CHUNK_HEIGHT * CHUNK_WIDTH） */
  blocks: BlockType[];
  /** 各列の最初の地面タイルY（スポーン位置の計算などに使う） */
  surfaceY: number[];
  /** ブロック変更時の描画キャッシュ更新番号 */
  version: number;
}

export interface BlockStyle {
  fill: string;
  top?: string;
  solid: boolean;
  breakable: boolean;
}

export const BLOCK_STYLES: Record<BlockType, BlockStyle> = {
  air: { fill: "transparent", solid: false, breakable: false },
  grass: { fill: "#6b4f35", top: "#4ea854", solid: true, breakable: true },
  dirt: { fill: "#7a5838", solid: true, breakable: true },
  stone: { fill: "#6c737d", solid: true, breakable: true },
  deepslate: { fill: "#3c4149", solid: true, breakable: true },
  bedrock: { fill: "#1f2228", solid: true, breakable: false },
  sand: { fill: "#dfc58b", solid: true, breakable: true },
  snow: { fill: "#eaf3fb", top: "#ffffff", solid: true, breakable: true },
  wood: { fill: "#6d4828", solid: false, breakable: true },
  leaves: { fill: "#388547", solid: false, breakable: true },
  cactus: { fill: "#3f9142", solid: false, breakable: true },
  plank: { fill: "#9e7343", solid: true, breakable: true },
  coal_ore: { fill: "#525760", top: "#202329", solid: true, breakable: true },
  iron_ore: { fill: "#727882", top: "#d4b49a", solid: true, breakable: true },
  gold_ore: { fill: "#6c737d", top: "#f5c542", solid: true, breakable: true },
  diamond_ore: { fill: "#3c4149", top: "#4ae8f5", solid: true, breakable: true },
  crafting_table: { fill: "#8f6239", top: "#c79a63", solid: true, breakable: true },
  stick: { fill: "#a67542", top: "#d4a66a", solid: false, breakable: false },
  stone_pickaxe: { fill: "#8f96a0", top: "#c4cad3", solid: false, breakable: false },
  raw_iron: { fill: "#9c8573", top: "#d8b498", solid: false, breakable: false },
  iron_ingot: { fill: "#cfd6df", top: "#ffffff", solid: false, breakable: false },
  raw_gold: { fill: "#b98a34", top: "#f5c542", solid: false, breakable: false },
  gold_ingot: { fill: "#f5c542", top: "#fff3ad", solid: false, breakable: false },
  diamond: { fill: "#35c9dc", top: "#b6fbff", solid: false, breakable: false },
  furnace: { fill: "#5f656e", top: "#2c3038", solid: true, breakable: true },
iron_pickaxe: { fill: "#d9dde3", top: "#a8aeb8", solid: false, breakable: false },
iron_axe: { fill: "#d9dde3", top: "#a8aeb8", solid: false, breakable: false },
iron_shovel: { fill: "#d9dde3", top: "#a8aeb8", solid: false, breakable: false },
iron_sword: { fill: "#e2e6ec", top: "#a8aeb8", solid: false, breakable: false },
iron_hoe: { fill: "#d9dde3", top: "#a8aeb8", solid: false, breakable: false },
iron_helmet: { fill: "#cfd4db", top: "#9aa1ac", solid: false, breakable: false },
iron_chestplate: { fill: "#cfd4db", top: "#9aa1ac", solid: false, breakable: false },
iron_leggings: { fill: "#cfd4db", top: "#9aa1ac", solid: false, breakable: false },
iron_boots: { fill: "#cfd4db", top: "#9aa1ac", solid: false, breakable: false },
  chest: { fill: "#a0682e", top: "#5b3a1a", solid: true, breakable: true },
  obsidian: { fill: "#17112b", top: "#3f2d6b", solid: true, breakable: true },
  netherrack: { fill: "#6e2a2a", top: "#8a3535", solid: true, breakable: true },
  glowstone: { fill: "#d9a13b", top: "#ffe27a", solid: true, breakable: true },
  portal: { fill: "#7b2fbe", top: "#c58cff", solid: false, breakable: false },
  diamond_pickaxe: { fill: "#35c9dc", top: "#c9fcff", solid: false, breakable: false },
  bread: { fill: "#c48a3a", top: "#e8bc6a", solid: false, breakable: false },
  apple: { fill: "#d33a32", top: "#5fae4a", solid: false, breakable: false },
  potato: { fill: "#c9a25a", top: "#5fae4a", solid: false, breakable: true },
  wheat: { fill: "#d8b84a", top: "#f0da78", solid: false, breakable: true },
  emerald: { fill: "#22b765", top: "#9dffc4", solid: false, breakable: false },
  sandstone: { fill: "#cfae72", top: "#e6cc94", solid: true, breakable: true },
  sandstone_wall: { fill: "#b99a64", top: "#d8be88", solid: false, breakable: true },
  snow_wall: { fill: "#b8ccd9", top: "#dcebf4", solid: false, breakable: true },
  spruce_wall: { fill: "#4a3220", top: "#6a4a30", solid: false, breakable: true },
  spruce_plank: { fill: "#6f4a2a", top: "#8d6238", solid: true, breakable: true },
  plank_wall: { fill: "#9e7343", solid: false, breakable: true },
  crimson_nylium: { fill: "#6e2a2a", top: "#a12438", solid: true, breakable: true },
  warped_nylium: { fill: "#6e2a2a", top: "#1e9e8e", solid: true, breakable: true },
  crimson_stem: { fill: "#7a2e45", solid: false, breakable: true },
  warped_stem: { fill: "#1f6f78", solid: false, breakable: true },
  nether_wart_block: { fill: "#8f1828", top: "#b82438", solid: false, breakable: true },
  warped_wart_block: { fill: "#177b76", top: "#24a89d", solid: false, breakable: true },
  soul_sand: { fill: "#4a382b", top: "#5c4637", solid: true, breakable: true },
  bone_block: { fill: "#ded9c8", top: "#f0ecde", solid: true, breakable: true },
  basalt: { fill: "#3e4047", top: "#595c66", solid: true, breakable: true },
  igniter: { fill: "#8b9099", top: "#ffb347", solid: false, breakable: false },
  granite: { fill: "#9a6a5a", top: "#b3857a", solid: true, breakable: true },
  diorite: { fill: "#c2c2c5", top: "#dcdcde", solid: true, breakable: true },
  andesite: { fill: "#84868a", top: "#9b9da1", solid: true, breakable: true },
  gravel: { fill: "#827d79", top: "#9a9591", solid: true, breakable: true },
  tuff: { fill: "#6d7167", top: "#80857a", solid: true, breakable: true },
  coarse_dirt: { fill: "#77563b", top: "#8c6a4c", solid: true, breakable: true },
  cobblestone: { fill: "#737880", top: "#8d929a", solid: true, breakable: true },
  mossy_cobblestone: { fill: "#687a68", top: "#7e927c", solid: true, breakable: true },
  chiseled_sandstone: { fill: "#cda96d", top: "#e3c993", solid: true, breakable: true },
  terracotta: { fill: "#9c6045", top: "#ae7054", solid: true, breakable: true },
  orange_terracotta: { fill: "#a9582a", top: "#bd6836", solid: true, breakable: true },
  blue_terracotta: { fill: "#4a3b5b", top: "#5a486e", solid: true, breakable: true },
  cobblestone_slab: { fill: "#737880", top: "#8d929a", solid: false, breakable: true },
  oak_fence: { fill: "#6f4f2c", top: "#8a6238", solid: false, breakable: true },
  rail: { fill: "#8f949c", top: "#c8ccd2", solid: false, breakable: true },
  torch: { fill: "#8a6238", top: "#ffb347", solid: false, breakable: true },
  cobweb: { fill: "#d7dbe0", top: "#f4f6f8", solid: false, breakable: true },
  water: { fill: "#3a6fd8", top: "#5b8ff0", solid: false, breakable: false },
  string: { fill: "#e5e8ec", top: "#ffffff", solid: false, breakable: false },
};

const BIOMES: readonly BiomeType[] = ["plains", "forest", "desert", "mountains", "snow"];

// 決定的な整数ハッシュ（同じシード・座標なら常に同じ値）
function hash2(a: number, b: number, seed: number): number {
  let h = (a * 374761393 + b * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise1D(x: number, seed: number): number {
  const x0 = Math.floor(x);
  const t = smoothstep(x - x0);
  return lerp(hash2(x0, 0, seed), hash2(x0 + 1, 0, seed), t);
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smoothstep(x - x0);
  const ty = smoothstep(y - y0);
  const n00 = hash2(x0, y0, seed);
  const n10 = hash2(x0 + 1, y0, seed);
  const n01 = hash2(x0, y0 + 1, seed);
  const n11 = hash2(x0 + 1, y0 + 1, seed);
  return lerp(lerp(n00, n10, tx), lerp(n01, n11, tx), ty);
}

function idx(lx: number, y: number): number {
  return y * CHUNK_WIDTH + lx;
}

/** ワールド生成ごとにランダムなシードを作る */
export function createRandomSeed(): number {
  return Math.floor(Math.random() * 2_000_000_000) + 1;
}

/** チャンク単位のランダムバイオーム決定 */
export function getBiomeForChunk(cx: number, seed: number): BiomeType {
  // 隣り合うチャンクでもたまに切り替わるランダム配置（数チャンクまとまりやすい）
  const region = Math.floor(cx / 3);
  const pick = Math.floor(hash2(region, 71, seed + 19) * BIOMES.length);
  return BIOMES[pick] ?? "plains";
}

function surfaceHeightAt(worldX: number, seed: number, biome: BiomeType): number {
  const base = biome === "mountains" ? 16 : biome === "desert" ? 23 : 21;
  const amp = biome === "mountains" ? 9 : biome === "plains" ? 3 : 5;
  const n1 = valueNoise1D(worldX * 0.045, seed + 3);
  const n2 = valueNoise1D(worldX * 0.14, seed + 11) * 0.35;
  return Math.max(8, Math.min(34, Math.round(base + (n1 + n2 - 0.65) * amp)));
}

function isCaveAt(worldX: number, y: number, surfaceY: number, seed: number): boolean {
  // 最下層(岩盤)とすぐ上は掘らない
  if (y >= CHUNK_HEIGHT - 2) return false;
  // スポーン地点の真下すぐは安全のため穴を少し抑制
  if (worldX >= -2 && worldX <= 4 && y <= surfaceY + 3) return false;

  const depth = y - surfaceY;
  // 地表の穴（洞窟の入口）：飛び越えられる幅（およそ2〜4マス）だけ開ける
  const entrance = valueNoise1D(worldX * 0.16, seed + 211);
  if (depth >= 0 && depth <= 9 && entrance > 0.91) {
    return true;
  }

  if (depth < 2) return false;

  // 地下の横穴・大空洞ノイズ
  const nLarge = valueNoise2D(worldX * 0.075, y * 0.095, seed + 101);
  const nTunnel = valueNoise2D(worldX * 0.16, y * 0.12, seed + 307);
  const threshold = depth > 14 ? 0.56 : 0.64;
  return nLarge > threshold || (nTunnel > 0.78 && depth > 5);
}

function pickOre(worldX: number, y: number, seed: number): BlockType | null {
  const r = hash2(worldX, y, seed + 503);
  // 深さごとの鉱石確率（Minecraft寄りのレア度）
  if (y >= 46 && r < 0.018) return "diamond_ore";
  if (y >= 36 && r < 0.042) return "gold_ore";
  if (y >= 24 && r < 0.085) return "iron_ore";
  if (y >= 16 && r < 0.145) return "coal_ore";
  return null;
}

/** 石の中に塊で混ざる花崗岩・閃緑岩・安山岩・砂利（本家と同じく塊状に分布する） */
function stoneMixAt(worldX: number, y: number, seed: number): BlockType {
  const rock = valueNoise2D(worldX * 0.11, y * 0.15, seed + 601);
  if (rock > 0.74) {
    const pick = valueNoise2D(worldX * 0.06, y * 0.08, seed + 607);
    return pick < 0.34 ? "granite" : pick < 0.67 ? "diorite" : "andesite";
  }
  if (valueNoise2D(worldX * 0.15, y * 0.19, seed + 613) > 0.83) return "gravel";
  return "stone";
}

/** 深層岩の中に塊で混ざる凝灰岩 */
function deepslateMixAt(worldX: number, y: number, seed: number): BlockType {
  return valueNoise2D(worldX * 0.13, y * 0.17, seed + 617) > 0.77 ? "tuff" : "deepslate";
}

/** 地表にできる砂利・荒い土のまだら（本家の地表パッチ） */
function surfacePatchAt(worldX: number, biome: BiomeType, seed: number): "normal" | "gravel" | "coarse" {
  if (biome === "desert") return "normal";
  const n = valueNoise1D(worldX * 0.12, seed + 431);
  if (n > 0.88) return "gravel";
  if (biome !== "snow" && n > 0.8) return "coarse";
  return "normal";
}

/** 村が建つチャンク（3チャンク分のいずれか）か */
export function isVillageChunk(cx: number, seed: number): boolean {
  const start = villageStartChunk(Math.floor(cx / VILLAGE_REGION_CHUNKS), seed);
  if (start === null || cx < start || cx > start + 2) return false;
  return getBiomeForChunk(start + 1, seed) !== "forest";
}

// 砂漠のピラミッド（本家Minecraft Java版の砂漠の寺院を2Dワールド向けに調整したルール）
// 32チャンクごとのリージョンにつき1回だけ候補チャンクを抽選し（隣接リージョンとは8チャンク以上離す）。
// 横一列しか探索できない2Dワールドでは、候補が砂漠を外すと数十チャンク先まで見つからず実質出現しないため、
// リージョン内に砂漠があればその中の砂漠チャンクを候補にする。村が建つチャンクは避ける
export const PYRAMID_REGION_CHUNKS = 32;
export const PYRAMID_SEPARATION_CHUNKS = 8;
export const PYRAMID_WIDTH = 14;
export const PYRAMID_HEIGHT = 7;
const PYRAMID_LEFT = 1;
const PYRAMID_SHAFT_OFFSET = 6; // 頂上の入口になる縦穴（左から6・7列目の2マス幅）
const PYRAMID_CHAMBER_INSET = 3; // 宝物室は左右の壁から3マス内側
const PYRAMID_CHEST_INSETS = [4, PYRAMID_WIDTH - 5] as const;

export interface PyramidChestTile {
  tx: number;
  ty: number;
}

export interface DesertPyramidInfo {
  cx: number;
  /** 土台にする地面のタイルY（この行の上にピラミッドが建つ） */
  floorY: number;
  chests: PyramidChestTile[];
}

/** リージョンごとの候補チャンク（32チャンク間隔・8チャンクの余白） */
export function getPyramidCandidateChunk(region: number, seed: number): number {
  const start = region * PYRAMID_REGION_CHUNKS;
  const end = start + PYRAMID_REGION_CHUNKS - PYRAMID_SEPARATION_CHUNKS;
  const fallback = start + Math.floor(hash2(region, 1337, seed + 2089) * (end - start));
  if (!Number.isFinite(region) || !Number.isFinite(seed)) return fallback;
  const desertChunks: number[] = [];
  for (let cx = start; cx < end; cx++) {
    // チャンク0はスポーン地点が埋まらないよう候補にしない
    if (cx !== 0 && getBiomeForChunk(cx, seed) === "desert" && !isVillageChunk(cx, seed)) desertChunks.push(cx);
  }
  if (desertChunks.length === 0) return fallback;
  return desertChunks[Math.floor(hash2(region, 4242, seed + 2089) * desertChunks.length)] ?? fallback;
}

/** このチャンクに砂漠のピラミッドが生成されるか */
export function isPyramidChunk(cx: number, seed: number): boolean {
  // スポーン地点が埋まらないよう、最初のチャンクだけは候補から外す
  if (cx === 0) return false;
  const region = Math.floor(cx / PYRAMID_REGION_CHUNKS);
  if (getPyramidCandidateChunk(region, seed) !== cx) return false;
  return getBiomeForChunk(cx, seed) === "desert" && !isVillageChunk(cx, seed);
}

/** 砂漠のピラミッドの位置と宝物チェストの座標。生成されないチャンクでは null */
export function getDesertPyramidInfo(cx: number, seed: number): DesertPyramidInfo | null {
  if (!isPyramidChunk(cx, seed)) return null;
  let sum = 0;
  for (let lx = PYRAMID_LEFT; lx < PYRAMID_LEFT + PYRAMID_WIDTH; lx++) {
    sum += surfaceHeightAt(cx * CHUNK_WIDTH + lx, seed, "desert");
  }
  const floorY = Math.round(sum / PYRAMID_WIDTH);
  const tx0 = cx * CHUNK_WIDTH;
  return {
    cx,
    floorY,
    chests: PYRAMID_CHEST_INSETS.map((inset) => ({ tx: tx0 + PYRAMID_LEFT + inset, ty: floorY - 2 })),
  };
}

function isMineshaftSpanAllowed(span: MineshaftSpan, seed: number): boolean {
  // 村やピラミッドと重なる区間には掘らない
  for (let c = span.startChunk; c <= span.endChunk; c++) {
    if (isVillageChunk(c, seed) || isPyramidChunk(c, seed)) return false;
  }
  // 山などで天井が地上に抜けないだけの厚みがあるか
  for (let c = span.startChunk; c <= span.endChunk; c++) {
    const biome = getBiomeForChunk(c, seed);
    for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
      if (surfaceHeightAt(c * CHUNK_WIDTH + lx, seed, biome) + 4 > span.topY) return false;
    }
  }
  return true;
}

/** このチャンクにかかっている廃坑の区間（なければ null） */
export function getMineshaftSpanForChunk(cx: number, seed: number): MineshaftSpan | null {
  return findMineshaftForChunk(cx, seed, (span) => isMineshaftSpanAllowed(span, seed));
}

/** このチャンクに廃坑がかかっているか */
export function isMineshaftChunk(cx: number, seed: number): boolean {
  return getMineshaftSpanForChunk(cx, seed) !== null;
}

/** (tx, ty) が廃坑のチェストの位置なら true */
export function isMineshaftChestAt(tx: number, ty: number, seed: number): boolean {
  if (!Number.isInteger(tx) || !Number.isInteger(ty)) return false;
  const span = getMineshaftSpanForChunk(Math.floor(tx / CHUNK_WIDTH), seed);
  if (!span) return false;
  const chest = getMineshaftChestTile(span, seed);
  return chest !== null && chest.tx === tx && chest.ty === ty;
}

function stampDesertPyramid(blocks: BlockType[], surfaceY: number[], info: DesertPyramidInfo): void {
  const { floorY } = info;
  const left = PYRAMID_LEFT;
  const right = PYRAMID_LEFT + PYRAMID_WIDTH - 1;

  // 1) 土台を平らにし、サボテンや洞窟の穴をならす
  for (let lx = left; lx <= right; lx++) {
    const top = surfaceY[lx] ?? floorY;
    for (let y = 0; y < floorY; y++) blocks[idx(lx, y)] = "air";
    for (let y = floorY; y < top; y++) blocks[idx(lx, y)] = "sand";
    for (let y = floorY; y <= floorY + 3 && y < CHUNK_HEIGHT - 1; y++) {
      if (blocks[idx(lx, y)] === "air") blocks[idx(lx, y)] = "sand";
    }
    surfaceY[lx] = floorY;
  }

  // 2) 45度の階段状ピラミッド本体。本家の砂漠の寺院と同じく、砂岩の段にテラコッタの帯を巻き、
  //    入口の両脇は模様入りの砂岩にする
  for (let layer = 0; layer < PYRAMID_HEIGHT; layer++) {
    const y = floorY - 1 - layer;
    const layerLeft = left + layer;
    const layerRight = right - layer;
    for (let lx = layerLeft; lx <= layerRight; lx++) {
      const edge = lx === layerLeft || lx === layerRight;
      let type: BlockType = "sandstone";
      if (layer === 1 && edge) type = "orange_terracotta";
      else if (layer === 2 && edge) type = "terracotta";
      else if (layer === 3) {
        if (lx === layerLeft + 1 || lx === layerRight - 1) type = "orange_terracotta";
        else if (lx === layerLeft + 2 || lx === layerRight - 2) type = "blue_terracotta";
      } else if (layer === 4 && !edge) type = "terracotta";
      else if (layer === 5 && edge) type = "chiseled_sandstone";
      blocks[idx(lx, y)] = type;
    }
  }

  // 3) 宝物室（内寸 横8×高さ2）と、頂上から宝物室へ続く2マス幅の縦穴
  for (let lx = left + PYRAMID_CHAMBER_INSET; lx <= right - PYRAMID_CHAMBER_INSET; lx++) {
    for (let y = floorY - 3; y <= floorY - 2; y++) blocks[idx(lx, y)] = "air";
  }
  for (let lx = left + PYRAMID_SHAFT_OFFSET; lx <= left + PYRAMID_SHAFT_OFFSET + 1; lx++) {
    for (let y = floorY - PYRAMID_HEIGHT; y <= floorY - 4; y++) blocks[idx(lx, y)] = "air";
  }

  // 4) 宝物チェストを左右に1つずつ
  for (const chest of info.chests) {
    blocks[idx(chest.tx - info.cx * CHUNK_WIDTH, chest.ty)] = "chest";
  }
}

/** 指定チャンク(cx)をシード値から生成 */
export function generateChunk(cx: number, seed: number): SurvivalChunk {
  const blocks: BlockType[] = new Array<BlockType>(CHUNK_WIDTH * CHUNK_HEIGHT).fill("air");
  const surfaceY: number[] = new Array<number>(CHUNK_WIDTH).fill(22);
  const biome = getBiomeForChunk(cx, seed);

  // 1) 地層・洞窟・鉱石
  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    const worldX = cx * CHUNK_WIDTH + lx;
    const top = surfaceHeightAt(worldX, seed, biome);
    surfaceY[lx] = top;
    const patch = surfacePatchAt(worldX, biome, seed);
    // 山の高い所（数値が小さい＝高い）は草が育たず、石や砂利がむき出しになる
    const rockyPeak = biome === "mountains" && top <= 14;

    for (let y = top; y < CHUNK_HEIGHT; y++) {
      if (y === CHUNK_HEIGHT - 1) {
        blocks[idx(lx, y)] = "bedrock";
        continue;
      }

      if (isCaveAt(worldX, y, top, seed)) {
        blocks[idx(lx, y)] = "air";
        continue;
      }

      const depth = y - top;
      if (depth === 0) {
        if (biome === "desert") blocks[idx(lx, y)] = "sand";
        else if (biome === "snow") blocks[idx(lx, y)] = patch === "gravel" ? "gravel" : "snow";
        else if (rockyPeak) blocks[idx(lx, y)] = patch === "gravel" ? "gravel" : "stone";
        else if (patch === "gravel") blocks[idx(lx, y)] = "gravel";
        else if (patch === "coarse") blocks[idx(lx, y)] = "coarse_dirt";
        else blocks[idx(lx, y)] = "grass";
      } else if (depth <= 3) {
        // 砂漠は砂の下に砂岩の層（本家と同じ）、それ以外は土（砂利・荒い土のパッチあり）
        if (biome === "desert") blocks[idx(lx, y)] = depth <= 1 ? "sand" : "sandstone";
        else if (rockyPeak) blocks[idx(lx, y)] = patch === "gravel" ? "gravel" : stoneMixAt(worldX, y, seed);
        else if (patch === "gravel") blocks[idx(lx, y)] = "gravel";
        else blocks[idx(lx, y)] = "dirt";
      } else if (y >= 44) {
        const ore = pickOre(worldX, y, seed);
        if (ore) blocks[idx(lx, y)] = ore;
        else if (y >= 50 && hash2(worldX, y, seed + 733) < 0.014) blocks[idx(lx, y)] = "obsidian";
        else blocks[idx(lx, y)] = deepslateMixAt(worldX, y, seed);
      } else {
        blocks[idx(lx, y)] = pickOre(worldX, y, seed) ?? stoneMixAt(worldX, y, seed);
      }
    }
  }

  // 2) 地上のランダム構造物（木・サボテン・小さな小屋）
  for (let lx = 2; lx < CHUNK_WIDTH - 2; lx++) {
    const worldX = cx * CHUNK_WIDTH + lx;
    const top = surfaceY[lx] ?? 22;
    const ground = blocks[idx(lx, top)];
    if (ground === "air") continue;

    const r = hash2(worldX, top, seed + 887);

    // 木（森は多め、草原・雪原は少なめ）
    const treeChance = biome === "forest" ? 0.24 : biome === "plains" ? 0.08 : biome === "snow" ? 0.05 : 0;
    if (treeChance > 0 && r < treeChance) {
      const h = 3 + Math.floor(hash2(worldX, 9, seed + 911) * 3);
      for (let t = 1; t <= h; t++) {
        if (top - t >= 1) blocks[idx(lx, top - t)] = "wood";
      }
      const crownY = Math.max(1, top - h);
      for (let dy = -2; dy <= 0; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = lx + dx;
          const ty = crownY + dy;
          if (tx >= 0 && tx < CHUNK_WIDTH && ty >= 0 && blocks[idx(tx, ty)] === "air") {
            blocks[idx(tx, ty)] = "leaves";
          }
        }
      }
      lx += 2;
      continue;
    }

    // 砂漠のサボテン
    if (biome === "desert" && r < 0.14) {
      const h = 2 + Math.floor(hash2(worldX, 13, seed + 941) * 2);
      for (let t = 1; t <= h; t++) {
        if (top - t >= 1) blocks[idx(lx, top - t)] = "cactus";
      }
      lx += 2;
    }
  }

  // 3) 砂漠のピラミッド
  const pyramid = getDesertPyramidInfo(cx, seed);
  if (pyramid) stampDesertPyramid(blocks, surfaceY, pyramid);

  // 4) 地下の廃坑（レール・支柱・松明・クモの巣・チェスト）
  const mineshaft = getMineshaftSpanForChunk(cx, seed);
  if (mineshaft) stampMineshaft(cx, mineshaft, seed, blocks);

  // 5) 村
  placeVillage(cx, seed, blocks, surfaceY, (c) => getBiomeForChunk(c, seed), (x, b) => surfaceHeightAt(x, seed, b));

  return { cx, seed, biome, blocks, surfaceY, version: 0 };
}

/** ネザーの帰還ポータル位置（チャンク0に固定生成） */
export const NETHER_FLOOR_Y = 41;
export const NETHER_PORTAL_INTERIOR = { minX: 5, maxX: 6, minY: 37, maxY: 40 } as const;

const NETHER_BIOMES: readonly NetherBiomeType[] = ["wastes", "crimson", "warped", "soulsand", "basalt"];

export function getNetherBiomeForChunk(cx: number, seed: number): NetherBiomeType {
  if (cx === 0) return "wastes";
  const region = Math.floor(cx / 3);
  const r = hash2(region, 71, seed + 997);
  return NETHER_BIOMES[Math.floor(r * NETHER_BIOMES.length)] ?? "wastes";
}

function generateNetherChunk(cx: number, seed: number): SurvivalChunk {
  const blocks: BlockType[] = new Array<BlockType>(CHUNK_WIDTH * CHUNK_HEIGHT).fill("air");
  const surfaceY: number[] = new Array<number>(CHUNK_WIDTH).fill(NETHER_FLOOR_Y);
  const netherBiome = getNetherBiomeForChunk(cx, seed);

  if (cx === 0) {
    // スポーン地点は平らな床＋天井で固定し、帰還用ポータルを建てておく
    for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
      blocks[idx(lx, 0)] = "bedrock";
      for (let y = 1; y <= 6; y++) blocks[idx(lx, y)] = "netherrack";
      for (let y = NETHER_FLOOR_Y; y < CHUNK_HEIGHT; y++) {
        blocks[idx(lx, y)] = y === CHUNK_HEIGHT - 1 ? "bedrock" : "netherrack";
      }
      if (lx % 4 === 1) blocks[idx(lx, 7)] = "glowstone";
    }
    for (let x = 4; x <= 7; x++) {
      blocks[idx(x, NETHER_PORTAL_INTERIOR.minY - 1)] = "obsidian";
      blocks[idx(x, NETHER_FLOOR_Y)] = "obsidian";
    }
    for (let y = NETHER_PORTAL_INTERIOR.minY - 1; y <= NETHER_PORTAL_INTERIOR.maxY; y++) {
      blocks[idx(4, y)] = "obsidian";
      blocks[idx(7, y)] = "obsidian";
    }
    for (let x = NETHER_PORTAL_INTERIOR.minX; x <= NETHER_PORTAL_INTERIOR.maxX; x++) {
      for (let y = NETHER_PORTAL_INTERIOR.minY; y <= NETHER_PORTAL_INTERIOR.maxY; y++) {
        blocks[idx(x, y)] = "portal";
      }
    }
    return { cx, seed, biome: "plains", netherBiome, blocks, surfaceY, version: 0 };
  }

  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    const worldX = cx * CHUNK_WIDTH + lx;
    const floorY = Math.max(34, Math.min(45, Math.round(NETHER_FLOOR_Y + (valueNoise1D(worldX * 0.07, seed + 43) - 0.5) * 12)));
    const ceilY = Math.max(3, Math.min(7, Math.round(6 + (valueNoise1D(worldX * 0.09, seed + 71) - 0.5) * 5)));
    surfaceY[lx] = floorY;

    const topBlock: BlockType =
      netherBiome === "crimson" ? "crimson_nylium"
      : netherBiome === "warped" ? "warped_nylium"
      : netherBiome === "soulsand" ? "soul_sand"
      : netherBiome === "basalt" ? "basalt"
      : "netherrack";
    const fillBlock: BlockType =
      netherBiome === "basalt" ? "basalt"
      : netherBiome === "soulsand" ? "soul_sand"
      : "netherrack";

    blocks[idx(lx, 0)] = "bedrock";
    for (let y = 1; y <= ceilY; y++) blocks[idx(lx, y)] = netherBiome === "basalt" ? "basalt" : "netherrack";
    for (let y = floorY; y < CHUNK_HEIGHT; y++) {
      blocks[idx(lx, y)] = y === CHUNK_HEIGHT - 1 ? "bedrock" : y === floorY ? topBlock : fillBlock;
    }

    const r = hash2(worldX, 1, seed + 131);
    if (r < 0.14) {
      const gy = ceilY + 1 + Math.floor(hash2(worldX, 2, seed + 149) * 3);
      if (gy < floorY - 6) {
        blocks[idx(lx, gy)] = "glowstone";
        if (r < 0.05 && gy + 1 < floorY - 6) blocks[idx(lx, gy + 1)] = "glowstone";
      }
    }

    const f = hash2(worldX, 5, seed + 211);
    if ((netherBiome === "crimson" || netherBiome === "warped") && lx >= 2 && lx <= CHUNK_WIDTH - 3 && f < 0.16) {
      const stem: BlockType = netherBiome === "crimson" ? "crimson_stem" : "warped_stem";
      const cap: BlockType = netherBiome === "crimson" ? "nether_wart_block" : "warped_wart_block";
      const h = 4 + Math.floor(hash2(worldX, 6, seed + 223) * 3);
      for (let y = floorY - h; y < floorY; y++) {
        if (y > ceilY + 2) blocks[idx(lx, y)] = stem;
      }
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 0; dy++) {
          const tx = lx + dx;
          const ty = floorY - h + dy;
          if (tx >= 0 && tx < CHUNK_WIDTH && ty > ceilY + 1 && Math.abs(dx) + Math.abs(dy) <= 3) {
            if (blocks[idx(tx, ty)] === "air") blocks[idx(tx, ty)] = cap;
          }
        }
      }
    } else if (netherBiome === "soulsand" && f < 0.08) {
      const h = 2 + Math.floor(hash2(worldX, 7, seed + 229) * 3);
      for (let y = floorY - h; y < floorY; y++) {
        if (y > ceilY + 2) blocks[idx(lx, y)] = "bone_block";
      }
    } else if (netherBiome === "basalt" && f < 0.18) {
      const h = 2 + Math.floor(hash2(worldX, 8, seed + 233) * 5);
      for (let y = floorY - h; y < floorY; y++) {
        if (y > ceilY + 2) blocks[idx(lx, y)] = "basalt";
      }
    }

    const obsChance = netherBiome === "basalt" ? 0.12 : 0.05;
    if (hash2(worldX, 3, seed + 173) < obsChance) blocks[idx(lx, floorY)] = "obsidian";
  }

  return { cx, seed, biome: "plains", netherBiome, blocks, surfaceY, version: 0 };
}

/** プレイヤー周辺だけ生成してキャッシュするシンプルなワールド管理 */
export class SurvivalWorld {
  readonly seed: number;
  readonly dimension: Dimension;
  private readonly chunks = new Map<number, SurvivalChunk>();

  constructor(seed: number = createRandomSeed(), dimension: Dimension = "overworld") {
    this.seed = seed;
    this.dimension = dimension;
  }

  clampChunkIndex(cx: number): number {
    return Math.max(SURVIVAL_MIN_CHUNK, Math.min(SURVIVAL_MAX_CHUNK, cx));
  }

  getChunk(cx: number): SurvivalChunk {
    const clamped = this.clampChunkIndex(cx);
    const cached = this.chunks.get(clamped);
    if (cached) return cached;
    const generated = this.dimension === "nether" ? generateNetherChunk(clamped, this.seed) : generateChunk(clamped, this.seed);
    this.chunks.set(clamped, generated);
    return generated;
  }

  getBlockAtTile(worldX: number, y: number): BlockType {
    if (y < 0) return "air";
    if (y >= CHUNK_HEIGHT) return "bedrock";
    const minTileX = SURVIVAL_MIN_CHUNK * CHUNK_WIDTH;
    const maxTileX = (SURVIVAL_MAX_CHUNK + 1) * CHUNK_WIDTH;
    if (worldX < minTileX || worldX >= maxTileX) return "bedrock";
    const cx = Math.floor(worldX / CHUNK_WIDTH);
    const lx = worldX - cx * CHUNK_WIDTH;
    const chunk = this.getChunk(cx);
    return chunk.blocks[idx(lx, y)] ?? "air";
  }

  setBlockAtTile(worldX: number, y: number, type: BlockType): boolean {
    if (y < 0 || y >= CHUNK_HEIGHT - 1) return false;
    const minTileX = SURVIVAL_MIN_CHUNK * CHUNK_WIDTH;
    const maxTileX = (SURVIVAL_MAX_CHUNK + 1) * CHUNK_WIDTH;
    if (worldX < minTileX || worldX >= maxTileX) return false;
    const cx = Math.floor(worldX / CHUNK_WIDTH);
    const lx = worldX - cx * CHUNK_WIDTH;
    const chunk = this.getChunk(cx);
    const i = idx(lx, y);
    const current = chunk.blocks[i];
    if (current && !BLOCK_STYLES[current].breakable && current !== "air") return false;
    chunk.blocks[i] = type;
    chunk.version += 1;
    return true;
  }

  /** 遠く離れたチャンクをメモリから解放する（編集履歴は editedTiles に残るため安全） */
  pruneChunks(centerCx: number, keepRadius = 10): void {
    const maxKept = keepRadius * 2 + 8;
    if (this.chunks.size <= maxKept) return;
    for (const cx of this.chunks.keys()) {
      if (Math.abs(cx - centerCx) > keepRadius) this.chunks.delete(cx);
    }
  }

  /** スポーン用の安全な地上座標(px)を返す */
  getSpawnPoint(): { x: number; y: number } {
    const spawnTileX = 4;
    const chunk = this.getChunk(0);
    const topY = chunk.surfaceY[spawnTileX] ?? 20;
    return {
      x: spawnTileX * TILE_SIZE,
      y: (topY - 2) * TILE_SIZE,
    };
  }

  /** 画面に見える範囲のチャンクだけを返す（スマホ軽量化） */
  getVisibleChunks(cameraX: number, viewportWidth: number): SurvivalChunk[] {
    const minCx = this.clampChunkIndex(Math.floor((cameraX - CHUNK_PX) / CHUNK_PX));
    const maxCx = this.clampChunkIndex(Math.floor((cameraX + viewportWidth + CHUNK_PX) / CHUNK_PX));
    const list: SurvivalChunk[] = [];
    for (let cx = minCx; cx <= maxCx; cx++) {
      list.push(this.getChunk(cx));
    }
    return list;
  }
}


export function getVillageLoot(tx: number, ty: number, seed: number, size: number) {
  return villageLoot(tx, ty, seed, size, (c) => getBiomeForChunk(c, seed), (x, b) => surfaceHeightAt(x, seed, b));
}
