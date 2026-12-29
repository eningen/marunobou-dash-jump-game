// 追加レシピ（本家と同じ並べ方）
import type { BlockType } from "./survivalTerrain";
import type { CraftRecipeResult, InventorySlot } from "./survivalMode";

export const K: Record<string, string> = {
  P: "plank", S: "stick", I: "iron_ingot", N: "iron_nugget", G: "gold_ingot", C: "coal|coal_ore", T: "torch",
  R: "redstone", A: "amethyst_shard", g: "glass", t: "string", s: "stone", c: "cobblestone", q: "quartz",
  d: "dirt", v: "gravel", u: "soul_sand", L: "wood|birch_log|jungle_log|acacia_log|dark_oak_log|cherry_log|mangrove_log|spruce_wall",
  a: "apple", w: "wheat", m: "melon_slice", o: "moss_block", M: "mud", b: "stone_bricks", i: "ice", j: "packed_ice",
  H: "hay_block", e: "diorite", n: "sand", r: "red_sand", x: "sandstone", y: "deepslate", z: "polished_deepslate",
  Z: "deepslate_bricks", k: "blackstone", K: "polished_blackstone", D: "granite", E: "andesite",
};

// [できるもの, 個数, 形（/で段を区切る）]
export const SHAPED: [BlockType, number, string][] = [
  ["torch", 4, "C/S"], ["lantern", 1, "NNN/NTN/NNN"], ["chain", 1, "N/I/N"], ["iron_ingot", 1, "NNN/NNN/NNN"],
  ["soul_campfire", 1, ".S./SuS/LLL"], ["ladder", 3, "S.S/SSS/S.S"], ["oak_fence", 3, "PSP/PSP"],
  ["rail", 16, "I.I/ISI/I.I"], ["note_block", 1, "PPP/PRP/PPP"], ["white_wool", 1, "tt/tt"], ["tinted_glass", 2, ".A./AgA/.A."],
  ["stone_bricks", 4, "ss/ss"], ["cobblestone_slab", 6, "ccc"], ["diorite", 2, "cq/qc"],
  ["polished_granite", 4, "DD/DD"], ["polished_diorite", 4, "ee/ee"], ["polished_andesite", 4, "EE/EE"],
  ["sandstone", 1, "nn/nn"], ["red_sandstone", 1, "rr/rr"], ["cut_sandstone", 4, "xx/xx"],
  ["polished_deepslate", 4, "yy/yy"], ["deepslate_bricks", 4, "zz/zz"], ["deepslate_tiles", 4, "ZZ/ZZ"],
  ["polished_blackstone", 4, "kk/kk"], ["polished_blackstone_bricks", 4, "KK/KK"],
  ["coarse_dirt", 4, "dv/vd"], ["golden_apple", 1, "GGG/GaG/GGG"], ["hay_block", 1, "www/www/www"],
  ["melon", 1, "mmm/mmm/mmm"], ["amethyst_block", 1, "AA/AA"], ["moss_carpet", 3, "oo"],
  ["packed_ice", 1, "iii/iii/iii"], ["blue_ice", 1, "jjj/jjj/jjj"],
];
// 置き場所が自由なレシピ
export const FREE: [BlockType, number, string][] = [
  ["iron_nugget", 9, "I"], ["wheat", 9, "H"], ["granite", 1, "eq"], ["andesite", 2, "ec"],
  ["mossy_stone_bricks", 1, "bo"], ["mossy_cobblestone", 1, "co"], ["packed_mud", 1, "Mw"],
];

export function extraRecipe(grid: (InventorySlot | null)[], size: 2 | 3): CraftRecipeResult | null {
  const cells = grid.map((g) => (g && g.count > 0 ? g.type : null));
  const used = grid.filter((g): g is InventorySlot => !!g && g.count > 0);
  if (!used.length) return null;
  const is = (type: string | null, key: string) => !!type && K[key]!.split("|").includes(type);
  const done = (type: BlockType, n: number): CraftRecipeResult => {
    const sets = Math.min(...used.map((u) => u.count));
    return { type, count: sets * n, consumePerSlot: sets };
  };
  // 材料がある部分だけを切り出して形をくらべる
  const at = cells.flatMap((t, i) => (t ? [[Math.floor(i / size), i % size] as const] : []));
  const r0 = Math.min(...at.map((p) => p[0])), r1 = Math.max(...at.map((p) => p[0]));
  const c0 = Math.min(...at.map((p) => p[1])), c1 = Math.max(...at.map((p) => p[1]));
  for (const [type, n, shape] of SHAPED) {
    const rows = shape.split("/");
    if (rows.length !== r1 - r0 + 1 || rows[0]!.length !== c1 - c0 + 1) continue;
    const ok = rows.every((row, y) => [...row].every((key, x) => {
      const t = cells[(r0 + y) * size + c0 + x] ?? null;
      return key === "." ? !t : is(t, key);
    }));
    if (ok) return done(type, n);
  }
  for (const [type, n, keys] of FREE) {
    const rest = used.map((u) => u.type as string);
    if (rest.length === keys.length && [...keys].every((key) => {
      const i = rest.findIndex((t) => is(t, key));
      if (i >= 0) rest.splice(i, 1);
      return i >= 0;
    })) return done(type, n);
  }
  return null;
}

// どの木の板材でも使えるように。丸石は道具とかまどでは石の代わりになる
export function asBasic(grid: (InventorySlot | null)[]): (InventorySlot | null)[] | null {
  const tool = grid.some((g) => g?.type === "stick") || grid.filter(Boolean).length === 8;
  let changed = false;
  const out = grid.map((g) => {
    const type: BlockType | null = !g ? null : g.type.endsWith("_planks") || g.type === "spruce_plank" ? "plank"
      : tool && g.type === "cobblestone" ? "stone" : null;
    if (!g || !type) return g;
    changed = true;
    return { ...g, type };
  });
  return changed ? out : null;
}
