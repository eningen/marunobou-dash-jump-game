// 本家Minecraft由来の追加ブロック（バイオーム・キャンプ場・今後のMOB用）
// 見た目は itemArt.ts の pattern ごとの描き分けに使う
import type { BlockStyle } from "./survivalTerrain";

export type ExtraBlockPattern =
  | "log"
  | "planks"
  | "leaves"
  | "ore"
  | "wool"
  | "brick"
  | "tiles"
  | "smooth"
  | "terracotta"
  | "crystal"
  | "ice"
  | "glass"
  | "campfire"
  | "lantern"
  | "chain"
  | "bookshelf"
  | "ladder"
  | "mushroom"
  | "petals"
  | "speckle"
  | "hay"
  | "fence"
  | "item"
  | "bamboo" | "glow_berries" | "mangrove_roots" | "sculk" | "sculk_sensor" | "sculk_catalyst";

export interface ExtraBlockDef {
  label: string;
  fill: string;
  top: string;
  solid: boolean;
  breakable: boolean;
  pattern: ExtraBlockPattern;
}

const block = (
  label: string,
  fill: string,
  top: string,
  solid: boolean,
  breakable: boolean,
  pattern: ExtraBlockPattern,
): ExtraBlockDef => ({ label, fill, top, solid, breakable, pattern });

export const EXTRA_BLOCKS = {
  // 樹木（原木・板材・葉）
  spruce_leaves: block("トウヒの葉", "#2f6b45", "#3d8253", false, true, "leaves"),
  birch_log: block("白樺の原木", "#e3ded2", "#cfc7b6", true, true, "log"),
  birch_planks: block("白樺の板材", "#d8c58f", "#e6d7a8", true, true, "planks"),
  birch_leaves: block("白樺の葉", "#5d8f43", "#79ad57", false, true, "leaves"),
  jungle_log: block("ジャングルの原木", "#5a7a3a", "#6f9149", true, true, "log"),
  jungle_planks: block("ジャングルの板材", "#a87b55", "#bd9069", true, true, "planks"),
  jungle_leaves: block("ジャングルの葉", "#3f8a3c", "#56a64e", false, true, "leaves"),
  acacia_log: block("アカシアの原木", "#6d6357", "#857a6b", true, true, "log"),
  acacia_planks: block("アカシアの板材", "#b05c33", "#c87244", true, true, "planks"),
  acacia_leaves: block("アカシアの葉", "#6f8f3a", "#88a94c", false, true, "leaves"),
  dark_oak_log: block("ダークオークの原木", "#3d2c1c", "#4f3924", true, true, "log"),
  dark_oak_planks: block("ダークオークの板材", "#4a3320", "#5c412a", true, true, "planks"),
  dark_oak_leaves: block("ダークオークの葉", "#2f6a2e", "#3f8238", false, true, "leaves"),
  cherry_log: block("桜の原木", "#3a2630", "#4e3340", true, true, "log"),
  cherry_planks: block("桜の板材", "#e2b4b4", "#f2cdd0", true, true, "planks"),
  cherry_leaves: block("桜の葉", "#e88fb0", "#f7b3cd", false, true, "leaves"),
  mangrove_log: block("マングローブの原木", "#5a3a2e", "#71493a", true, true, "log"),
  mangrove_planks: block("マングローブの板材", "#a04b3c", "#b95b49", true, true, "planks"),
  mangrove_leaves: block("マングローブの葉", "#4f8a3b", "#65a34d", false, true, "leaves"),
  crimson_planks: block("深紅の板材", "#6a2739", "#7f3146", true, true, "planks"),
  warped_planks: block("歪んだ板材", "#2a6a6e", "#367f84", true, true, "planks"),

  // 石・建材
  stone_bricks: block("石レンガ", "#737a84", "#8a919b", true, true, "brick"),
  mossy_stone_bricks: block("苔むした石レンガ", "#6b7a6b", "#8fa184", true, true, "brick"),
  cracked_stone_bricks: block("ひび割れた石レンガ", "#6e757e", "#858c96", true, true, "brick"),
  chiseled_stone_bricks: block("模様入りの石レンガ", "#737a84", "#9aa1ab", true, true, "tiles"),
  deepslate_bricks: block("深層石レンガ", "#3b4047", "#4d535c", true, true, "brick"),
  deepslate_tiles: block("深層石タイル", "#343940", "#464c55", true, true, "tiles"),
  polished_deepslate: block("磨かれた深層石", "#40454d", "#565c66", true, true, "smooth"),
  polished_granite: block("磨かれた花崗岩", "#9a6a5a", "#b3857a", true, true, "smooth"),
  polished_diorite: block("磨かれた閃緑岩", "#c2c2c5", "#dcdcde", true, true, "smooth"),
  polished_andesite: block("磨かれた安山岩", "#84868a", "#9b9da1", true, true, "smooth"),
  calcite: block("方解石", "#d6d4cc", "#eae8e0", true, true, "smooth"),
  dripstone_block: block("鍾乳石ブロック", "#8b6a56", "#a5836c", true, true, "speckle"),
  smooth_basalt: block("滑らかな玄武岩", "#44464d", "#585b64", true, true, "smooth"),
  blackstone: block("黒石", "#2c2730", "#3d3743", true, true, "speckle"),
  polished_blackstone: block("磨かれた黒石", "#35303a", "#48424e", true, true, "smooth"),
  polished_blackstone_bricks: block("磨かれた黒石レンガ", "#2f2a34", "#443e4a", true, true, "brick"),
  gilded_blackstone: block("金メッキの黒石", "#3a2f2a", "#f2c536", true, true, "ore"),
  prismarine: block("プリズマリン", "#4f8f86", "#6bb3a6", true, true, "tiles"),
  prismarine_bricks: block("プリズマリンれんが", "#5a9c92", "#77c0b2", true, true, "brick"),
  dark_prismarine: block("暗いプリズマリン", "#2f5f5c", "#3f7a75", true, true, "tiles"),
  sea_lantern: block("シーランタン", "#a9dcd3", "#dcf7f2", true, true, "crystal"),
  amethyst_block: block("アメジストブロック", "#8a5fc4", "#b68ce6", true, true, "crystal"),
  budding_amethyst: block("芽生えたアメジスト", "#9470c9", "#d0b1f5", true, true, "crystal"),
  amethyst_cluster: block("アメジストの塊", "#a67cd9", "#e3ccff", false, true, "crystal"),

  // 鉱石・素材
  copper_ore: block("銅鉱石", "#727882", "#e07a4a", true, true, "ore"),
  deepslate_coal_ore: block("深層石の石炭鉱石", "#3c4149", "#202329", true, true, "ore"),
  deepslate_iron_ore: block("深層石の鉄鉱石", "#3c4149", "#d4b49a", true, true, "ore"),
  deepslate_gold_ore: block("深層石の金鉱石", "#3c4149", "#f5c542", true, true, "ore"),
  deepslate_diamond_ore: block("深層石のダイヤ鉱石", "#3c4149", "#4ae8f5", true, true, "ore"),
  deepslate_copper_ore: block("深層石の銅鉱石", "#3c4149", "#e07a4a", true, true, "ore"),
  deepslate_redstone_ore: block("深層石のレッドストーン鉱石", "#3c4149", "#e33a3a", true, true, "ore"),
  deepslate_lapis_ore: block("深層石のラピスラズリ鉱石", "#3c4149", "#3f63d6", true, true, "ore"),
  deepslate_emerald_ore: block("深層石のエメラルド鉱石", "#3c4149", "#22c764", true, true, "ore"),
  redstone_ore: block("レッドストーン鉱石", "#6c737d", "#e33a3a", true, true, "ore"),
  lapis_ore: block("ラピスラズリ鉱石", "#6c737d", "#3f63d6", true, true, "ore"),
  emerald_ore: block("エメラルド鉱石", "#6c737d", "#22c764", true, true, "ore"),
  nether_quartz_ore: block("ネザー水晶鉱石", "#6e2a2a", "#efe6da", true, true, "ore"),
  ancient_debris: block("古代の残骸", "#5a4438", "#8a6b56", true, true, "log"),
  raw_copper: block("銅の原石", "#b96f45", "#e59a6a", false, false, "item"),
  copper_ingot: block("銅インゴット", "#c9734a", "#f2a67a", false, false, "item"),
  lapis_lazuli: block("ラピスラズリ", "#2c4bb5", "#6f8ff0", false, false, "item"),
  redstone: block("レッドストーンダスト", "#b81f1f", "#ff5a5a", false, false, "item"),
  quartz: block("ネザー水晶", "#e8dfd2", "#ffffff", false, false, "item"),
  amethyst_shard: block("アメジストの欠片", "#9a6fd0", "#d9bbff", false, false, "item"),
  coal: block("石炭", "#23262b", "#3c4149", false, false, "item"),

  // 自然・氷・キノコ
  ice: block("氷", "#9fc9ec", "#c9e6fb", true, true, "ice"),
  packed_ice: block("氷塊", "#8fb8e0", "#b4d6f5", true, true, "ice"),
  blue_ice: block("青氷", "#6aa4e0", "#9cc9f7", true, true, "ice"),
  powder_snow: block("粉雪", "#eef5fc", "#ffffff", false, true, "speckle"),
  pointed_dripstone: block("鍾乳石", "#9c7c66", "#c0a088", false, true, "crystal"),
  podzol: block("ポドゾル", "#6a4c2a", "#7d5a30", true, true, "speckle"),
  mycelium: block("菌糸", "#6b5a54", "#8f7d84", true, true, "speckle"),
  rooted_dirt: block("根付いた土", "#7a5838", "#8f7b64", true, true, "speckle"),
  mud: block("泥", "#4a3b35", "#5c4a43", true, true, "speckle"),
  packed_mud: block("固めた泥", "#5c4638", "#6f5645", true, true, "brick"),
  clay: block("粘土", "#9aa3b2", "#b6bfcc", true, true, "speckle"),
  red_sand: block("赤い砂", "#c06a3a", "#d98554", true, true, "speckle"),
  red_sandstone: block("赤い砂岩", "#a8552c", "#c9733f", true, true, "speckle"),
  smooth_sandstone: block("滑らかな砂岩", "#cfae72", "#e6cc94", true, true, "smooth"),
  cut_sandstone: block("切り込み入りの砂岩", "#c7a569", "#e0c68e", true, true, "tiles"),
  moss_block: block("苔ブロック", "#5b8f3a", "#7ab052", true, true, "wool"),
  moss_carpet: block("苔カーペット", "#5b8f3a", "#7ab052", false, true, "leaves"),
  azalea_leaves: block("ツツジの葉", "#3f7a3a", "#5a9a4d", false, true, "leaves"),
  flowering_azalea_leaves: block("花咲くツツジの葉", "#4f8a4a", "#f0a6c8", false, true, "leaves"),
  pink_petals: block("桜の花びら", "#f2a9c4", "#ffd3e6", false, true, "petals"),
  red_mushroom_block: block("赤いキノコブロック", "#b3342e", "#ddd9d1", true, true, "mushroom"),
  brown_mushroom_block: block("茶色のキノコブロック", "#8a6a45", "#b99b70", true, true, "mushroom"),
  mushroom_stem: block("キノコの柄", "#d9cfbd", "#efe7d6", true, true, "smooth"),

  // ネザー
  nether_bricks: block("ネザーレンガ", "#3a1d24", "#5c2f3c", true, true, "brick"),
  red_nether_bricks: block("赤いネザーレンガ", "#4a1218", "#74202b", true, true, "brick"),
  chiseled_nether_bricks: block("模様入りのネザーレンガ", "#3a1d24", "#6b3545", true, true, "tiles"),
  nether_brick_fence: block("ネザーレンガのフェンス", "#3a1d24", "#6b3545", false, true, "fence"),
  magma_block: block("マグマブロック", "#4a1f10", "#ff7a1f", true, true, "ore"),
  soul_soil: block("ソウルソイル", "#4b3a2f", "#634c3b", true, true, "speckle"),
  shroomlight: block("シュルームライト", "#e08a2e", "#ffd27a", true, true, "crystal"),
  crying_obsidian: block("泣く黒曜石", "#211434", "#9a4dff", true, true, "ore"),

  // キャンプ・装飾
  campfire: block("焚き火", "#5a3a1e", "#ff9c2e", false, true, "campfire"),
  soul_campfire: block("魂の焚き火", "#3a2f2a", "#6fd7ff", false, true, "campfire"),
  barrel: block("樽", "#8a6234", "#a87c48", true, true, "planks"),
  hay_block: block("干し草の俵", "#c9a83a", "#e3c95a", true, true, "hay"),
  lantern: block("ランタン", "#3d4048", "#ffcf6a", false, true, "lantern"),
  chain: block("鎖", "#6e737c", "#a9aeb7", false, true, "chain"),
  glass: block("ガラス", "#bfe0f2", "#e3f4ff", true, true, "glass"),
  tinted_glass: block("色付きガラス", "#3a3a44", "#5f5f6e", true, true, "glass"),
  bookshelf: block("本棚", "#9e7343", "#b8875a", true, true, "bookshelf"),
  note_block: block("音符ブロック", "#6f4a2a", "#4a3020", true, true, "planks"),
  ladder: block("はしご", "#a67542", "#d4a66a", false, true, "ladder"),
  composter: block("コンポスター", "#7a5a34", "#4f3b20", true, true, "planks"),
  beehive: block("養蜂箱", "#c99a4a", "#e3b96a", true, true, "planks"),

  // 色付きの羊毛
  white_wool: block("白い羊毛", "#e9ecef", "#ffffff", true, true, "wool"),
  light_gray_wool: block("薄灰色の羊毛", "#9a9da3", "#b4b8bf", true, true, "wool"),
  gray_wool: block("灰色の羊毛", "#4a4d52", "#5f636a", true, true, "wool"),
  black_wool: block("黒い羊毛", "#26282c", "#3a3d43", true, true, "wool"),
  brown_wool: block("茶色の羊毛", "#6a4a2e", "#84603c", true, true, "wool"),
  red_wool: block("赤い羊毛", "#b0342c", "#d1483f", true, true, "wool"),
  orange_wool: block("オレンジの羊毛", "#d97a26", "#f09a45", true, true, "wool"),
  yellow_wool: block("黄色い羊毛", "#e3c53a", "#f5dd6a", true, true, "wool"),
  lime_wool: block("黄緑の羊毛", "#8cc23a", "#a8dc56", true, true, "wool"),
  green_wool: block("緑の羊毛", "#4a7a2e", "#5f9a3c", true, true, "wool"),
  cyan_wool: block("青緑の羊毛", "#2e8a8f", "#48a8ad", true, true, "wool"),
  light_blue_wool: block("水色の羊毛", "#6a9fd0", "#8cbbe8", true, true, "wool"),
  blue_wool: block("青い羊毛", "#35489a", "#4a63bf", true, true, "wool"),
  purple_wool: block("紫の羊毛", "#6a3a9a", "#8449bf", true, true, "wool"),
  magenta_wool: block("赤紫の羊毛", "#b03a9a", "#cf52b8", true, true, "wool"),
  pink_wool: block("ピンクの羊毛", "#e391b0", "#f7b0cc", true, true, "wool"),

  // 色付きのテラコッタ（荒野の地層）
  white_terracotta: block("白いテラコッタ", "#d7cbc2", "#ebe0d8", true, true, "terracotta"),
  yellow_terracotta: block("黄色いテラコッタ", "#b8913a", "#cfa94f", true, true, "terracotta"),
  brown_terracotta: block("茶色のテラコッタ", "#4d3423", "#654733", true, true, "terracotta"),
  red_terracotta: block("赤いテラコッタ", "#8f3a2a", "#a84a36", true, true, "terracotta"),
  light_gray_terracotta: block("薄灰色のテラコッタ", "#8a7a72", "#a39088", true, true, "terracotta"),
  cyan_terracotta: block("青緑のテラコッタ", "#565b83", "#6b70a0", true, true, "terracotta"),
  pink_terracotta: block("ピンクのテラコッタ", "#a85656", "#bd6c6c", true, true, "terracotta"),
  purple_terracotta: block("紫のテラコッタ", "#764a61", "#8c5c76", true, true, "terracotta"),
  bamboo: block("竹", "#4f9a3a", "#78c94e", false, true, "bamboo"),
  glow_berries: block("グロウベリー", "#3d7a36", "#ffcf54", false, true, "glow_berries"),
  mangrove_roots: block("マングローブの根", "#4d3524", "#6b4b33", false, true, "mangrove_roots"),
  sculk: block("スカルク", "#0f2027", "#2cd4cf", true, true, "sculk"),
  sculk_sensor: block("スカルクセンサー", "#0f333a", "#3ef2e6", false, true, "sculk_sensor"),
  sculk_catalyst: block("スカルクカタリスト", "#0f2027", "#d8d4be", true, true, "sculk_catalyst"),
} as const satisfies Record<string, ExtraBlockDef>;

export type ExtraBlockType = keyof typeof EXTRA_BLOCKS;

export const EXTRA_BLOCK_STYLES = Object.fromEntries(
  Object.entries(EXTRA_BLOCKS).map(([name, def]) => [
    name,
    { fill: def.fill, top: def.top, solid: def.solid, breakable: def.breakable } satisfies BlockStyle,
  ]),
) as Record<ExtraBlockType, BlockStyle>;

export const EXTRA_BLOCK_LABELS = Object.fromEntries(
  Object.entries(EXTRA_BLOCKS).map(([name, def]) => [name, def.label]),
) as Record<ExtraBlockType, string>;

export function getExtraBlockDef(name: string): ExtraBlockDef | undefined {
  return (EXTRA_BLOCKS as Record<string, ExtraBlockDef>)[name];
}
