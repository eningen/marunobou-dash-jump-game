// src/game/survivalMode.ts
// サバイバルワールドの物理・当たり判定・描画（既存ステージとは完全分離）

import type { Input } from "./engine";
import { EXTRA_BLOCK_LABELS } from "./extraBlocks";
import { asBasic, extraRecipe } from "./recipes";
import { FOOD_ITEM_IDS, FOOD_LABELS, FOOD_SMELT, paintFood } from "./foods";
import { paintDetail } from "./detailArt";
import { paintShape } from "./shapeArt";
import { paintFix } from "./fixArt";
import { paintBlockFix } from "./blockArt";
import { paintReal } from "./realArt";
import { paintGear } from "./gearArt";
import { stepHunger } from "./hunger";
import { paintExtra } from "./itemArt";
import { NEW_IDS, NEW_LABELS, addBonus, newRecipe, paintNewItem } from "./newItems";
import {
  BLOCK_STYLES,
  CHUNK_HEIGHT,
  CHUNK_PX,
  CHUNK_WIDTH,
  NETHER_FLOOR_Y,
  SURVIVAL_BORDER_X,
  SurvivalWorld,
  TILE_SIZE,
  createRandomSeed,
  getDesertPyramidInfo,
  getVillageLoot,
  isCampsiteChestAt,
  isMineshaftChestAt,
  isNetherFortressChestAt,
  type BiomeType,
  type NetherBiomeType,
  type BlockType,
  type Dimension,

  getBiomeForChunk,
  isVillageChunk,
  isWoodlandMansionChestAt,
  isJungleTempleChestAt,
} from "./survivalTerrain";

export const SURVIVAL_ZOOM = 0.62;
export const HOTBAR_SIZE = 7;
export const CRAFT_GRID_SIZE = 4;
export interface CraftRecipeResult {
  type: BlockType;
  count: number;
  consumePerSlot: number;
}
export const REACH_TILES = 5.5;
const INVENTORY_SIZE = 21;
const WALL_SLIDE_MAX = 175;
const WALL_KICK_VX = 310;
const WALL_KICK_VY = -520;
export interface DroppedItem { id: number; type: BlockType; x: number; y: number; vx: number; vy: number; age: number; }
export interface InventorySlot { type: BlockType; count: number; chestId?: string; }
export interface SurvivalState {
  world: SurvivalWorld;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  grounded: boolean;
  wallDir: -1 | 0 | 1;
  coyote: number;
  jumps: number;
  dashTimer: number;
  dashCooldown: number;
  facing: 1 | -1;
  camX: number;
  camY: number;
  biome: BiomeType;
  netherBiome: NetherBiomeType;
  seed: number;
  depthTiles: number;
  coordRight: number;
  drops: DroppedItem[];
  nextDropId: number;
  inventory: (InventorySlot | null)[];
  selectedSlot: number;
  particles: { x: number; y: number; vx: number; vy: number; color: string; life: number }[];
  placedSolidTiles: Set<string>;
  inventoryVersion: number;
  craftGrid: (InventorySlot | null)[];
  craftMode: 2 | 3;
  furnaceInput: InventorySlot | null;
  furnaceFuel: InventorySlot | null;
  furnaceOutput: InventorySlot | null;
  furnaceFuelLeft: number;
  chestContents: Map<string, (InventorySlot | null)[]>;
  chestItemContents: Map<string, (InventorySlot | null)[]>;
  nextChestId: number;
  equipment: { head: BlockType | null; chest: BlockType | null; legs: BlockType | null; feet: BlockType | null };
  editedTiles: Map<string, BlockType>;
  dimension: Dimension;
  overworldWorld: SurvivalWorld;
  netherWorld: SurvivalWorld;
  overworldEdits: Map<string, BlockType>;
  netherEdits: Map<string, BlockType>;
  overworldReturn: { x: number; y: number } | null;
  portalCooldown: number;
  health: number;
  hunger: number; saturation: number; exhaustion: number; foodTimer: number;
  eatTimer: number; eatSlot: number; lastX: number; lastJumps: number;
  hurtTimer: number;
  fallStartY: number | null;
  deaths: number;
  notice: string;
  noticeTimer: number;
}

const MOVE_SPEED = 265;
const GRAVITY = 1350;
const JUMP_VY = -540;
const DASH_SPEED = 560;
const DASH_TIME = 0.14;
const DASH_COOLDOWN = 0.55;
const COYOTE_MAX = 0.11;
const MAX_FALL = 860;
/** 体力はMinecraftと同じ20（ハート10個分） */
export const MAX_HEALTH = 20;
const FALL_DAMAGE_FREE_BLOCKS = 5;
const WORLD_BOTTOM_PX = CHUNK_HEIGHT * TILE_SIZE;
// コマンドワールドと同じ座標換算（通常速度265で5秒=1）
const RIGHT_COORD_SCALE = MOVE_SPEED * 5;

const BIOME_LABELS: Record<BiomeType, string> = {
  plains: "草原",
  forest: "森",
  desert: "砂漠",
  mountains: "山岳",
  snow: "雪原",
  cherry_grove: "桜の林",
  taiga: "タイガ",
  jungle: "ジャングル",
  swamp: "沼地",
  badlands: "荒地",
  savanna: "サバンナ",
  mushroom_fields: "キノコ島",
  ice_cave: "氷の洞窟", dripstone_cave: "鍾乳洞", dark_forest: "ダークフォレスト", bamboo_jungle: "竹林", mangrove_swamp: "マングローブの沼地", lush_caves: "繁茂した洞窟", deep_dark: "ディープダーク",
};

const NETHER_BIOME_LABELS: Record<NetherBiomeType, string> = {
  wastes: "ネザーの荒れ地", crimson: "真紅の森", warped: "歪んだ森", soulsand: "ソウルサンドの谷", basalt: "玄武岩の三角州",
};

export function createSurvivalState(seed?: number): SurvivalState {
  const world = new SurvivalWorld(seed ?? createRandomSeed());
  const netherWorld = new SurvivalWorld(world.seed, "nether");
  const overworldEdits = new Map<string, BlockType>();
  const netherEdits = new Map<string, BlockType>();
  const spawn = world.getSpawnPoint();
  const biome = world.getChunk(0).biome;
  return {
    world,
    dimension: "overworld",
    overworldWorld: world,
    netherWorld,
    overworldEdits,
    netherEdits,
    overworldReturn: null,
    portalCooldown: 0,
    health: MAX_HEALTH,
    hunger: 20, saturation: 5, exhaustion: 0, foodTimer: 0, eatTimer: 0, eatSlot: 0, lastX: spawn.x, lastJumps: 0,
    hurtTimer: 0,
    fallStartY: null,
    deaths: 0,
    notice: "",
    noticeTimer: 0,
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    w: 24,
    h: 36,
    grounded: false,
    wallDir: 0,
    coyote: 0,
    jumps: 0,
    dashTimer: 0,
    dashCooldown: 0,
    facing: 1,
    camX: Math.max(0, spawn.x - 240),
    camY: Math.max(0, spawn.y - 220),
    biome,
    netherBiome: "wastes",
    seed: world.seed,
    depthTiles: 0,
    coordRight: Number((spawn.x / RIGHT_COORD_SCALE).toFixed(1)),
    drops: [], nextDropId: 1,
    inventory: Array.from({ length: INVENTORY_SIZE }, () => null), selectedSlot: 0,
    particles: [],
    placedSolidTiles: new Set(),
    inventoryVersion: 0,
    craftGrid: Array.from({ length: CRAFT_GRID_SIZE }, () => null),
    craftMode: 2,
    furnaceInput: null,
    furnaceFuel: null,
    furnaceOutput: null,
    furnaceFuelLeft: 0,
    chestContents: new Map(),
    chestItemContents: new Map(),
    nextChestId: 1,
    equipment: { head: null, chest: null, legs: null, feet: null },
    editedTiles: overworldEdits,
  };
}

function tileKey(tx: number, ty: number): string {
  return `${tx},${ty}`;
}

function isSolid(s: SurvivalState, tx: number, ty: number): boolean {
  const block = s.world.getBlockAtTile(tx, ty);
  if (block === "air") return false;
  return BLOCK_STYLES[block].solid || s.placedSolidTiles.has(tileKey(tx, ty));
}

function collides(s: SurvivalState, x: number, y: number, w: number, h: number): boolean {
  const minTx = Math.floor(x / TILE_SIZE);
  const maxTx = Math.floor((x + w - 0.01) / TILE_SIZE);
  const minTy = Math.floor(y / TILE_SIZE);
  const maxTy = Math.floor((y + h - 0.01) / TILE_SIZE);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isSolid(s, tx, ty)) return true;
    }
  }
  return false;
}

export const BLOCK_LABELS: Record<BlockType, string> = {
  air: "空気", grass: "草ブロック", dirt: "土", stone: "石", deepslate: "深層石",
  bedrock: "岩盤", sand: "砂", snow: "雪", wood: "原木", leaves: "葉",
  cactus: "サボテン", plank: "板材", coal_ore: "石炭鉱石", iron_ore: "鉄鉱石",
  gold_ore: "金鉱石", diamond_ore: "ダイヤ鉱石", crafting_table: "作業台",
  stick: "棒",
  stone_pickaxe: "石のツルハシ", raw_iron: "鉄の原石",
  iron_ingot: "鉄インゴット", raw_gold: "金の原石", gold_ingot: "金インゴット", diamond: "ダイヤ", furnace: "かまど",
  wood_pickaxe: "木のツルハシ", wood_axe: "木の斧", wood_shovel: "木のシャベル", wood_sword: "木の剣", wood_hoe: "木のクワ",
  stone_axe: "石の斧", stone_shovel: "石のシャベル", stone_sword: "石の剣", stone_hoe: "石のクワ",
  gold_pickaxe: "金のツルハシ", gold_axe: "金の斧", gold_shovel: "金のシャベル", gold_sword: "金の剣", gold_hoe: "金のクワ",
  diamond_axe: "ダイヤの斧", diamond_shovel: "ダイヤのシャベル", diamond_sword: "ダイヤの剣", diamond_hoe: "ダイヤのクワ",
  gold_helmet: "金のヘルメット", gold_chestplate: "金のチェストプレート", gold_leggings: "金のレギンス", gold_boots: "金のブーツ",
  diamond_helmet: "ダイヤのヘルメット", diamond_chestplate: "ダイヤのチェストプレート", diamond_leggings: "ダイヤのレギンス", diamond_boots: "ダイヤのブーツ",
iron_pickaxe: "鉄のツルハシ",
iron_axe: "鉄の斧",
iron_shovel: "鉄のシャベル",
iron_sword: "鉄の剣",
iron_hoe: "鉄のクワ",
iron_helmet: "鉄のヘルメット",
iron_chestplate: "鉄のチェストプレート",
iron_leggings: "鉄のレギンス",
iron_boots: "鉄のブーツ",
  chest: "チェスト",
  obsidian: "黒曜石",
  netherrack: "ネザーラック",
  glowstone: "グロウストーン",
  portal: "ネザーポータル",
  crimson_nylium: "深紅のナイリウム", warped_nylium: "歪んだナイリウム",
  crimson_stem: "深紅の幹", warped_stem: "歪んだ幹",
  nether_wart_block: "ネザーウォートブロック", warped_wart_block: "歪んだウォートブロック",
  soul_sand: "ソウルサンド", bone_block: "骨ブロック", basalt: "玄武岩",
  diamond_pickaxe: "ダイヤのツルハシ",
  igniter: "火打ち石",
  bread: "パン", apple: "リンゴ", potato: "ジャガイモ", wheat: "小麦", emerald: "エメラルド",
  sandstone: "砂岩", sandstone_wall: "砂岩の壁", snow_wall: "雪の壁", spruce_wall: "トウヒの原木", spruce_plank: "トウヒの板材", plank_wall: "板材の壁",
  granite: "花崗岩", diorite: "閃緑岩", andesite: "安山岩", gravel: "砂利", tuff: "凝灰岩", coarse_dirt: "荒い土",
  cobblestone: "丸石", mossy_cobblestone: "苔むした丸石", chiseled_sandstone: "模様入りの砂岩",
  terracotta: "テラコッタ", orange_terracotta: "橙色のテラコッタ", blue_terracotta: "青色のテラコッタ",
  cobblestone_slab: "丸石のハーフブロック", oak_fence: "オークのフェンス", rail: "レール", torch: "松明",
  cobweb: "クモの巣", water: "水", string: "糸",
  ...EXTRA_BLOCK_LABELS,
  ...FOOD_LABELS,
  ...NEW_LABELS,
  cookie: "クッキー",
  bookshelf: "本棚",
  iron_nugget: "鉄塊",
};
export function addToInventory(s: SurvivalState, type: BlockType, amount = 1): boolean {
  if (type === "air" || type === "bedrock" || amount <= 0) return false;
  let remain = amount;
  for (const slot of s.inventory) {
    if (slot && slot.type === type && !slot.chestId && slot.count < 64) {
      const add = Math.min(64 - slot.count, remain);
      slot.count += add;
      remain -= add;
      if (remain === 0) { s.inventoryVersion += 1; return true; }
    }
  }
  while (remain > 0) {
    const empty = s.inventory.findIndex((slot) => !slot);
    if (empty < 0) {
      if (remain < amount) s.inventoryVersion += 1;
      return false;
    }
    const put = Math.min(64, remain);
    s.inventory[empty] = { type, count: put };
    remain -= put;
  }
  s.inventoryVersion += 1;
  return true;
}

export function canFitInInventory(s: SurvivalState, type: BlockType, amount: number): boolean {
  if (type === "air" || type === "bedrock" || amount <= 0) return false;
  let cap = 0;
  for (const slot of s.inventory) {
    if (!slot) cap += 64;
    else if (slot.type === type && slot.count < 64) cap += 64 - slot.count;
    if (cap >= amount) return true;
  }
  return false;
}

// 木の種類ごとに原木→板材（本家と同じく1本から板材4枚）
export const LOG_TO_PLANKS: Partial<Record<BlockType, BlockType>> = {
  wood: "plank",
  spruce_wall: "spruce_plank",
  birch_log: "birch_planks",
  jungle_log: "jungle_planks",
  acacia_log: "acacia_planks",
  dark_oak_log: "dark_oak_planks",
  cherry_log: "cherry_planks",
  mangrove_log: "mangrove_planks",
  crimson_stem: "crimson_planks",
  warped_stem: "warped_planks",
};

export function getCraftResult(grid: (InventorySlot | null)[], size: 2 | 3 = 2): CraftRecipeResult | null {
  const filled: { idx: number; slot: InventorySlot }[] = [];
  for (let i = 0; i < size * size; i++) {
    const slot = grid[i];
    if (slot && slot.count > 0) filled.push({ idx: i, slot });
  }

  if (filled.length === 1 && filled[0]!.slot.type === "pumpkin") {
    const sets = filled[0]!.slot.count;
    return { type: "pumpkin_pie", count: sets, consumePerSlot: sets };
  }

  // 1) 原木 → 板材（ちょうど1マスだけ）。木の種類ごとに板材へ
  if (filled.length === 1) {
    const planks = LOG_TO_PLANKS[filled[0]!.slot.type];
    if (planks) {
      const c = filled[0]!.slot.count;
      return { type: planks, count: c * 4, consumePerSlot: c };
    }
  }

  // 2) 板材 → 棒（同じ列に縦2マスだけ：左でも右でもOK、各2個なら8本）
  if (filled.length === 2 && filled.every((f) => f.slot.type === "plank")) {
    const a = filled[0]!;
    const b = filled[1]!;
    const ra = Math.floor(a.idx / size), ca = a.idx % size;
    const rb = Math.floor(b.idx / size), cb = b.idx % size;
    if (ca === cb && Math.abs(ra - rb) === 1) {
      const sets = Math.min(a.slot.count, b.slot.count);
      return { type: "stick", count: sets * 4, consumePerSlot: sets };
    }
  }

  // 3) 板材 → 作業台（2×2の四角形：2×2なら4マス全部、3×3ならどの2×2でもOK）
  if (filled.length === 4 && filled.every((f) => f.slot.type === "plank")) {
    const rows = filled.map((f) => Math.floor(f.idx / size));
    const cols = filled.map((f) => f.idx % size);
    const minR = Math.min(...rows), maxR = Math.max(...rows);
    const minC = Math.min(...cols), maxC = Math.max(...cols);
    if (maxR - minR === 1 && maxC - minC === 1) {
      const sets = Math.min(...filled.map((f) => f.slot.count));
      return { type: "crafting_table", count: sets, consumePerSlot: sets };
    }
  }

  // 4) 火打ち石：鉄インゴット＋石炭鉱石（置き場所はどこでもOK・2×2でも3×3でも作れる）
  if (
    filled.length === 2 &&
    filled.some((f) => f.slot.type === "iron_ingot") &&
    filled.some((f) => f.slot.type === "coal_ore")
  ) {
    const sets = Math.min(...filled.map((f) => f.slot.count));
    return { type: "igniter", count: sets, consumePerSlot: sets };
  }

  // 4.5) 焚き火：棒＋石炭（または石炭鉱石）＋原木（置き場所はどこでもOK）
  if (
    filled.length === 3 &&
    filled.some((f) => f.slot.type === "stick") &&
    filled.some((f) => f.slot.type === "coal_ore" || f.slot.type === "coal") &&
    filled.some((f) => LOG_TO_PLANKS[f.slot.type] !== undefined)
  ) {
    const sets = Math.min(...filled.map((f) => f.slot.count));
    return { type: "campfire", count: sets, consumePerSlot: sets };
  }

  // 5) 3×3限定レシピ
  if (size === 3) {
    const typeAt = (i: number) => (grid[i] && grid[i]!.count > 0 ? grid[i]!.type : null);
    const setsOf = (indices: number[]) => Math.min(...indices.map((i) => grid[i]!.count));
    const matches = (items: Record<number, BlockType>, empty: number[] = []) =>
      filled.length === Object.keys(items).length &&
      Object.entries(items).every(([i, type]) => typeAt(Number(i)) === type) &&
      empty.every((i) => typeAt(i) === null);
    const TOOL_MATS: { mat: BlockType; prefix: string }[] = [
      { mat: "plank", prefix: "wood" }, { mat: "stone", prefix: "stone" },
      { mat: "iron_ingot", prefix: "iron" }, { mat: "gold_ingot", prefix: "gold" },
      { mat: "diamond", prefix: "diamond" },
    ];
    const ARMOR_MATS: { mat: BlockType; prefix: string }[] = [
      { mat: "iron_ingot", prefix: "iron" }, { mat: "gold_ingot", prefix: "gold" },
      { mat: "diamond", prefix: "diamond" },
    ];
    for (const { mat, prefix } of TOOL_MATS) {
      const T = (n: string) => `${prefix}_${n}` as BlockType;
      if (matches({ 0: mat, 1: mat, 2: mat, 4: "stick", 7: "stick" })) {
        const ix = [0, 1, 2, 4, 7], sets = setsOf(ix);
        return { type: T("pickaxe"), count: sets, consumePerSlot: sets };
      }
      const axeA = matches({ 0: mat, 1: mat, 3: mat, 4: "stick", 7: "stick" });
      const axeB = matches({ 1: mat, 2: mat, 5: mat, 3: "stick", 6: "stick" });
      if (axeA || axeB) {
        const ix = axeA ? [0, 1, 3, 4, 7] : [1, 2, 5, 3, 6], sets = setsOf(ix);
        return { type: T("axe"), count: sets, consumePerSlot: sets };
      }
      if (matches({ 1: mat, 4: "stick", 7: "stick" })) {
        const ix = [1, 4, 7], sets = setsOf(ix);
        return { type: T("shovel"), count: sets, consumePerSlot: sets };
      }
      if (matches({ 1: mat, 4: mat, 7: "stick" })) {
        const ix = [1, 4, 7], sets = setsOf(ix);
        return { type: T("sword"), count: sets, consumePerSlot: sets };
      }
      const hoeA = matches({ 0: mat, 1: mat, 4: "stick", 7: "stick" });
      const hoeB = matches({ 1: mat, 2: mat, 4: "stick", 7: "stick" });
      if (hoeA || hoeB) {
        const ix = hoeA ? [0, 1, 4, 7] : [1, 2, 4, 7], sets = setsOf(ix);
        return { type: T("hoe"), count: sets, consumePerSlot: sets };
      }
    }
    for (const { mat, prefix } of ARMOR_MATS) {
      const T = (n: string) => `${prefix}_${n}` as BlockType;
      if (matches({ 0: mat, 1: mat, 2: mat, 3: mat, 5: mat })) {
        const ix = [0, 1, 2, 3, 5], sets = setsOf(ix);
        return { type: T("helmet"), count: sets, consumePerSlot: sets };
      }
      if (matches({ 0: mat, 2: mat, 3: mat, 4: mat, 5: mat, 6: mat, 7: mat, 8: mat }, [1])) {
        const ix = [0, 2, 3, 4, 5, 6, 7, 8], sets = setsOf(ix);
        return { type: T("chestplate"), count: sets, consumePerSlot: sets };
      }
      if (matches({ 0: mat, 1: mat, 2: mat, 3: mat, 5: mat, 6: mat, 8: mat })) {
        const ix = [0, 1, 2, 3, 5, 6, 8], sets = setsOf(ix);
        return { type: T("leggings"), count: sets, consumePerSlot: sets };
      }
      if (matches({ 3: mat, 5: mat, 6: mat, 8: mat })) {
        const ix = [3, 5, 6, 8], sets = setsOf(ix);
        return { type: T("boots"), count: sets, consumePerSlot: sets };
      }
    }
    // かまど：周囲8マス=石、中央(4)=空
    if (
      filled.length === 8 &&
      typeAt(4) === null &&
      [0, 1, 2, 3, 5, 6, 7, 8].every((i) => typeAt(i) === "stone")
    ) {
      const sets = Math.min(...[0, 1, 2, 3, 5, 6, 7, 8].map((i) => grid[i]!.count));
      return { type: "furnace", count: sets, consumePerSlot: sets };
    }
    // チェスト：周囲8マス=板材、中央(4)=空（本家と同じレシピ）
    if (
      filled.length === 8 &&
      typeAt(4) === null &&
      [0, 1, 2, 3, 5, 6, 7, 8].every((i) => typeAt(i) === "plank")
    ) {
      const sets = Math.min(...[0, 1, 2, 3, 5, 6, 7, 8].map((i) => grid[i]!.count));
      return { type: "chest", count: sets, consumePerSlot: sets };
    }

      // パン：3×3の横1列（上・中・下段どれか）に小麦×3
    if (
      size === 3 && filled.length === 3 &&
      (matches({ 0: "wheat", 1: "wheat", 2: "wheat" }) ||
       matches({ 3: "wheat", 4: "wheat", 5: "wheat" }) ||
       matches({ 6: "wheat", 7: "wheat", 8: "wheat" }))
    ) {
      const sets = Math.min(...filled.map((f) => f.slot.count));
      return { type: "bread", count: sets, consumePerSlot: sets };
    }

  
  }

  const newer = newRecipe(grid, size);
  if (newer) return newer as CraftRecipeResult;
  const extra = extraRecipe(grid, size);
  if (extra) return extra;
  const basic = asBasic(grid);
  return basic ? getCraftResult(basic, size) : null;
}

export function setCraftMode(s: SurvivalState, mode: 2 | 3): void {
  if (s.craftMode === mode && s.craftGrid.length === mode * mode) return;
  returnCraftGridToInventory(s);
  s.craftMode = mode;
  s.craftGrid = Array.from({ length: mode * mode }, () => null);
  s.inventoryVersion += 1;
}

export function moveInvToCraft(s: SurvivalState, invIdx: number, craftIdx: number, amount = 1): boolean {
  const src = s.inventory[invIdx];
  if (!src || src.count <= 0 || craftIdx < 0 || craftIdx >= s.craftGrid.length) return false;
  const dst = s.craftGrid[craftIdx];
  if (dst && (dst.type !== src.type || dst.count >= 64)) return false;
  const move = Math.min(amount, src.count, dst ? 64 - dst.count : 64);
  if (move <= 0) return false;
  if (dst) dst.count += move;
  else s.craftGrid[craftIdx] = { type: src.type, count: move };
  src.count -= move;
  if (src.count <= 0) s.inventory[invIdx] = null;
  s.inventoryVersion += 1;
  return true;
}

export function moveCraftToInv(s: SurvivalState, craftIdx: number): boolean {
  const src = s.craftGrid[craftIdx];
  if (!src || src.count <= 0 || !canFitInInventory(s, src.type, src.count)) return false;
  addToInventory(s, src.type, src.count);
  s.craftGrid[craftIdx] = null;
  s.inventoryVersion += 1;
  return true;
}

export function swapCraftSlots(s: SurvivalState, fromIdx: number, toIdx: number): boolean {
  const len = s.craftGrid.length;
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= len || toIdx >= len) return false;
  const a = s.craftGrid[fromIdx] ?? null;
  const b = s.craftGrid[toIdx] ?? null;
  if (!a) return false;
  if (b && b.type === a.type && b.count < 64) {
    const move = Math.min(a.count, 64 - b.count);
    b.count += move;
    a.count -= move;
    if (a.count <= 0) s.craftGrid[fromIdx] = null;
  } else {
    s.craftGrid[toIdx] = a;
    s.craftGrid[fromIdx] = b;
  }
  s.inventoryVersion += 1;
  return true;
}

export function takeCraftResult(s: SurvivalState): boolean {
  const res = getCraftResult(s.craftGrid, s.craftMode);
  if (!res || !canFitInInventory(s, res.type, res.count)) return false;
  for (let i = 0; i < s.craftGrid.length; i++) {
    const slot = s.craftGrid[i];
    if (!slot) continue;
    slot.count -= res.consumePerSlot;
    if (slot.count <= 0) s.craftGrid[i] = null;
  }
  addToInventory(s, res.type, res.count);
  s.inventoryVersion += 1;
  return true;
}

export function returnCraftGridToInventory(s: SurvivalState): void {
  let changed = false;
  for (let i = 0; i < s.craftGrid.length; i++) {
    const slot = s.craftGrid[i];
    if (!slot) continue;
    if (canFitInInventory(s, slot.type, slot.count)) {
      addToInventory(s, slot.type, slot.count);
      s.craftGrid[i] = null;
      changed = true;
    }
  }
  if (changed) s.inventoryVersion += 1;
}

export function isCraftingTableAtScreen(s: SurvivalState, sx: number, sy: number): boolean {
  const { wx, wy } = screenToWorld(s, sx, sy);
  const tx = Math.floor(wx / TILE_SIZE), ty = Math.floor(wy / TILE_SIZE);
  const pcx = s.x + s.w * 0.5, pcy = s.y + s.h * 0.5;
  const tcx = tx * TILE_SIZE + TILE_SIZE * 0.5, tcy = ty * TILE_SIZE + TILE_SIZE * 0.5;
  if (Math.hypot(tcx - pcx, tcy - pcy) > REACH_TILES * TILE_SIZE) return false;
  return s.world.getBlockAtTile(tx, ty) === "crafting_table";
}

const NON_PLACEABLE: ReadonlySet<BlockType> = new Set<BlockType>([
  ...FOOD_ITEM_IDS,
  "iron_nugget",
  "stick", "stone_pickaxe", "raw_iron", "iron_ingot", "raw_gold", "gold_ingot", "diamond",
  "wood_pickaxe", "wood_axe", "wood_shovel", "wood_sword", "wood_hoe",
  "stone_axe", "stone_shovel", "stone_sword", "stone_hoe",
  "gold_pickaxe", "gold_axe", "gold_shovel", "gold_sword", "gold_hoe",
  "diamond_axe", "diamond_shovel", "diamond_sword", "diamond_hoe",
  "gold_helmet", "gold_chestplate", "gold_leggings", "gold_boots",
  "diamond_helmet", "diamond_chestplate", "diamond_leggings", "diamond_boots",
  "iron_pickaxe",
  "iron_axe",
  "iron_shovel",
  "iron_sword",
  "iron_hoe",
  "iron_helmet",
  "iron_chestplate",
  "iron_leggings",
  "iron_boots",
  "diamond_pickaxe",
  "igniter",
  "bread", "apple", "emerald",
  "string",
  "coal", "raw_copper", "copper_ingot", "lapis_lazuli", "redstone", "quartz", "amethyst_shard",
]);

const EQUIP_SLOT: Partial<Record<BlockType, "head" | "chest" | "legs" | "feet">> = {
  iron_helmet: "head",
  iron_chestplate: "chest",
  iron_leggings: "legs",
  iron_boots: "feet",
  gold_helmet: "head", gold_chestplate: "chest", gold_leggings: "legs", gold_boots: "feet",
  diamond_helmet: "head", diamond_chestplate: "chest", diamond_leggings: "legs", diamond_boots: "feet",
};

const ARMOR_POINTS: Partial<Record<BlockType, number>> = {
  iron_helmet: 2, iron_chestplate: 6, iron_leggings: 5, iron_boots: 2,
  gold_helmet: 2, gold_chestplate: 5, gold_leggings: 3, gold_boots: 1,
  diamond_helmet: 3, diamond_chestplate: 8, diamond_leggings: 6, diamond_boots: 3,
};

// 鉱石を割ったときのドロップと必要な道具（本家の採取レベルに合わせる）
const ORE_DROPS: Partial<Record<BlockType, { drop: BlockType; tool: "pickaxe" | "iron_pickaxe" }>> = {
  iron_ore: { drop: "raw_iron", tool: "pickaxe" },
  deepslate_iron_ore: { drop: "raw_iron", tool: "pickaxe" },
  copper_ore: { drop: "raw_copper", tool: "pickaxe" },
  deepslate_copper_ore: { drop: "raw_copper", tool: "pickaxe" },
  lapis_ore: { drop: "lapis_lazuli", tool: "pickaxe" },
  deepslate_lapis_ore: { drop: "lapis_lazuli", tool: "pickaxe" },
  deepslate_coal_ore: { drop: "coal_ore", tool: "pickaxe" },
  nether_quartz_ore: { drop: "quartz", tool: "pickaxe" },
  gold_ore: { drop: "raw_gold", tool: "iron_pickaxe" },
  deepslate_gold_ore: { drop: "raw_gold", tool: "iron_pickaxe" },
  diamond_ore: { drop: "diamond", tool: "iron_pickaxe" },
  deepslate_diamond_ore: { drop: "diamond", tool: "iron_pickaxe" },
  emerald_ore: { drop: "emerald", tool: "iron_pickaxe" },
  deepslate_emerald_ore: { drop: "emerald", tool: "iron_pickaxe" },
  redstone_ore: { drop: "redstone", tool: "iron_pickaxe" },
  deepslate_redstone_ore: { drop: "redstone", tool: "iron_pickaxe" },
};

export function isArmorItem(type: BlockType): boolean {
  return type in EQUIP_SLOT;
}

export function equipFromInventory(s: SurvivalState, invIdx: number): boolean {
  const slot = s.inventory[invIdx];
  if (!slot || slot.count <= 0) return false;
  const part = EQUIP_SLOT[slot.type];
  if (!part) return false;
  const current = s.equipment[part];
  if (current && slot.count === 1 && !canFitInInventory(s, current, 1)) return false;
  s.equipment[part] = slot.type;
  slot.count -= 1;
  if (slot.count <= 0) {
    s.inventory[invIdx] = current ? { type: current, count: 1 } : null;
  } else if (current) {
    if (!addToInventory(s, current, 1)) {
      s.equipment[part] = current;
      slot.count += 1;
      return false;
    }
  }
  s.inventoryVersion += 1;
  return true;
}

export function unequip(s: SurvivalState, part: "head" | "chest" | "legs" | "feet"): boolean {
  const type = s.equipment[part];
  if (!type || !canFitInInventory(s, type, 1)) return false;
  addToInventory(s, type, 1);
  s.equipment[part] = null;
  s.inventoryVersion += 1;
  return true;
}

export function getArmorPoints(s: SurvivalState): number {
  let total = 0;
  for (const part of ["head", "chest", "legs", "feet"] as const) {
    const type = s.equipment[part];
    if (type) total += ARMOR_POINTS[type] ?? 0;
  }
  return total;
}

const FUEL_POWER: Partial<Record<BlockType, number>> = {
  coal_ore: 8,
  coal: 8,
  wood: 2,
  plank: 1,
  stick: 1,
  hay_block: 3,
};

export const SMELT_RESULT: Partial<Record<BlockType, BlockType>> = {
  ...FOOD_SMELT,
  stone_bricks: "cracked_stone_bricks", sandstone: "smooth_sandstone", basalt: "smooth_basalt",
  raw_iron: "iron_ingot",
  raw_gold: "gold_ingot",
  raw_copper: "copper_ingot",
  sand: "glass",
  red_sand: "glass",
  cobblestone: "stone",
  clay: "terracotta",
  mud: "clay",
};

export const CHEST_SIZE = 27;

// 砂漠のピラミッドの宝物（本家の砂漠の寺院のチェストを意識した中身）
const PYRAMID_LOOT_TABLE: readonly { type: BlockType; min: number; max: number; weight: number }[] = [
  { type: "diamond", min: 1, max: 2, weight: 2 },
  { type: "gold_ingot", min: 2, max: 5, weight: 4 },
  { type: "iron_ingot", min: 2, max: 5, weight: 5 },
  { type: "raw_gold", min: 1, max: 3, weight: 4 },
  { type: "raw_iron", min: 1, max: 3, weight: 4 },
  { type: "coal_ore", min: 2, max: 6, weight: 5 },
  { type: "stick", min: 2, max: 6, weight: 3 },
  { type: "plank", min: 4, max: 10, weight: 4 },
  { type: "iron_pickaxe", min: 1, max: 1, weight: 1 },
  { type: "iron_chestplate", min: 1, max: 1, weight: 1 },
];

function fillPyramidLoot(slots: (InventorySlot | null)[], tx: number, ty: number, seed: number): void {
  const rng = makeRng((seed + tx * 374761393 + ty * 668265263) >>> 0);
  const totalWeight = PYRAMID_LOOT_TABLE.reduce((sum, entry) => sum + entry.weight, 0);
  const rolls = 3 + Math.floor(rng() * 2);
  let slotIdx = 0;
  for (let i = 0; i < rolls; i++) {
    let roll = rng() * totalWeight;
    let picked = PYRAMID_LOOT_TABLE[0]!;
    for (const entry of PYRAMID_LOOT_TABLE) {
      roll -= entry.weight;
      if (roll <= 0) { picked = entry; break; }
    }
    if (slots.some((slot) => slot?.type === picked.type)) continue;
    const count = picked.min + Math.floor(rng() * (picked.max - picked.min + 1));
    slots[slotIdx++] = { type: picked.type, count };
  }
  if (slotIdx === 0) slots[0] = { type: "gold_ingot", count: 3 };
  // 金のリンゴ（重み 20/232 で2〜4回抽選）
  for (let i = 2 + Math.floor(rng() * 3); i > 0; i--) {
    if (rng() >= 20 / 232) continue;
    const found = slots.find((sl) => sl?.type === "golden_apple");
    if (found) found.count++;
    else slots[slots.findIndex((sl) => !sl)] = { type: "golden_apple", count: 1 };
  }
}

function createPyramidChestLoot(s: SurvivalState, tx: number, ty: number): (InventorySlot | null)[] | null {
  if (s.dimension !== "overworld" || !Number.isInteger(tx) || !Number.isInteger(ty)) return null;
  const info = getDesertPyramidInfo(Math.floor(tx / CHUNK_WIDTH), s.seed, s.overworldWorld.getProtectedChunks());
  if (!info?.chests.some((chest) => chest.tx === tx && chest.ty === ty)) return null;
  const slots: (InventorySlot | null)[] = Array.from({ length: CHEST_SIZE }, () => null);
  fillPyramidLoot(slots, tx, ty, s.seed);
  return slots;
}

// 廃坑のチェスト（本家のチェスト付きトロッコ）の抽選。無いアイテムは null のハズレ枠にして重みを保つ
const MINESHAFT_LOOT_TABLE: readonly { type: BlockType | null; min: number; max: number; weight: number }[] = [
  { type: "apple", min: 1, max: 1, weight: 20 }, // 金のリンゴの枠
  { type: "rail", min: 4, max: 8, weight: 20 },
  { type: "torch", min: 1, max: 16, weight: 15 },
  { type: "bread", min: 1, max: 3, weight: 15 },
  { type: "iron_ingot", min: 1, max: 5, weight: 10 },
  { type: "coal_ore", min: 3, max: 8, weight: 10 },
  { type: "gold_ingot", min: 1, max: 3, weight: 5 },
  { type: "diamond", min: 1, max: 2, weight: 3 },
  { type: null, min: 1, max: 1, weight: 10 }, // エンチャント本
  { type: null, min: 1, max: 1, weight: 10 }, // 名札
  { type: null, min: 4, max: 9, weight: 5 }, // レッドストーン
  { type: null, min: 4, max: 9, weight: 5 }, // ラピスラズリ
  { type: null, min: 4, max: 9, weight: 10 }, // グロウストーンダスト
  { type: null, min: 2, max: 4, weight: 10 }, // ビートルートの種
  { type: null, min: 2, max: 4, weight: 10 }, // スイカの種
  { type: null, min: 2, max: 4, weight: 10 }, // カボチャの種
];

function fillMineshaftLoot(slots: (InventorySlot | null)[], tx: number, ty: number, seed: number): void {
  const rng = makeRng((seed + tx * 374761393 + ty * 40503) >>> 0);
  const totalWeight = MINESHAFT_LOOT_TABLE.reduce((sum, entry) => sum + entry.weight, 0);
  const rolls = 4 + Math.floor(rng() * 5);
  let slotIdx = 0;
  for (let i = 0; i < rolls && slotIdx < slots.length; i++) {
    let roll = rng() * totalWeight;
    let picked = MINESHAFT_LOOT_TABLE[0]!;
    for (const entry of MINESHAFT_LOOT_TABLE) {
      roll -= entry.weight;
      if (roll <= 0) { picked = entry; break; }
    }
    if (!picked.type) continue;
    const count = picked.min + Math.floor(rng() * (picked.max - picked.min + 1));
    const existing = slots.find((slot) => slot?.type === picked.type);
    if (existing) existing.count = Math.min(64, existing.count + count);
    else slots[slotIdx++] = { type: picked.type, count };
  }
  if (slotIdx === 0) slots[0] = { type: "rail", count: 6 };
}

function createMineshaftChestLoot(s: SurvivalState, tx: number, ty: number): (InventorySlot | null)[] | null {
  if (s.dimension !== "overworld" || !isMineshaftChestAt(tx, ty, s.seed)) return null;
  const slots: (InventorySlot | null)[] = Array.from({ length: CHEST_SIZE }, () => null);
  fillMineshaftLoot(slots, tx, ty, s.seed);
  return slots;
}

// キャンプ場のチェスト（旅人の食料と焚き火の道具）
const CAMPSITE_LOOT_TABLE: readonly { type: BlockType | null; min: number; max: number; weight: number }[] = [
  { type: "bread", min: 1, max: 4, weight: 16 },
  { type: "apple", min: 1, max: 3, weight: 12 },
  { type: "potato", min: 1, max: 4, weight: 10 },
  { type: "stick", min: 2, max: 6, weight: 12 },
  { type: "plank", min: 2, max: 8, weight: 10 },
  { type: "coal", min: 1, max: 4, weight: 8 },
  { type: "torch", min: 1, max: 6, weight: 8 },
  { type: "raw_copper", min: 1, max: 3, weight: 6 },
  { type: "string", min: 1, max: 4, weight: 6 },
  { type: "iron_ingot", min: 1, max: 2, weight: 4 },
  { type: "emerald", min: 1, max: 1, weight: 2 },
  { type: null, min: 1, max: 1, weight: 6 },
];

function fillCampsiteLoot(slots: (InventorySlot | null)[], tx: number, ty: number, seed: number): void {
  const rng = makeRng((seed + tx * 2246822519 + ty * 3266489917) >>> 0);
  const totalWeight = CAMPSITE_LOOT_TABLE.reduce((sum, entry) => sum + entry.weight, 0);
  const rolls = 3 + Math.floor(rng() * 4);
  let slotIdx = 0;
  for (let i = 0; i < rolls && slotIdx < slots.length; i++) {
    let roll = rng() * totalWeight;
    let picked = CAMPSITE_LOOT_TABLE[0]!;
    for (const entry of CAMPSITE_LOOT_TABLE) {
      roll -= entry.weight;
      if (roll <= 0) { picked = entry; break; }
    }
    if (!picked.type) continue;
    const count = picked.min + Math.floor(rng() * (picked.max - picked.min + 1));
    const existing = slots.find((slot) => slot?.type === picked.type);
    if (existing) existing.count = Math.min(64, existing.count + count);
    else slots[slotIdx++] = { type: picked.type, count };
  }
  if (slotIdx === 0) slots[0] = { type: "bread", count: 2 };
}

const NETHER_FORTRESS_LOOT_TABLE: readonly { type: BlockType; min: number; max: number; weight: number }[] = [
  { type: "diamond", min: 1, max: 3, weight: 10 }, { type: "gold_ingot", min: 2, max: 6, weight: 18 },
  { type: "iron_ingot", min: 2, max: 6, weight: 16 }, { type: "ancient_debris", min: 1, max: 2, weight: 6 },
  { type: "obsidian", min: 2, max: 5, weight: 14 }, { type: "glowstone", min: 2, max: 6, weight: 12 },
  { type: "quartz", min: 3, max: 8, weight: 14 }, { type: "iron_chestplate", min: 1, max: 1, weight: 5 },
  { type: "iron_helmet", min: 1, max: 1, weight: 5 }, { type: "bread", min: 2, max: 4, weight: 10 },
];
function fillNetherFortressLoot(slots: (InventorySlot | null)[], tx: number, ty: number, seed: number): void {
  const rng = makeRng((seed + tx * 2654435761 + ty * 1597334677) >>> 0);
  const totalWeight = NETHER_FORTRESS_LOOT_TABLE.reduce((sum, entry) => sum + entry.weight, 0);
  const rolls = 4 + Math.floor(rng() * 4); let slotIdx = 0;
  for (let i = 0; i < rolls && slotIdx < slots.length; i++) {
    let roll = rng() * totalWeight, picked = NETHER_FORTRESS_LOOT_TABLE[0]!;
    for (const entry of NETHER_FORTRESS_LOOT_TABLE) { roll -= entry.weight; if (roll <= 0) { picked = entry; break; } }
    const count = picked.min + Math.floor(rng() * (picked.max - picked.min + 1));
    const existing = slots.find((slot) => slot?.type === picked.type);
    if (existing && picked.type !== "iron_chestplate" && picked.type !== "iron_helmet") existing.count = Math.min(64, existing.count + count);
    else if (slotIdx < slots.length) slots[slotIdx++] = { type: picked.type, count };
  }
}
function createNetherFortressChestLoot(s: SurvivalState, tx: number, ty: number): (InventorySlot | null)[] | null {
  if (s.dimension !== "nether" || !isNetherFortressChestAt(tx, ty, s.seed)) return null;
  const slots: (InventorySlot | null)[] = Array.from({ length: CHEST_SIZE }, () => null);
  fillNetherFortressLoot(slots, tx, ty, s.seed); return slots;
}

function createCampsiteChestLoot(s: SurvivalState, tx: number, ty: number): (InventorySlot | null)[] | null {
  if (s.dimension !== "overworld" || !isCampsiteChestAt(tx, ty, s.seed)) return null;
  const slots: (InventorySlot | null)[] = Array.from({ length: CHEST_SIZE }, () => null);
  fillCampsiteLoot(slots, tx, ty, s.seed);
  return slots;
}

const MANSION_LOOT_TABLE: readonly { type: BlockType; min: number; max: number; weight: number }[] = [
  { type: "diamond", min: 1, max: 3, weight: 10 },
  { type: "emerald", min: 2, max: 5, weight: 18 },
  { type: "gold_ingot", min: 2, max: 6, weight: 16 },
  { type: "iron_ingot", min: 2, max: 6, weight: 16 },
  { type: "bookshelf", min: 1, max: 4, weight: 12 },
  { type: "lantern", min: 1, max: 3, weight: 12 },
  { type: "iron_chestplate", min: 1, max: 1, weight: 6 },
  { type: "bread", min: 2, max: 5, weight: 12 },
  { type: "apple", min: 2, max: 4, weight: 10 },
];

function fillMansionLoot(slots: (InventorySlot | null)[], tx: number, ty: number, seed: number): void {
  const rng = makeRng((seed + tx * 1597334677 + ty * 3812015801) >>> 0);
  const totalWeight = MANSION_LOOT_TABLE.reduce((sum, entry) => sum + entry.weight, 0);
  const rolls = 4 + Math.floor(rng() * 4);
  let slotIdx = 0;
  for (let i = 0; i < rolls && slotIdx < slots.length; i++) {
    let roll = rng() * totalWeight;
    let picked = MANSION_LOOT_TABLE[0]!;
    for (const entry of MANSION_LOOT_TABLE) {
      roll -= entry.weight;
      if (roll <= 0) { picked = entry; break; }
    }
    const count = picked.min + Math.floor(rng() * (picked.max - picked.min + 1));
    const existing = slots.find((slot) => slot?.type === picked.type);
    if (existing && picked.type !== "iron_chestplate") {
      existing.count = Math.min(64, existing.count + count);
    } else if (slotIdx < slots.length) {
      slots[slotIdx++] = { type: picked.type, count };
    }
  }
}

function createMansionChestLoot(s: SurvivalState, tx: number, ty: number): (InventorySlot | null)[] | null {
  if (s.dimension !== "overworld") return null;
  const protectedChunks = s.overworldWorld.getProtectedChunks();
  const hit = isWoodlandMansionChestAt(
    tx,
    ty,
    s.seed,
    (c) => getBiomeForChunk(c, s.seed, protectedChunks.has(c)),
    (c) => protectedChunks.has(c) || isVillageChunk(c, s.seed),
  );
  if (!hit) return null;
  const slots: (InventorySlot | null)[] = Array.from({ length: CHEST_SIZE }, () => null);
  fillMansionLoot(slots, tx, ty, s.seed);
  return slots;
}

const JUNGLE_TEMPLE_LOOT_TABLE: readonly { type: BlockType; min: number; max: number; weight: number }[] = [
  { type: "diamond", min: 1, max: 3, weight: 8 },
  { type: "emerald", min: 2, max: 5, weight: 16 },
  { type: "gold_ingot", min: 2, max: 7, weight: 18 },
  { type: "iron_ingot", min: 2, max: 6, weight: 16 },
  { type: "redstone", min: 2, max: 6, weight: 12 },
  { type: "bamboo", min: 2, max: 6, weight: 14 },
  { type: "bone_block", min: 1, max: 3, weight: 10 },
  { type: "bread", min: 2, max: 5, weight: 12 },
  { type: "apple", min: 1, max: 3, weight: 10 },
];

function fillJungleTempleLoot(slots: (InventorySlot | null)[], tx: number, ty: number, seed: number): void {
  const rng = makeRng((seed + tx * 2246822519 + ty * 3266489917) >>> 0);
  const totalWeight = JUNGLE_TEMPLE_LOOT_TABLE.reduce((sum, entry) => sum + entry.weight, 0);
  const rolls = 4 + Math.floor(rng() * 3);
  let slotIdx = 0;
  for (let i = 0; i < rolls && slotIdx < slots.length; i++) {
    let roll = rng() * totalWeight;
    let picked = JUNGLE_TEMPLE_LOOT_TABLE[0]!;
    for (const entry of JUNGLE_TEMPLE_LOOT_TABLE) {
      roll -= entry.weight;
      if (roll <= 0) { picked = entry; break; }
    }
    const count = picked.min + Math.floor(rng() * (picked.max - picked.min + 1));
    const existing = slots.find((slot) => slot?.type === picked.type);
    if (existing) existing.count = Math.min(64, existing.count + count);
    else if (slotIdx < slots.length) slots[slotIdx++] = { type: picked.type, count };
  }
}

function createJungleTempleChestLoot(s: SurvivalState, tx: number, ty: number): (InventorySlot | null)[] | null {
  if (s.dimension !== "overworld") return null;
  const protectedChunks = s.overworldWorld.getProtectedChunks();
  const hit = isJungleTempleChestAt(
    tx, ty, s.seed,
    (c) => getBiomeForChunk(c, s.seed, protectedChunks.has(c)),
    (c) => protectedChunks.has(c) || isVillageChunk(c, s.seed),
  );
  if (!hit) return null;
  const slots: (InventorySlot | null)[] = Array.from({ length: CHEST_SIZE }, () => null);
  fillJungleTempleLoot(slots, tx, ty, s.seed);
  return slots;
}


export function getChestSlots(s: SurvivalState, key: string): (InventorySlot | null)[] {
  let slots = s.chestContents.get(key);
  if (!slots) {
    const [tx, ty] = key.split(/[,:_]/).map(Number);
    const loot = s.dimension === "overworld"
      ? getVillageLoot(tx!, ty!, s.seed, CHEST_SIZE) ?? createPyramidChestLoot(s, tx!, ty!) ?? createMineshaftChestLoot(s, tx!, ty!) ?? createCampsiteChestLoot(s, tx!, ty!) ?? createMansionChestLoot(s, tx!, ty!) ?? createJungleTempleChestLoot(s, tx!, ty!)
      : createNetherFortressChestLoot(s, tx!, ty!);
    slots = loot ?? Array.from({ length: CHEST_SIZE }, () => null);
    if (loot) addBonus(slots, key, s.seed);
    s.chestContents.set(key, slots);
  }
  return slots;
}
export function chestKeyAtScreen(s: SurvivalState, sx: number, sy: number): string | null {
  const { wx, wy } = screenToWorld(s, sx, sy);
  const tx = Math.floor(wx / TILE_SIZE), ty = Math.floor(wy / TILE_SIZE);
  const pcx = s.x + s.w * 0.5, pcy = s.y + s.h * 0.5;
  const tcx = tx * TILE_SIZE + TILE_SIZE * 0.5, tcy = ty * TILE_SIZE + TILE_SIZE * 0.5;
  if (Math.hypot(tcx - pcx, tcy - pcy) > REACH_TILES * TILE_SIZE) return null;
  return s.world.getBlockAtTile(tx, ty) === "chest" ? tileKey(tx, ty) : null;
}
export function isChestAtScreen(s: SurvivalState, sx: number, sy: number): boolean { return chestKeyAtScreen(s, sx, sy) !== null; }
export function putInvToChest(s: SurvivalState, invIdx: number, key: string): boolean {
  const src = s.inventory[invIdx];
  if (!src || src.count <= 0 || src.chestId) return false;
  const slots = getChestSlots(s, key);
  let dst = slots.find((sl) => sl && sl.type === src.type && !sl.chestId && sl.count < 64);
  if (!dst) { const empty = slots.findIndex((sl) => !sl); if (empty < 0) return false; slots[empty] = { type: src.type, count: 0 }; dst = slots[empty]!; }
  dst.count++; src.count--; if (src.count <= 0) s.inventory[invIdx] = null;
  s.inventoryVersion++; return true;
}
export function takeChestSlot(s: SurvivalState, key: string, slotIdx: number): boolean {
  const slots = getChestSlots(s, key), src = slots[slotIdx];
  if (!src || src.count <= 0 || !canFitInInventory(s, src.type, src.count)) return false;
  addToInventory(s, src.type, src.count); slots[slotIdx] = null; s.inventoryVersion++; return true;
}
function mineChest(s: SurvivalState, tx: number, ty: number): boolean {
  const key = tileKey(tx, ty), contents = getChestSlots(s, key);
  const hasItems = !!contents && contents.some((c) => c && c.count > 0);
  if (hasItems && !s.inventory.some((sl) => !sl)) return false;
  if (!s.world.setBlockAtTile(tx, ty, "air")) return false;
  s.placedSolidTiles.delete(key); s.editedTiles.set(key, "air"); spawnBlockParticles(s, tx, ty, "chest"); s.chestContents.delete(key);
  if (hasItems) {
    const chestId = `c${s.nextChestId++}`; s.chestItemContents.set(chestId, contents!);
    const empty = s.inventory.findIndex((sl) => !sl); s.inventory[empty] = { type: "chest", count: 1, chestId }; s.inventoryVersion++; return true;
  }
  s.drops.push({ id: s.nextDropId++, type: "chest", x: tx * TILE_SIZE + TILE_SIZE * 0.5, y: ty * TILE_SIZE + TILE_SIZE * 0.5, vx: (Math.random() - 0.5) * 90, vy: -170, age: 0 }); return true;
}
export function isFurnaceAtScreen(s: SurvivalState, sx: number, sy: number): boolean {
  const { wx, wy } = screenToWorld(s, sx, sy);
  const tx = Math.floor(wx / TILE_SIZE), ty = Math.floor(wy / TILE_SIZE);
  const pcx = s.x + s.w * 0.5, pcy = s.y + s.h * 0.5;
  const tcx = tx * TILE_SIZE + TILE_SIZE * 0.5, tcy = ty * TILE_SIZE + TILE_SIZE * 0.5;
  if (Math.hypot(tcx - pcx, tcy - pcy) > REACH_TILES * TILE_SIZE) return false;
  return s.world.getBlockAtTile(tx, ty) === "furnace";
}

export function putInvToFurnace(s: SurvivalState, invIdx: number, target: "input" | "fuel"): boolean {
  const src = s.inventory[invIdx];
  if (!src || src.count <= 0) return false;
  if (target === "input" && !SMELT_RESULT[src.type]) return false;
  if (target === "fuel" && !FUEL_POWER[src.type]) return false;
  const key = target === "input" ? "furnaceInput" : "furnaceFuel";
  const dst = s[key];
  if (dst && (dst.type !== src.type || dst.count >= 64)) return false;
  if (dst) dst.count += 1;
  else s[key] = { type: src.type, count: 1 };
  src.count -= 1;
  if (src.count <= 0) s.inventory[invIdx] = null;
  s.inventoryVersion += 1;
  return true;
}

export function takeFurnaceSlot(s: SurvivalState, target: "input" | "fuel" | "output"): boolean {
  const key = target === "input" ? "furnaceInput" : target === "fuel" ? "furnaceFuel" : "furnaceOutput";
  const src = s[key];
  if (!src || src.count <= 0 || !canFitInInventory(s, src.type, src.count)) return false;
  addToInventory(s, src.type, src.count);
  s[key] = null;
  s.inventoryVersion += 1;
  return true;
}

export function smeltFurnace(s: SurvivalState): boolean {
  const result = s.furnaceInput ? SMELT_RESULT[s.furnaceInput.type] : undefined;
  if (!s.furnaceInput || !result || s.furnaceInput.count <= 0) return false;
  if (s.furnaceOutput && (s.furnaceOutput.type !== result || s.furnaceOutput.count >= 64)) return false;
  if (s.furnaceFuelLeft <= 0) {
    if (!s.furnaceFuel || s.furnaceFuel.count <= 0) return false;
    const power = FUEL_POWER[s.furnaceFuel.type];
    if (!power) return false;
    s.furnaceFuel.count -= 1;
    if (s.furnaceFuel.count <= 0) s.furnaceFuel = null;
    s.furnaceFuelLeft = power;
  }
  s.furnaceFuelLeft -= 1;
  s.furnaceInput.count -= 1;
  if (s.furnaceInput.count <= 0) s.furnaceInput = null;
  if (s.furnaceOutput) s.furnaceOutput.count += 1;
  else s.furnaceOutput = { type: result, count: 1 };
  s.inventoryVersion += 1;
  return true;
}

export function returnFurnaceToInventory(s: SurvivalState): void {
  takeFurnaceSlot(s, "input");
  takeFurnaceSlot(s, "fuel");
  takeFurnaceSlot(s, "output");
}

export function screenToWorld(s: SurvivalState, sx: number, sy: number) {
  return { wx: sx / SURVIVAL_ZOOM + s.camX, wy: sy / SURVIVAL_ZOOM + s.camY };
}
function spawnBlockParticles(s: SurvivalState, tx: number, ty: number, type: BlockType): void {
  const style = BLOCK_STYLES[type];
  const cx = tx * TILE_SIZE + TILE_SIZE * 0.5;
  const cy = ty * TILE_SIZE + TILE_SIZE * 0.5;
  for (let i = 0; i < 8; i++) {
    s.particles.push({
      x: cx + (Math.random() - 0.5) * 18,
      y: cy + (Math.random() - 0.5) * 18,
      vx: (Math.random() - 0.5) * 190,
      vy: -80 - Math.random() * 140,
      color: i % 2 === 0 && style.top ? style.top : style.fill,
      life: 0.35 + Math.random() * 0.15,
    });
  }
}
export function interactSurvivalAtScreen(s: SurvivalState, sx: number, sy: number, mode: "mine" | "place"): boolean {
  const { wx, wy } = screenToWorld(s, sx, sy);
  const tx = Math.floor(wx / TILE_SIZE), ty = Math.floor(wy / TILE_SIZE);
  const pcx = s.x + s.w * 0.5, pcy = s.y + s.h * 0.5;
  const tcx = tx * TILE_SIZE + TILE_SIZE * 0.5, tcy = ty * TILE_SIZE + TILE_SIZE * 0.5;
  if (Math.hypot(tcx - pcx, tcy - pcy) > REACH_TILES * TILE_SIZE) return false;
  const target = s.world.getBlockAtTile(tx, ty);
  const held = s.inventory[s.selectedSlot]?.type;
  const hasPickaxe = held === "wood_pickaxe" || held === "stone_pickaxe" || held === "iron_pickaxe" || held === "gold_pickaxe" || held === "diamond_pickaxe";
  if (mode === "mine") {
    if (target === "chest") return mineChest(s, tx, ty);
    // 黒曜石はダイヤのツルハシでしか壊せない（他の道具ではまるで歯が立たない）
    if (target === "obsidian" && held !== "diamond_pickaxe") return false;
    if (target === "air" || !BLOCK_STYLES[target].breakable || !s.world.setBlockAtTile(tx, ty, "air")) return false;
    s.placedSolidTiles.delete(tileKey(tx, ty));
    s.editedTiles.set(tileKey(tx, ty), "air");
    spawnBlockParticles(s, tx, ty, target);
    const dropItem = (type: BlockType) =>
      s.drops.push({ id: s.nextDropId++, type, x: tcx, y: tcy, vx: (Math.random() - 0.5) * 90, vy: -170, age: 0 });
    if (target === "melon") {
      for (let i = 3 + Math.floor(Math.random() * 5); i > 0; i--) dropItem("melon_slice");
      return true;
    }

    const oreDrop = ORE_DROPS[target];
    if (oreDrop) {
      const canMine =
        oreDrop.tool === "pickaxe"
          ? hasPickaxe
          : held === "iron_pickaxe" || held === "diamond_pickaxe";
      if (canMine) dropItem(oreDrop.drop);
      return true;
    }
    // クモの巣は本家と同じく、剣で壊したときだけ糸が手に入る
    if (target === "cobweb") {
      if (held === "iron_sword") dropItem("string");
      return true;
    }
    dropItem(target);
    return true;
  }
  const slot = s.inventory[s.selectedSlot];
  if (!slot || slot.count <= 0) return false;
  if (slot.type === "igniter") return tryIgnitePortal(s, tx, ty);
  if (NON_PLACEABLE.has(slot.type) || target !== "air") return false;
  const bx = tx * TILE_SIZE, by = ty * TILE_SIZE;
  if (bx < s.x + s.w && bx + TILE_SIZE > s.x && by < s.y + s.h && by + TILE_SIZE > s.y) return false;
  if (!s.world.setBlockAtTile(tx, ty, slot.type)) return false;
  s.placedSolidTiles.add(tileKey(tx, ty));
  s.editedTiles.set(tileKey(tx, ty), slot.type);
  if (slot.type === "chest") {
    const stored = slot.chestId ? s.chestItemContents.get(slot.chestId) : undefined;
    s.chestContents.set(tileKey(tx, ty), stored ?? Array.from({ length: CHEST_SIZE }, () => null));
    if (slot.chestId) s.chestItemContents.delete(slot.chestId);
  }
  slot.count -= 1; if (slot.count <= 0) s.inventory[s.selectedSlot] = null;
  s.inventoryVersion += 1;
  spawnBlockParticles(s, tx, ty, slot.type);
  return true;
}

const PORTAL_MIN_W = 2;
const PORTAL_MIN_H = 3;
const PORTAL_MAX_W = 21;
const PORTAL_MAX_H = 21;
const NETHER_ARRIVAL = { x: 2 * TILE_SIZE + 8, y: NETHER_FLOOR_Y * TILE_SIZE - 36 };

function floodPortalInterior(s: SurvivalState, sx: number, sy: number): { minX: number; maxX: number; minY: number; maxY: number } | null {
  const start = s.world.getBlockAtTile(sx, sy);
  if (start !== "air" && start !== "portal") return null;
  const seen = new Set<string>();
  const stack: [number, number][] = [[sx, sy]];
  let minX = sx, maxX = sx, minY = sy, maxY = sy;
  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    const k = tileKey(x, y);
    if (seen.has(k)) continue;
    const block = s.world.getBlockAtTile(x, y);
    if (block !== "air" && block !== "portal") continue;
    seen.add(k);
    if (seen.size > 441) return null;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  if (w < PORTAL_MIN_W || h < PORTAL_MIN_H || w > PORTAL_MAX_W || h > PORTAL_MAX_H) return null;
  if (seen.size !== w * h) return null;
  return { minX, maxX, minY, maxY };
}

/** 火打ち石で黒曜石の枠に火をつけ、ネザーポータルを作る */
export function tryIgnitePortal(s: SurvivalState, tx: number, ty: number): boolean {
  const target = s.world.getBlockAtTile(tx, ty);
  const seeds: [number, number][] = [];
  if (target === "air" || target === "portal") seeds.push([tx, ty]);
  else if (target === "obsidian") {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const neighbor = s.world.getBlockAtTile(tx + dx, ty + dy);
      if (neighbor === "air" || neighbor === "portal") seeds.push([tx + dx, ty + dy]);
    }
  }
  for (const [sx, sy] of seeds) {
    const box = floodPortalInterior(s, sx, sy);
    if (!box) continue;
    let ringOk = true;
    for (let x = box.minX - 1; x <= box.maxX + 1 && ringOk; x++) {
      for (let y = box.minY - 1; y <= box.maxY + 1; y++) {
        const onRing = x === box.minX - 1 || x === box.maxX + 1 || y === box.minY - 1 || y === box.maxY + 1;
        const corner = (x === box.minX - 1 || x === box.maxX + 1) && (y === box.minY - 1 || y === box.maxY + 1);
        if (onRing && !corner && s.world.getBlockAtTile(x, y) !== "obsidian") { ringOk = false; break; }
      }
    }
    if (!ringOk) continue;
    for (let x = box.minX; x <= box.maxX; x++) {
      for (let y = box.minY; y <= box.maxY; y++) {
        if (s.world.getBlockAtTile(x, y) === "portal") continue;
        if (!s.world.setBlockAtTile(x, y, "portal")) return false;
        s.editedTiles.set(tileKey(x, y), "portal");
        spawnBlockParticles(s, x, y, "portal");
      }
    }
    return true;
  }
  return false;
}

function touchesPortal(s: SurvivalState): boolean {
  const inset = 6;
  const minTx = Math.floor((s.x + inset) / TILE_SIZE);
  const maxTx = Math.floor((s.x + s.w - inset - 0.01) / TILE_SIZE);
  const minTy = Math.floor((s.y + inset) / TILE_SIZE);
  const maxTy = Math.floor((s.y + s.h - inset - 0.01) / TILE_SIZE);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (s.world.getBlockAtTile(tx, ty) === "portal") return true;
    }
  }
  return false;
}

/** ネザーポータルに触れたときの次元移動 */
export function travelThroughNetherPortal(s: SurvivalState): void {
  if (s.dimension === "overworld") {
    s.dimension = "nether";
    s.world = s.netherWorld;
    s.editedTiles = s.netherEdits;
    s.x = NETHER_ARRIVAL.x;
    s.y = NETHER_ARRIVAL.y;
  } else {
    const back = s.overworldReturn ?? s.overworldWorld.getSpawnPoint();
    s.dimension = "overworld";
    s.world = s.overworldWorld;
    s.editedTiles = s.overworldEdits;
    s.x = back.x;
    s.y = back.y;
  }
  s.vx = 0;
  s.vy = 0;
  s.grounded = false;
  s.wallDir = 0;
  s.dashTimer = 0;
  s.fallStartY = null;
  s.portalCooldown = 2.5;
  s.drops = [];
  s.particles = [];
}

/** 初期地点（オーバーワールドのスポーン）へ戻す。持ち物は保持したまま */
function respawnAtInitialPoint(s: SurvivalState): void {
  const spawn = s.overworldWorld.getSpawnPoint();
  s.dimension = "overworld";
  s.world = s.overworldWorld;
  s.editedTiles = s.overworldEdits;
  s.x = spawn.x;
  s.y = spawn.y;
  s.vx = 0;
  s.vy = 0;
  s.grounded = false;
  s.wallDir = 0;
  s.dashTimer = 0;
  s.fallStartY = null;
  s.health = MAX_HEALTH;
  s.hunger = 20; s.saturation = 5; s.exhaustion = 0; s.eatTimer = 0;
  s.portalCooldown = 1.2;
  s.drops = [];
  s.particles = [];
}

/** ダメージを受ける。体力が0になると初期地点へリスポーンする（アイテムは保持） */
export function damageSurvival(s: SurvivalState, amount: number): void {
  if (amount <= 0 || s.health <= 0) return;
  const reduction = Math.min(0.8, getArmorPoints(s) * 0.04);
  const reduced = Math.max(1, Math.round(amount * (1 - reduction)));
  s.health = Math.max(0, s.health - reduced);
  s.hurtTimer = 0.45;
  if (s.health > 0) return;
  const totem = s.inventory[s.selectedSlot];
  if (totem?.type === "totem_of_undying" && totem.count > 0) {
    totem.count -= 1;
    if (totem.count <= 0) s.inventory[s.selectedSlot] = null;
    s.inventoryVersion += 1;
    s.health = 10;
    s.hurtTimer = 0;
    s.notice = "不死のトーテムが発動！体力10で復活";
    s.noticeTimer = 3;
    return;
  }
  s.deaths += 1;
  respawnAtInitialPoint(s);
  s.hurtTimer = 0;
  s.notice = "死亡しました。初期地点にリスポーン（アイテムは保持）";
  s.noticeTimer = 3;
}

function stepDrops(s: SurvivalState, dt: number): void {
  const pcx = s.x + s.w * 0.5, pcy = s.y + s.h * 0.5;
  for (let i = s.drops.length - 1; i >= 0; i--) {
    const d = s.drops[i]!; d.age += dt; d.vy = Math.min(460, d.vy + 900 * dt); d.vx *= 0.92;
    const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt;
    const tx = Math.floor(nx / TILE_SIZE), ty = Math.floor((ny + 6) / TILE_SIZE);
    if (!isSolid(s, tx, ty)) { d.x = nx; d.y = ny; } else { d.vy = 0; d.vx = 0; d.y = ty * TILE_SIZE - 8; }
    if (d.age > 0.18 && Math.hypot(d.x - pcx, d.y - pcy) < 48 && addToInventory(s, d.type, 1)) s.drops.splice(i, 1);
  }
}
export function stepSurvival(s: SurvivalState, input: Input, dt: number): void {
  const clampedDt = Math.min(dt, 0.05);
  stepHunger(s, clampedDt);

  if (s.dashCooldown > 0) s.dashCooldown = Math.max(0, s.dashCooldown - clampedDt);
  if (s.dashTimer > 0) s.dashTimer = Math.max(0, s.dashTimer - clampedDt);
  if (s.hurtTimer > 0) s.hurtTimer = Math.max(0, s.hurtTimer - clampedDt);
  if (s.noticeTimer > 0) s.noticeTimer = Math.max(0, s.noticeTimer - clampedDt);

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) s.facing = dir > 0 ? 1 : -1;

  // ダッシュ
  if (input.dash && s.dashCooldown <= 0 && s.hunger > 6) {
    s.dashTimer = DASH_TIME;
    s.dashCooldown = DASH_COOLDOWN;
    s.vx = s.facing * DASH_SPEED;
    s.vy = Math.min(s.vy, 0);
  }

  // 横移動
  if (s.dashTimer > 0) {
    s.vx = s.facing * DASH_SPEED;
  } else {
    const targetVx = dir * MOVE_SPEED;
    s.vx += (targetVx - s.vx) * Math.min(1, clampedDt * 18);
    if (dir === 0 && Math.abs(s.vx) < 4) s.vx = 0;
  }

  if (!s.grounded) {
    const touchRight = collides(s, s.x + 2, s.y + 4, s.w, s.h - 8);
    const touchLeft = collides(s, s.x - 2, s.y + 4, s.w, s.h - 8);
    s.wallDir = touchRight ? 1 : touchLeft ? -1 : 0;
  } else s.wallDir = 0;
  // コヨーテタイム & 二段ジャンプ & 全壁キック
  if (s.grounded) {
    s.coyote = COYOTE_MAX;
    s.jumps = 0;
  } else if (s.coyote > 0) {
    s.coyote = Math.max(0, s.coyote - clampedDt);
  }

  if (input.jump) {
    if (s.coyote > 0 || s.jumps === 0) {
      s.vy = JUMP_VY;
      s.grounded = false;
      s.coyote = 0;
      s.jumps = 1;
    } else if (s.wallDir !== 0) {
      s.vx = -s.wallDir * WALL_KICK_VX; s.vy = WALL_KICK_VY;
      s.facing = (-s.wallDir) as 1 | -1; s.wallDir = 0; s.jumps = 1;
    } else if (s.jumps < 2) {
      s.vy = JUMP_VY * 0.92;
      s.jumps = 2;
    }
  }

  // 重力
  if (s.dashTimer <= 0) {
    const fallCap = s.wallDir !== 0 && s.vy > 0 ? WALL_SLIDE_MAX : MAX_FALL;
    s.vy = Math.min(fallCap, s.vy + GRAVITY * clampedDt);
  }

  // X方向移動と衝突解決（1マス段差なら自動で軽く登れる補助付き）
  const nextX = Math.max(-SURVIVAL_BORDER_X, Math.min(SURVIVAL_BORDER_X - s.w, s.x + s.vx * clampedDt));
  if (!collides(s, nextX, s.y, s.w, s.h)) {
    s.x = nextX;
  } else {
    // 足元が地面にあって、1マス分だけ上へ避ければ通れる場合は少し押し上げ
    const stepUpY = s.y - TILE_SIZE;
    if (s.grounded && stepUpY >= 0 && !collides(s, nextX, stepUpY, s.w, s.h)) {
      s.x = nextX;
      s.y = stepUpY;
    } else {
      // タイル境界へ寄せる
      if (s.vx > 0) {
        const rightTile = Math.floor((nextX + s.w - 0.01) / TILE_SIZE);
        s.x = rightTile * TILE_SIZE - s.w;
      } else if (s.vx < 0) {
        const leftTile = Math.floor(nextX / TILE_SIZE);
        s.x = (leftTile + 1) * TILE_SIZE;
      }
      s.vx = 0;
    }
  }

  // はしご：JUMPを押している間は登る。離すとゆっくり下りる
  const ladderX = Math.floor((s.x + s.w / 2) / TILE_SIZE);
  const onLadder = [s.y + 4, s.y + s.h - 1].some((py) => s.world.getBlockAtTile(ladderX, Math.floor(py / TILE_SIZE)) === "ladder");
  if (onLadder && s.dashTimer <= 0) {
    s.vy = input.jumpHeld ? -160 : Math.min(s.vy, 100);
    s.jumps = 1; s.coyote = 0;
    s.fallStartY = null;
  }

  // Y方向移動と衝突解決（穴に入るとそのまま洞窟へ落ちる）
  const nextY = Math.max(0, Math.min(WORLD_BOTTOM_PX - s.h, s.y + s.vy * clampedDt));
  if (!collides(s, s.x, nextY, s.w, s.h)) {
    s.y = nextY;
    s.grounded = false;
  } else {
    if (s.vy > 0) {
      const bottomTile = Math.floor((nextY + s.h - 0.01) / TILE_SIZE);
      s.y = bottomTile * TILE_SIZE - s.h;
      s.grounded = true;
    } else if (s.vy < 0) {
      const topTile = Math.floor(nextY / TILE_SIZE);
      s.y = (topTile + 1) * TILE_SIZE;
    }
    s.vy = 0;
  }

  // 落下ダメージ（落下距離6ブロック以上で「落下ブロック数 - 5」ダメージ）
  if (s.grounded) {
    if (s.fallStartY !== null) {
      const fallBlocks = (s.y - s.fallStartY) / TILE_SIZE;
      if (fallBlocks > FALL_DAMAGE_FREE_BLOCKS) {
        damageSurvival(s, Math.max(1, Math.round(fallBlocks - FALL_DAMAGE_FREE_BLOCKS)));
      }
      s.fallStartY = null;
    }
  } else {
    s.fallStartY = s.fallStartY === null ? s.y : Math.min(s.fallStartY, s.y);
  }

  stepDrops(s, clampedDt);
  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i]!;
    p.life -= clampedDt; p.vy += 650 * clampedDt; p.x += p.vx * clampedDt; p.y += p.vy * clampedDt;
    if (p.life <= 0) s.particles.splice(i, 1);
  }
  // ネザーポータルに触れていたら次元移動（連続ワープ防止のクールダウン付き）
  if (s.portalCooldown > 0) s.portalCooldown = Math.max(0, s.portalCooldown - clampedDt);
  const touchingPortal = touchesPortal(s);
  if (!touchingPortal && s.grounded && s.dimension === "overworld") {
    s.overworldReturn = { x: s.x, y: s.y };
  }
  if (touchingPortal && s.portalCooldown <= 0) travelThroughNetherPortal(s);

  // 現在地のバイオーム・座標・深さを更新
  const footTx = Math.floor((s.x + s.w * 0.5) / TILE_SIZE);
  const footTy = Math.floor((s.y + s.h) / TILE_SIZE);
  const cx = Math.floor(footTx / CHUNK_WIDTH);
  const lx = footTx - cx * CHUNK_WIDTH;
  const chunk = s.world.getChunk(cx);
  s.biome = chunk.biome;
  s.netherBiome = chunk.netherBiome ?? "wastes";
  const surf = chunk.surfaceY[Math.max(0, Math.min(CHUNK_WIDTH - 1, lx))] ?? 22;
  s.depthTiles = Math.max(0, footTy - surf);
  s.coordRight = Number((s.x / RIGHT_COORD_SCALE).toFixed(1));
}

let cachedBgKey = "";
let cachedBg: CanvasGradient | null = null;
let cachedLabel = "";
let cachedLabelW = 0;

const TEX_VARIANTS = 4;
const tileTextureCache = new Map<string, HTMLCanvasElement>();

function hashUnit(a: number, b: number, c: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function makeRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** 1マス分のブロックテクスチャを描く（ブロックごとに見た目を大きく変えて判別しやすくする） */
function paintBlockTexture(c: CanvasRenderingContext2D, block: BlockType, variant: number): void {
  const S = TILE_SIZE;
  const rng = makeRng(block.charCodeAt(0) * 977 + block.length * 131 + variant * 7919);
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  const speckles = (colors: string[], count: number, min = 2, max = 5) => {
    for (let i = 0; i < count; i++) {
      const w = min + Math.floor(rng() * (max - min + 1));
      const h = min + Math.floor(rng() * (max - min + 1));
      rect(colors[Math.floor(rng() * colors.length)]!, rng() * (S - w), rng() * (S - h), w, h);
    }
  };
  const lumps = (colors: string[], count: number, min = 5, max = 9) => {
    for (let i = 0; i < count; i++) {
      const w = min + Math.floor(rng() * (max - min + 1));
      const h = min + Math.floor(rng() * (max - min + 1));
      const x = rng() * (S - w);
      const y = rng() * (S - h);
      rect(colors[0]!, x, y, w, h);
      if (colors[1]) rect(colors[1]!, x + 1, y + 1, Math.max(2, Math.floor(w * 0.45)), Math.max(2, Math.floor(h * 0.4)));
    }
  };
  const stoneBase = () => {
    rect("#737a84", 0, 0, S, S);
    for (let i = 0; i < 4; i++) rect(rng() < 0.5 ? "#6d747e" : "#7b828c", 0, rng() * S, S, 2 + Math.floor(rng() * 3));
    speckles(["#666d77", "#7f8791", "#6c737d"], 16, 3, 7);
    speckles(["#8a929c"], 6, 1, 3);
  };
  const deepslateBase = () => {
    rect("#3f444c", 0, 0, S, S);
    for (let i = 0; i < 6; i++) rect(i % 2 ? "#373c43" : "#474d56", 0, rng() * S, S, 2 + Math.floor(rng() * 3));
    speckles(["#343940", "#4c535d"], 12, 2, 6);
  };
  const toolHandle = () => {
    for (let i = 0; i < 11; i++) {
      rect("#7a522c", 8 + i * 2, 30 - i * 2, 5, 5);
      rect("#5b3b1e", 8 + i * 2, 33 - i * 2, 5, 2);
    }
  };
  const paintPickaxe = (base: string, hi: string, lo: string) => {
    toolHandle();
    rect(base, 10, 6, 20, 6);
    rect(base, 6, 8, 6, 8);
    rect(base, 28, 8, 6, 8);
    rect(hi, 12, 6, 16, 2);
    rect(lo, 6, 14, 6, 2);
    rect(lo, 28, 14, 6, 2);
  };
  /** 丸石（石ころを段状に積んだ見た目）。モス付きは緑の斑を足す */
  const cobbleBase = (mossy: boolean, top = 0, bottom = S) => {
    rect("#4f535a", 0, top, S, bottom - top);
    const stones = ["#8a8f97", "#7b8088", "#999ea6", "#6f747c"];
    let row = 0;
    for (let y = top; y < bottom; y += 10, row++) {
      const offset = row % 2 ? 6 : 0;
      for (let x = -offset; x < S; x += 13) {
        const w = 11 + Math.floor(rng() * 2);
        const h = Math.min(8, bottom - y - 1);
        rect(stones[Math.floor(rng() * stones.length)]!, x + 1, y + 1, w, h);
        rect("#a9aeb6", x + 2, y + 1, Math.max(2, w - 2), 2);
        rect("#5d626a", x + 2, y + h, Math.max(2, w - 2), 1);
      }
    }
    if (mossy) {
      lumps(["#4a7d3f", "#69a457"], 6, 5, 9);
      speckles(["#3a6732", "#7cb869", "#588f49"], 14, 2, 4);
    }
  };
  /** テラコッタ（焼き固めた粘土の縞模様） */
  const bakedClay = (main: string, dark: string, light: string) => {
    rect(main, 0, 0, S, S);
    for (let i = 0; i < 4; i++) rect(i % 2 ? light : dark, 0, rng() * S, S, 2 + Math.floor(rng() * 3));
    speckles([light, dark, main], 16, 2, 6);
  };

  if (paintDetail(block, rect)) return;
  if (paintBlockFix(block, rect)) return;
  if (paintFix(block, rect)) return;
  if (paintShape(block, rect)) return;
  if (block === "plank_wall") { paintBlockTexture(c, "plank", variant); return; }
  if (paintReal(block, rect)) return;
  if (paintNewItem(block, rect)) return;
  if (paintGear(block, rect)) return;
  if (paintFood(block, rect)) return;
  if (paintExtra(block, rect)) return;
  switch (block) {
    case "grass": {
      rect("#7a5838", 0, 0, S, S);
      speckles(["#6a4a2c", "#8a6644", "#5f4227"], 16, 2, 6);
      rect("#3f8f45", 0, 0, S, 8);
      for (let x = 0; x < S; x += 2) {
        const drop = 2 + Math.floor(rng() * 5);
        rect(rng() < 0.5 ? "#4ea854" : "#3f8f45", x, 7, 2, drop);
      }
      for (let i = 0; i < 8; i++) rect(rng() < 0.5 ? "#63bd6a" : "#2f7a3a", rng() * (S - 2), 1 + rng() * 7, 2, 2);
      break;
    }
    case "dirt": {
      rect("#7a5838", 0, 0, S, S);
      speckles(["#6a4a2c", "#8a6644", "#5f4227", "#73512f"], 24, 2, 6);
      speckles(["#9a8a74"], 3, 2, 4);
      break;
    }
    case "stone": {
      stoneBase();
      for (let i = 0; i < 2; i++) {
        let x = rng() * S;
        let y = rng() * S;
        for (let step = 0; step < 4; step++) {
          rect("#565c66", x, y, 3, 2);
          x += (rng() - 0.5) * 10;
          y += 3 + rng() * 3;
        }
      }
      break;
    }
    case "deepslate": {
      deepslateBase();
      for (let i = 0; i < 3; i++) rect("#545b66", rng() * S, rng() * S, 2 + rng() * 4, 2);
      break;
    }
    case "bedrock": {
      rect("#24272d", 0, 0, S, S);
      lumps(["#15171b", "#2f333b"], 10, 5, 10);
      speckles(["#3a3e47", "#0f1114"], 10, 2, 4);
      break;
    }
    case "sand": {
      rect("#e0c68c", 0, 0, S, S);
      for (let i = 0; i < 4; i++) rect("#d2b87c", 0, rng() * S, S, 2);
      speckles(["#cfb476", "#f0dba6", "#c8a86a"], 26, 1, 4);
      break;
    }
    case "snow": {
      rect("#eaf3fb", 0, 0, S, S);
      rect("#ffffff", 0, 0, S, 10);
      speckles(["#d6e6f5", "#ffffff", "#c9dcef"], 16, 2, 5);
      break;
    }
    case "wood": {
      rect("#6d4828", 0, 0, S, S);
      for (let x = 0; x < S; x += 3) {
        rect(["#57381f", "#7d5732", "#4f3218", "#6a4526"][Math.floor(rng() * 4)]!, x, 0, 2 + Math.floor(rng() * 2), S);
      }
      lumps(["#3f2813", "#8a6238"], 3, 4, 7);
      break;
    }
    case "leaves": {
      rect("#2a7038", 0, 0, S, S);
      lumps(["#3f9a4e", "#57b765"], 11, 5, 9);
      speckles(["#1f5c30", "#6bc979", "#245f33"], 14, 2, 4);
      break;
    }
    case "cactus": {
      rect("#3f9142", 0, 0, S, S);
      for (const x of [7, 18, 29]) rect("#2f7334", x, 0, 3, S);
      for (const x of [9, 20, 31]) rect("#5bb05e", x, 0, 1, S);
      for (let y = 2; y < S; y += 6) {
        rect("#d7f5b0", 5 + rng() * 4, y, 2, 2);
        rect("#d7f5b0", 37, y + 2, 2, 2);
      }
      break;
    }
    case "plank": {
      rect("#a37846", 0, 0, S, S);
      speckles(["#966c3c", "#b08350", "#8c6236"], 16, 4, 9);
      rect("#6f4f2c", 0, 13, S, 2);
      rect("#6f4f2c", 0, 27, S, 2);
      for (let i = 0; i < 3; i++) rect("#6f4f2c", 8 + i * 13 + rng() * 3, i * 13, 2, 12);
      rect("#d9c9a3", 4, 4, 2, 2);
      rect("#d9c9a3", 34, 18, 2, 2);
      rect("#d9c9a3", 12, 32, 2, 2);
      break;
    }
    case "coal_ore": {
      stoneBase();
      lumps(["#1b1d21", "#3a3f47"], 5, 5, 9);
      break;
    }
    case "iron_ore": {
      stoneBase();
      lumps(["#c9a181", "#f3d4b3"], 5, 5, 9);
      break;
    }
    case "gold_ore": {
      stoneBase();
      lumps(["#e8b636", "#fff08a"], 5, 5, 9);
      break;
    }
    case "diamond_ore": {
      deepslateBase();
      lumps(["#3fd6e6", "#d6fdff"], 5, 5, 9);
      break;
    }
    case "obsidian": {
      rect("#17112b", 0, 0, S, S);
      for (let i = 0; i < 9; i++) {
        const x = rng() * S;
        const y = rng() * S;
        const len = 5 + rng() * 10;
        rect(["#2b1f45", "#3d2a6b", "#241a3d"][Math.floor(rng() * 3)]!, x, y, len, 2);
        rect("#4c3690", x + 2, y + 2, len * 0.5, 1);
      }
      speckles(["#9d7bff", "#6d4fce", "#c7b0ff"], 7, 1, 3);
      break;
    }
    case "netherrack": {
      rect("#6e2a2a", 0, 0, S, S);
      lumps(["#8a3535", "#a04444"], 8, 4, 8);
      speckles(["#521f1f", "#4a1a1a", "#7a2f2f"], 14, 2, 5);
      break;
    }
    case "glowstone": {
      rect("#d9a13b", 0, 0, S, S);
      lumps(["#ffe27a", "#fff3b0"], 8, 4, 8);
      speckles(["#a8732a", "#fffbe0", "#f5c95a"], 12, 2, 4);
      break;
    }
    case "crafting_table": {
      rect("#8f6239", 0, 0, S, S);
      speckles(["#7d5530", "#a0744a"], 14, 4, 9);
      rect("#5d3c1e", 0, 0, S, 3);
      rect("#5d3c1e", 0, S - 3, S, 3);
      rect("#5d3c1e", 0, 0, 3, S);
      rect("#5d3c1e", S - 3, 0, 3, S);
      rect("#5d3c1e", 14, 3, 2, S - 6);
      rect("#5d3c1e", 25, 3, 2, S - 6);
      rect("#5d3c1e", 3, 14, S - 6, 2);
      rect("#5d3c1e", 3, 25, S - 6, 2);
      rect("#c79a63", 5, 5, 7, 2);
      rect("#2f333b", 29, 28, 6, 6);
      break;
    }
    case "furnace": {
      stoneBase();
      rect("#2c3038", 0, 0, S, 6);
      rect("#1b1d21", 9, 14, 22, 23);
      rect("#0f1013", 10, 27, 20, 9);
      rect("#ff8a3d", 13, 30, 5, 5);
      rect("#ffd166", 21, 29, 4, 6);
      rect("#b34a1f", 27, 31, 3, 4);
      rect("#3a3f47", 0, 38, S, 2);
      break;
    }
    case "chest": {
      rect("#a0682e", 0, 0, S, S);
      speckles(["#8c5a26", "#b47a3c", "#7d4e20"], 14, 4, 9);
      rect("#5b3a1a", 0, 0, S, 3);
      rect("#5b3a1a", 0, S - 3, S, 3);
      rect("#5b3a1a", 0, 0, 3, S);
      rect("#5b3a1a", S - 3, 0, 3, S);
      rect("#5b3a1a", 0, 13, S, 4);
      rect("#f0c248", 17, 11, 6, 9);
      rect("#3a2a12", 19, 15, 2, 3);
      break;
    }
    case "stick": {
      for (let i = 0; i < 11; i++) {
        rect("#8a5f33", 6 + i * 2, 30 - i * 2, 5, 5);
        rect("#b78550", 8 + i * 2, 30 - i * 2, 3, 3);
      }
      break;
    }
    case "potato": {
      const art = ["....ooooo...", "..ooLLLLBo..", ".oLLHHBBBBo.", ".oLHBBdBBBBo", "oLBBBBBBBBBo", "oBBdBBBBdBDo", "oBBBBBBBBBDo", ".oBBBBdBBDo.", "..oDBBBDDo..", "...ooooo...."];
      const colors: Record<string, string> = { o: "#4a2f14", L: "#e8c47a", H: "#f7dfa0", B: "#c99a52", D: "#9c7036", d: "#7a5326" };
      art.forEach((row, y) => [...row].forEach((ch, x) => { if (colors[ch]) rect(colors[ch]!, 2 + x * 3, 5 + y * 3, 3, 3); }));
      break;
    }
    case "raw_iron": {
      rect("#8d7765", 10, 12, 20, 18);
      lumps(["#b9a18c", "#e2cbb5"], 7, 5, 9);
      speckles(["#6f5c4c", "#f1e1cf"], 6, 2, 4);
      break;
    }
    case "raw_gold": {
      rect("#9c7420", 10, 12, 20, 18);
      lumps(["#d9a93a", "#f7d867"], 7, 5, 9);
      speckles(["#7d5a14", "#fff0a8"], 6, 2, 4);
      break;
    }
    case "iron_ingot": {
      rect("#7f8792", 6, 14, 28, 14);
      rect("#c6ced8", 8, 12, 24, 12);
      rect("#f4f8fc", 10, 12, 20, 4);
      rect("#9aa2ae", 8, 24, 24, 3);
      rect("#ffffff", 13, 16, 7, 2);
      break;
    }
    case "gold_ingot": {
      rect("#a87a20", 6, 14, 28, 14);
      rect("#e8b636", 8, 12, 24, 12);
      rect("#fff3ad", 10, 12, 20, 4);
      rect("#b8862a", 8, 24, 24, 3);
      rect("#fffbe0", 13, 16, 7, 2);
      break;
    }
    case "diamond": {
      rect("#1b8b9c", 12, 26, 16, 4);
      rect("#35c9dc", 12, 8, 16, 4);
      rect("#35c9dc", 8, 12, 24, 4);
      rect("#35c9dc", 6, 16, 28, 8);
      rect("#35c9dc", 8, 24, 24, 4);
      rect("#35c9dc", 12, 28, 16, 4);
      rect("#b6fbff", 12, 8, 16, 3);
      rect("#8bf1fb", 8, 12, 11, 4);
      rect("#eafeff", 15, 15, 6, 5);
      rect("#0f6c7a", 14, 30, 12, 2);
      break;
    }
    case "stone_pickaxe": {
      paintPickaxe("#8f96a0", "#c4cad3", "#5f666f");
      break;
    }
    case "iron_pickaxe": {
      paintPickaxe("#d9dde3", "#ffffff", "#9aa1ac");
      break;
    }
    case "diamond_pickaxe": {
      paintPickaxe("#35c9dc", "#c9fcff", "#1b8b9c");
      break;
    }
    case "iron_axe": {
      toolHandle();
      rect("#d9dde3", 10, 8, 16, 8);
      rect("#d9dde3", 8, 12, 6, 10);
      rect("#ffffff", 12, 8, 12, 2);
      rect("#9aa1ac", 10, 16, 12, 3);
      break;
    }
    case "iron_shovel": {
      toolHandle();
      rect("#d9dde3", 23, 5, 12, 12);
      rect("#d9dde3", 25, 3, 8, 4);
      rect("#ffffff", 26, 6, 6, 4);
      rect("#9aa1ac", 23, 15, 12, 2);
      break;
    }
    case "iron_sword": {
      for (let i = 0; i < 8; i++) {
        rect("#d7dde5", 16 + i * 2, 24 - i * 2, 6, 6);
        rect("#ffffff", 18 + i * 2, 24 - i * 2, 2, 2);
      }
      rect("#9aa1ac", 10, 24, 10, 4);
      rect("#7a522c", 8, 28, 8, 4);
      rect("#5b3b1e", 10, 32, 8, 4);
      break;
    }
    case "iron_hoe": {
      toolHandle();
      rect("#d9dde3", 24, 6, 12, 5);
      rect("#d9dde3", 31, 10, 5, 10);
      rect("#ffffff", 24, 6, 12, 2);
      rect("#9aa1ac", 31, 18, 5, 2);
      break;
    }
    case "iron_helmet": {
      rect("#cfd4db", 10, 8, 20, 16);
      rect("#eef2f7", 12, 6, 16, 4);
      rect("#9aa1ac", 8, 20, 24, 4);
      rect("#cfd4db", 10, 24, 20, 8);
      rect("#3a3f47", 14, 22, 12, 8);
      break;
    }
    case "iron_chestplate": {
      rect("#cfd4db", 8, 8, 24, 10);
      rect("#cfd4db", 14, 8, 12, 22);
      rect("#eef2f7", 10, 8, 20, 3);
      rect("#9aa1ac", 8, 16, 24, 3);
      rect("#7f8792", 18, 12, 4, 16);
      rect("#9aa1ac", 14, 28, 12, 2);
      break;
    }
    case "iron_leggings": {
      rect("#cfd4db", 10, 8, 20, 8);
      rect("#cfd4db", 10, 16, 8, 18);
      rect("#cfd4db", 22, 16, 8, 18);
      rect("#eef2f7", 12, 8, 16, 3);
      rect("#9aa1ac", 10, 32, 8, 2);
      rect("#9aa1ac", 22, 32, 8, 2);
      break;
    }
    case "iron_boots": {
      rect("#cfd4db", 8, 14, 10, 14);
      rect("#cfd4db", 22, 14, 10, 14);
      rect("#cfd4db", 6, 24, 14, 8);
      rect("#cfd4db", 20, 24, 14, 8);
      rect("#eef2f7", 8, 14, 10, 3);
      rect("#eef2f7", 22, 14, 10, 3);
      rect("#9aa1ac", 6, 30, 14, 2);
      rect("#9aa1ac", 20, 30, 14, 2);
      break;
    }
    case "igniter": {
      rect("#8b9099", 6, 12, 12, 6);
      rect("#8b9099", 4, 16, 6, 10);
      rect("#8b9099", 6, 24, 12, 6);
      rect("#c4cad3", 6, 12, 12, 2);
      rect("#3a3d44", 22, 18, 12, 12);
      rect("#5b6068", 24, 15, 8, 5);
      rect("#ffb347", 26, 6, 4, 7);
      rect("#fff1c9", 27, 7, 2, 4);
      break;
    }
    case "granite": {
      rect("#9a6a5a", 0, 0, S, S);
      speckles(["#b08372", "#7e584c", "#c59a88", "#8a5c4f"], 22, 3, 7);
      speckles(["#d2b3a4"], 6, 1, 3);
      break;
    }
    case "diorite": {
      rect("#c2c2c5", 0, 0, S, S);
      speckles(["#dcdcde", "#9c9ca2", "#e9e9ec", "#b0b0b6"], 22, 3, 7);
      speckles(["#7f7f86"], 5, 1, 3);
      break;
    }
    case "andesite": {
      rect("#84868a", 0, 0, S, S);
      speckles(["#9b9da1", "#6f7175", "#8e9095", "#777a7f"], 22, 2, 6);
      break;
    }
    case "gravel": {
      rect("#7c7773", 0, 0, S, S);
      lumps(["#9a9591", "#6a6560"], 10, 5, 9);
      lumps(["#b0aaa4", "#57524e"], 5, 3, 6);
      speckles(["#4f4b47", "#c2bcb6"], 8, 1, 3);
      break;
    }
    case "tuff": {
      rect("#6d7167", 0, 0, S, S);
      lumps(["#7d8176", "#5b5f56"], 9, 5, 9);
      speckles(["#8a8e82", "#4f5249", "#757a6e"], 12, 2, 5);
      break;
    }
    case "coarse_dirt": {
      rect("#77563b", 0, 0, S, S);
      speckles(["#6a4a2c", "#8a6644", "#5a3d26", "#8f7a62"], 26, 2, 5);
      speckles(["#b0a696", "#4e3620"], 6, 2, 3);
      break;
    }
    case "cobblestone": {
      cobbleBase(false);
      break;
    }
    case "mossy_cobblestone": {
      cobbleBase(true);
      break;
    }
    case "cobblestone_slab": {
      // ハーフブロック：タイルの下半分だけ丸石（上半分は透明）
      cobbleBase(false, 20, S);
      rect("#a9aeb6", 0, 20, S, 2);
      break;
    }
    case "chiseled_sandstone": {
      rect("#cfae72", 0, 0, S, S);
      speckles(["#c4a165", "#dcbc82", "#b8965c"], 18, 2, 6);
      rect("#a88a52", 4, 4, S - 8, 3);
      rect("#a88a52", 4, S - 7, S - 8, 3);
      rect("#a88a52", 4, 4, 3, S - 8);
      rect("#a88a52", S - 7, 4, 3, S - 8);
      rect("#e6cc94", 7, 7, S - 14, 2);
      rect("#a88a52", 12, 12, 16, 4);
      rect("#a88a52", 12, 24, 16, 4);
      rect("#a88a52", 18, 16, 4, 8);
      rect("#e6cc94", 13, 13, 14, 2);
      rect("#b08f57", 20, 24, 6, 2);
      break;
    }
    case "terracotta": {
      bakedClay("#9c6045", "#8f563d", "#a86a4c");
      break;
    }
    case "orange_terracotta": {
      bakedClay("#a9582a", "#96491f", "#b96532");
      break;
    }
    case "blue_terracotta": {
      bakedClay("#4a3b5b", "#3f324e", "#57466b");
      break;
    }
    case "oak_fence": {
      // 柵の支柱（縦の木材に小さな笠木）
      rect("#7a5630", 16, 0, 9, S);
      rect("#8f6a3e", 18, 0, 3, S);
      rect("#5c3f22", 16, 0, 2, S);
      rect("#5c3f22", 23, 0, 2, S);
      rect("#6b4a28", 12, 0, 16, 4);
      rect("#8f6a3e", 14, 0, 12, 2);
      rect("#6b4a28", 12, S - 5, 16, 5);
      break;
    }
    case "rail": {
      // 床に敷かれたレール：枕木と2本のレール
      for (let x = 4; x < S; x += 9) {
        rect("#6e4a26", x, 29, 4, 10);
        rect("#8a6034", x, 29, 4, 2);
      }
      rect("#9aa0a8", 0, 30, S, 3);
      rect("#d5dae0", 0, 30, S, 1);
      rect("#9aa0a8", 0, 35, S, 3);
      rect("#d5dae0", 0, 35, S, 1);
      break;
    }
    case "torch": {
      rect("#7a522c", 17, 14, 6, 26);
      rect("#a67542", 18, 14, 3, 26);
      rect("#5b3b1e", 21, 16, 2, 24);
      rect("#ff9d2e", 13, 6, 14, 9);
      rect("#ffb347", 15, 3, 10, 12);
      rect("#ffe27a", 17, 5, 6, 7);
      rect("#fff3b0", 18, 7, 4, 4);
      break;
    }
    case "cobweb": {
      // 四隅から中心へ張った糸と、菱形の網
      c.strokeStyle = "rgba(232, 236, 242, 0.9)";
      c.lineWidth = 2;
      c.beginPath();
      for (const [x1, y1] of [[0, 0], [S, 0], [0, S], [S, S], [S / 2, 0], [0, S / 2], [S, S / 2], [S / 2, S]] as const) {
        c.moveTo(S / 2, S / 2);
        c.lineTo(x1, y1);
      }
      c.stroke();
      c.beginPath();
      for (const r of [6, 12, 18]) {
        c.moveTo(S / 2 - r, S / 2);
        c.lineTo(S / 2, S / 2 - r);
        c.lineTo(S / 2 + r, S / 2);
        c.lineTo(S / 2, S / 2 + r);
        c.closePath();
      }
      c.stroke();
      rect("#f6f8fb", 18, 18, 4, 4);
      rect("#f6f8fb", 5, 5, 3, 3);
      rect("#f6f8fb", 32, 32, 3, 3);
      break;
    }
    case "water": {
      rect("#3a6fd8", 0, 0, S, S);
      for (let i = 0; i < 4; i++) rect(i % 2 ? "#4f85ea" : "#3565c8", 0, i * 10 + 3, S, 4);
      speckles(["#6fa0f5", "#8fbcf9", "#2e5bb8"], 12, 2, 6);
      rect("#a9ccfb", 0, 0, S, 2);
      break;
    }
    case "string": {
      rect("#dfe3e8", 8, 6, 10, 4);
      rect("#f7f9fb", 14, 9, 12, 4);
      rect("#dfe3e8", 22, 13, 10, 4);
      rect("#f7f9fb", 14, 17, 12, 4);
      rect("#dfe3e8", 8, 21, 10, 4);
      rect("#f7f9fb", 10, 25, 12, 4);
      rect("#dfe3e8", 18, 29, 12, 4);
      rect("#9aa1ac", 8, 8, 10, 1);
      rect("#9aa1ac", 22, 15, 10, 1);
      break;
    }
    default: {
      const style = BLOCK_STYLES[block];
      rect(style.fill, 0, 0, S, S);
      if (style.top) rect(style.top, 0, 0, S, 6);
      break;
    }
  }
}

function drawPortalTile(ctx: CanvasRenderingContext2D, px: number, py: number): void {
  const t = typeof performance !== "undefined" ? performance.now() / 1000 : 0;
  const g = ctx.createLinearGradient(px, py, px + TILE_SIZE, py + TILE_SIZE);
  g.addColorStop(0, "rgba(72, 26, 140, 0.92)");
  g.addColorStop(0.5, "rgba(150, 74, 235, 0.9)");
  g.addColorStop(1, "rgba(84, 34, 160, 0.92)");
  ctx.fillStyle = g;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  for (let i = 0; i < 4; i++) {
    const phase = ((t * 0.35 + i * 0.25) % 1 + 1) % 1;
    const x = px + 4 + ((phase * (TILE_SIZE + 12) + i * 11) % (TILE_SIZE - 8));
    ctx.fillStyle = i % 2 ? "rgba(214,170,255,0.75)" : "rgba(240,216,255,0.55)";
    ctx.fillRect(x, py + 2 + i * 9, 3, 6);
  }
  const twinkle = Math.floor(t * 3) % 3;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillRect(px + 9 + twinkle * 9, py + 11 + twinkle * 6, 2, 2);
  ctx.fillRect(px + 26 - twinkle * 5, py + 27 - twinkle * 4, 2, 2);
  ctx.strokeStyle = "rgba(26,8,52,0.85)";
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
}

function getTileCanvas(block: BlockType, variant: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const key = `${block}:${variant}`;
  const cached = tileTextureCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = TILE_SIZE;
  canvas.height = TILE_SIZE;
  const tctx = canvas.getContext("2d");
  if (!tctx) return null;
  paintBlockTexture(tctx, block, variant);
  tileTextureCache.set(key, canvas);
  return canvas;
}

const blockIconUrlCache = new Map<BlockType, string>();

/** インベントリ等のUI用に、ワールドのブロックと同じテクスチャの画像（data URL）を返す */
export function getBlockIconUrl(block: BlockType): string {
  const cached = blockIconUrlCache.get(block);
  if (cached !== undefined) return cached;
  const canvas = getTileCanvas(block, 0);
  if (!canvas) return "";
  const url = canvas.toDataURL();
  blockIconUrlCache.set(block, url);
  return url;
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  block: BlockType,
  px: number,
  py: number,
): void {
  if (block === "portal") {
    drawPortalTile(ctx, px, py);
    return;
  }
  const tx = Math.round(px / TILE_SIZE);
  const ty = Math.round(py / TILE_SIZE);
  const variant = Math.floor(hashUnit(tx, ty, 977) * TEX_VARIANTS);
  const tex = getTileCanvas(block, variant);
  if (tex) ctx.drawImage(tex, px, py);
  else {
    const style = BLOCK_STYLES[block];
    ctx.fillStyle = style.fill;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  }
}

export interface ChunkRenderCache {
  version: number;
  canvas: HTMLCanvasElement;
  portals: { lx: number; ty: number }[];
}

const chunkRenderCaches = new WeakMap<
  import("./survivalTerrain").SurvivalChunk,
  ChunkRenderCache
>();

function getChunkRenderCache(
  chunk: import("./survivalTerrain").SurvivalChunk,
): ChunkRenderCache | null {
  if (typeof document === "undefined") return null;
  const cached = chunkRenderCaches.get(chunk);
  if (cached && cached.version === chunk.version) return cached;

  const canvas = cached?.canvas ?? document.createElement("canvas");
  if (canvas.width !== CHUNK_PX) canvas.width = CHUNK_PX;
  if (canvas.height !== CHUNK_HEIGHT * TILE_SIZE) canvas.height = CHUNK_HEIGHT * TILE_SIZE;
  const cctx = canvas.getContext("2d");
  if (!cctx) return null;
  cctx.clearRect(0, 0, canvas.width, canvas.height);

  const portals: { lx: number; ty: number }[] = [];
  for (let ty = 0; ty < CHUNK_HEIGHT; ty++) {
    const rowOffset = ty * CHUNK_WIDTH;
    const py = ty * TILE_SIZE;
    for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
      const block = chunk.blocks[rowOffset + lx];
      if (!block || block === "air") continue;
      if (block === "portal") {
        portals.push({ lx, ty });
        continue;
      }
      const tx = chunk.cx * CHUNK_WIDTH + lx;
      const variant = Math.floor(hashUnit(tx, ty, 977) * TEX_VARIANTS);
      const tex = getTileCanvas(block, variant);
      if (tex) cctx.drawImage(tex, lx * TILE_SIZE, py);
      else {
        const style = BLOCK_STYLES[block];
        cctx.fillStyle = style.fill;
        cctx.fillRect(lx * TILE_SIZE, py, TILE_SIZE, TILE_SIZE);
      }
    }
  }
  const entry: ChunkRenderCache = { version: chunk.version, canvas, portals };
  chunkRenderCaches.set(chunk, entry);
  return entry;
}

let cachedNoticeText = "";
let cachedNoticeCanvasW = 0;
let cachedNoticeSize = 14;
let cachedNoticeW = 0;

export function drawSurvivalWorld(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: SurvivalState,
): void {
  // カメラをプレイヤーへ滑らかに追従
  const viewW = w / SURVIVAL_ZOOM, viewH = h / SURVIVAL_ZOOM;
  const targetCamX = Math.max(-SURVIVAL_BORDER_X, Math.min(SURVIVAL_BORDER_X - viewW, s.x - viewW * 0.45));
  const targetCamY = Math.max(0, Math.min(WORLD_BOTTOM_PX - viewH, s.y - viewH * 0.52));
  s.camX += (targetCamX - s.camX) * 0.14;
  s.camY += (targetCamY - s.camY) * 0.14;

  // 背景（バイオーム・洞窟の深さ・高さが変わったときだけ作り直す）
  const isNether = s.dimension === "nether";
  const caveFactor = isNether ? 0 : Math.min(1, s.depthTiles / 14);
  const bgKey = isNether
    ? `nether:${s.netherBiome}:${Math.round(h)}`
    : `${caveFactor > 0.6 ? `cave:${s.biome}` : s.biome}:${Math.round(h)}`;
  if (!cachedBg || cachedBgKey !== bgKey) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (isNether) {
      if (s.netherBiome === "crimson") {
        bg.addColorStop(0, "#2b0612"); bg.addColorStop(1, "#6b152a");
      } else if (s.netherBiome === "warped") {
        bg.addColorStop(0, "#0a1f24"); bg.addColorStop(1, "#164e54");
      } else if (s.netherBiome === "soulsand") {
        bg.addColorStop(0, "#121c26"); bg.addColorStop(1, "#2a3c4a");
      } else if (s.netherBiome === "basalt") {
        bg.addColorStop(0, "#15161a"); bg.addColorStop(1, "#32343d");
      } else {
        bg.addColorStop(0, "#1c070d"); bg.addColorStop(1, "#4a1620");
      }
    } else if (caveFactor > 0.6) {
      if (s.biome === "ice_cave") {
        bg.addColorStop(0, "#0e2436"); bg.addColorStop(1, "#2d5876");
      } else if (s.biome === "dripstone_cave") {
        bg.addColorStop(0, "#1a1611"); bg.addColorStop(1, "#3d3327");
      } else {
        bg.addColorStop(0, "#10131c"); bg.addColorStop(1, "#1c202e");
      }
    } else if (s.biome === "desert") {
      bg.addColorStop(0, "#63a9d9");
      bg.addColorStop(1, "#f4d7a1");
    } else if (s.biome === "badlands") {
      bg.addColorStop(0, "#7fb0d9");
      bg.addColorStop(1, "#e8b27a");
    } else if (s.biome === "snow" || s.biome === "dripstone_cave") {
      bg.addColorStop(0, "#759ec9");
      bg.addColorStop(1, "#dcebf7");
    } else if (s.biome === "ice_cave") {
      bg.addColorStop(0, "#8db4d9");
      bg.addColorStop(1, "#e6f3fb");
    } else if (s.biome === "cherry_grove") {
      bg.addColorStop(0, "#7fb6e6");
      bg.addColorStop(1, "#f8d6e4");
    } else if (s.biome === "jungle") {
      bg.addColorStop(0, "#3f86c4");
      bg.addColorStop(1, "#a6d98c");
    } else if (s.biome === "swamp") {
      bg.addColorStop(0, "#5a6b4a");
      bg.addColorStop(1, "#93a17a");
    } else if (s.biome === "savanna") {
      bg.addColorStop(0, "#6fa8d8");
      bg.addColorStop(1, "#e3d29a");
    } else if (s.biome === "taiga") {
      bg.addColorStop(0, "#5a8fbd");
      bg.addColorStop(1, "#cfe0e8");
    } else if (s.biome === "mushroom_fields") {
      bg.addColorStop(0, "#5a6fa8"); bg.addColorStop(1, "#b7a8d6");
    } else if (s.biome === "dark_forest") { bg.addColorStop(0, "#24332a"); bg.addColorStop(1, "#4e6652");
    } else if (s.biome === "bamboo_jungle") { bg.addColorStop(0, "#4e9ec4"); bg.addColorStop(1, "#b8e09e");
    } else if (s.biome === "mangrove_swamp") { bg.addColorStop(0, "#485947"); bg.addColorStop(1, "#7c9178");
    } else if (s.biome === "deep_dark") { bg.addColorStop(0, "#071014"); bg.addColorStop(1, "#122932");
    } else if (s.biome === "lush_caves") { bg.addColorStop(0, "#2d4c3e"); bg.addColorStop(1, "#5c8c64");
    } else {
      bg.addColorStop(0, "#4f9ad8");
      bg.addColorStop(1, "#b8e1ff");
    }
    cachedBg = bg;
    cachedBgKey = bgKey;
  }
  ctx.fillStyle = cachedBg;
  ctx.fillRect(0, 0, w, h);

  // 地下に入ったときの軽い薄暗さ
  if (caveFactor > 0 && caveFactor <= 0.6) {
    ctx.fillStyle = `rgba(10, 14, 24, ${caveFactor * 0.85})`;
    ctx.fillRect(0, 0, w, h);
  }

  // 本当に画面に映る範囲のタイルだけ描画（スマホ軽量化）
  const minTx = Math.floor(s.camX / TILE_SIZE) - 1;
  const maxTx = Math.ceil((s.camX + viewW) / TILE_SIZE) + 1;
  const minTy = Math.max(0, Math.floor(s.camY / TILE_SIZE) - 1);
  const maxTy = Math.min(CHUNK_HEIGHT - 1, Math.ceil((s.camY + viewH) / TILE_SIZE) + 1);
  const chunks = s.world.getVisibleChunks(s.camX, viewW);

  ctx.save();
  ctx.scale(SURVIVAL_ZOOM, SURVIVAL_ZOOM);
  ctx.translate(-Math.round(s.camX), -Math.round(s.camY));

  for (const chunk of chunks) {
    const basePx = chunk.cx * CHUNK_PX;
    const cachedChunk = getChunkRenderCache(chunk);
    if (cachedChunk) {
      const srcY = minTy * TILE_SIZE;
      const srcH = Math.min(CHUNK_HEIGHT * TILE_SIZE - srcY, (maxTy - minTy + 1) * TILE_SIZE);
      if (srcH > 0) {
        ctx.drawImage(cachedChunk.canvas, 0, srcY, CHUNK_PX, srcH, basePx, srcY, CHUNK_PX, srcH);
      }
      for (const portal of cachedChunk.portals) {
        if (portal.ty >= minTy && portal.ty <= maxTy) {
          drawPortalTile(ctx, basePx + portal.lx * TILE_SIZE, portal.ty * TILE_SIZE);
        }
      }
    } else {
      const baseTx = chunk.cx * CHUNK_WIDTH;
      const startLx = Math.max(0, minTx - baseTx);
      const endLx = Math.min(CHUNK_WIDTH - 1, maxTx - baseTx);
      if (startLx > endLx) continue;
      for (let ty = minTy; ty <= maxTy; ty++) {
        const py = ty * TILE_SIZE;
        const rowOffset = ty * CHUNK_WIDTH;
        for (let lx = startLx; lx <= endLx; lx++) {
          const block = chunk.blocks[rowOffset + lx];
          if (!block || block === "air") continue;
          drawTile(ctx, block, basePx + lx * TILE_SIZE, py);
        }
      }
    }
  }

  for (const d of s.drops) {
    const bob = Math.sin(d.age * 6) * 3;
    const dx = d.x - 8, dy = d.y - 8 + bob;
    const tex = getTileCanvas(d.type, 0);
    if (tex) {
      ctx.drawImage(tex, 0, 0, TILE_SIZE, TILE_SIZE, dx, dy, 16, 16);
    } else {
      const style = BLOCK_STYLES[d.type];
      ctx.fillStyle = style.fill; ctx.fillRect(dx, dy, 16, 16);
      if (style.top) { ctx.fillStyle = style.top; ctx.fillRect(dx, dy, 16, 5); }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 1.5;
    ctx.strokeRect(dx, dy, 16, 16);
  }
  // プレイヤー描画
  ctx.fillStyle = "#ff6b6b";
  ctx.fillRect(Math.round(s.x), Math.round(s.y), s.w, s.h);
  ctx.fillStyle = "#fff5f5";
  const eyeX = s.facing > 0 ? s.x + s.w - 9 : s.x + 4;
  ctx.fillRect(Math.round(eyeX), Math.round(s.y + 9), 5, 6);

  const ARMOR_FILL: Partial<Record<BlockType, string>> = {
    iron_helmet: "#cfd4db", iron_chestplate: "#cfd4db", iron_leggings: "#cfd4db", iron_boots: "#cfd4db",
    gold_helmet: "#f2cf45", gold_chestplate: "#f2cf45", gold_leggings: "#f2cf45", gold_boots: "#f2cf45",
    diamond_helmet: "#4fe0d2", diamond_chestplate: "#4fe0d2", diamond_leggings: "#4fe0d2", diamond_boots: "#4fe0d2",
  };
  const ARMOR_RECTS = [
    { part: "head", ry: -2, rh: 13 }, { part: "chest", ry: 13, rh: 11 },
    { part: "legs", ry: 24, rh: 8 }, { part: "feet", ry: 32, rh: 4 },
  ] as const;
  for (const { part, ry, rh } of ARMOR_RECTS) {
    const type = s.equipment[part];
    if (!type) continue;
    ctx.fillStyle = ARMOR_FILL[type] ?? "#cfd4db";
    ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) + ry, s.w + 2, rh);
  }

  if (s.hurtTimer > 0) {
    ctx.fillStyle = `rgba(255, 64, 64, ${Math.min(0.7, s.hurtTimer * 1.6)})`;
    ctx.fillRect(Math.round(s.x), Math.round(s.y), s.w, s.h);
  }

  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.4));
    ctx.fillStyle = p.color; ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // 左上のコンパクト情報ラベル（内容が変わったときだけ幅を測る）
  const posLabel = s.coordRight < 0 ? `左 ${Math.abs(s.coordRight)}` : `右 ${s.coordRight}`;
  const placeLabel = s.dimension === "nether"
    ? `ネザー｜${NETHER_BIOME_LABELS[s.netherBiome]}`
    : `サバイバル｜${BIOME_LABELS[s.biome]}`;
  const label = `${placeLabel}｜${posLabel}｜地下 ${s.depthTiles}マス｜シード ${s.seed}`;
  ctx.font = "600 12px system-ui, sans-serif";
  const padX = 10;
  if (label !== cachedLabel) {
    cachedLabel = label;
    cachedLabelW = ctx.measureText(label).width;
  }
  ctx.fillStyle = "rgba(10, 14, 24, 0.72)";
  ctx.fillRect(10, 10, cachedLabelW + padX * 2, 26);
  ctx.fillStyle = "#f4f7ff";
  ctx.fillText(label, 10 + padX, 27);

  if (s.noticeTimer > 0 && s.notice) {
    if (s.notice !== cachedNoticeText || Math.round(w) !== cachedNoticeCanvasW) {
      cachedNoticeText = s.notice;
      cachedNoticeCanvasW = Math.round(w);
      let noticeSize = 14;
      ctx.font = `700 ${noticeSize}px system-ui, sans-serif`;
      let noticeW = ctx.measureText(s.notice).width;
      while (noticeSize > 10 && noticeW + 28 > w - 20) {
        noticeSize -= 1;
        ctx.font = `700 ${noticeSize}px system-ui, sans-serif`;
        noticeW = ctx.measureText(s.notice).width;
      }
      cachedNoticeSize = noticeSize;
      cachedNoticeW = noticeW;
    }
    ctx.font = `700 ${cachedNoticeSize}px system-ui, sans-serif`;
    const nx = Math.max(10, (w - (cachedNoticeW + 28)) / 2);
    ctx.globalAlpha = Math.min(1, s.noticeTimer * 2);
    ctx.fillStyle = "rgba(60, 10, 14, 0.85)";
    ctx.fillRect(nx, 46, cachedNoticeW + 28, 32);
    ctx.fillStyle = "#ffe9e9";
    ctx.fillText(s.notice, nx + 14, 67);
    ctx.globalAlpha = 1;
  }
}


const SURVIVAL_SAVE_KEY = "nighthop_survival_save_v1";

interface SurvivalSaveData {
  v: 1;
  seed: number;
  x: number;
  y: number;
  facing: 1 | -1;
  selectedSlot: number;
  inventory: (InventorySlot | null)[];
  furnaceFuelLeft: number;
  chestContents?: [string, (InventorySlot | null)[]][];
  chestItemContents?: [string, (InventorySlot | null)[]][];
  nextChestId?: number;
  equipment?: { head: BlockType | null; chest: BlockType | null; legs: BlockType | null; feet: BlockType | null };
  placedSolidTiles: string[];
  edits: [number, number, BlockType][];
  dimension?: Dimension;
  overworldEdits?: [number, number, BlockType][];
  netherEdits?: [number, number, BlockType][];
  overworldReturn?: { x: number; y: number } | null;
  health?: number;
  hunger?: number; saturation?: number;
}

const BASE_BLOCK_TYPES = new Set<BlockType>(["chest", "furnace", "crafting_table"]);

/** 保存データ内の拠点設備・設置ブロックから拠点チャンクを検出し、隣接チャンクも保護 */
function collectProtectedChunks(data: Partial<SurvivalSaveData>): Set<number> {
  const counts = new Map<number, number>();
  const protectedChunks = new Set<number>();
  const mark = (cx: number) => {
    for (let d = -3; d <= 3; d++) protectedChunks.add(cx + d);
  };
  const edits = Array.isArray(data.overworldEdits) ? data.overworldEdits : data.edits;
  if (Array.isArray(edits)) for (const entry of edits) {
    if (!Array.isArray(entry) || entry.length < 3) continue;
    const [tx, , type] = entry;
    if (typeof tx === "number" && Number.isFinite(tx) && BASE_BLOCK_TYPES.has(type as BlockType)) mark(Math.floor(tx / CHUNK_WIDTH));
  }
  if (Array.isArray(data.placedSolidTiles)) for (const key of data.placedSolidTiles) {
    if (typeof key !== "string") continue;
    const tx = Number(key.split(",")[0]);
    if (!Number.isFinite(tx)) continue;
    const cx = Math.floor(tx / CHUNK_WIDTH), next = (counts.get(cx) ?? 0) + 1;
    counts.set(cx, next);
    if (next >= 5) mark(cx);
  }
  return protectedChunks;
}

function encodeEdits(map: Map<string, BlockType>): [number, number, BlockType][] {
  const edits: [number, number, BlockType][] = [];
  for (const [k, type] of map.entries()) {
    const [txStr, tyStr] = k.split(",");
    const tx = Number(txStr), ty = Number(tyStr);
    if (Number.isFinite(tx) && Number.isFinite(ty)) edits.push([tx, ty, type]);
  }
  return edits;
}

function applyEdits(world: SurvivalWorld, map: Map<string, BlockType>, entries: unknown): void {
  if (!Array.isArray(entries)) return;
  for (const entry of entries) {
    if (!Array.isArray(entry) || entry.length !== 3) continue;
    const [tx, ty, type] = entry as [unknown, unknown, unknown];
    if (typeof tx !== "number" || typeof ty !== "number" || typeof type !== "string" || !(type in BLOCK_LABELS)) continue;
    world.setBlockAtTile(tx, ty, type as BlockType);
    map.set(tileKey(tx, ty), type as BlockType);
  }
}

export function saveSurvivalState(s: SurvivalState): boolean {
  try {
    const data: SurvivalSaveData = {
      v: 1, seed: s.seed, x: s.x, y: s.y, facing: s.facing,
      selectedSlot: s.selectedSlot,
      inventory: s.inventory.map((slot) => (slot ? { type: slot.type, count: slot.count, ...(slot.chestId ? { chestId: slot.chestId } : {}) } : null)),
      furnaceFuelLeft: s.furnaceFuelLeft,
      chestContents: Array.from(s.chestContents.entries()),
      chestItemContents: Array.from(s.chestItemContents.entries()),
      nextChestId: s.nextChestId,
      equipment: { ...s.equipment },
      placedSolidTiles: Array.from(s.placedSolidTiles),
      edits: encodeEdits(s.editedTiles),
      dimension: s.dimension,
      overworldEdits: encodeEdits(s.overworldEdits),
      netherEdits: encodeEdits(s.netherEdits),
      overworldReturn: s.overworldReturn ? { ...s.overworldReturn } : null,
      health: s.health,
      hunger: s.hunger, saturation: s.saturation,
    };
    window.localStorage.setItem(SURVIVAL_SAVE_KEY, JSON.stringify(data));
    return true;
  } catch { return false; }
}

export function loadSurvivalState(): SurvivalState | null {
  try {
    const raw = window.localStorage.getItem(SURVIVAL_SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<SurvivalSaveData>;
    if (data.v !== 1 || typeof data.seed !== "number") return null;
    const s = createSurvivalState(data.seed);
    if (typeof data.x === "number") s.x = data.x;
    if (typeof data.y === "number") s.y = data.y;
    if (data.facing === 1 || data.facing === -1) s.facing = data.facing;
    if (typeof data.selectedSlot === "number") s.selectedSlot = Math.max(0, Math.min(INVENTORY_SIZE - 1, Math.floor(data.selectedSlot)));
    if (Array.isArray(data.inventory)) {
      s.inventory = Array.from({ length: INVENTORY_SIZE }, (_, i) => {
        const slot = data.inventory![i];
        return slot && typeof slot.count === "number" && slot.count > 0 && slot.type in BLOCK_LABELS
          ? { type: slot.type, count: Math.min(64, Math.floor(slot.count)), ...(slot.chestId ? { chestId: slot.chestId } : {}) }
          : null;
      });
    }
    if (typeof data.furnaceFuelLeft === "number" && data.furnaceFuelLeft > 0) s.furnaceFuelLeft = Math.floor(data.furnaceFuelLeft);
    for (const [source, target] of [[data.chestContents, s.chestContents], [data.chestItemContents, s.chestItemContents]] as const) {
      if (!Array.isArray(source)) continue;
      for (const [key, slots] of source) if (typeof key === "string" && Array.isArray(slots) && slots.length === CHEST_SIZE) target.set(key, slots.map((sl) => sl && typeof sl.count === "number" && sl.type in BLOCK_LABELS ? { type: sl.type, count: Math.min(64, Math.max(0, Math.floor(sl.count))) } : null));
    }
    if (typeof data.nextChestId === "number" && data.nextChestId > 0) s.nextChestId = Math.floor(data.nextChestId);
    if (data.equipment) {
      const eq = data.equipment;
      for (const part of ["head", "chest", "legs", "feet"] as const) {
        const t = eq[part];
        if (t && t in BLOCK_LABELS && isArmorItem(t)) s.equipment[part] = t;
      }
    }
    if (Array.isArray(data.placedSolidTiles)) s.placedSolidTiles = new Set(data.placedSolidTiles.filter((k) => typeof k === "string"));
    s.overworldWorld.setProtectedChunks(collectProtectedChunks(data));
    applyEdits(s.overworldWorld, s.overworldEdits, Array.isArray(data.overworldEdits) ? data.overworldEdits : data.edits);
    applyEdits(s.netherWorld, s.netherEdits, data.netherEdits);
    if (data.overworldReturn && typeof data.overworldReturn.x === "number" && typeof data.overworldReturn.y === "number") {
      s.overworldReturn = { x: data.overworldReturn.x, y: data.overworldReturn.y };
    }
    if (data.dimension === "nether") {
      s.dimension = "nether";
      s.world = s.netherWorld;
      s.editedTiles = s.netherEdits;
    }
    if (typeof data.health === "number" && Number.isFinite(data.health)) {
      s.health = Math.max(1, Math.min(MAX_HEALTH, data.health));
    }
    if (typeof data.hunger === "number") s.hunger = Math.max(0, Math.min(20, data.hunger));
    if (typeof data.saturation === "number") s.saturation = Math.max(0, Math.min(s.hunger, data.saturation));
    s.lastX = s.x;
    s.portalCooldown = 1.2;
    s.camX = s.x - 240;
    s.camY = Math.max(0, s.y - 220);
    s.depthTiles = Math.max(0, Math.floor(s.y / TILE_SIZE));
    s.coordRight = Number((s.x / RIGHT_COORD_SCALE).toFixed(1));
    s.inventoryVersion += 1;
    return s;
  } catch { return null; }
}

export function clearSurvivalSave(): void {
  try { window.localStorage.removeItem(SURVIVAL_SAVE_KEY); } catch { /* ignore */ }
}
