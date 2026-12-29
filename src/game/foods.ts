// 追加の食べ物（満腹度と隠し満腹度は本家Java版の値）
type F = [label: string, hunger: number, sat: number, color: string, light: string, shape: "meat" | "apple" | "slice" | "pie" | "root" | "cookie"];
const DATA = {
  raw_beef: ["生の牛肉", 3, 1.8, "#b8322f", "#f0b0a8", "meat"], cooked_beef: ["ステーキ", 8, 12.8, "#6b3a1c", "#b06a34", "meat"],
  raw_porkchop: ["生の豚肉", 3, 1.8, "#e8837f", "#ffd0c8", "meat"], cooked_porkchop: ["焼き豚", 8, 12.8, "#a8682c", "#e0a860", "meat"],
  raw_chicken: ["生の鶏肉", 2, 1.2, "#f0b8a0", "#ffe4d8", "meat"], cooked_chicken: ["焼き鳥", 6, 7.2, "#c07828", "#f0b858", "meat"],
  raw_mutton: ["生の羊肉", 2, 1.2, "#c84850", "#f8c8c8", "meat"], cooked_mutton: ["焼いた羊肉", 6, 9.6, "#7c4424", "#c08048", "meat"],
  baked_potato: ["ベイクドポテト", 5, 6, "#c88c30", "#fff0a0", "root"], carrot: ["ニンジン", 3, 3.6, "#e87818", "#ffb050", "root"],
  cookie: ["クッキー", 2, 0.4, "#b87838", "#5a3010", "cookie"], pumpkin_pie: ["パンプキンパイ", 8, 4.8, "#d87820", "#f8c060", "pie"],
  melon_slice: ["スイカの薄切り", 2, 1.2, "#e83838", "#3c9a3c", "slice"], golden_apple: ["金のリンゴ", 4, 9.6, "#f0c020", "#fff4a0", "apple"],
} satisfies Record<string, F>;

export type FoodType = keyof typeof DATA | "melon" | "pumpkin";
const ITEMS = Object.entries(DATA) as [keyof typeof DATA, F][];

export const FOOD_ITEM_IDS = ITEMS.map(([id]) => id);
export const FOOD_VALUES = Object.fromEntries(ITEMS.map(([id, f]) => [id, { hunger: f[1], sat: f[2] }]));
export const FOOD_LABELS = {
  ...(Object.fromEntries(ITEMS.map(([id, f]) => [id, f[0]])) as Record<keyof typeof DATA, string>),
  melon: "スイカ", pumpkin: "カボチャ",
};
export const FOOD_STYLES = {
  ...(Object.fromEntries(ITEMS.map(([id, f]) => [id, { fill: f[3], solid: false, breakable: false }])) as
    Record<keyof typeof DATA, { fill: string; solid: boolean; breakable: boolean }>),
  melon: { fill: "#6fae28", solid: true, breakable: true },
  pumpkin: { fill: "#d87818", solid: true, breakable: true },
};
export const FOOD_SMELT = {
  raw_beef: "cooked_beef", raw_porkchop: "cooked_porkchop", raw_chicken: "cooked_chicken",
  raw_mutton: "cooked_mutton", potato: "baked_potato",
} as const;

const SHAPES: Record<F[5], string[]> = {
  meat: ["............", "...oooooo...", "..oCCCCLLo..", ".oCCLCCCCLo.", "oCCCCCLCCCo.", "oCLCCCCCCo..", "oCCCCCCoo...", ".oCCCoo.....", "..ooo......."],
  apple: ["......o.....", ".....o......", "..ooooooo...", ".oCLLCoCCCo.", "oCLCCCCCCCCo", "oCCCCCCCCCCo", "oCCCCCCCCCCo", ".oCCCCCCCCo.", "..ooCCCCoo..", "....oooo...."],
  slice: ["oCCCCCCCCCCo", "oCCoCCCCoCCo", ".oCCCCoCCCo.", ".oCCCCCCCCo.", "..oCCoCCCo..", "...oCCCCo...", "..oLLLLLLo..", "...oooooo..."],
  pie: ["............", "...oooooo...", ".ooCCCCCCoo.", "oCCLCCCCLCCo", "oCCCCLLCCCCo", "oLLLLLLLLLLo", ".oLoLoLoLoo.", "..oooooooo.."],
  root: ["........oo..", "......ooCCo.", ".....oCLLCo.", "....oCLCCCo.", "...oCCCCCo..", "..oCCCCCo...", ".oCCCCoo....", ".oCCoo......", "..oo........"],
  cookie: ["....oooo....", "..ooCCCCoo..", ".oCCLCCCCCo.", "oCCCCCCLCCCo", "oCLCCCCCCCCo", "oCCCCLCCCLCo", ".oCCCCCCCCo.", "..ooCCCCoo..", "....oooo...."],
};

export function paintFood(block: string, rect: (c: string, x: number, y: number, w: number, h: number) => void): boolean {
  if (block === "melon" || block === "pumpkin") {
    const melon = block === "melon";
    rect(melon ? "#6fae28" : "#d87818", 0, 0, 40, 40);
    for (let x = 3; x < 40; x += 10) rect(melon ? "#3f7a18" : "#a85008", x, 0, 4, 40);
    if (!melon) rect("#5a7a20", 16, 0, 8, 6);
    return true;
  }
  const f = (DATA as Record<string, F>)[block];
  if (!f) return false;
  const colors: Record<string, string> = { o: "#3a1c0c", C: f[3], L: f[4] };
  SHAPES[f[5]].forEach((row, y) => [...row].forEach((ch, x) => { const c = colors[ch]; if (c) rect(c, 2 + x * 3, 5 + y * 3, 3, 3); }));
  return true;
}
