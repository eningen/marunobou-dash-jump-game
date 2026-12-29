// 見分けやすいリアル模様
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;
const table = (text: string) => Object.fromEntries(text.trim().split(/\s+/).map((e) => { const [id, ...c] = e.split(":"); return [id!, c.map((v) => "#" + v)]; }));

const ORE = table("coal:222222:555555 iron:d8a988:f6d5bc copper:c8704a:48b890 gold:f8c820:fff3a0 redstone:d81818:ff7070 lapis:1c48b0:5c90f0 diamond:38dcd0:d8fffa emerald:18c050:a0ffc0 nether_quartz:e8e0d8:ffffff");
const LOG = table("wood:6b4a28:4a3018 spruce_wall:3c2814:261708 birch_log:e4e4dc:303030 jungle_log:5a4418:8a7430 acacia_log:6a6258:a85830 dark_oak_log:35240f:1c1206 cherry_log:3c1c28:a86878 mangrove_log:58302a:7a5030 crimson_stem:6a2038:e04858 warped_stem:1c4850:30c8b0");
const PLANK = table("plank:b88c50:7a5a30 spruce_plank:75532e:4a321a birch_planks:d0bc80:a08c58 jungle_planks:a87858:744c34 acacia_planks:b05c30:7a3818 dark_oak_planks:46301a:281808 cherry_planks:e4b4b0:b87c80 mangrove_planks:783830:4c1c18 crimson_planks:703050:481830 warped_planks:2c7068:184840");
const WOOL = table("white:ececec light_gray:9a9a94 gray:464c50 black:1c1c20 brown:74482a red:a82c28 orange:ee7818 yellow:f8c828 lime:70b818 green:546c1c cyan:168890 light_blue:3cb0d8 blue:34389c purple:7c2cac magenta:bc48b0 pink:ec90ac");
const CLAY = table("terracotta:985c44 white_terracotta:d0b0a0 orange_terracotta:a05428 yellow_terracotta:b88424 brown_terracotta:4c3424 red_terracotta:8c3c30 blue_terracotta:4a3c5c light_gray_terracotta:866a60 cyan_terracotta:585c5c pink_terracotta:a04c50 purple_terracotta:764656");
const BRICK = table("stone_bricks:808080:505050 mossy_stone_bricks:74806a:3c6c28 cracked_stone_bricks:767676:3a3a3a deepslate_bricks:4c4c52:26262a deepslate_tiles:38383e:18181c polished_blackstone_bricks:343038:141216 nether_bricks:341a1e:180a0c red_nether_bricks:581014:240406 prismarine_bricks:64a89c:2c6c64 end_bricks:dce0a0:a8ac70");
const ROCK = table("stone:828282:6a6a6a:989898 cobblestone:7c7c7c:4c4c4c:a8a8a8 mossy_cobblestone:6c7c5c:3c6420:949c88 granite:9c6c58:74483a:c49884 diorite:c8c8c8:787878:f4f4f4 andesite:8a8a8c:68686c:b0b0aa deepslate:505056:36363c:6c6c74 tuff:6c6e64:4c5048:8c8c80 calcite:e0e0dc:c4c8c4:f8f8f4 basalt:525258:303036:76767e blackstone:2c262e:141016:4c4450 netherrack:703030:4c1818:984848 gravel:847c7c:585050:b4aca8 dirt:866044:5c3c28:a87c58 coarse_dirt:74523a:3c2818:989088");
const POLISH = table("polished_granite:a87460:d0a08c polished_diorite:c4c4c8:f8f8f8 polished_andesite:86888a:b4b6b8 polished_deepslate:48484e:74747c polished_blackstone:343038:5c5664 smooth_basalt:48484e:66666c");

// アイテム：10×10のドット絵
const ITEM: Record<string, [string, string[]]> = {
  ender_pearl: ["...oooo.../.ooAAAAoo./.oABBAAAo./oABCBAAAAo/oABBAAAAAo/oAAAADDAAo/oAAADDDDAo/.oAADDDAo./.ooAAAAoo./...oooo...", ["0b4c44", "2ac0a4", "b0fff0", "06302c"]],
  ender_eye: ["...oooo.../.ooAAAAoo./.oABBBBAo./oABBCCBBAo/oABCDDCBAo/oABCDDCBAo/oABBCCBBAo/.oABBBBAo./.ooAAAAoo./...oooo...", ["2c6c2c", "7cd050", "d8f860", "081808"]],
  slime_ball: ["........../..oooooo../.oBBAAAAo./oBCBAAAAAo/oBBADDAAAo/oAAADDAAAo/oAAAAAAAAo/.oAAAABAo./..oooooo../..........", ["6cc04c", "a8e888", "eaffe0", "3c8c28"]],
  magma_cream: ["...oooo.../.ooAABAoo./.oBAAABAo./oAABCBAAAo/oAAACCAABo/oBAACCBAAo/oABBAACAAo/.oAAAABAo./.ooABAAoo./...oooo...", ["583010", "f08018", "ffe850", "000000"]],
  heart_of_the_sea: ["...oooo.../.ooAAAAoo./.oABBBAAo./oABCCBBAAo/oABCDCBAAo/oABBCCBAAo/oAABBBAAAo/.oAAAAAAo./.ooAAAAoo./...oooo...", ["0c3c80", "1c84d0", "60e0e8", "ffffff"]],
  spider_eye: ["........../.....ooo../....oABAo./..oooAAAo./.oAACAooo./oACBCAAo../oACCAAAo../oAAAAADo../.oAADDo.../..oooo....", ["a01c34", "f05060", "ffc0c0", "500818"]],
  ink_sac: ["....oo..../...oCCo.../....oo..../..ooAAoo../.oABBAAAo./oABAAAAAAo/oAAAAAAADo/oAAAAAADDo/.oAAADDDo./..oooooo..", ["242432", "606080", "a8885c", "101018"]],
  nether_star: ["....oo..../....BB..../...oBBo.../oooBCCBooo/oABCCCCBAo/.oABCCBAo./..oBCCBo../..oBAABo../.oAo..oAo./.o......o.", ["a8b8d8", "e8f0ff", "ffffff", "000000"]],
};
const DUST: Record<string, string> = { gunpowder: "#6c6c74", sugar: "#f8f8fc", bone_meal: "#e0e0cc", redstone: "#d01818", glowstone_dust: "#f8d050", blaze_powder: "#f89010" };

export function paintReal(block: string, rect: Rect): boolean {
  const all = (c: string) => rect(c, 0, 0, 40, 40);
  const dots = (c: string, n: number, w: number, seed: number) => {
    for (let i = 0; i < n; i++) rect(c, ((i * 17 + seed * 7) % 37), ((i * 29 + i * i + seed * 11) % 37), w, 3);
  };
  const ore = ORE[block.replace(/^deepslate_|_ore$/g, "").replace(/_ore$/, "")];
  if (ore && block.endsWith("_ore")) {
    const deep = block.startsWith("deepslate_"), nether = block.startsWith("nether_");
    all(nether ? "#703030" : deep ? "#505056" : "#828282");
    dots(nether ? "#4c1818" : deep ? "#36363c" : "#6a6a6a", 22, 5, 3);
    const name = block.replace("deepslate_", "");
    const form: [number, number] = /diamond|emerald/.test(name) ? [6, 9] : /coal/.test(name) ? [10, 7] : /redstone|lapis/.test(name) ? [4, 4] : /quartz/.test(name) ? [3, 10] : [8, 6];
    for (const [x, y] of [[4, 5], [24, 3], [15, 17], [3, 27], [27, 24], [17, 31]] as const) {
      rect("#2a2420", x - 1, y - 1, form[0] + 2, form[1] + 2);
      rect(ore[0]!, x, y, form[0], form[1]); rect(ore[1]!, x, y, Math.ceil(form[0] / 2), 3);
      if (/redstone|lapis/.test(name)) { rect(ore[0]!, x + 5, y + 4, 4, 4); }
    }
    return true;
  }
  const log = LOG[block];
  if (log) {
    all(log[0]!);
    if (block === "birch_log") for (const [x, y] of [[2, 5], [22, 11], [8, 20], [26, 27], [4, 34]] as const) rect(log[1]!, x, y, 12, 3);
    else for (let x = 3; x < 40; x += 7) { rect(log[1]!, x, 0, 3, 40); rect(log[1]!, x - 3, (x * 3) % 34, 4, 3); }
    rect("rgba(0,0,0,.3)", 34, 0, 6, 40); rect("rgba(255,255,255,.18)", 0, 0, 4, 40);
    return true;
  }
  const plank = PLANK[block];
  if (plank) {
    all(plank[0]!);
    for (let y = 0; y < 40; y += 10) {
      rect(plank[1]!, 0, y + 8, 40, 2); rect(plank[1]!, (y * 3 + 9) % 36, y, 2, 8);
      rect(plank[1]!, (y * 7 + 3) % 28, y + 3, 10, 1); rect("#2a2420", (y * 3 + 13) % 36, y + 2, 2, 2);
    }
    return true;
  }
  const wool = block.endsWith("_wool") ? WOOL[block.slice(0, -5)] : undefined;
  if (wool) {
    all(wool[0]!);
    for (let y = 0; y < 40; y += 5) for (let x = (y % 10) / 2; x < 40; x += 8) { rect("rgba(255,255,255,.25)", x, y, 4, 2); rect("rgba(0,0,0,.22)", x + 3, y + 2, 4, 2); }
    return true;
  }
  const clay = CLAY[block];
  if (clay) {
    all(clay[0]!);
    for (let y = 6; y < 40; y += 12) for (let x = 0; x < 40; x += 10) rect("rgba(0,0,0,.12)", x, y + ((x / 10) % 2) * 3, 10, 3);
    return true;
  }
  const brick = BRICK[block];
  if (brick) {
    all(brick[0]!);
    const h = block.includes("tiles") ? 10 : 13;
    for (let y = 0, r = 0; y < 40; y += h, r++) {
      rect("rgba(255,255,255,.18)", 0, y, 40, 2); rect(brick[1]!, 0, y + h - 2, 40, 2);
      for (let x = r % 2 ? 6 : 24; x < 40; x += 26) rect(brick[1]!, x, y, 2, h);
    }
    if (block.startsWith("mossy")) dots(brick[1]!, 16, 5, 5);
    if (block.startsWith("cracked")) for (let i = 0; i < 12; i++) rect("#222222", 8 + i * 2, 4 + i * 3 - (i % 3), 3, 4);
    return true;
  }
  const rock = ROCK[block];
  if (rock) {
    all(rock[0]!);
    if (block.includes("cobblestone") || block === "gravel") {
      for (const [x, y, w, h] of [[1, 1, 17, 12], [20, 2, 18, 9], [2, 15, 11, 12], [15, 13, 15, 14], [32, 13, 7, 13], [1, 29, 19, 10], [22, 29, 16, 10]] as const) {
        rect(rock[1]!, x, y, w, h); rect(rock[2]!, x, y, w - 2, h - 2); rect(rock[0]!, x + 2, y + 2, w - 4, h - 4);
      }
      if (block.startsWith("mossy")) dots("#3c6420", 18, 5, 2);
    } else if (block === "basalt") for (let x = 2; x < 40; x += 9) { rect(rock[1]!, x, 0, 3, 40); rect(rock[2]!, x + 3, 0, 2, 40); }
    else { dots(rock[1]!, 24, 4, 1); dots(rock[2]!, 18, 3, 8); }
    return true;
  }
  const pol = POLISH[block];
  if (pol) {
    all(pol[0]!); rect(pol[1]!, 0, 0, 40, 3); rect(pol[1]!, 0, 0, 3, 40); rect("rgba(0,0,0,.4)", 0, 37, 40, 3); rect("rgba(0,0,0,.4)", 37, 0, 3, 40);
    for (let i = 0; i < 12; i++) rect(pol[1]!, 8 + i * 2, 28 - i * 2, 3, 3);
    return true;
  }
  const item = ITEM[block];
  if (item) {
    item[0].split("/").forEach((row, y) => [...row].forEach((ch, x) => {
      const c = ch === "o" ? "#140c0c" : ch === "." ? "" : "#" + item[1]["ABCD".indexOf(ch)];
      if (c) rect(c, x * 4, y * 4, 4, 4);
    }));
    return true;
  }
  const dust = DUST[block];
  if (dust) {
    for (let y = 0; y < 6; y++) rect("#140c0c", 14 - y * 3, 12 + y * 4, 12 + y * 6, 6);
    for (let y = 0; y < 6; y++) rect(dust, 16 - y * 3, 14 + y * 4, 8 + y * 6, 4);
    for (let i = 0; i < 14; i++) rect(i % 2 ? "rgba(255,255,255,.6)" : "rgba(0,0,0,.3)", 10 + ((i * 13) % 20), 18 + ((i * 7) % 18), 2, 2);
    return true;
  }
  return false;
}
