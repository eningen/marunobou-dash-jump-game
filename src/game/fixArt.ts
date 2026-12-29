// 描き直し（アイテム）
type Rect = (c: string, x: number, y: number, w: number, h: number) => void;
const O = "#140c0c";

export function paintFix(id: string, r: Rect): boolean {
  // 太い線
  const line = (c: string, x0: number, y0: number, x1: number, y1: number, w: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) r(c, Math.round(x0 + ((x1 - x0) * i) / n - w / 2), Math.round(y0 + ((y1 - y0) * i) / n - w / 2), w, w);
  };
  // ふち・素材・つやの3層の線
  const bar = (x0: number, y0: number, x1: number, y1: number, w: number, c: string, hi: string) => {
    line(O, x0, y0, x1, y1, w + 3); line(c, x0, y0, x1, y1, w); line(hi, x0 - 1, y0 - 1, x1 - 1, y1 - 1, 2);
  };
  // 段ごとに [y, 左, 右] で形をぬる（先にふち）
  const fill = (rows: number[][], c: string) => {
    for (const [y, a, b] of rows) r(O, a! - 2, y! - 2, b! - a! + 4, 7);
    for (const [y, a, b] of rows) r(c, a!, y!, b! - a!, 3);
  };
  const circle = (c: string, cx: number, cy: number, rad: number) => {
    for (let y = -rad; y < rad; y++) { const w = Math.round(Math.sqrt(rad * rad - (y + 0.5) ** 2)); r(c, cx - w, cy + y, w * 2, 1); }
  };

  if (id === "name_tag") { // 穴とひもつきのタグ
    line("#8a6a40", 12, 12, 2, 2, 2); line("#8a6a40", 12, 14, 2, 12, 2);
    for (let i = 0; i < 24; i++) { const h = Math.min(i + 3, 9); r(O, 7 + i, 12 + i * 0.7 - h, 3, h * 2); }
    for (let i = 1; i < 22; i++) { const h = Math.min(i + 1, 7); r("#e8d0a0", 7 + i, 12 + i * 0.7 - h, 2, h * 2); r("#fff0c8", 7 + i, 12 + i * 0.7 - h, 2, 3); }
    circle(O, 13, 16, 3); line("#806038", 19, 20, 27, 26, 2); line("#806038", 17, 24, 24, 29, 2);
  } else if (id === "campfire" || id === "soul_campfire") {
    const f = id === "campfire" ? ["#e83810", "#f8a010", "#fff080"] : ["#1060a8", "#20c0e0", "#d0ffff"];
    for (let y = 1; y < 30; y += 2) { const w = Math.round(y < 20 ? y * 0.7 : (32 - y) * 1.1); const s = Math.round(Math.sin(y / 3) * 2);
      r(f[0]!, 20 - w + s, y, w * 2, 2); if (y > 9) r(f[1]!, 20 - w * 0.65, y, w * 1.3, 2); if (y > 17) r(f[2]!, 20 - w * 0.3, y, w * 0.6, 2); }
    bar(6, 34, 23, 23, 4, "#70481c", "#b07c40"); bar(34, 34, 17, 23, 4, "#5c3814", "#946430");
    bar(3, 33, 37, 33, 5, "#80501c", "#c08c48"); circle("#e0b070", 4, 33, 2);
  } else if (id === "mace") {
    bar(5, 35, 23, 17, 4, "#8a5a30", "#c08850"); line("#40c8d8", 7, 33, 11, 29, 5);
    r(O, 18, 3, 20, 20); r("#6c6c7c", 20, 5, 16, 16); r("#b0b0c0", 20, 5, 16, 4); r("#b0b0c0", 20, 5, 4, 16); r("#40404c", 32, 9, 4, 12); r("#40404c", 24, 17, 12, 4); r("#ffffff", 22, 7, 4, 3);
    for (const [x, y] of [[26, 1], [36, 11], [15, 11], [26, 21]] as const) { r(O, x - 1, y - 1, 6, 6); r("#9c9cac", x, y, 4, 4); }
  } else if (id === "brush") { // 毛・金具・木の持ち手
    bar(34, 34, 22, 22, 5, "#a86830", "#e0a060"); bar(21, 21, 16, 16, 9, "#c8c8d4", "#ffffff");
    for (let i = -6; i <= 6; i += 2) { line(O, 14 + i, 14 - i, 5 + i * 1.3, 5 - i * 1.3, 4); line(i % 4 ? "#f0d8a0" : "#c8a060", 14 + i, 14 - i, 5 + i * 1.3, 5 - i * 1.3, 2); }
  } else if (id === "brick" || id === "nether_brick" || id.endsWith("_ingot")) { // 台形の延べ棒
    const c = ({ brick: ["#b85840", "#e08868", "#803828"], nether_brick: ["#48222a", "#70404a", "#281014"], iron_ingot: ["#d4d4dc", "#ffffff", "#80808c"],
      gold_ingot: ["#f8c820", "#fff8a0", "#b07808"], copper_ingot: ["#d07048", "#f8b090", "#8c4428"], netherite_ingot: ["#4c444c", "#80747c", "#282028"] } as Record<string, string[]>)[id];
    if (!c) return false;
    for (let y = 0; y < 18; y++) { const x = 9 - y / 3, top = 10 + y; r(O, x - 2, top - 2, 28, 5); }
    for (let y = 0; y < 18; y++) { const x = 9 - y / 3; r(y < 7 ? c[1]! : c[0]!, x, 10 + y, 24, 1); r(c[2]!, x + 24, 10 + y, 6, 1); }
    r(c[2]!, 3, 26, 30, 2); r("#ffffff", 11, 12, 10, 2);
  } else if (id === "lead") { // 投げ縄
    for (let a = 0; a < 70; a++) { const t = a / 11; r(O, 21 + Math.cos(t) * 14, 1 + 13 + Math.sin(t) * 11, 6, 6); }
    for (let a = 0; a < 70; a++) { const t = a / 11; r(a % 6 < 3 ? "#d8b070" : "#a87c40", 23 + Math.cos(t) * 14, 16 + Math.sin(t) * 11, 3, 3); }
    bar(14, 23, 5, 37, 3, "#c09058", "#e8c888"); r(O, 10, 21, 9, 8); r("#8c6430", 12, 23, 5, 4);
  } else if (id === "music_disc") {
    circle(O, 20, 20, 19); circle("#303038", 20, 20, 17); circle("#50505c", 20, 20, 14); circle("#28282e", 20, 20, 12);
    circle("#e83870", 20, 20, 8); circle("#f8d030", 20, 20, 5); circle("#30c0e0", 20, 20, 3); circle(O, 20, 20, 1);
    line("#c0f0ff", 8, 13, 14, 7, 2); line("#f0c0ff", 27, 32, 33, 26, 2);
  } else if (id === "experience_bottle") {
    fill([[14, 16, 24], [17, 13, 27], [20, 10, 30], [23, 9, 31], [26, 9, 31], [29, 9, 31], [32, 11, 29], [35, 14, 26]], "#b8e0f0");
    fill([[23, 11, 29], [26, 11, 29], [29, 11, 29], [32, 13, 27]], "#90d820");
    for (const [x, y, s] of [[14, 24, 5], [23, 28, 4], [19, 21, 3]] as const) r("#f8ff70", x, y, s, s);
    r(O, 14, 7, 12, 8); r("#c8ccd8", 16, 9, 8, 4); r(O, 15, 1, 10, 7); r("#a87840", 17, 3, 6, 5); r("#ffffff", 12, 23, 2, 8);
  } else if (id === "nether_star") {
    const star = (rad: number, c: string) => { for (let y = -rad; y <= rad; y++) { const w = Math.round(rad * (1 - Math.abs(y) / rad) ** 2) + Math.max(0, Math.round(rad * 0.35 - Math.abs(y) / 2)); r(c, 20 - w, 20 + y, w * 2 + 1, 1); r(c, 20 + y, 20 - w, 1, w * 2 + 1); } };
    star(19, "#6c28a8"); star(16, "#c060f0"); star(12, "#70e8f8"); star(8, "#fff8a0"); star(5, "#ffffff");
    for (const [x, y, c] of [[7, 7, "#f8d830"], [30, 8, "#e080ff"], [8, 30, "#60f0ff"], [31, 31, "#fff060"]] as const) { r(c, x, y, 3, 3); r("#ffffff", x + 1, y + 1, 1, 1); }
  } else if (id === "rotten_flesh") { // ちぎれた肉と骨
    bar(26, 12, 35, 4, 4, "#e8e0c8", "#ffffff"); circle("#e8e0c8", 35, 5, 3);
    fill([[9, 14, 26], [12, 9, 30], [15, 7, 27], [18, 5, 32], [21, 8, 34], [24, 4, 30], [27, 7, 25], [30, 6, 20], [33, 10, 15]], "#a85830");
    for (const [x, y, w, c] of [[10, 13, 9, "#c87848"], [22, 19, 8, "#6c8c30"], [8, 24, 7, "#8c2820"], [19, 26, 5, "#c84838"], [15, 17, 5, "#e0a070"], [26, 22, 4, "#98b048"], [13, 29, 4, "#583018"]] as const) r(c, x, y, w, 3);
  } else if (id === "ink_sac" || id === "glow_ink_sac") { // しぼんだ袋と垂れる墨
    const c = id === "ink_sac" ? ["#282838", "#54547c", "#101018", "#000000"] : ["#10887c", "#40e0c8", "#085850", "#b0ffe8"];
    fill([[5, 22, 27], [8, 20, 25], [11, 18, 25], [14, 13, 28], [17, 10, 30], [20, 8, 29], [23, 7, 28], [26, 8, 26], [29, 10, 24], [32, 13, 19]], c[0]!);
    line(c[1]!, 12, 24, 17, 16, 3); line(c[2]!, 23, 26, 27, 18, 4); r("#c89870", 20, 10, 7, 3);
    for (const [x, y] of [[29, 30], [33, 35], [24, 35]] as const) { circle(O, x, y, 4); circle(c[3]!, x, y, 2); }
    if (id === "glow_ink_sac") for (const [x, y] of [[5, 8], [32, 12], [6, 34], [15, 22]] as const) { r("#e0fff8", x, y - 2, 2, 6); r("#e0fff8", x - 2, y, 6, 2); }
  } else if (id === "map" || id === "empty_map") { // ふちが破れた古い紙
    const rows = Array.from({ length: 12 }, (_, i) => [4 + i * 3, 4 + [2, 0, 3, 1, 0, 2, 4, 1, 0, 3, 1, 2][i]!, 36 - [1, 3, 0, 2, 4, 0, 1, 3, 0, 2, 0, 3][i]!]);
    fill(rows, "#d8bc80");
    for (const [x, y, w] of [[8, 7, 9], [24, 30, 7], [6, 27, 4], [28, 10, 5]] as const) r("#b89458", x, y, w, 4);
    line("#ecd8a0", 20, 6, 19, 37, 2); line("#a88448", 7, 21, 33, 22, 1);
    if (id === "map") { r("#70904c", 10, 11, 9, 7); r("#70904c", 15, 16, 7, 6); r("#5890a8", 25, 17, 7, 9);
      for (let i = 0; i < 6; i++) r("#703018", 11 + i * 3, 31 - i * 2, 2, 2); line("#c02010", 25, 14, 31, 8, 2); line("#c02010", 25, 8, 31, 14, 2); }
  } else return false;
  return true;
}
