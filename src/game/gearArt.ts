// 道具と防具のドット絵（o:ふち L:光 M:素材 D:かげ h,H:木の持ち手）
const SHAPES: Record<string, string> = {
  sword: ".........ooo/........oLLo/.......oLMDo/......oLMDo./.....oLMDo../.oo.oLMDo.../.oDoLMDo..../..oDMDo...../..oHDo....../.oHhoDDo..../oHho..oo..../ooo.........",
  pickaxe: "...ooooo..../..oLLLLMoo../...ooooMMMo./.......oHMDo/......oHhoMo/.....oHho.Mo/....oHho..Do/...oHho...Do/..oHho.....o/.oHho......./oHho......../ooo.........",
  axe: "......oo..../.....oLLo.../....oLMMMo../...oLMMMHMo./...oMMMHhMDo/....ooHhoDDo/....oHho.oo./...oHho...../..oHho....../.oHho......./oHho......../ooo.........",
  shovel: "........ooo./.......oLLMo/......oLMMMo/......oLMMDo/.......oMDo./......oHoo../.....oHho.../....oHho..../...oHho...../.oHHho....../.oHho......./..oo........",
  hoe: "....oooooo../...oLLLLLMo./....oooooHMo/........oHho/.......oHho./......oHho../.....oHho.../....oHho..../...oHho...../..oHho....../.oHho......./.ooo........",
  helmet: "............/...oooooo.../..oLLLLMMo../.oLMMMMMMDo./.oLMMMMMMDo./.oLMooooMDo./.oLMo..oMDo./.oMDo..oDDo./.ooo....ooo./............/............/............",
  chestplate: ".ooo....ooo./oLLMo..oMMDo/oLMMMooMMMDo/oLMMMMMMMMDo/ooooLMMMoooo/...oLMMDo.../...oLMMDo.../...oLMMDo.../...oMMDDo.../...oMDDDo.../....oooo..../............",
  leggings: "..oooooooo../..oLLLMMMDo./..oLMMMMMDo./..oLMooMMDo./..oLMo.oMDo./..oLMo.oMDo./..oLMo.oMDo./..oLMo.oMDo./..oLMo.oMDo./..oMDo.oDDo./..oooo.oooo./............",
  boots: "............/............/.oooo..oooo./.oLMo..oLMo./.oLMo..oLMo./.oLMo..oLMo./oLLMo..oLMMo/oLMMo..oMMMo/oDDDo..oDDDo/ooooo..ooooo/............/............",
};
const MATS: Record<string, [L: string, M: string, D: string]> = {
  wood: ["#c9a06a", "#9e7343", "#6f4e2a"],
  stone: ["#c4c4c4", "#8f8f8f", "#5f5f5f"],
  iron: ["#ffffff", "#d4d4d4", "#8e8e96"],
  gold: ["#fff9a8", "#f6cc22", "#b8860b"],
  diamond: ["#c8fff8", "#3fe0d0", "#1a8f94"],
};

export function paintGear(block: string, rect: (c: string, x: number, y: number, w: number, h: number) => void): boolean {
  const [mat = "", kind = ""] = block.split("_");
  const m = MATS[mat], shape = SHAPES[kind];
  if (!m || !shape) return false;
  if (kind === "chestplate") {
    // 肩を広くした16×16の絵（W:つや K:こいかげ）
    const art = [
      ".oooo......oooo.", "oWWLLo....oLLMMo", "oWWLLMooooMMMDDo", "oWLLMMMKKMMMDDDo", "oLLMMMMMMMMMDDDo",
      "oLMMMWLLMMMMMDDo", "oKKKoWLMKMMMoKKo", "ooooWWLMKMMMoooo", "..oWLLLMKMMDDo..", "..oLLMMMKMMDDo..",
      "..oKKKKKKKKKKo..", "..oWLMMWWMMDDo..", "..oLMMMLMMDDKo..", "..oMDDDMMDDDKo..", "...oooooooooo...", "................",
    ];
    const paint: Record<string, string> = { o: "#140c0c", W: "#ffffff", L: m[0], M: m[1], D: m[2], K: m[2] };
    const p = (n: number) => Math.round(n * 2.5);
    art.forEach((row, y) => [...row].forEach((ch, x) => {
      const c = paint[ch];
      if (!c) return;
      rect(c, p(x), p(y), p(x + 1) - p(x), p(y + 1) - p(y));
      if (ch === "K") rect("rgba(0,0,0,.35)", p(x), p(y), p(x + 1) - p(x), p(y + 1) - p(y));
    }));
    return true;
  }

  const colors: Record<string, string> = { o: "#1c1410", L: m[0], M: m[1], D: m[2], h: "#6b4423", H: "#a0703a" };
  shape.split("/").forEach((row, y) => [...row].forEach((ch, x) => { const c = colors[ch]; if (c) rect(c, 2 + x * 3, 2 + y * 3, 3, 3); }));
  return true;
}
