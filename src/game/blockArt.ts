// 描き直し（ブロックとダイヤ）
type Rect = (c: string, x: number, y: number, w: number, h: number) => void;
const O = "#140c0c";

export function paintBlockFix(id: string, r: Rect): boolean {
  const all = (c: string) => r(c, 0, 0, 40, 40);
  const speck = (c: string, n: number, s: number, w = 3) => { for (let i = 0; i < n; i++) r(c, (i * 17 + s) % 37, (i * 29 + i * i + s) % 37, w, w); };
  const bevel = () => { r("rgba(255,255,255,.35)", 0, 0, 40, 3); r("rgba(255,255,255,.35)", 0, 0, 3, 40); r("rgba(0,0,0,.4)", 0, 37, 40, 3); r("rgba(0,0,0,.4)", 37, 0, 3, 40); };
  // 宝石の結晶（下が広く、先がとがる）
  const gem = (x: number, y: number, w: number, h: number, c: string[]) => {
    for (let i = 0; i < h; i++) {
      const half = Math.max(1, Math.round(i < w / 2 ? i + 1 : w / 2));
      r(O, x - half - 1, y + i - 1, half * 2 + 2, 3);
    }
    for (let i = 0; i < h; i++) { const half = Math.max(1, Math.round(i < w / 2 ? i + 1 : w / 2)); r(c[1]!, x - half, y + i, half, 1); r(c[2]!, x, y + i, half, 1); }
    r(c[0]!, x - 1, y + 2, 2, h - 5);
  };
  const DIA = ["#ffffff", "#80f8e8", "#18a8a8"], AME = ["#f8e0ff", "#c890f8", "#7840b8"];

  const polish = ({ polished_granite: "#a8705c", polished_diorite: "#c8c8cc", polished_andesite: "#848688", polished_deepslate: "#4a4a52", polished_blackstone: "#363038" } as Record<string, string>)[id];
  if (polish) { // 鏡のように磨いた4枚の石板
    all(polish);
    speck("rgba(255,255,255,.14)", 22, 5); speck("rgba(0,0,0,.16)", 22, 21);
    for (const x of [0, 20]) for (const y of [0, 20]) {
      r("rgba(255,255,255,.4)", x + 1, y + 1, 18, 2); r("rgba(255,255,255,.3)", x + 1, y + 1, 2, 18);
      r("rgba(0,0,0,.45)", x, y + 18, 20, 2); r("rgba(0,0,0,.45)", x + 18, y, 2, 20);
      for (let i = 0; i < 7; i++) r("rgba(255,255,255,.22)", x + 4 + i, y + 11 - i, 3, 2);
    }
  } else if (id === "magma_block") { // 黒い岩の間を流れる溶岩
    all("#481808");
    speck("#2c0c04", 24, 7, 5); speck("#6c2408", 16, 2);
    for (const path of [[0, 9, 9, 12, 14, 7, 24, 10, 31, 5, 40, 9], [0, 28, 7, 24, 17, 29, 25, 23, 33, 28, 40, 26], [14, 7, 17, 18, 12, 26, 15, 40], [31, 5, 28, 16, 33, 28, 30, 40]])
      for (const [w, c] of [[5, "#c83808"], [3, "#f87808"], [1, "#ffe850"]] as const)
        for (let k = 0; k + 3 < path.length; k += 2) for (let i = 0; i <= 12; i++)
          r(c, path[k]! + ((path[k + 2]! - path[k]!) * i) / 12 - w / 2, path[k + 1]! + ((path[k + 3]! - path[k + 1]!) * i) / 12 - w / 2, w, w);
  } else if (id === "dripstone_block") {
    all("#846450");
    for (let y = 3; y < 40; y += 7) for (let x = 0; x < 40; x += 4) { const d = (x * 3 + y) % 5; r("#5c4234", x, y + d, 4, 2); r("#a88870", x, y + d + 2, 4, 1); }
    speck("#b89880", 14, 9, 2); bevel();
  } else if (id === "pointed_dripstone") { // とがった鍾乳石
    for (let y = 0; y < 38; y++) { const w = Math.max(1, Math.round(13 * (1 - y / 38)) + (y % 8 < 2 ? 1 : 0)); r(O, 19 - w, y, w * 2 + 2, 2); r("#a88870", 20 - w, y, w, 1); r("#6c5040", 20, y, w, 1); if (y % 8 === 2) r("#c8a890", 20 - w, y, w * 2, 1); }
  } else if (id === "red_mushroom_block" || id === "brown_mushroom_block") {
    const red = id === "red_mushroom_block";
    all(red ? "#c01c18" : "#96704c");
    speck(red ? "#901010" : "#745234", 24, 4, 4); speck(red ? "#e84038" : "#b08c64", 14, 15);
    if (red) for (const [x, y, s] of [[4, 5, 9], [25, 3, 7], [17, 18, 11], [3, 28, 7], [30, 27, 8]] as const) { r("#d8c8b0", x, y + 1, s, s - 2); r("#d8c8b0", x + 1, y, s - 2, s); r("#fff8e8", x + 1, y + 1, s - 3, s - 3); }
    bevel();
  } else if (id === "mushroom_stem") {
    all("#d8d0bc");
    for (let x = 2; x < 40; x += 6) { r("#b4a890", x, (x * 3) % 9, 2, 30); r("#f4f0e0", x + 2, (x * 5) % 11, 2, 26); } speck("#a09478", 10, 8, 2);
  } else if (id === "amethyst_block" || id === "budding_amethyst") { // 結晶の面が集まったブロック
    all("#8a58c0");
    for (let y = 0; y < 40; y += 10) for (let x = 0; x < 40; x += 10) {
      const k = (x / 10 + (y / 10) * 3) % 4;
      for (let i = 0; i < 10; i++) { r(["#a878e0", "#7848a8", "#c098f0", "#9060c8"][k]!, x, y + i, 10 - i, 1); r(["#6c3c98", "#b888e8", "#8050b0", "#583080"][k]!, x + 10 - i, y + i, i, 1); }
    }
    for (const [x, y] of [[7, 6], [28, 14], [13, 29], [33, 33]] as const) { r("#ffffff", x, y - 2, 1, 5); r("#ffffff", x - 2, y, 5, 1); }
    if (id === "budding_amethyst") { r("#2c1448", 12, 12, 16, 16); gem(20, 13, 8, 14, AME); }
  } else if (id === "amethyst_cluster") {
    gem(8, 16, 9, 20, AME); gem(31, 13, 9, 23, AME); gem(20, 3, 13, 33, AME); gem(13, 25, 6, 11, AME); gem(27, 27, 6, 9, AME);
    r(O, 2, 35, 36, 5); r("#5c3480", 3, 36, 34, 3);
  } else if (id === "amethyst_shard") {
    gem(20, 3, 16, 34, AME);
  } else if (id === "diamond") { // カットされた宝石
    const row = (y: number) => (y < 14 ? 10 + (y - 6) : Math.round(18 * (1 - (y - 14) / 23)));
    for (let y = 6; y < 37; y++) r(O, 18 - row(y), y - 1, row(y) * 2 + 4, 3);
    for (let y = 6; y < 37; y++) { const w = row(y); r("#38d8d0", 20 - w, y, w * 2, 1); r("#b0fff4", 20 - w, y, w * 0.6, 1); r("#148c98", 20 + w * 0.4, y, w * 0.6, 1); }
    r("#e0fffc", 13, 8, 14, 5); r("#80f0e8", 4, 14, 32, 2); r("#ffffff", 12, 17, 3, 8); r("#ffffff", 26, 5, 2, 8); r("#ffffff", 23, 8, 8, 2);
  } else if (id === "sea_lantern") { // 枠の中で光る水色の結晶
    all("#5c8c8c");
    r("#c8e8e0", 4, 4, 32, 32);
    for (const [x, y, w, h] of [[6, 6, 12, 10], [20, 6, 14, 13], [6, 18, 9, 16], [17, 21, 11, 13], [30, 21, 4, 13], [17, 16, 3, 5]] as const) { r("#98c8c8", x, y, w, h); r("#f4ffff", x, y, w - 2, h - 2); }
    for (const [x, y] of [[9, 8], [23, 9], [19, 24], [8, 22]] as const) r("#ffffff", x, y, 6, 4);
    bevel();
  } else if (id.endsWith("diamond_ore")) {
    all(id.startsWith("deepslate") ? "#4c4c54" : "#848484");
    speck("rgba(0,0,0,.18)", 24, 3, 5);
    for (const [x, y, w] of [[10, 3, 9], [29, 9, 11], [13, 21, 11], [31, 27, 8], [6, 30, 6]] as const) gem(x, y, w, w + 3, DIA);
  } else return false;
  return true;
}
