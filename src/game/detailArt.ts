// さらに描き直し
type Rect = (c: string, x: number, y: number, w: number, h: number) => void;
const O = "#140c0c";

export function paintDetail(id: string, r: Rect): boolean {
  const all = (c: string) => r(c, 0, 0, 40, 40);
  const rnd = (i: number, s: number, m: number) => { const h = Math.imul(i * 374761393 + s * 668265263, 1274126177); return ((h ^ (h >>> 15)) >>> 0) % m; };
  const oval = (c: string, cx: number, cy: number, rx: number, ry: number) => {
    for (let y = -ry; y < ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5) / ry) ** 2))); r(c, cx - w, cy + y, w * 2, 1); }
  };
  const shiny = (cx: number, cy: number, rx: number, ry: number, c: string[]) => {
    oval(O, cx, cy, rx + 2, ry + 2);
    c.forEach((col, i) => oval(col, cx - i, cy - i, Math.round(rx * (1 - i * 0.2)), Math.round(ry * (1 - i * 0.2))));
    oval("rgba(255,255,255,.85)", cx - rx / 2, cy - ry / 2, 3, 2);
  };
  const root = (top: number, bottom: number, half: number, c: string[]) => {
    for (let y = top; y < bottom; y++) { const w = Math.max(1, Math.round(half * (1 - ((y - top) / (bottom - top)) ** 1.6))); r(O, 18 - w, y - 1, w * 2 + 4, 3); }
    for (let y = top; y < bottom; y++) { const w = Math.max(1, Math.round(half * (1 - ((y - top) / (bottom - top)) ** 1.6))); r(c[1]!, 20 - w, y, w * 2, 1); r(c[0]!, 20 - w, y, w * 0.6, 1); r(c[2]!, 20 + w * 0.4, y, w * 0.6, 1); }
  };
  const tops = (c: string[]) => {
    const leaf = (f: (x: number, y: number, i: number) => void) => { for (const [dx, h] of [[-8, 10], [0, 13], [8, 10]] as const) for (let i = 0; i < h; i++) f(Math.round(19 + (dx * i) / h), 13 - i, i); };
    leaf((x, y) => r(O, x - 3, y - 1, 8, 3));
    leaf((x, y, i) => r(c[i % 4 < 2 ? 0 : 1]!, x - 1, y, 4, 1));
  };

  if (id === "paper") {
    for (let y = 3; y < 37; y++) { const right = y < 12 ? 24 + y - 3 : 33; r(O, 6, y - 1, right - 4, 3); }
    for (let y = 3; y < 37; y++) { const right = y < 12 ? 24 + y - 3 : 33; r(y > 30 ? "#e4dcc8" : "#fbf8ee", 8, y, right - 8, 1); }
    r(O, 23, 3, 2, 10); r(O, 23, 12, 11, 2); r("#d8d0bc", 25, 5, 3, 7); r("#d8d0bc", 28, 8, 3, 4);
    for (let y = 17; y < 33; y += 4) r("#c4bca8", 12, y, y % 8 ? 17 : 13, 1);
  } else if (id === "enchanted_golden_apple") {
    shiny(20, 23, 15, 14, ["#5a1890", "#8c38d0", "#c068f0", "#e8a8ff"]);
    r("#f8d840", 9, 29, 5, 3); r("#ffd860", 27, 17, 3, 6); r("#80f0ff", 24, 30, 6, 2);
    r(O, 18, 3, 5, 9); r("#c89830", 19, 4, 3, 7); oval("#70e0a0", 27, 7, 5, 3);
    for (const [x, y] of [[6, 10], [34, 14], [33, 34], [7, 35]] as const) { r("#ffffff", x, y - 3, 1, 7); r("#ffffff", x - 3, y, 7, 1); }
  } else if (id === "beetroot") {
    tops(["#3c9030", "#c02850"]);
    shiny(20, 22, 13, 10, ["#681030", "#981c44", "#c43860", "#e06888"]);
    for (let i = 0; i < 10; i++) { const w = Math.max(1, 5 - i / 2); r(O, 19 - w, 29 + i, w * 2 + 2, 2); r("#8c1840", 20 - w, 29 + i, w * 2, 1); }
  } else if (id === "carrot") {
    tops(["#48a828", "#2c7018"]); root(13, 38, 10, ["#ffb050", "#f07c18", "#b85008"]);
    for (const y of [18, 24, 29]) r("#a04404", 15, y, 7, 1);
  } else if (id === "golden_carrot") {
    tops(["#e8f060", "#a8a818"]); root(12, 38, 12, ["#fff8b0", "#f8c818", "#b87c04"]);
    r("#ffffff", 13, 15, 3, 11); for (const y of [19, 25, 30]) r("#a87008", 16, y, 8, 1);
    for (const [x, y] of [[6, 16], [33, 22], [30, 6]] as const) { r("#ffffff", x, y - 3, 1, 7); r("#ffffff", x - 3, y, 7, 1); }
  } else if (id === "baked_potato") {
    shiny(20, 22, 17, 13, ["#8c5414", "#b87820", "#d89c30", "#ecbc50"]);
    oval("#7c440c", 20, 21, 13, 5); oval("#f8d860", 20, 21, 11, 4); oval("#fff4b8", 18, 20, 7, 2);
    for (const [x, y] of [[8, 27], [28, 29], [30, 14], [14, 31]] as const) r("#6c3c0c", x, y, 3, 2);
  } else if (id === "end_crystal") {
    const d = (cy: number, half: number, c: string[]) => {
      for (let y = -half; y <= half; y++) { const w = half - Math.abs(y); r(O, 19 - w, cy + y, w * 2 + 2, 2); }
      for (let y = -half + 1; y < half; y++) { const w = half - Math.abs(y) - 1; r(y < 0 ? c[0]! : c[1]!, 20 - w, cy + y, w, 1); r(y < 0 ? c[1]! : c[2]!, 20, cy + y, w, 1); }
    };
    d(17, 16, ["#f8d0ff", "#c870f0", "#7830b0"]); d(17, 9, ["#ffffff", "#80f0f8", "#2890c0"]); d(17, 3, ["#ffffff", "#fff0a0", "#f87098"]);
    r(O, 7, 33, 26, 7); r("#585060", 9, 34, 22, 4); r("#f8a030", 13, 34, 14, 2);
  } else if (id === "cracked_stone_bricks") {
    all("#7c7c7c");
    for (const y of [0, 20]) { r("rgba(255,255,255,.25)", 0, y, 40, 2); r("#444444", 0, y + 18, 40, 2); }
    r("#444444", 20, 0, 2, 20); r("#444444", 8, 20, 2, 20); r("#444444", 30, 20, 2, 20);
    for (const [x, y, dx, dy, n] of [[6, 1, 1, 1, 9], [15, 10, -1, 1, 7], [34, 4, -1, 1, 8], [27, 11, 1, 1, 6], [18, 22, 1, 1, 8], [24, 28, -1, 1, 7], [2, 27, 1, 0, 5], [38, 24, -1, 1, 6]] as const)
      for (let i = 0; i < n; i++) { const px = x + dx * i + (i % 3 === 1 ? 1 : 0), py = y + dy * i; r("#242424", px, py, 2, 2); r("#a8a8a8", px + 2, py, 1, 1); }
  } else if (id === "polished_andesite") {
    all("#848688");
    for (let i = 0; i < 90; i++) r(["#9ca0a0", "#6c7072", "#b4b8b4", "#787a7c"][i % 4]!, rnd(i, 3, 37), rnd(i, 9, 36), 3 + (i % 3), 2 + (i % 2));
    r("#c4c8c8", 0, 0, 40, 2); r("#c4c8c8", 0, 0, 2, 40); r("#505254", 0, 38, 40, 2); r("#505254", 38, 0, 2, 40);
  } else if (id === "smooth_basalt") { // なめらかな黒い玄武岩
    all("#48484e");
    for (let i = 0; i < 90; i++) r(["#56565e", "#38383e", "#64646c", "#414147"][i % 4]!, rnd(i, 11, 36), rnd(i, 17, 37), 2 + (i % 3), 3 + (i % 2));
    r("#6c6c74", 0, 0, 40, 2); r("#6c6c74", 0, 0, 2, 40); r("#26262a", 0, 38, 40, 2); r("#26262a", 38, 0, 2, 40);
  } else if (id === "hay_block") {
    all("#c89c14");
    for (let x = 0; x < 40; x += 3) { r(["#f0cc30", "#a87c08", "#e0b820", "#fce060"][rnd(x, 1, 4)]!, x, 0, 2, 40); r("#8c6404", x, rnd(x, 5, 32), 1, 7); }
    for (const y of [8, 28]) { r("#7c1c10", 0, y, 40, 5); r("#c03820", 0, y + 1, 40, 2); for (let x = 2; x < 40; x += 6) r("#e86040", x, y + 1, 2, 1); }
  } else if (id === "moss_block" || id === "moss_carpet") {
    const y0 = id === "moss_block" ? 0 : 27;
    r("#587424", 0, y0, 40, 40 - y0);
    for (let i = 0; i < (y0 ? 70 : 220); i++) {
      const x = rnd(i, 2, 38), y = y0 + rnd(i, 7, 38 - y0);
      r(["#46601c", "#6c8c2c", "#84a838", "#38501c", "#a0c04c"][i % 5]!, x, y, 3, 2); r("#6c8c2c", x + 1, y - 1, 1, 1);
    }
    if (y0) { for (let x = 0; x < 40; x += 3) { const h = 2 + rnd(x, 4, 5); r("#6c8c2c", x, y0 - h + 1, 2, h); r("#a0c04c", x, y0 - h + 1, 1, 2); } r("#2c4010", 0, 38, 40, 2); }
  } else if (id === "leaves" || id.endsWith("_leaves")) {
    const c = (id.startsWith("spruce") ? "1c3828:2c5438:447454" : id.startsWith("birch") ? "48682c:6c9440:94bc5c" : id.startsWith("cherry") ? "b85c88:e890b8:fcc4dc"
      : id.startsWith("jungle") ? "186018:2c9420:58c034" : id.startsWith("acacia") ? "4c5c14:788c24:a0b43c" : id.startsWith("dark_oak") ? "143c10:245c18:3c8028"
      : id.includes("mangrove") ? "1a4034:2c6648:4c8c68" : id.includes("azalea") ? "20501c:3a7a2e:62a648" : "1c5420:30802c:54ac40").split(":").map((v) => "#" + v);
    all(c[0]!);
    for (let i = 0; i < 46; i++) {
      const x = (i % 7) * 6 + rnd(i, 3, 4) - 2, y = Math.floor(i / 7) * 6 + rnd(i, 5, 4) - 2, col = c[1 + (rnd(i, 1, 5) > 2 ? 1 : 0)]!;
      r("rgba(0,0,0,.45)", x + 2, y + 3, 6, 4); r(col, x + 2, y, 3, 1); r(col, x + 1, y + 1, 6, 2); r(col, x, y + 3, 6, 2); r(col, x + 1, y + 5, 3, 1);
      r("rgba(255,255,255,.3)", x + 2, y + 3, 3, 1); r("rgba(0,0,0,.25)", x + 3, y + 1, 1, 4);
    }
    if (id === "flowering_azalea_leaves") for (const [x, y] of [[6, 7], [27, 5], [17, 21], [5, 29], [29, 28]] as const) { r("#d858c8", x, y, 7, 7); r("#f8a8f0", x + 1, y + 1, 5, 4); r("#fff080", x + 3, y + 3, 2, 2); }
  } else return false;
  return true;
}
