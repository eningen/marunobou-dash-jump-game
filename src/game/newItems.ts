// 追加アイテム（名前, 形, 色, 2色目）
type Def = readonly [string, string, string, string?];
const D = {
  paper: ["紙","sheet","#ecece4"], sugar_cane: ["サトウキビ","cane","#8fcf5a","#5a9438"], sugar: ["砂糖","dust","#f4f4f8"],
  map: ["地図","map","#d9c48e","#7a9a4a"], empty_map: ["白紙の地図","map","#d9c48e","#c0a870"], totem_of_undying: ["不死のトーテム","totem","#f0c830","#22b060"],
  compass: ["コンパス","dial","#a8a8b0","#d83030"], clock: ["時計","dial","#f0c830","#3858c8"], recovery_compass: ["リカバリーコンパス","dial","#285868","#40e0e0"],
  book: ["本","book","#8a4a24","#ecece4"], writable_book: ["本と羽根ペン","book","#8a4a24","#202028"], enchanted_book: ["エンチャントの本","book","#7a2a8a","#f0c830"],
  feather: ["羽根","feather","#e8e8f0","#a0a0b0"], leather: ["革","hide","#b86830"], rabbit_hide: ["ウサギの皮","hide","#c89868"],
  bone: ["骨","bone","#ece8d0"], bone_meal: ["骨粉","dust","#e4e4d4"], flint: ["火打石","gem","#484850"],
  gunpowder: ["火薬","dust","#707078"], slime_ball: ["スライムボール","ball","#70c850","#a8f088"], ender_pearl: ["エンダーパール","ball","#187868","#50d8b8"],
  ender_eye: ["エンダーアイ","ball","#50a848","#104028"], blaze_rod: ["ブレイズロッド","rod","#f8b820"], blaze_powder: ["ブレイズパウダー","dust","#f89818"],
  ghast_tear: ["ガストの涙","egg","#d8f0f0"], magma_cream: ["マグマクリーム","ball","#d87820","#f8e040"], nether_star: ["ネザースター","star","#e8f4ff"],
  nether_brick: ["ネザーレンガ(アイテム)","ingot","#4a2028"], brick: ["レンガ","ingot","#b85838"], clay_ball: ["粘土玉","ball","#9ca4b0"],
  snowball: ["雪玉","ball","#eef6ff"], egg: ["卵","egg","#e8d0a8"], ink_sac: ["イカスミ","ball","#282838","#585870"],
  glow_ink_sac: ["輝くイカスミ","ball","#30a8a0","#90f8e0"], spider_eye: ["クモの目","ball","#a82838","#f06070"], rotten_flesh: ["腐った肉","meat","#98683a","#6a8a38"],
  gold_nugget: ["金塊","dust","#f8cc20"], netherite_scrap: ["ネザライトの欠片","gem","#6a4a42"], netherite_ingot: ["ネザライトインゴット","ingot","#484048"],
  prismarine_shard: ["プリズマリンの欠片","gem","#68b8a8"], prismarine_crystals: ["プリズマリンクリスタル","dust","#c8f0e0"], nautilus_shell: ["オウムガイの殻","ball","#e0b890","#a86848"],
  heart_of_the_sea: ["海洋の心","ball","#1868b8","#60e0f0"], echo_shard: ["残響の欠片","gem","#105060"], honeycomb: ["ハニカム","hide","#f0a818"],
  phantom_membrane: ["ファントムの皮膜","wing","#d0c8b0"], turtle_scute: ["カメのウロコ","shield","#48b848"], armadillo_scute: ["アルマジロのウロコ","shield","#b87868"],
  shulker_shell: ["シュルカーの殻","shield","#986898"], dragon_breath: ["ドラゴンブレス","bottle","#d868c8"], experience_bottle: ["エンチャントの瓶","bottle","#c8f048"],
  glass_bottle: ["ガラス瓶","bottle","#b8d8e8"], honey_bottle: ["ハチミツ入りの瓶","bottle","#f8a818"], bowl: ["ボウル","bowl","#8a5a30","#5a3818"],
  bucket: ["バケツ","bucket","#c0c0c8","#686870"], water_bucket: ["水入りバケツ","bucket","#c0c0c8","#3870e8"], lava_bucket: ["溶岩入りバケツ","bucket","#c0c0c8","#f86818"],
  milk_bucket: ["ミルク入りバケツ","bucket","#c0c0c8","#f8f8f8"], bow: ["弓","bow","#8a5a28","#e0e0e0"], arrow: ["矢","arrow","#8a5a28","#c8c8d0"],
  crossbow: ["クロスボウ","bow","#5a4030","#a0a0a8"], trident: ["トライデント","fork","#48a898"], fishing_rod: ["釣り竿","arrow","#8a5a28","#d83838"],
  shears: ["ハサミ","shears","#c8c8d0","#787880"], shield: ["盾","shield","#9a6a38"], spyglass: ["望遠鏡","rod","#c87848"],
  name_tag: ["名札","sheet","#d8c8a0"], saddle: ["サドル","hide","#8a4020"], lead: ["リード","ring","#b89060"],
  elytra: ["エリトラ","wing","#9898a8"], mace: ["メイス","bone","#585868"], brush: ["ブラシ","arrow","#c87848","#e8d0a0"],
  goat_horn: ["ヤギの角","feather","#c8b898","#605040"], firework_rocket: ["ロケット花火","rod","#d83838"], fire_charge: ["ファイヤーチャージ","ball","#383028","#f89020"],
  end_crystal: ["エンドクリスタル","gem","#d898e8"], glowstone_dust: ["グロウストーンダスト","dust","#f8d860"], wheat_seeds: ["小麦の種","seeds","#58a030"],
  beetroot_seeds: ["ビートルートの種","seeds","#a89058"], melon_seeds: ["スイカの種","seeds","#383028"], pumpkin_seeds: ["カボチャの種","seeds","#e8d8a0"],
  cocoa_beans: ["カカオ豆","seeds","#8a4a20"], kelp: ["昆布","cane","#488830","#306020"], item_frame: ["額縁","frame","#8a5a30","#c89060"],
  painting: ["絵画","frame","#8a5a30","#58a8e0"], oak_sign: ["看板","sign","#b88850","#6a4a28"], oak_boat: ["ボート","boat","#a87840"],
  minecart: ["トロッコ","boat","#a0a0a8"], armor_stand: ["防具立て","totem","#b88850","#989898"], candle: ["ろうそく","candle","#e8d8b0","#f89820"],
  flower_pot: ["植木鉢","bucket","#b05838","#5a3820"], music_disc: ["レコード","ring","#282830"], white_dye: ["白色の染料","dust","#f8f8f8"],
  red_dye: ["赤色の染料","dust","#c83028"], blue_dye: ["青色の染料","dust","#3848b8"], yellow_dye: ["黄色の染料","dust","#f8d828"],
  green_dye: ["緑色の染料","dust","#587818"], black_dye: ["黒色の染料","dust","#282830"],
  // ここから食べ物
  beetroot: ["ビートルート","ball","#a82840","#58a030"], sweet_berries: ["スイートベリー","seeds","#c82838"], dried_kelp: ["乾燥した昆布","hide","#384828"],
  chorus_fruit: ["コーラスフルーツ","ball","#8a5a8a","#c898c8"], golden_carrot: ["金のニンジン","arrow","#f8c020","#58a030"], glistering_melon_slice: ["きらめくスイカ","meat","#e83838","#f8d040"],
  mushroom_stew: ["キノコシチュー","bowl","#8a5a30","#d0a070"], beetroot_soup: ["ビートルートスープ","bowl","#8a5a30","#b82838"], rabbit_stew: ["ウサギシチュー","bowl","#8a5a30","#d88830"],
  raw_cod: ["生鱈","fish","#c0a078"], cooked_cod: ["焼き鱈","fish","#e8d0a8"], raw_salmon: ["生鮭","fish","#c84838"],
  cooked_salmon: ["焼き鮭","fish","#e08048"], tropical_fish: ["熱帯魚","fish","#f88018"], pufferfish: ["フグ","fish","#f0c838"],
  raw_rabbit: ["生の兎肉","meat","#e8a898","#f8e0d0"], cooked_rabbit: ["焼き兎肉","meat","#a86028","#e8b070"], poisonous_potato: ["青くなったジャガイモ","egg","#a8b848"],
  enchanted_golden_apple: ["エンチャントされた金のリンゴ","ball","#f8b820","#f870f8"],
} satisfies Record<string, Def>;

export type NewItemId = keyof typeof D;
export const NEW_IDS = Object.keys(D) as NewItemId[];
const all = <T,>(f: (d: Def) => T) => Object.fromEntries(NEW_IDS.map((id) => [id, f(D[id])])) as Record<NewItemId, T>;
export const NEW_LABELS = all((d) => d[0]);
export const NEW_STYLES = all((d) => ({ fill: d[2], solid: false, breakable: false }));
// 満腹度と隠し満腹度（本家の値）
export const NEW_FOOD = Object.fromEntries(("beetroot:1:1.2 sweet_berries:2:0.4 dried_kelp:1:0.6 chorus_fruit:4:2.4 golden_carrot:6:14.4 " +
  "mushroom_stew:6:7.2 beetroot_soup:6:7.2 rabbit_stew:10:12 raw_cod:2:0.4 cooked_cod:5:6 raw_salmon:2:0.4 cooked_salmon:6:9.6 " +
  "tropical_fish:1:0.2 pufferfish:1:0.2 raw_rabbit:3:1.8 cooked_rabbit:5:6 poisonous_potato:2:1.2 rotten_flesh:4:0.8 spider_eye:2:3.2 " +
  "enchanted_golden_apple:4:9.6").split(" ").map((e) => { const [id, h, s] = e.split(":"); return [id!, { hunger: Number(h), sat: Number(s) }]; }));

// 形：1=本体 2=かざり。ふち・光・かげは自動でつける
const SHAPES: Record<string, string> = {
  sheet: "/..11111111/..11111111/..11111111/..11111111/..11111111/..11111111/..11111111/..11111111",
  cane: "...11...11/...22...11/...11...22/...11...11/...11.2.11/...2211.11/...11...22/...11...11/...11...11/...22...11",
  dust: "////.....1/....111/...11111.1/..1111111/.111111111/.111111111",
  map: "/.1111111111/.1122111111/.1222211111/.1122112211/.1111122221/.1111112211/.1221111111/.1111111111/.1111111111",
  totem: "....1111/...111111/...121121/...111111/.11111111 11/.11.1111.11/.....11/....1111/....1111/....1..1",
  dial: "/....1111/..11111111/.111111 2111/.11111 21111/.1111 2 11111/.1112111111/.1111111111/..11111111/....1111",
  book: "/..1111111/..11111111/..11221111/..11111111/..11111111/..11111111/..22222222/...1111111",
  feather: "........11/.......111/......1121/.....1121/....1121/...1121/...121/..211/..2/.2",
  hide: "/..11....11/..111111 11/...111111/..11111111/..11111111/...111111/..111..111/..11....11",
  bone: ".......11/.......1111/.......1111/......111/.....111/....111/...111/.1111/.1111/...11",
  gem: "/......11/.....1111/....11111/...111111/..111111/..11111/..1111/..11",
  ball: "//....1111/..11221111/..12211111/.1121111111/.1111111111/..11111111/..11111111/....1111",
  rod: "/.........11/........111/.......111/......111/.....111/....111/...111/..111/..11",
  egg: "/.....11/....1111/...111111/...111111/..11111111/..11111111/..11111111/...111111/....1111",
  star: ".....11/.....11/....1111/..11111111/111111111111/..11111111/...111111/...111111/..111..111/..1......1",
  ingot: "////.....111111/...11111111/.1111111111/.11111111/.111111",
  meat: "/...111111/..11122111/.1112211111/.1111111111/.111111111/..1111111/...11111",
  bottle: "....2222/.....11/.....11/....1111/...111111/..11111111/..11111111/..11111111/...111111",
  bucket: "//..22222222/.1222222221/.1111111111/.1111111111/..11111111/..11111111/...111111/...111111",
  bowl: "////..22222222/.1222222221/.1111111111/..11111111/...111111",
  bow: "....111/......112/.......12 1/........21/.......2.11/......2..11/.....2...11/....2...11/...2...11/..2..111/.21111",
  arrow: ".........22/.........222/........122/.......11/......11/.....11/....11/...11/.211/.22",
  fork: ".......1.1.1/.......11111/........111/.......111/......11/.....11/....11/...11/..11/.11",
  shears: "/.11.....11/.111...111/..111.111/...11111/....222/...22.22/.222...222/.2.2...2.2/.222...222",
  shield: "/..11111111/..11111111/..11122111/..11122111/..11111111/..11111111/...111111/....1111/.....11",
  ring: "//....1111/..11111111/.111....111/.11..22..11/.11..22..11/.111....111/..11111111/....1111",
  fish: "//.......1/.1...1111/.11.111111/..11111112 1/..11111111 1/.11.111111/.1...1111",
  wing: "/.111....111/.1111..1111/.11111 11111/.1111..1111/.111....111/.11......11/.11......11/.1........1",
  seeds: "//....11/....11...11/.........11/..11/..11...11/.......11/....11/....11..11/........11",
  frame: "/.1111111111/.1222222221/.1222222221/.1222222221/.1222222221/.1222222221/.1222222221/.1111111111",
  sign: "/.1111111111/.1222222221/.1111111111/.1222222221/.1111111111/.....22/.....22/.....22",
  boat: "////.1........1/.11......11/.111111111 1/..11111111/...111111",
  candle: ".....2/....222/.....2/....111/....111/....111/....111/....111/....111",
};

export function paintNewItem(block: string, rect: (c: string, x: number, y: number, w: number, h: number) => void): boolean {
  const d = (D as Record<string, Def>)[block];
  if (!d) return false;
  const rows = SHAPES[d[1]]!.split("/").map((r) => r.replace(/ /g, ""));
  const at = (x: number, y: number) => { const c = rows[y]?.[x]; return c === "1" || c === "2" ? c : ""; };
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
    const c = at(x, y), px = 2 + x * 3, py = 2 + y * 3;
    if (!c) {
      if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) rect("#1c1410", px, py, 3, 3);
      continue;
    }
    rect(c === "2" ? d[3] ?? d[2] : d[2], px, py, 3, 3);
    // 左上は明るく、右下は暗く、表面にはざらつき
    const shade = !at(x - 1, y) || !at(x, y - 1) ? "rgba(255,255,255,.45)"
      : !at(x + 1, y) || !at(x, y + 1) ? "rgba(0,0,0,.35)" : (x * 7 + y * 13) % 5 === 0 ? "rgba(0,0,0,.14)" : "";
    if (shade) rect(shade, px, py, 3, 3);
  }
  return true;
}

// レシピ（段は / で区切る。+ は置き場所が自由）
export const R: [NewItemId | "cookie" | "bookshelf", number, string][] = [
  ["sugar", 1, "sugar_cane"], ["paper", 3, "sugar_cane sugar_cane sugar_cane"], ["book", 1, "paper+paper+paper+leather"],
  ["bookshelf", 1, "plank plank plank/book book book/plank plank plank"], ["writable_book", 1, "book+feather+ink_sac"],
  ["compass", 1, ". iron_ingot ./iron_ingot redstone iron_ingot/. iron_ingot ."], ["clock", 1, ". gold_ingot ./gold_ingot redstone gold_ingot/. gold_ingot ."],
  ["empty_map", 1, "paper paper paper/paper compass paper/paper paper paper"], ["bone_meal", 3, "bone"], ["blaze_powder", 2, "blaze_rod"],
  ["ender_eye", 1, "ender_pearl+blaze_powder"], ["magma_cream", 1, "slime_ball+blaze_powder"], ["fire_charge", 3, "gunpowder+blaze_powder+coal"],
  ["gold_nugget", 9, "gold_ingot"], ["bowl", 4, "plank . plank/. plank ."], ["bucket", 1, "iron_ingot . iron_ingot/. iron_ingot ."],
  ["glass_bottle", 3, "glass . glass/. glass ."], ["bow", 1, ". stick string/stick . string/. stick string"], ["arrow", 4, "flint/stick/feather"],
  ["fishing_rod", 1, ". . stick/. stick string/stick . string"], ["shears", 1, ". iron_ingot/iron_ingot ."], ["shield", 1, "plank iron_ingot plank/plank plank plank/. plank ."],
  ["spyglass", 1, "amethyst_shard/copper_ingot/copper_ingot"], ["item_frame", 1, "stick stick stick/stick leather stick/stick stick stick"],
  ["minecart", 1, "iron_ingot . iron_ingot/iron_ingot iron_ingot iron_ingot"], ["oak_boat", 1, "plank . plank/plank plank plank"],
  ["netherite_ingot", 1, "netherite_scrap+netherite_scrap+netherite_scrap+netherite_scrap+gold_ingot+gold_ingot+gold_ingot+gold_ingot"],
  ["golden_carrot", 1, "gold_nugget gold_nugget gold_nugget/gold_nugget carrot gold_nugget/gold_nugget gold_nugget gold_nugget"],
  ["cookie", 8, "wheat cocoa_beans wheat"],
];

type Slot = { type: string; count: number } | null;
export function newRecipe(grid: Slot[], size: number) {
  const used = grid.filter((g) => g && g.count > 0) as { type: string; count: number }[];
  if (!used.length) return null;
  const at = grid.flatMap((g, i) => (g && g.count > 0 ? [[Math.floor(i / size), i % size] as const] : []));
  const r0 = Math.min(...at.map((p) => p[0])), r1 = Math.max(...at.map((p) => p[0]));
  const c0 = Math.min(...at.map((p) => p[1])), c1 = Math.max(...at.map((p) => p[1]));
  const have = used.map((u) => u.type).sort().join("+");
  const shape = Array.from({ length: r1 - r0 + 1 }, (_, y) => Array.from({ length: c1 - c0 + 1 }, (_, x) =>
    grid[(r0 + y) * size + c0 + x]?.type ?? ".").join(" ")).join("/");
  const hit = R.find(([, , s]) => (s.includes("+") ? s.split("+").sort().join("+") === have : s === shape));
  if (!hit) return null;
  const sets = Math.min(...used.map((u) => u.count));
  return { type: hit[0], count: sets * hit[1], consumePerSlot: sets };
}

// チェストの空きマスにおまけを入れる（もとの中身の確率は変わらない）
export function addBonus(slots: ({ type: NewItemId; count: number } | unknown)[], key: string, seed: number): void {
  let h = seed | 0;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const next = () => { h = (Math.imul(h, 1664525) + 1013904223) | 0; return (h >>> 0) / 4294967296; };
  const put = (type: NewItemId, count: number) => { const i = slots.findIndex((v) => !v); if (i >= 0) slots[i] = { type, count }; };
  for (let n = 3; n > 0; n--) put(NEW_IDS[Math.floor(next() * NEW_IDS.length)]!, 1 + Math.floor(next() * 3));
  if (next() < 0.5) put("sugar_cane", 3 + Math.floor(next() * 6));
  if (next() < 0.05) put("totem_of_undying", 1);
}
