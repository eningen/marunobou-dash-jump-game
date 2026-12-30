// src/game/survivalTerrain.ts
import { EXTRA_BLOCK_STYLES, type ExtraBlockType } from "./extraBlocks";
import { FOOD_STYLES, type FoodType } from "./foods";
import { NEW_STYLES, type NewItemId } from "./newItems";
import { canHaveVillage, VILLAGE_REGION_CHUNKS, placeVillage, villageLoot, villageStartChunk } from "./village";
import { findMineshaftForChunk, getMineshaftChestTile, stampMineshaft, type MineshaftSpan } from "./mineshaft";
import { getCampsiteLayout, stampCampsite, type CampsiteInfo } from "./campsite";
import { isNetherFortressChestAt, stampNetherFortress } from "./netherFortress";
export { isNetherFortressChestAt };
import { getWoodlandMansionInfo, isWoodlandMansionChestAt, stampWoodlandMansion } from "./woodlandMansion";
export { isWoodlandMansionChestAt };
import { getJungleTempleInfo, isJungleTempleChestAt, stampJungleTemple } from "./jungleTemple";
export { isJungleTempleChestAt };
// サバイバルワールド用：Minecraft式のシード付き・チャンク分割ランダム地形生成

export const TILE_SIZE = 40;
export const CHUNK_WIDTH = 16; // 1チャンク = 横16マス = 640px
export const CHUNK_HEIGHT = 64; // 縦64マス = 2560px
export const CHUNK_PX = CHUNK_WIDTH * TILE_SIZE;

// コマンドワールドのファーランドと同じ約12,000,000px（表示座標で右 約9,050）
export const SURVIVAL_BORDER_X = 12_000_000;
export const SURVIVAL_MAX_CHUNK = Math.floor(SURVIVAL_BORDER_X / CHUNK_PX);
export const SURVIVAL_MIN_CHUNK = -SURVIVAL_MAX_CHUNK;

export type BiomeType =
  | "plains"
  | "forest"
  | "desert"
  | "mountains"
  | "snow"
  | "cherry_grove"
  | "taiga"
  | "jungle"
  | "swamp"
  | "badlands"
  | "savanna"
  | "mushroom_fields"
  | "ice_cave" | "dripstone_cave" | "dark_forest" | "bamboo_jungle" | "mangrove_swamp" | "lush_caves" | "deep_dark";
export type NetherBiomeType = "wastes" | "crimson" | "warped" | "soulsand" | "basalt";

export type BlockType =
  | NewItemId
  | "cookie"
  | "bookshelf"
  | FoodType
  | "iron_nugget"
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
  | "wood_pickaxe" | "wood_axe" | "wood_shovel" | "wood_sword" | "wood_hoe"
  | "stone_axe" | "stone_shovel" | "stone_sword" | "stone_hoe"
  | "gold_pickaxe" | "gold_axe" | "gold_shovel" | "gold_sword" | "gold_hoe"
  | "diamond_axe" | "diamond_shovel" | "diamond_sword" | "diamond_hoe"
  | "gold_helmet" | "gold_chestplate" | "gold_leggings" | "gold_boots"
  | "diamond_helmet" | "diamond_chestplate" | "diamond_leggings" | "diamond_boots"
  | "diamond_pickaxe"
  | "crimson_nylium" | "warped_nylium" | "crimson_stem" | "warped_stem"
  | "nether_wart_block" | "warped_wart_block" | "soul_sand" | "bone_block" | "basalt"
  | "igniter"
  | "bread" | "apple" | "potato" | "wheat" | "emerald"
  | "sandstone" | "sandstone_wall" | "snow_wall" | "spruce_wall" | "spruce_plank" | "plank_wall"
  | "granite" | "diorite" | "andesite" | "gravel" | "tuff" | "coarse_dirt"
  | "cobblestone" | "mossy_cobblestone" | "chiseled_sandstone"
  | "terracotta" | "orange_terracotta" | "blue_terracotta"
  | "cobblestone_slab" | "oak_fence" | "rail" | "torch" | "cobweb" | "water" | "string"
  | ExtraBlockType;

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
  wood_pickaxe: { fill: "#9a6b39", top: "#7a5230", solid: false, breakable: false },
  wood_axe: { fill: "#9a6b39", top: "#7a5230", solid: false, breakable: false },
  wood_shovel: { fill: "#9a6b39", top: "#7a5230", solid: false, breakable: false },
  wood_sword: { fill: "#a5753f", top: "#7a5230", solid: false, breakable: false },
  wood_hoe: { fill: "#9a6b39", top: "#7a5230", solid: false, breakable: false },
  stone_axe: { fill: "#9d9d9d", top: "#7c7c7c", solid: false, breakable: false },
  stone_shovel: { fill: "#9d9d9d", top: "#7c7c7c", solid: false, breakable: false },
  stone_sword: { fill: "#a8a8a8", top: "#7c7c7c", solid: false, breakable: false },
  stone_hoe: { fill: "#9d9d9d", top: "#7c7c7c", solid: false, breakable: false },
  gold_pickaxe: { fill: "#f2cf45", top: "#c9a422", solid: false, breakable: false },
  gold_axe: { fill: "#f2cf45", top: "#c9a422", solid: false, breakable: false },
  gold_shovel: { fill: "#f2cf45", top: "#c9a422", solid: false, breakable: false },
  gold_sword: { fill: "#f6da5e", top: "#c9a422", solid: false, breakable: false },
  gold_hoe: { fill: "#f2cf45", top: "#c9a422", solid: false, breakable: false },
  diamond_axe: { fill: "#5ce0d8", top: "#3bb8b0", solid: false, breakable: false },
  diamond_shovel: { fill: "#5ce0d8", top: "#3bb8b0", solid: false, breakable: false },
  diamond_sword: { fill: "#7cebe4", top: "#3bb8b0", solid: false, breakable: false },
  diamond_hoe: { fill: "#5ce0d8", top: "#3bb8b0", solid: false, breakable: false },
  gold_helmet: { fill: "#f2cf45", top: "#c9a422", solid: false, breakable: false },
  gold_chestplate: { fill: "#f2cf45", top: "#c9a422", solid: false, breakable: false },
  gold_leggings: { fill: "#f2cf45", top: "#c9a422", solid: false, breakable: false },
  gold_boots: { fill: "#f2cf45", top: "#c9a422", solid: false, breakable: false },
  diamond_helmet: { fill: "#4fe0d2", top: "#2f9a90", solid: false, breakable: false },
  diamond_chestplate: { fill: "#4fe0d2", top: "#2f9a90", solid: false, breakable: false },
  diamond_leggings: { fill: "#4fe0d2", top: "#2f9a90", solid: false, breakable: false },
  diamond_boots: { fill: "#4fe0d2", top: "#2f9a90", solid: false, breakable: false },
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
  ...EXTRA_BLOCK_STYLES,
  ...FOOD_STYLES,
  ...NEW_STYLES,
  cookie: { fill: "#b88850", solid: false, breakable: false },
  bookshelf: { fill: "#8a5a30", solid: true, breakable: true },
  iron_nugget: { fill: "#d4d4d4", solid: false, breakable: false },
};

const LEGACY_BIOME_WEIGHTS: readonly (readonly [BiomeType, number])[] = [
  ["plains", 12],
  ["forest", 12],
  ["desert", 18],
  ["mountains", 6],
  ["snow", 6],
  ["cherry_grove", 4],
  ["taiga", 7],
  ["jungle", 4],
  ["swamp", 4],
  ["badlands", 4],
  ["savanna", 5],
  ["mushroom_fields", 1],
  ["ice_cave", 4],
  ["dripstone_cave", 2],
];
const LEGACY_BIOME_WEIGHT_TOTAL = LEGACY_BIOME_WEIGHTS.reduce((sum, [, w]) => sum + w, 0);

// 出現しやすさの重み（3チャンク単位の地域ごとに抽選する）
const BIOME_WEIGHTS: readonly (readonly [BiomeType, number])[] = [
  ["plains", 12],
  ["forest", 12],
  ["desert", 18],
  ["mountains", 6],
  ["snow", 6],
  ["cherry_grove", 4],
  ["taiga", 7],
  ["jungle", 4],
  ["swamp", 4],
  ["badlands", 4],
  ["savanna", 5],
  ["mushroom_fields", 1],
  ["ice_cave", 4], ["dripstone_cave", 2], ["dark_forest", 6], ["bamboo_jungle", 4], ["mangrove_swamp", 4], ["lush_caves", 3], ["deep_dark", 2],
];
const BIOME_WEIGHT_TOTAL = BIOME_WEIGHTS.reduce((sum, [, w]) => sum + w, 0);
const CAVE_BIOMES: ReadonlySet<BiomeType> = new Set(["ice_cave", "dripstone_cave", "lush_caves", "deep_dark"]);

export function isCaveBiome(biome: BiomeType): boolean {
  return CAVE_BIOMES.has(biome);
}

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

/** チャンク単位のランダムバイオーム決定（拠点保護区画は旧14種で固定） */
export function getBiomeForChunk(
  cx: number,
  seed: number,
  legacy = false,
): BiomeType {
  // 隣り合うチャンクでもたまに切り替わるランダム配置（数チャンクまとまりやすい）
  const region = Math.floor(cx / 3);
  const table = legacy ? LEGACY_BIOME_WEIGHTS : BIOME_WEIGHTS;
  const total = legacy ? LEGACY_BIOME_WEIGHT_TOTAL : BIOME_WEIGHT_TOTAL;
  let roll = hash2(region, 71, seed + 19) * total;
  for (const [biome, weight] of table) {
    roll -= weight;
    if (roll < 0) return biome;
  }
  return "plains";
}

const BIOME_HEIGHTS: Record<BiomeType, { base: number; amp: number }> = {
  plains: { base: 21, amp: 3 },
  forest: { base: 21, amp: 5 },
  desert: { base: 23, amp: 5 },
  mountains: { base: 16, amp: 9 },
  snow: { base: 21, amp: 5 },
  cherry_grove: { base: 21, amp: 4 },
  taiga: { base: 20, amp: 5 },
  jungle: { base: 21, amp: 6 },
  swamp: { base: 23, amp: 2 },
  badlands: { base: 22, amp: 5 },
  savanna: { base: 21, amp: 4 },
  mushroom_fields: { base: 22, amp: 3 },
  ice_cave: { base: 21, amp: 5 }, dripstone_cave: { base: 21, amp: 5 },
  dark_forest: { base: 21, amp: 4 }, bamboo_jungle: { base: 21, amp: 5 }, mangrove_swamp: { base: 23, amp: 2 }, lush_caves: { base: 21, amp: 5 }, deep_dark: { base: 21, amp: 4 },
};

function surfaceHeightAt(worldX: number, seed: number, biome: BiomeType): number {
  const { base, amp } = BIOME_HEIGHTS[biome];
  const n1 = valueNoise1D(worldX * 0.045, seed + 3);
  const n2 = valueNoise1D(worldX * 0.14, seed + 11) * 0.35;
  return Math.max(8, Math.min(34, Math.round(base + (n1 + n2 - 0.65) * amp)));
}

function isCaveAt(worldX: number, y: number, surfaceY: number, seed: number, biome: BiomeType): boolean {
  // 最下層(岩盤)とすぐ上は掘らない
  if (y >= CHUNK_HEIGHT - 2) return false;
  // スポーン地点の真下すぐは安全のため穴を少し抑制
  if (worldX >= -2 && worldX <= 4 && y <= surfaceY + 3) return false;

  const caveBiome = CAVE_BIOMES.has(biome);
  const depth = y - surfaceY;
  // 地表の穴（洞窟の入口）：飛び越えられる幅（およそ2〜4マス）だけ開ける。洞窟バイオームは入口が多め
  const entrance = valueNoise1D(worldX * 0.16, seed + 211);
  if (depth >= 0 && depth <= 9 && entrance > (caveBiome ? 0.86 : 0.91)) {
    return true;
  }

  if (depth < 2) return false;

  // 地下の横穴・大空洞ノイズ（氷の洞窟・鍾乳洞は広めに開く）
  const nLarge = valueNoise2D(worldX * 0.075, y * 0.095, seed + 101);
  const nTunnel = valueNoise2D(worldX * 0.16, y * 0.12, seed + 307);
  const threshold = caveBiome ? (depth > 10 ? 0.49 : 0.58) : depth > 14 ? 0.56 : 0.64;
  return nLarge > threshold || (nTunnel > (caveBiome ? 0.72 : 0.78) && depth > 5);
}

function pickOre(worldX: number, y: number, seed: number): BlockType | null {
  const r = hash2(worldX, y, seed + 503);
  const deep = y >= 44;
  // 深さごとの鉱石確率（Minecraft寄りのレア度）。深層では深層石系の鉱石になる
  if (y >= 40 && r < 0.016) return deep ? "deepslate_diamond_ore" : "diamond_ore";
  if (y >= 34 && r < 0.024) return deep ? "deepslate_emerald_ore" : "emerald_ore";
  if (y >= 30 && r < 0.038) return deep ? "deepslate_gold_ore" : "gold_ore";
  if (y >= 26 && r < 0.048) return deep ? "deepslate_redstone_ore" : "redstone_ore";
  if (y >= 22 && r < 0.058) return deep ? "deepslate_lapis_ore" : "lapis_ore";
  if (y >= 18 && r < 0.098) return deep ? "deepslate_iron_ore" : "iron_ore";
  if (y >= 14 && r < 0.12) return deep ? "deepslate_copper_ore" : "copper_ore";
  if (y >= 12 && r < 0.165) return deep ? "deepslate_coal_ore" : "coal_ore";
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
  // 深層石へ移り変わる手前の層には凝灰岩のまだらが混じる（本家の深層への移行帯）
  if (y >= 38 && valueNoise2D(worldX * 0.13, y * 0.17, seed + 619) > 0.8) return "tuff";
  return "stone";
}

/** 深層岩の中に塊で混ざる凝灰岩と方解石 */
function deepslateMixAt(worldX: number, y: number, seed: number): BlockType {
  const rock = valueNoise2D(worldX * 0.13, y * 0.17, seed + 617);
  if (rock > 0.87) return "calcite";
  return rock > 0.77 ? "tuff" : "deepslate";
}

/** 地表にできる砂利・荒い土のまだら（本家の地表パッチ） */
function surfacePatchAt(worldX: number, biome: BiomeType, seed: number): "normal" | "gravel" | "coarse" {
  if (biome === "desert" || biome === "badlands" || biome === "mushroom_fields" || biome === "savanna") return "normal";
  const n = valueNoise1D(worldX * 0.12, seed + 431);
  if (n > 0.88) return "gravel";
  if (biome !== "snow" && !isCaveBiome(biome) && n > 0.8) return "coarse";
  return "normal";
}

/** 村が建つチャンク（3チャンク分のいずれか）か */
export function isVillageChunk(cx: number, seed: number): boolean {
  const start = villageStartChunk(Math.floor(cx / VILLAGE_REGION_CHUNKS), seed);
  if (start === null || cx < start || cx > start + 2) return false;
  return canHaveVillage(getBiomeForChunk(start + 1, seed));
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
export function getPyramidCandidateChunk(region: number, seed: number, protectedChunks?: ReadonlySet<number>): number {
  const start = region * PYRAMID_REGION_CHUNKS;
  const end = start + PYRAMID_REGION_CHUNKS - PYRAMID_SEPARATION_CHUNKS;
  const fallback = start + Math.floor(hash2(region, 1337, seed + 2089) * (end - start));
  if (!Number.isFinite(region) || !Number.isFinite(seed)) return fallback;
  const desertChunks: number[] = [];
  for (let cx = start; cx < end; cx++) {
    // チャンク0はスポーン地点が埋まらないよう候補にしない
    if (cx !== 0 && !protectedChunks?.has(cx) && getBiomeForChunk(cx, seed) === "desert" && !isVillageChunk(cx, seed)) desertChunks.push(cx);
  }
  if (desertChunks.length === 0) return -1;
  return desertChunks[Math.floor(hash2(region, 4242, seed + 2089) * desertChunks.length)] ?? fallback;
}

/** このチャンクに砂漠のピラミッドが生成されるか */
export function isPyramidChunk(cx: number, seed: number, protectedChunks?: ReadonlySet<number>): boolean {
  // スポーン地点が埋まらないよう、最初のチャンクだけは候補から外す
  if (cx === 0 || protectedChunks?.has(cx)) return false;
  const region = Math.floor(cx / PYRAMID_REGION_CHUNKS);
  if (getPyramidCandidateChunk(region, seed, protectedChunks) !== cx) return false;
  return getBiomeForChunk(cx, seed) === "desert" && !isVillageChunk(cx, seed);
}

/** 砂漠のピラミッドの位置と宝物チェストの座標。生成されないチャンクでは null */
export function getDesertPyramidInfo(cx: number, seed: number, protectedChunks?: ReadonlySet<number>): DesertPyramidInfo | null {
  if (!isPyramidChunk(cx, seed, protectedChunks)) return null;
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

/** このチャンクに建つキャンプ場の位置（建たないチャンクでは null） */
export function getCampsiteInfo(cx: number, seed: number): CampsiteInfo | null {
  if (cx === 0 || isVillageChunk(cx, seed) || isPyramidChunk(cx, seed) || isMineshaftChunk(cx, seed)) return null;
  return getCampsiteLayout(cx, seed, (c) => getBiomeForChunk(c, seed), (x, b) => surfaceHeightAt(x, seed, b));
}

/** このチャンクにキャンプ場が建つか */
export function isCampsiteChunk(cx: number, seed: number): boolean {
  return getCampsiteInfo(cx, seed) !== null;
}

/** (tx, ty) がキャンプ場のチェストの位置なら true */
export function isCampsiteChestAt(tx: number, ty: number, seed: number): boolean {
  if (!Number.isInteger(tx) || !Number.isInteger(ty)) return false;
  const info = getCampsiteInfo(Math.floor(tx / CHUNK_WIDTH), seed);
  return info !== null && info.chest.tx === tx && info.chest.ty === ty;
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

// 荒野（メサ）の縞状テラコッタ。既存の terracotta / orange / blue は砂漠の寺院専用のままにして、
// 荒野には色付きテラコッタの層を重ねる
const BADLANDS_BANDS: readonly BlockType[] = [
  "white_terracotta", "yellow_terracotta", "brown_terracotta", "red_terracotta",
  "light_gray_terracotta", "cyan_terracotta", "pink_terracotta", "purple_terracotta",
];

function badlandsBandAt(worldX: number, y: number, seed: number): BlockType {
  const wobble = valueNoise2D(worldX * 0.08, y * 0.3, seed + 811);
  const band = Math.floor(y + wobble * 2.5);
  const pick = Math.floor(hash2(band, 3, seed + 813) * BADLANDS_BANDS.length) % BADLANDS_BANDS.length;
  return BADLANDS_BANDS[pick]!;
}

/** バイオームごとの地表ブロック */
function surfaceTopAt(worldX: number, biome: BiomeType, patch: "normal" | "gravel" | "coarse", seed: number): BlockType {
  if (biome === "desert") return "sand";
  if (biome === "badlands") return "red_sand";
  if (biome === "snow" || biome === "ice_cave") return patch === "gravel" ? "gravel" : "snow";
  if (biome === "dripstone_cave") return patch === "gravel" ? "gravel" : "stone";
  if (biome === "mushroom_fields") return "mycelium";
  if (biome === "taiga" || biome === "dark_forest") {
    const floor = valueNoise2D(worldX * 0.27, 7, seed + 823);
    return floor > 0.64 ? "podzol" : floor > 0.46 ? "moss_block" : "grass";
  }
  if (biome === "mangrove_swamp") {
    const m = valueNoise2D(worldX * 0.23, 5, seed + 829);
    return m > 0.63 ? "mud" : m > 0.5 ? "packed_mud" : m > 0.42 ? "clay" : "grass";
  }
  if (biome === "swamp") {
    const m = valueNoise2D(worldX * 0.25, 3, seed + 827);
    return m > 0.62 ? "mud" : m > 0.52 ? "clay" : "grass";
  }
  if (patch === "gravel") return "gravel";
  if (patch === "coarse") return "coarse_dirt";
  if (biome === "forest" || biome === "lush_caves" || biome === "jungle" || biome === "bamboo_jungle") {
    if (valueNoise2D(worldX * 0.21, 11, seed + 831) > 0.78) return "moss_block";
  }
  return "grass";
}

/** 地表のすぐ下（深さ1〜3）の土層。砂漠は砂岩、荒野は赤い砂岩、沼は泥や固めた泥、森は根付いた土など */
function subsurfaceAt(
  worldX: number,
  y: number,
  depth: number,
  biome: BiomeType,
  patch: "normal" | "gravel" | "coarse",
  rockyPeak: boolean,
  seed: number,
): BlockType {
  if (biome === "desert") return depth <= 1 ? "sand" : "sandstone";
  if (biome === "badlands") return depth <= 1 ? "red_sand" : "red_sandstone";
  if (rockyPeak) return patch === "gravel" ? "gravel" : stoneMixAt(worldX, y, seed);
  const rooty = valueNoise2D(worldX * 0.2, y * 0.35, seed + 857);
  if (biome === "swamp") {
    if (depth <= 2) return "mud";
    return rooty > 0.6 ? "clay" : "dirt";
  }
  if (biome === "mangrove_swamp") {
    if (depth <= 2) return valueNoise2D(worldX * 0.26, 5, seed + 829) > 0.5 ? "mud" : "packed_mud";
    return rooty > 0.55 ? "clay" : "dirt";
  }
  if (biome === "taiga" || biome === "dark_forest") {
    if (depth === 1 && rooty > 0.5) return "rooted_dirt";
    if (patch === "coarse" && depth <= 2) return "coarse_dirt";
    return "dirt";
  }
  const rootyBiome = biome === "forest" || biome === "lush_caves" || biome === "jungle" || biome === "bamboo_jungle" || biome === "cherry_grove";
  if (rootyBiome && depth <= 2 && rooty > 0.72) return "rooted_dirt";
  if (patch === "coarse" && depth <= 2) return "coarse_dirt";
  if (patch === "gravel") return "gravel";
  return "dirt";
}

type TreeKind = "oak" | "birch" | "spruce" | "cherry" | "jungle" | "acacia" | "dark_oak" | "mangrove" | "mushroom";

// バイオームごとの木：種類と生えやすさ（本家のバイオーム構成に合わせる）
const BIOME_TREES: Partial<Record<BiomeType, { kind: TreeKind; chance: number }>> = {
  plains: { kind: "oak", chance: 0.08 },
  forest: { kind: "oak", chance: 0.24 },
  snow: { kind: "spruce", chance: 0.05 },
  taiga: { kind: "spruce", chance: 0.18 },
  cherry_grove: { kind: "cherry", chance: 0.17 },
  jungle: { kind: "jungle", chance: 0.2 },
  savanna: { kind: "acacia", chance: 0.11 },
  swamp: { kind: "dark_oak", chance: 0.1 },
  mushroom_fields: { kind: "mushroom", chance: 0.11 }, dark_forest: { kind: "dark_oak", chance: 0.28 }, bamboo_jungle: { kind: "jungle", chance: 0.08 }, mangrove_swamp: { kind: "mangrove", chance: 0.2 },
};

const TREE_BLOCKS: Record<TreeKind, { trunk: BlockType; leaves: BlockType }> = {
  oak: { trunk: "wood", leaves: "leaves" },
  birch: { trunk: "birch_log", leaves: "birch_leaves" },
  spruce: { trunk: "spruce_wall", leaves: "spruce_leaves" },
  cherry: { trunk: "cherry_log", leaves: "cherry_leaves" },
  jungle: { trunk: "jungle_log", leaves: "jungle_leaves" },
  acacia: { trunk: "acacia_log", leaves: "acacia_leaves" },
  dark_oak: { trunk: "dark_oak_log", leaves: "dark_oak_leaves" },
  mangrove: { trunk: "mangrove_log", leaves: "mangrove_leaves" },
  mushroom: { trunk: "mushroom_stem", leaves: "red_mushroom_block" },
};

function setAirOnly(blocks: BlockType[], tx: number, ty: number, type: BlockType): void {
  if (tx < 0 || tx >= CHUNK_WIDTH || ty < 1 || ty >= CHUNK_HEIGHT) return;
  if (blocks[idx(tx, ty)] === "air") blocks[idx(tx, ty)] = type;
}

function placeTree(blocks: BlockType[], lx: number, top: number, kind: TreeKind, worldX: number, seed: number): void {
  const { trunk, leaves } = TREE_BLOCKS[kind];
  const r = (k: number) => hash2(worldX, k, seed + 911);

  if (kind === "mushroom") {
    // キノコ島の巨大キノコ：柄の上にドーム状のかさ
    const h = 4 + Math.floor(r(1) * 3);
    for (let t = 1; t <= h; t++) if (top - t >= 1) blocks[idx(lx, top - t)] = trunk;
    const cap: BlockType = hash2(worldX, 2, seed + 913) < 0.5 ? "brown_mushroom_block" : "red_mushroom_block";
    const capY = Math.max(2, top - h);
    for (let dy = 0; dy <= 2; dy++) {
      const half = dy === 0 ? 1 : 2;
      for (let dx = -half; dx <= half; dx++) setAirOnly(blocks, lx + dx, capY - dy, cap);
    }
    return;
  }

  if (kind === "spruce") {
    // トウヒ：細長い円錐形の樹冠
    const h = 5 + Math.floor(r(1) * 3);
    for (let t = 1; t <= h; t++) if (top - t >= 1) blocks[idx(lx, top - t)] = trunk;
    const crownY = Math.max(1, top - h);
    const widths = [1, 1, 2, 2, 1];
    widths.forEach((half, dy) => {
      for (let dx = -half; dx <= half; dx++) setAirOnly(blocks, lx + dx, crownY + dy, leaves);
    });
    return;
  }

  // 広葉樹（オーク・白樺・桜・ジャングル・アカシア・ダークオーク・マングローブ）
  const h =
    kind === "jungle" ? 6 + Math.floor(r(1) * 3)
    : kind === "cherry" ? 4 + Math.floor(r(1) * 3)
    : kind === "acacia" || kind === "dark_oak" || kind === "mangrove" ? 4 + Math.floor(r(1) * 2)
    : 3 + Math.floor(r(1) * 3);
  for (let t = 1; t <= h; t++) if (top - t >= 1) blocks[idx(lx, top - t)] = trunk;
  const crownY = Math.max(1, top - h);
  const wide = kind === "cherry" || kind === "jungle" || kind === "acacia" ? 2 : kind === "dark_oak" || kind === "mangrove" ? 2 : 1;
  for (let dy = -2; dy <= 0; dy++) {
    const half = dy === -2 ? Math.max(1, wide - (wide > 1 ? 1 : 0)) : wide;
    for (let dx = -half; dx <= half; dx++) setAirOnly(blocks, lx + dx, crownY + dy, leaves);
  }
}

/** 森や草原に転がる苔むした岩。地形になじむよう地面の高さに合わせて埋め込む */
function placeSurfaceBoulder(blocks: BlockType[], surfaceY: number[], biome: BiomeType, cx: number, seed: number): void {
  // スポーン地点（チャンク0の左寄り）に岩が被らないようにする
  if (cx === 0) return;
  const boulderBiomes: ReadonlySet<BiomeType> = new Set(["plains", "forest", "taiga", "dark_forest", "cherry_grove", "jungle", "bamboo_jungle", "savanna"]);
  if (!boulderBiomes.has(biome)) return;
  if (hash2(cx, 4011, seed + 2003) > 0.22) return;
  const lx0 = 2 + Math.floor(hash2(cx, 4001, seed + 2003) * 7); // 2..8
  const width = 3 + Math.floor(hash2(cx, 4003, seed + 2003) * 3); // 3..5
  if (lx0 + width > CHUNK_WIDTH - 1) return;
  let baseY = CHUNK_HEIGHT;
  for (let lx = lx0; lx < lx0 + width; lx++) baseY = Math.min(baseY, surfaceY[lx] ?? 22);
  const height = 2 + Math.floor(hash2(cx, 4007, seed + 2003) * 2); // 2..3
  for (let dx = 0; dx < width; dx++) {
    const lx = lx0 + dx;
    const edge = dx === 0 || dx === width - 1;
    const colTop = baseY - (edge ? Math.max(1, height - 1) : height);
    const groundTop = surfaceY[lx] ?? 22;
    for (let y = Math.max(1, colTop); y < groundTop; y++) {
      const r = hash2(cx * CHUNK_WIDTH + lx, y, seed + 2011);
      if (y === colTop) blocks[idx(lx, y)] = r < 0.55 ? "mossy_cobblestone" : r < 0.68 ? "moss_block" : r < 0.86 ? "cobblestone" : "stone";
      else blocks[idx(lx, y)] = r < 0.3 ? "mossy_cobblestone" : r < 0.85 ? "cobblestone" : "stone";
    }
    if (colTop > 1 && blocks[idx(lx, colTop - 1)] === "air" && hash2(lx, colTop, seed + 2017) < 0.35) {
      blocks[idx(lx, colTop - 1)] = "moss_carpet";
    }
  }
}

/** 本家のアメジストの洞窟（ジオード）：外側から滑らかな玄武岩・方解石・アメジスト・芽生えたアメジストの順に重なる */
function stampAmethystGeode(cx: number, seed: number, blocks: BlockType[]): void {
  if (cx === 0) return;
  const GEODE_REGION_CHUNKS = 12;
  const region = Math.floor(cx / GEODE_REGION_CHUNKS);
  if (hash2(region, 7717, seed + 3001) > 0.6) return;
  const offset = Math.floor(hash2(region, 7723, seed + 3001) * GEODE_REGION_CHUNKS);
  if (cx !== region * GEODE_REGION_CHUNKS + offset) return;

  const cxRand = (k: number) => hash2(region, k, seed + 3011);
  const centerLx = 5 + Math.floor(cxRand(1) * 5); // 5..9
  const centerY = 52 + Math.floor(cxRand(2) * 4); // 52..55
  const rx = 3.2 + cxRand(3) * 1.4;
  const ry = 2.8 + cxRand(4) * 1.2;

  // 洞窟に大きく削られた場所には作らない（欠けたジオードを避ける）
  let solidCells = 0;
  for (let lx = 1; lx < CHUNK_WIDTH - 1; lx++) {
    for (let y = 46; y <= 61; y++) {
      if (Math.hypot((lx - centerLx) / rx, (y - centerY) / ry) > 1) continue;
      const existing = blocks[idx(lx, y)]!;
      if (existing !== "air" && existing !== "bedrock") solidCells++;
    }
  }
  if (solidCells < 24) return;

  for (let lx = 1; lx < CHUNK_WIDTH - 1; lx++) {
    for (let y = 46; y <= 61; y++) {
      const d = Math.hypot((lx - centerLx) / rx, (y - centerY) / ry);
      if (d > 1) continue;
      const i = idx(lx, y);
      const existing = blocks[i]!;
      if (existing === "air" || existing === "bedrock") continue;
      const r = hash2(cx * CHUNK_WIDTH + lx, y, seed + 3023);
      if (d <= 0.42) blocks[i] = "air";
      else if (d <= 0.68) blocks[i] = r < 0.28 ? "budding_amethyst" : "amethyst_block";
      else if (d <= 0.84) blocks[i] = "calcite";
      else blocks[i] = "smooth_basalt";
    }
  }

  // 空洞の内壁にアメジストの塊をぶら下げる
  const isGem = (b: BlockType | undefined) => b === "amethyst_block" || b === "budding_amethyst";
  for (let lx = 1; lx < CHUNK_WIDTH - 1; lx++) {
    for (let y = 47; y <= 60; y++) {
      const i = idx(lx, y);
      if (blocks[i] !== "air") continue;
      const inside = Math.hypot((lx - centerLx) / rx, (y - centerY) / ry) <= 0.48;
      if (!inside) continue;
      const touchingGem = isGem(blocks[idx(lx - 1, y)]) || isGem(blocks[idx(lx + 1, y)]) || isGem(blocks[idx(lx, y - 1)]) || isGem(blocks[idx(lx, y + 1)]);
      if (touchingGem && hash2(cx * CHUNK_WIDTH + lx, y, seed + 3037) < 0.4) blocks[i] = "amethyst_cluster";
    }
  }
}

/** 砂漠・沼地の地下に眠る骨の化石（本家の化石） */
function stampFossil(cx: number, seed: number, biome: BiomeType, blocks: BlockType[]): void {
  if (biome !== "desert" && biome !== "swamp" && biome !== "mangrove_swamp") return;
  if (cx === 0) return;
  const FOSSIL_REGION_CHUNKS = 6;
  const region = Math.floor(cx / FOSSIL_REGION_CHUNKS);
  if (hash2(region, 5501, seed + 3101) > 0.65) return;
  const offset = Math.floor(hash2(region, 5507, seed + 3101) * (FOSSIL_REGION_CHUNKS - 1));
  if (cx !== region * FOSSIL_REGION_CHUNKS + offset) return;

  const x0 = 3 + Math.floor(hash2(region, 5511, seed + 3101) * 6); // 3..8
  const spineY = 31 + Math.floor(hash2(region, 5513, seed + 3101) * 7); // 31..37
  const bones: [number, number][] = [];
  for (let dx = 0; dx < 6; dx++) bones.push([x0 + dx, spineY]);
  for (const rib of [1, 3, 5]) {
    for (let k = 1; k <= 2; k++) {
      bones.push([x0 + rib, spineY - k]);
      bones.push([x0 + rib, spineY + k]);
    }
  }
  bones.push([x0 - 1, spineY - 1], [x0 - 1, spineY]);

  const isRock = (lx: number, y: number) => {
    if (lx < 0 || lx >= CHUNK_WIDTH || y < 1 || y >= CHUNK_HEIGHT - 1) return false;
    const cur = blocks[idx(lx, y)]!;
    return cur !== "air" && cur !== "bedrock";
  };
  // 洞窟で欠けた化石にならないよう、岩の中に収まる場所だけに置く
  if (bones.filter(([lx, y]) => isRock(lx, y)).length < bones.length - 4) return;
  for (const [lx, y] of bones) if (isRock(lx, y)) blocks[idx(lx, y)] = "bone_block";
}

/** 通常の洞窟の床に砂・砂利・粘土・苔などのまだらを作る（本家の洞窟の床） */
function decorateCaveFloors(blocks: BlockType[], surfaceY: number[], biome: BiomeType, worldX0: number, seed: number): void {
  if (biome === "deep_dark" || biome === "mushroom_fields") return;
  const mossy = biome === "forest" || biome === "taiga" || biome === "dark_forest" || biome === "jungle" || biome === "bamboo_jungle" || biome === "lush_caves" || biome === "cherry_grove";
  const sandy = biome === "desert" || biome === "badlands" || biome === "savanna";
  const clayey = biome === "swamp" || biome === "mangrove_swamp" || biome === "ice_cave" || biome === "dripstone_cave";
  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    const worldX = worldX0 + lx;
    const top = surfaceY[lx] ?? 22;
    for (let y = Math.max(3, top + 3); y < CHUNK_HEIGHT - 3; y++) {
      if (blocks[idx(lx, y)] !== "air") continue;
      if (blocks[idx(lx, y - 1)] !== "air") continue; // 天井ではなく床だけ
      const below = blocks[idx(lx, y + 1)]!;
      if (below === "air" || below === "bedrock" || !BLOCK_STYLES[below].solid) continue;
      const r = hash2(worldX, y, seed + 1901);
      let floorBlock: BlockType | null = null;
      if (y >= 44) {
        if (r < 0.08) floorBlock = "gravel";
        else if (r < 0.12) floorBlock = "tuff";
        else if (r < 0.142) floorBlock = "calcite";
      } else if (sandy) {
        if (r < 0.1) floorBlock = "sand";
        else if (r < 0.14) floorBlock = "sandstone";
        else if (r < 0.18) floorBlock = "gravel";
      } else if (clayey) {
        if (r < 0.08) floorBlock = "clay";
        else if (r < 0.15) floorBlock = "gravel";
        else if (r < 0.18) floorBlock = "sand";
      } else {
        if (r < 0.06) floorBlock = "clay";
        else if (r < 0.14) floorBlock = "gravel";
        else if (mossy && r < 0.2) floorBlock = "moss_block";
      }
      if (!floorBlock) continue;
      blocks[idx(lx, y + 1)] = floorBlock;
      if (floorBlock === "moss_block" && hash2(worldX, y, seed + 1907) < 0.35) blocks[idx(lx, y)] = "moss_carpet";
    }
  }
}

function placeTreesAndPlants(blocks: BlockType[], surfaceY: number[], biome: BiomeType, cx: number, seed: number): void {
  const tree = BIOME_TREES[biome];
  for (let lx = 2; lx < CHUNK_WIDTH - 2; lx++) {
    const worldX = cx * CHUNK_WIDTH + lx;
    const top = surfaceY[lx] ?? 22;
    const ground = blocks[idx(lx, top)];
    if (ground === "air") continue;

    // 岩の上には木や草を生やさない
    const aboveGround = blocks[idx(lx, top - 1)]!;
    if (aboveGround === "cobblestone" || aboveGround === "mossy_cobblestone" || aboveGround === "stone" || aboveGround === "moss_block") continue;

    const r = hash2(worldX, top, seed + 887);

    // 雪原の粉雪・桜の花びら・苔・竹林の竹
    if (blocks[idx(lx, top - 1)] === "air") {
      if ((biome === "snow" || biome === "ice_cave") && r < 0.3) blocks[idx(lx, top - 1)] = "powder_snow";
      else if (biome === "cherry_grove" && r < 0.22) blocks[idx(lx, top - 1)] = "pink_petals";
      else if ((biome === "taiga" || biome === "forest" || biome === "lush_caves") && r < 0.12) blocks[idx(lx, top - 1)] = "moss_carpet";
      else if (biome === "bamboo_jungle" && r < 0.42) {const h=4+Math.floor(hash2(worldX,31,seed+1201)*7);for(let k=1;k<=h&&top-k>=1;k++){if(blocks[idx(lx,top-k)]!=="air")break;blocks[idx(lx,top-k)]="bamboo";}continue;}
      else if (biome === "mangrove_swamp" && r < 0.25) blocks[idx(lx, top - 1)] = "mangrove_roots";
    }

    if (tree && r < tree.chance) {
      // 森には白樺が3割ほど混ざる（本家と同じ）
      const kind: TreeKind =
        tree.kind === "oak" && biome === "forest" && hash2(worldX, 17, seed + 919) < 0.3 ? "birch" : tree.kind;
      placeTree(blocks, lx, top, kind, worldX, seed);
      lx += 2;
      continue;
    }

    // 砂漠・荒野のサボテン
    if ((biome === "desert" || biome === "badlands") && r < 0.14) {
      const h = 2 + Math.floor(hash2(worldX, 13, seed + 941) * 2);
      for (let t = 1; t <= h; t++) {
        if (top - t >= 1) blocks[idx(lx, top - t)] = "cactus";
      }
      lx += 2;
    }
  }
}

/** 氷の洞窟・鍾乳洞：洞窟の床・天井・壁を氷や鍾乳石で飾る */
function decorateCaveBiome(blocks: BlockType[], surfaceY: number[], biome: BiomeType, worldX0: number, seed: number): void {
  if (!CAVE_BIOMES.has(biome)) return;
  const icy = biome === "ice_cave";
  const lush = biome === "lush_caves";
  const deepDark = biome === "deep_dark";
  const isSolidAt = (lx: number, y: number): boolean => {
    if (lx < 0 || lx >= CHUNK_WIDTH || y < 0 || y >= CHUNK_HEIGHT) return true;
    const b = blocks[idx(lx, y)]!;
    return b !== "air" && BLOCK_STYLES[b].solid;
  };
  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    const worldX = worldX0 + lx;
    const top = surfaceY[lx] ?? 22;
    for (let y = Math.max(3, top + 3); y < CHUNK_HEIGHT - 3; y++) {
      if (blocks[idx(lx, y)] !== "air") continue;
      const r = hash2(worldX, y, seed + 1777);
      const solidBelow = isSolidAt(lx, y + 1);
      const solidAbove = isSolidAt(lx, y - 1);
      if (lush) {
        if (solidBelow && !solidAbove) {
          if (r < 0.58) blocks[idx(lx, y + 1)] = r < 0.1 ? "rooted_dirt" : "moss_block";
          if (r < 0.24) blocks[idx(lx, y)] = "moss_carpet";
          else if (r < 0.38) blocks[idx(lx, y)] = r < 0.31 ? "azalea_leaves" : "flowering_azalea_leaves";
        } else if (solidAbove && !solidBelow && r < 0.26) {
          const len = 1 + Math.floor(hash2(worldX, y + 11, seed + 1811) * 4);
          for (let k = 0; k < len && y + k < CHUNK_HEIGHT - 3; k++) {
            if (blocks[idx(lx, y + k)] !== "air") break;
            blocks[idx(lx, y + k)] = "glow_berries";
          }
        }
        continue;
      }
      if(deepDark){if(y<36)continue;if(solidBelow&&!solidAbove){if(r<0.65)blocks[idx(lx,y+1)]="sculk";if(r<0.09)blocks[idx(lx,y)]="sculk_sensor";else if(r<0.13)blocks[idx(lx,y)]="sculk_catalyst";}else if(solidAbove&&!solidBelow&&r<0.35)blocks[idx(lx,y-1)]="sculk";continue;}
      if (icy) {
        if (solidBelow && !solidAbove) {
          if (r < 0.12) blocks[idx(lx, y)] = "snow";
          else if (r < 0.68) blocks[idx(lx, y)] = r < 0.3 ? "blue_ice" : r < 0.62 ? "packed_ice" : "ice";
        } else if (solidAbove && !solidBelow && r < 0.34) {
          // 天井からぶら下がるつらら
          const len = 1 + Math.floor(hash2(worldX, y + 9, seed + 1783) * 3);
          for (let k = 0; k < len && y + k < CHUNK_HEIGHT - 3; k++) {
            if (blocks[idx(lx, y + k)] !== "air") break;
            blocks[idx(lx, y + k)] = k === len - 1 ? "packed_ice" : "ice";
          }
        } else if (r < 0.14 && (solidAbove || solidBelow)) {
          blocks[idx(lx, y)] = "ice";
        }
      } else {
        if (solidBelow && !solidAbove) {
          if (r < 0.45) blocks[idx(lx, y)] = "dripstone_block";
          else if (r > 0.72) {
            // 床から伸びる石筍
            const len = 1 + Math.floor(hash2(worldX, y + 5, seed + 1789) * 3);
            for (let k = 0; k < len && y - k > 2; k++) {
              if (blocks[idx(lx, y - k)] !== "air") break;
              blocks[idx(lx, y - k)] = "pointed_dripstone";
            }
          }
        } else if (solidAbove && !solidBelow && r < 0.35) {
          // 天井からぶら下がる鍾乳石
          const len = 1 + Math.floor(hash2(worldX, y + 9, seed + 1787) * 4);
          for (let k = 0; k < len && y + k < CHUNK_HEIGHT - 3; k++) {
            if (blocks[idx(lx, y + k)] !== "air") break;
            blocks[idx(lx, y + k)] = "pointed_dripstone";
          }
        }
      }
    }
  }
}

/** 指定チャンク(cx)をシード値から生成 */
export function generateChunk(cx: number, seed: number, protectedChunks?: ReadonlySet<number>): SurvivalChunk {
  const blocks: BlockType[] = new Array<BlockType>(CHUNK_WIDTH * CHUNK_HEIGHT).fill("air");
  const surfaceY: number[] = new Array<number>(CHUNK_WIDTH).fill(22);
  const biome = getBiomeForChunk(cx, seed, protectedChunks?.has(cx) ?? false);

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

      if (isCaveAt(worldX, y, top, seed, biome)) {
        blocks[idx(lx, y)] = "air";
        continue;
      }

      const depth = y - top;
      if (depth === 0) {
        // 山の高い所は草が育たず、石や安山岩・石炭鉱石・砂利がむき出しになる
        if (rockyPeak) {
          const r = hash2(worldX, top, seed + 773);
          blocks[idx(lx, y)] = patch === "gravel" ? "gravel" : r < 0.07 ? "coal_ore" : r < 0.2 ? "andesite" : stoneMixAt(worldX, y, seed);
        } else blocks[idx(lx, y)] = surfaceTopAt(worldX, biome, patch, seed);
      } else if (depth <= 3) {
        blocks[idx(lx, y)] = subsurfaceAt(worldX, y, depth, biome, patch, rockyPeak, seed);
      } else if (biome === "badlands" && depth <= 9) {
        blocks[idx(lx, y)] = badlandsBandAt(worldX, y, seed);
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

  // 2) 洞窟の床のまだら（砂・砂利・粘土・苔）と、氷の洞窟・鍾乳洞などの装飾
  decorateCaveFloors(blocks, surfaceY, biome, cx * CHUNK_WIDTH, seed);
  decorateCaveBiome(blocks, surfaceY, biome, cx * CHUNK_WIDTH, seed);

  // 2.5) アメジストの洞窟（ジオード）と地下の化石
  stampAmethystGeode(cx, seed, blocks);
  stampFossil(cx, seed, biome, blocks);

  // 3) 地上の岩・木・サボテン・花びら
  const biomeAt = (c: number) => getBiomeForChunk(c, seed, protectedChunks?.has(c) ?? false);
  const blockedForStructure = (c: number) => (protectedChunks?.has(c) ?? false) || isVillageChunk(c, seed);
  const hasStructure =
    blockedForStructure(cx) ||
    isPyramidChunk(cx, seed, protectedChunks) ||
    getCampsiteInfo(cx, seed) !== null ||
    getWoodlandMansionInfo(cx, seed, biomeAt, blockedForStructure) !== null ||
    getJungleTempleInfo(cx, seed, biomeAt, blockedForStructure) !== null;
  if (!hasStructure) placeSurfaceBoulder(blocks, surfaceY, biome, cx, seed);
  placeTreesAndPlants(blocks, surfaceY, biome, cx, seed);

  // 4) 砂漠のピラミッド
  const pyramid = getDesertPyramidInfo(cx, seed, protectedChunks);
  if (pyramid) stampDesertPyramid(blocks, surfaceY, pyramid);

  // 5) 地下の廃坑（レール・支柱・松明・クモの巣・チェスト）
  const mineshaft = getMineshaftSpanForChunk(cx, seed);
  if (mineshaft) stampMineshaft(cx, mineshaft, seed, blocks);

  // 6) 村
  placeVillage(cx, seed, blocks, surfaceY, (c) => getBiomeForChunk(c, seed, protectedChunks?.has(c) ?? false), (x, b) => surfaceHeightAt(x, seed, b));

  // 7) キャンプ場（テント・焚き火・チェスト）
  const campsite = protectedChunks?.has(cx) ? null : getCampsiteInfo(cx, seed);
  if (campsite) stampCampsite(campsite, seed, blocks, surfaceY, biome);

  // 8) 森の洋館（ダークフォレスト）
  stampWoodlandMansion(
    cx,
    seed,
    blocks,
    surfaceY,
    (c) => getBiomeForChunk(c, seed, protectedChunks?.has(c) ?? false),
    (c) => (protectedChunks?.has(c) ?? false) || isVillageChunk(c, seed),
  );

  // 9) ジャングル寺院（ジャングル・竹林）
  stampJungleTemple(
    cx,
    seed,
    blocks,
    surfaceY,
    (c) => getBiomeForChunk(c, seed, protectedChunks?.has(c) ?? false),
    (c) => (protectedChunks?.has(c) ?? false) || isVillageChunk(c, seed),
  );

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

/** ネザーの地層：玄武岩・黒石・砂利・ソウルソイル・マグマブロックなどをまだらに混ぜる */
function netherStrataAt(worldX: number, y: number, biome: NetherBiomeType, seed: number): BlockType {
  const blob = valueNoise2D(worldX * 0.16, y * 0.24, seed + 2611);
  const patch = hash2(worldX, y, seed + 2609);
  if (biome === "basalt") {
    if (blob > 0.7) return "blackstone";
    if (blob < 0.24) return "gravel";
    if (y >= 50 && blob > 0.64 && patch < 0.3) return "magma_block";
    return "basalt";
  }
  if (biome === "soulsand") {
    if (blob > 0.66) return "soul_soil";
    if (blob < 0.2) return "basalt";
    if (y >= 50 && blob > 0.58 && patch < 0.18) return "bone_block";
    return "soul_sand";
  }
  if (patch < 0.06) return "nether_quartz_ore";
  if (y >= 50 && patch > 0.986) return "ancient_debris";
  if (blob > 0.84) return biome === "wastes" ? (patch < 0.5 ? "blackstone" : "gravel") : "soul_soil";
  if (blob < 0.13) return biome === "wastes" ? "soul_sand" : "gravel";
  if (biome === "wastes" && y >= 52 && blob > 0.76) return "magma_block";
  return "netherrack";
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

    let topBlock: BlockType =
      netherBiome === "crimson" ? "crimson_nylium"
      : netherBiome === "warped" ? "warped_nylium"
      : netherBiome === "soulsand" ? "soul_sand"
      : netherBiome === "basalt" ? "basalt"
      : "netherrack";
    // 地表もまだらに：荒れた荒地は砂利やソウルソイル、玄武岩地帯は黒石やマグマブロック
    const surfaceNoise = valueNoise2D(worldX * 0.22, 1.5, seed + 2621);
    if (netherBiome === "wastes") {
      if (surfaceNoise > 0.78) topBlock = hash2(worldX, 2, seed + 2623) < 0.5 ? "soul_sand" : "soul_soil";
      else if (surfaceNoise < 0.2) topBlock = "gravel";
      else if (surfaceNoise > 0.68) topBlock = "magma_block";
    } else if (netherBiome === "soulsand") {
      if (surfaceNoise > 0.62) topBlock = "soul_soil";
      else if (surfaceNoise < 0.25) topBlock = "basalt";
    } else if (netherBiome === "basalt") {
      if (surfaceNoise > 0.75) topBlock = "blackstone";
      else if (surfaceNoise < 0.22) topBlock = "gravel";
      else if (surfaceNoise > 0.64) topBlock = "magma_block";
    }

    blocks[idx(lx, 0)] = "bedrock";
    for (let y = 1; y <= ceilY; y++) blocks[idx(lx, y)] = netherBiome === "basalt" ? "basalt" : "netherrack";
    for (let y = floorY; y < CHUNK_HEIGHT; y++) {
      if (y === CHUNK_HEIGHT - 1) { blocks[idx(lx, y)] = "bedrock"; continue; }
      if (y === floorY) { blocks[idx(lx, y)] = topBlock; continue; }
      blocks[idx(lx, y)] = netherStrataAt(worldX, y, netherBiome, seed);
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
      // かさの下に光るシュルームライト
      const lightY = floorY - h + 1;
      if (lightY > ceilY + 2) {
        blocks[idx(lx, lightY)] = "shroomlight";
        setAirOnly(blocks, lx + 1, lightY, "shroomlight");
        setAirOnly(blocks, lx - 1, lightY, "shroomlight");
      }
    } else if (netherBiome === "soulsand" && f < 0.08) {
      const h = 2 + Math.floor(hash2(worldX, 7, seed + 229) * 3);
      for (let y = floorY - h; y < floorY; y++) {
        if (y > ceilY + 2) blocks[idx(lx, y)] = "bone_block";
      }
      // 肋骨のように左右へ張り出す骨
      const armY = floorY - h + 1;
      const armLen = 1 + Math.floor(hash2(worldX, 9, seed + 237) * 2);
      if (armY > ceilY + 2) {
        for (let dx = 1; dx <= armLen; dx++) {
          setAirOnly(blocks, lx + dx, armY, "bone_block");
          setAirOnly(blocks, lx - dx, armY, "bone_block");
        }
      }
    } else if (netherBiome === "basalt" && f < 0.18) {
      const h = 2 + Math.floor(hash2(worldX, 8, seed + 233) * 5);
      const pillar: BlockType = hash2(worldX, 10, seed + 241) < 0.3 ? "blackstone" : "basalt";
      for (let y = floorY - h; y < floorY; y++) {
        if (y > ceilY + 2) blocks[idx(lx, y)] = pillar;
      }
    }

    const obsChance = netherBiome === "basalt" ? 0.12 : 0.05;
    if (hash2(worldX, 3, seed + 173) < obsChance) blocks[idx(lx, floorY)] = "obsidian";
  }

  stampNetherFortress(cx, seed, blocks, surfaceY);
  return { cx, seed, biome: "plains", netherBiome, blocks, surfaceY, version: 0 };
}

/** プレイヤー周辺だけ生成してキャッシュするシンプルなワールド管理 */
export class SurvivalWorld {
  readonly seed: number;
  readonly dimension: Dimension;
  private readonly chunks = new Map<number, SurvivalChunk>();
  private readonly protectedChunks = new Set<number>();

  /** 保存データから検出した拠点周辺を構造物生成から保護する */
  setProtectedChunks(chunks: Iterable<number>): void {
    this.protectedChunks.clear();
    for (const cx of chunks) this.protectedChunks.add(cx);
    this.chunks.clear();
  }

  getProtectedChunks(): ReadonlySet<number> {
    return this.protectedChunks;
  }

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
    const generated = this.dimension === "nether" ? generateNetherChunk(clamped, this.seed) : generateChunk(clamped, this.seed, this.protectedChunks);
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
