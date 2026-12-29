// 形で見分けられる絵（第1弾）
type Rect = (c: string, x: number, y: number, w: number, h: number) => void;
const O = "#140c0c", HI = "rgba(255,255,255,.5)", SH = "rgba(0,0,0,.3)";

export function paintShape(id: string, r: Rect): boolean {
  const oval = (c: string, cx: number, cy: number, rx: number, ry = rx) => {
    for (let y = -ry; y < ry; y += 2) {
      const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + 1) / ry) ** 2)));
      r(c, cx - w, cy + y, w * 2, 2);
    }
  };
  const ball = (c: string, cx: number, cy: number, rx: number, ry = rx) => {
    oval(O, cx, cy, rx + 2, ry + 2); oval(c, cx, cy, rx, ry); oval(HI, cx - rx / 3, cy - ry / 3, rx / 4, ry / 4);
  };

  if (id === "compass" || id === "recovery_compass" || id === "clock") {
    ball(id === "clock" ? "#f0c020" : id === "compass" ? "#b8b8c0" : "#2a6070", 20, 20, 16);
    oval(id === "clock" ? "#58a8f0" : "#202830", 20, 20, 11);
    if (id === "clock") { r("#101850", 9, 20, 22, 6); r("#101850", 13, 26, 14, 4); r("#fff060", 17, 11, 6, 6); r("#ffffff", 16, 24, 2, 2); }
    else for (let i = 0; i < 9; i++) r(i < 5 ? (id === "compass" ? "#f02820" : "#50f8f0") : "#d0d0d0", 27 - i * 2, 11 + i * 2, 3, 3);
    return true;
  }
  if (id === "book" || id === "writable_book" || id === "enchanted_book") {
    const cover = id === "enchanted_book" ? "#7a2890" : "#8a4822";
    r(O, 6, 4, 28, 33); r(cover, 8, 6, 24, 29); r("#f0ead8", 12, 29, 20, 5); r(SH, 12, 31, 20, 1); r(SH, 8, 6, 5, 29); r(HI, 14, 8, 15, 2);
    if (id === "book") r("#e8c860", 16, 13, 12, 4);
    if (id === "writable_book") for (let i = 0; i < 11; i++) { r(O, 14 + i * 2, 27 - i * 2, 7, 4); r("#ffffff", 15 + i * 2, 28 - i * 2, i < 3 ? 2 : 5, 2); }
    if (id === "enchanted_book") for (const [x, y] of [[8, 6], [28, 6], [8, 25], [28, 25], [18, 14], [22, 18]] as const) r("#ffe050", x, y, 4, 4);
    return true;
  }
  if (id.endsWith("bucket")) {
    const liquid = ({ water_bucket: "#2870f0", lava_bucket: "#f87010", milk_bucket: "#ffffff" } as Record<string, string>)[id];
    for (let x = 7; x < 33; x += 2) r(O, x, 2 + Math.abs(x - 19) / 2, 3, 3); // 持ち手
    for (let i = 0; i < 9; i++) { r(O, 5 + i, 14 + i * 2.5, 30 - i * 2, 4); r("#c4c4cc", 7 + i, 14 + i * 2.5, 26 - i * 2, 3); r(SH, 27 - i, 14 + i * 2.5, 6, 3); r(HI, 10 + i, 14 + i * 2.5, 3, 3); }
    oval(O, 20, 15, 16, 6); oval("#e8e8f0", 20, 15, 14, 5); oval(liquid ?? "#484850", 20, 15, 11, 4);
    if (id === "lava_bucket") { r("#ffe040", 14, 13, 5, 2); r("#ffe040", 23, 16, 4, 2); }
    return true;
  }
  if (id === "flower_pot") {
    r(O, 6, 12, 28, 10); r("#c06040", 8, 14, 24, 6); r("#3a2414", 10, 14, 20, 3); r(O, 10, 21, 20, 17); r("#a85030", 12, 21, 16, 15); r(SH, 23, 21, 5, 15); r(HI, 14, 22, 3, 12);
    return true;
  }
  if (id === "gold_nugget") {
    for (const [x, y, s] of [[13, 15, 7], [27, 21, 8], [15, 29, 6]] as const) { ball("#f8c818", x, y, s, s - 1); r("#a87808", x, y + 2, s - 2, 2); }
    return true;
  }
  if (id === "nautilus_shell") {
    ball("#f0dcc0", 20, 20, 17, 15);
    for (let a = 0; a < 90; a++) { const t = a / 7, d = 15 - a / 6.5; r("#a04828", 20 + Math.cos(t) * d, 20 + Math.sin(t) * d * 0.85, 3, 3); }
    return true;
  }
  if (id === "shield") {
    r(O, 7, 2, 26, 30); r(O, 11, 32, 18, 4); r(O, 15, 36, 10, 3); r("#c8c8d0", 9, 4, 22, 28); r("#c8c8d0", 13, 32, 14, 3);
    r("#8a5a2c", 12, 7, 16, 25); for (const x of [17, 23]) r(SH, x, 7, 1, 25); r(O, 16, 15, 8, 8); r("#e8e8f0", 17, 16, 6, 6);
    return true;
  }
  if (id === "turtle_scute") {
    ball("#3ca048", 20, 20, 16, 14); oval("#186028", 20, 20, 8, 7); oval("#70d868", 20, 20, 6, 5);
    for (const [x, y] of [[19, 6], [19, 27], [5, 13], [30, 13], [5, 25], [30, 25]] as const) r("#186028", x, y, 3, 7);
    return true;
  }
  if (id === "armadillo_scute" || id === "shulker_shell") {
    const sh = id === "shulker_shell";
    ball(sh ? "#9c6c9c" : "#b87464", 20, 22, 17, sh ? 14 : 11);
    if (sh) { r(O, 3, 25, 34, 4); for (const x of [10, 19, 28]) r(SH, x, 10, 3, 15); }
    else for (const x of [9, 16, 23, 30]) { r("#70403c", x, 14, 3, 17); r(HI, x + 3, 15, 1, 14); }
    return true;
  }
  if (id === "pufferfish") {
    for (const [x, y] of [[19, 3], [7, 8], [31, 8], [3, 20], [34, 20], [8, 32], [30, 32], [19, 35]] as const) { r(O, x - 1, y - 1, 5, 5); r("#f8e8a0", x, y, 3, 3); }
    ball("#f0b820", 20, 20, 13); oval("#fff4d0", 20, 26, 9, 5); for (const x of [13, 24]) { r("#ffffff", x, 14, 5, 5); r(O, x + 2, 16, 3, 3); } r(O, 17, 23, 6, 3);
    return true;
  }
  const fish = ({ raw_cod: ["#a88860", "#e8dcc0"], cooked_cod: ["#d8b888", "#f8ecd0"], raw_salmon: ["#b83830", "#f08878"], cooked_salmon: ["#c86030", "#f0a060"], tropical_fish: ["#f87810", "#f8b040"] } as Record<string, string[]>)[id];
  if (fish) {
    for (let i = 0; i < 6; i++) { r(O, 27 + i * 2, 17 - i * 2, 4, 6 + i * 4); r(fish[0]!, 27 + i * 2, 19 - i * 2, 2, 2 + i * 4); }
    ball(fish[0]!, 17, 20, 14, 9); oval(fish[1]!, 16, 24, 10, 3); r("#ffffff", 7, 16, 5, 5); r(O, 8, 17, 3, 3); r(O, 3, 22, 6, 2);
    if (id === "tropical_fish") for (const x of [15, 23]) r("#ffffff", x, 12, 4, 16);
    else if (id.startsWith("cooked")) for (const x of [15, 20, 25]) for (let i = 0; i < 5; i++) r("#60300c", x - i, 14 + i * 3, 3, 3);
    else if (id === "raw_salmon") r("#507860", 4, 15, 3, 10);
    else for (const [x, y] of [[16, 15], [22, 18], [19, 13], [26, 16]] as const) r("#60482c", x, y, 3, 3);
    return true;
  }

  if (id === "stick") {
    for (let i = 0; i < 26; i++) r(O, 5 + i, 28 - i, 9, 9);
    for (let i = 0; i < 26; i++) { r("#e0b878", 7 + i, 30 - i, 2, 3); r("#b08048", 8 + i, 31 - i, 3, 3); r("#80562c", 10 + i, 32 - i, 2, 3); r(i % 7 < 2 ? "#50341c" : "#9a6c38", 9 + i, 32 - i, 2, 2); }
    return true;
  }
  if (id === "oak_boat") { // 横から見た平たい舟とオール2本
    for (let i = 0; i < 22; i++) { r(O, 5 + i, 5 + i, 5, 5); r(O, 30 - i, 5 + i, 5, 5); }
    for (let i = 0; i < 22; i++) { r("#d8b070", 6 + i, 6 + i, 3, 3); r("#d8b070", 31 - i, 6 + i, 3, 3); }
    for (const x of [2, 31]) { r(O, x, 2, 7, 8); r("#c89858", x + 1, 3, 5, 6); }
    for (let y = 0; y < 14; y++) { const d = Math.floor(y * y / 24); r(O, d, 20 + y, 40 - d * 2, 2); if (y > 1 && y < 12) r(y < 4 ? "#e0b878" : y < 8 ? "#b0824a" : "#85592e", 2 + d, 20 + y, 36 - d * 2, 1); }
    r("#5c3a1c", 5, 27, 30, 1); for (const x of [13, 26]) r("#5c3a1c", x, 24, 1, 7);
    return true;
  }
  if (id === "minecart") { // 四角い鉄の箱と車輪
    r(O, 2, 8, 36, 25); r("#e4e4ec", 4, 10, 32, 4); r("#3c3c44", 7, 12, 26, 3);
    r("#a8a8b4", 4, 15, 32, 16); r("#c8c8d4", 4, 15, 9, 16); r("#70707c", 29, 15, 7, 16); r("#54545e", 4, 28, 32, 3); r("#ffffff", 6, 16, 3, 11);
    for (const x of [6, 19, 32]) for (const y of [17, 25]) { r(O, x, y, 3, 3); r("#ffffff", x, y, 1, 1); }
    for (const x of [6, 25]) { r(O, x, 30, 10, 9); r("#484850", x + 1, 31, 8, 7); r("#c8c8d0", x + 3, 33, 4, 3); }
    return true;
  }
  if (id === "fishing_rod") { // 曲がった竿・糸・ウキ
    const rodY = (i: number) => Math.round(36 - i * 1.6 + (i * i) / 55);
    for (let i = 0; i <= 30; i++) r(O, 2 + i, rodY(i) - 1, 5, 5);
    for (let i = 0; i <= 30; i++) { r(i < 9 ? "#6c4420" : "#b07c40", 3 + i, rodY(i), 3, 3); r("#e8bc7c", 3 + i, rodY(i), 2, 1); }
    r("#ffffff", 34, 5, 1, 24); r(O, 30, 27, 9, 11); r("#e82820", 31, 28, 7, 5); r("#f4f4f4", 31, 33, 7, 4); r("#ffffff", 32, 29, 2, 2);
    r("#c8c8d0", 34, 38, 1, 2); r("#c8c8d0", 31, 39, 4, 1);
    return true;
  }
  if (id === "spyglass") { // 銅の筒・金の輪・レンズ
    const parts: [number, number, number, string[]][] = [[2, 10, 3, ["#f0b080", "#c0704a", "#80442c"]], [10, 19, 4, ["#f8c098", "#c87850", "#884830"]], [19, 25, 6, ["#fff0a0", "#e8b830", "#9c7410"]]];
    for (const [from, to, h] of parts) for (let i = from; i < to; i++) r(O, 2 + i - h, 30 - i - h, h * 2 + 3, h * 2 + 3);
    for (const [from, to, h, c] of parts) for (let i = from; i < to; i++) { const x = 3 + i, y = 31 - i; r(c[0]!, x - h + 1, y - h + 1, h, h); r(c[1]!, x, y, h, h); r(c[2]!, x + 2, y + 2, h - 1, h - 1); }
    r(O, 26, 4, 10, 10); r("#2c6cc0", 27, 5, 8, 8); r("#80d8f8", 27, 5, 5, 5); r("#ffffff", 28, 6, 3, 2);
    return true;
  }

  // ブロック
  const all = (c: string) => r(c, 0, 0, 40, 40);
  const speck = (c: string, n: number, s: number) => { for (let i = 0; i < n; i++) r(c, (i * 17 + s) % 37, (i * 29 + i * i + s) % 37, 3, 3); };
  if (id === "portal") {
    all("#4a0c90");
    for (let a = 0; a < 220; a++) { const d = (a % 55) / 2.6, t = a / 9; r(a % 3 ? "#9030f0" : "#e090ff", 18 + Math.cos(t) * d, 18 + Math.sin(t) * d, 4, 3); }
  } else if (id === "plank_wall") {
    all("#9e7343");
    for (let x = 0; x < 40; x += 10) { r("#5c3c1c", x + 8, 0, 2, 40); r(HI, x, 0, 1, 40); r(SH, x + 3, (x * 3) % 25, 1, 14); r(O, x + 3, 4, 2, 2); r(O, x + 3, 34, 2, 2); }
  } else if (id.endsWith("_nylium")) {
    const top = id.startsWith("crimson") ? ["#b01828", "#e83848"] : ["#108070", "#30c8a8"];
    all("#703030"); speck("#4c1818", 25, 3); r(top[0]!, 0, 0, 40, 12);
    for (let x = 0; x < 40; x += 4) { r(top[0]!, x, 12, 4, (x * 7) % 11); r(top[1]!, x, (x * 3) % 7, 3, 3); }
  } else if (id.endsWith("wart_block")) {
    const c = id.startsWith("warped") ? ["#0c5c60", "#16807c", "#40c0a8"] : ["#580408", "#8c1014", "#d03028"];
    all(c[0]!);
    for (let i = 0; i < 16; i++) { const x = (i % 4) * 10 + (Math.floor(i / 4) % 2) * 3, y = Math.floor(i / 4) * 10; r(c[1]!, x + 1, y + 1, 8, 8); r(c[2]!, x + 2, y + 2, 3, 3); }
  } else if (id === "soul_sand") {
    all("#54402f"); speck("#6e5642", 30, 5); speck("#3a2a1e", 20, 19);
    for (const [x, y] of [[5, 6], [23, 21]] as const) { r("#20140c", x, y, 4, 5); r("#20140c", x + 8, y, 4, 5); r("#20140c", x + 3, y + 8, 6, 5); r("#80664e", x, y + 5, 4, 2); }
  } else if (id === "bone_block") {
    all("#e4e0c8");
    for (let x = 3; x < 40; x += 8) { r("#b8b090", x, 6, 2, 28); r("#fffcf0", x + 2, 6, 2, 28); }
    for (const y of [0, 34]) { r("#c8c0a0", 0, y, 40, 6); r("#807858", 0, y ? 34 : 5, 40, 1); speck("#a89c78", 6, y); }
  } else return false;
  return true;
}
