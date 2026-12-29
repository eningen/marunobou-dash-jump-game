// サバイバルワールドの村（シード値で決まる）
import type { BiomeType, BlockType } from "./survivalTerrain";

const W = 16, H = 64;
export const VILLAGE_REGION_CHUNKS = 8;

function rand(a: number, b: number, seed: number): number {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// 128マスの区画ごとに、70%の確率で村が1つ。場所は区画の中でバラバラ
export function villageStartChunk(region: number, seed: number): number | null {
  if (rand(region, 1, seed) >= 0.7) return null;
  return region * VILLAGE_REGION_CHUNKS + 1 + Math.floor(rand(region, 2, seed) * 4);
}

// 本家で村ができるバイオーム（平原・砂漠・雪原・山岳・サバンナ・タイガ）。
// 森・桜の林・ジャングル・沼地・荒野・キノコ島・洞窟バイオームには村ができない
const STYLE: Partial<Record<BiomeType, { wall: BlockType; roof: BlockType; flat?: boolean }>> = {
  plains: { wall: "plank_wall", roof: "plank" },
  desert: { wall: "sandstone_wall", roof: "sandstone", flat: true },
  snow: { wall: "snow_wall", roof: "spruce_plank" },
  mountains: { wall: "spruce_wall", roof: "spruce_plank" },
  taiga: { wall: "spruce_wall", roof: "spruce_plank" },
  savanna: { wall: "acacia_planks", roof: "acacia_log", flat: true },
};

export function canHaveVillage(biome: BiomeType): boolean {
  return STYLE[biome] !== undefined;
}

type Put = (x: number, y: number, t: BlockType) => void;
export type ChestKind = "house" | "smith" | "butcher";

function build(biome: BiomeType, g: number, put: Put, chest: (x: number, y: number, k: ChestKind) => void): void {
  const st = STYLE[biome]!;
  const foundation: BlockType = biome === "desert" ? "sandstone" : "cobblestone";
  const house = (x: number, kind: ChestKind) => {
    const wall: BlockType = st.wall, roof: BlockType = kind === "smith" ? "stone" : st.roof;
    for (let i = 0; i < 7; i++) put(x + i, g, foundation);
    for (let dy = 2; dy <= 5; dy++) { put(x, g - dy, wall); put(x + 6, g - dy, wall); }
    put(x + 6, g - 1, wall);
    [7, 7, 5, 3, 1].forEach((w, row) => {
      for (let i = 0; i < w; i++) put(x + (7 - w) / 2 + i, g - 6 - row, roof);
    });
    put(x + 5, g - 1, "crafting_table"); put(x + 5, g - 2, "furnace"); chest(x + 5, g - 3, kind);
  };
  const farm = (x: number, crop: BlockType) => {
    for (let i = 0; i < 5; i++) { put(x + i, g - 1, crop); put(x + i, g, "dirt"); }
  };
  // 井戸（本家の村の井戸＝集会所と同じく、丸石の台座に水を張り、柵の柱で丸石の屋根を支える）
  const well = (x: number) => {
    // 屋根：丸石のハーフブロックを2段
    for (let i = 0; i < 4; i++) put(x + 1 + i, g - 5, "cobblestone_slab");
    for (let i = 0; i < 6; i++) put(x + i, g - 4, "cobblestone_slab");
    // 柱：オークのフェンス
    for (const px of [x + 1, x + 4]) {
      for (let y = g - 3; y <= g - 1; y++) put(px, y, "oak_fence");
    }
    // 丸石の縁と、2マス幅・深さ2マスの水面
    put(x + 1, g, "cobblestone"); put(x + 4, g, "cobblestone");
    put(x + 1, g + 1, "cobblestone"); put(x + 4, g + 1, "cobblestone");
    put(x + 2, g, "water"); put(x + 3, g, "water");
    put(x + 2, g + 1, "water"); put(x + 3, g + 1, "water");
    put(x + 1, g + 2, "cobblestone"); put(x + 4, g + 2, "cobblestone");
    put(x + 2, g + 2, "mossy_cobblestone"); put(x + 3, g + 2, "mossy_cobblestone");
  };
  house(2, "house");
  farm(10, "wheat");
  well(17);
  house(25, "smith");
  house(35, "butcher");
  put(16, g - 1, "melon"); put(23, g - 1, "pumpkin");
  farm(43, "potato");
}

export function placeVillage(
  cx: number, seed: number, blocks: BlockType[], surfaceY: number[],
  biomeOf: (cx: number) => BiomeType, heightOf: (x: number, biome: BiomeType) => number,
): void {
  const start = villageStartChunk(Math.floor(cx / VILLAGE_REGION_CHUNKS), seed);
  if (start === null || cx < start || cx > start + 2) return;
  const biome = biomeOf(start + 1);
  if (!STYLE[biome]) return;
  const originX = start * W;
  const g = heightOf(originX + 24, biome);
  const offset = (cx - start) * W;
  const put: Put = (x, y, t) => {
    const lx = x - offset;
    if (lx >= 0 && lx < W && y >= 0 && y < H) blocks[y * W + lx] = t;
  };
  // 地面を平らにする
  for (let x = offset; x < offset + W; x++) {
    for (let y = 0; y < g; y++) put(x, y, "air");
    put(x, g, biome === "desert" ? "sand" : biome === "snow" ? "snow" : "grass");
    for (let y = g + 1; y <= g + 3; y++) put(x, y, biome === "desert" ? "sand" : "dirt");
    surfaceY[x - offset] = g;
  }
  build(biome, g, put, (x, y) => put(x, y, "chest"));
}

// 本家Java版の重み。このゲームにないアイテムは null（ハズレ枠）にして確率を保つ
type Entry = [BlockType | null, number, number?, number?];
const HOUSE: Record<string, Entry[]> = {
  plains: [["potato", 10, 1, 7], ["bread", 10, 1, 4], ["apple", 10, 1, 5], ["emerald", 2, 1, 4], [null, 11]],
  desert: [["wheat", 10, 1, 7], ["bread", 10, 1, 4], ["cactus", 10, 1, 4], ["emerald", 1, 1, 3], [null, 5]],
  snow: [["potato", 10, 1, 7], ["bread", 10, 1, 4], ["snow", 4], ["furnace", 1], ["emerald", 1, 1, 4], [null, 27]],
  mountains: [["potato", 10, 1, 7], ["bread", 10, 1, 4], ["emerald", 2, 1, 4], [null, 32]],
  taiga: [["potato", 10, 1, 7], ["bread", 10, 1, 4], ["apple", 10, 1, 5], ["spruce_plank", 8, 1, 6], ["emerald", 1, 1, 3], [null, 20]],
  savanna: [["wheat", 10, 1, 7], ["bread", 10, 1, 4], ["acacia_planks", 8, 1, 6], ["emerald", 2, 1, 3], [null, 20]],
};
const SMITH: Entry[] = [
  ["diamond", 3, 1, 3], ["iron_ingot", 10, 1, 5], ["gold_ingot", 5, 1, 3], ["bread", 15, 1, 3], ["apple", 15, 1, 3],
  ["iron_pickaxe", 5], ["iron_sword", 5], ["iron_chestplate", 5], ["iron_helmet", 5], ["iron_leggings", 5],
  ["iron_boots", 5], ["obsidian", 5, 3, 7], [null, 11],
];

const BUTCHER: Entry[] = [
  ["raw_porkchop", 6, 1, 3], ["raw_beef", 6, 1, 3], ["raw_mutton", 6, 1, 3], ["raw_chicken", 6, 1, 3],
  ["wheat", 6, 1, 3], ["carrot", 4, 1, 4], ["cookie", 3, 1, 4], ["emerald", 1], [null, 3],
];

// その座標が村のチェストなら中身を作る。違えば null
export function villageLoot(
  tx: number, ty: number, seed: number, size: number,
  biomeOf: (cx: number) => BiomeType, heightOf: (x: number, biome: BiomeType) => number,
): ({ type: BlockType; count: number } | null)[] | null {
  const start = villageStartChunk(Math.floor(Math.floor(tx / W) / VILLAGE_REGION_CHUNKS), seed);
  if (start === null) return null;
  const biome = biomeOf(start + 1);
  if (!STYLE[biome]) return null;
  let kind: ChestKind | null = null;
  build(biome, heightOf(start * W + 24, biome), () => {}, (x, y, k) => { if (start * W + x === tx && y === ty) kind = k; });
  if (!kind) return null;

  let n = 0;
  const next = () => rand(tx * 64 + ty, ++n, seed + 4099);
  const table = kind === "butcher" ? BUTCHER : kind === "smith" ? SMITH : HOUSE[biome]!;
  const total = table.reduce((s, e) => s + e[1], 0);
  const slots: ({ type: BlockType; count: number } | null)[] = Array.from({ length: size }, () => null);
  const rolls = 3 + Math.floor(next() * 6); // 3〜8回抽選
  for (let i = 0; i < rolls; i++) {
    let r = next() * total;
    const hit = table.find((e) => (r -= e[1]) < 0);
    if (!hit || !hit[0]) continue;
    const [type, , min = 1, max = min] = hit;
    const empty = slots.map((v, j) => (v ? -1 : j)).filter((j) => j >= 0);
    slots[empty[Math.floor(next() * empty.length)]!] = { type, count: min + Math.floor(next() * (max - min + 1)) };
  }
  return slots;
}
