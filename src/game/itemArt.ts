// 食べ物・エメラルド・村のブロックの絵
type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const ART: Record<string, [string[], Record<string, string>]> = {
  potato: [["....ooooo...", "..ooLLLLBo..", ".oLLHHBBBBo.", ".oLHBBdBBBBo", "oLBBBBBBBBBo", "oBBdBBBBdBDo", "oBBBBBBBBBDo", ".oBBBBdBBDo.", "..oDBBBDDo..", "...ooooo...."],
    { o: "#4a2f14", L: "#e8c47a", H: "#f7dfa0", B: "#c99a52", D: "#9c7036", d: "#7a5326" }],
  bread: [["........ooo.", "......ooLHBo", "....ooLHBDBo", "..ooLHBDBBo.", ".oLHBDBBDo..", "oLBDBBDDo...", "oBBBDDoo....", ".oDDoo......", "..oo........"],
    { o: "#4a2a0e", H: "#f2c96b", L: "#e0a94a", B: "#bd7f2c", D: "#8a561c" }],
  apple: [["......s.gg..", ".....sgg....", "..ooosooo...", ".oRHHRsRRRo.", "oRHHRRRRRRRo", "oRHRRRRRRRDo", "oRRRRRRRRRDo", ".oRRRRRRRDo.", "..oDRRRRDo..", "...ooooooo.."],
    { o: "#4a0c0c", R: "#d9302a", H: "#ff9a8a", D: "#9c1c1c", s: "#6b4423", g: "#4ea854" }],
  emerald: [["....oooo....", "...oHHLLo...", "..oHLLGGGo..", ".oHLGHHGGDo.", ".oLLGHGGDDo.", ".oLGGGGDGDo.", ".oLGGGDDDDo.", "..oGGDDDDo..", "...oDDDDo...", "....oooo...."],
    { o: "#064a26", H: "#d5ffe4", L: "#6ff0a0", G: "#22c764", D: "#108a43" }],
  wheat: [[".y.....y....", "yYy...yYy.y.", ".yY.y.Yy.yYy", "..yYyYy.yYy.", "...yYy.yYy..", "....yYyYy...", ".....tYt....", "....g.g.g...", "...g..g..g.."],
    { y: "#f0da78", Y: "#d8a93a", t: "#8a5a2a", g: "#a98a3a" }],
};
const BRICK: Record<string, [string, string]> = {
  sandstone: ["#cfae72", "#a88a52"], sandstone_wall: ["#b99a64", "#937848"],
  spruce_plank: ["#6f4a2a", "#4e321a"], spruce_wall: ["#4a3220", "#33220f"], snow_wall: ["#dcebf4", "#a9c2d4"],
};

export function paintExtra(block: string, rect: Rect): boolean {
  const art = ART[block];
  if (art) {
    art[0].forEach((row, y) => [...row].forEach((ch, x) => { const c = art[1][ch]; if (c) rect(c, 2 + x * 3, 5 + y * 3, 3, 3); }));
    return true;
  }
  const brick = BRICK[block];
  if (!brick) return false;
  rect(brick[0], 0, 0, 40, 40);
  for (let y = 0; y < 40; y += 10) {
    rect(brick[1], 0, y + 8, 40, 2);
    rect(brick[1], (y % 20 ? 8 : 28), y, 2, 8);
  }
  return true;
}
