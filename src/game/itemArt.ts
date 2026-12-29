// 食べ物・エメラルド・村のブロックの絵と、追加ブロックの模様描き分け
import { getExtraBlockDef, type ExtraBlockDef } from "./extraBlocks";

type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

const ART: Record<string, [string[], Record<string, string>]> = {
  iron_nugget: [["............", "............", "............", "....ooo.....", "...oHHLo....", "..oHLLLMoo..", "..oLLMMMMMo.", "...ooMMMMo..", ".....oooo..."],
    { o: "#1c1410", H: "#ffffff", L: "#d4d4d4", M: "#8e8e96" }],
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

const S = 40;

// 透過で描く（背景を塗らない）模様
const TRANSPARENT_PATTERNS: ReadonlySet<string> = new Set([
  "lantern", "chain", "campfire", "ladder", "petals", "item", "fence", "glass",
]);

function seededRng(name: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let t = h >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((ch) => ch + ch).join("") : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex: string, target: string, t: number): string {
  const a = parseHex(hex);
  const b = parseHex(target);
  const c = a.map((v, i) => Math.round(v + (b[i]! - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function speckle(rect: Rect, rng: () => number, colors: string[], count: number, min = 2, max = 5): void {
  for (let i = 0; i < count; i++) {
    const w = min + Math.floor(rng() * (max - min + 1));
    const h = min + Math.floor(rng() * (max - min + 1));
    rect(colors[Math.floor(rng() * colors.length)]!, rng() * (S - w), rng() * (S - h), w, h);
  }
}

function paintPattern(def: ExtraBlockDef, rect: Rect): void {
  const { fill, top } = def;
  const rng = seededRng(def.pattern + fill);
  const dark = mix(fill, "#000000", 0.28);
  const light = mix(fill, "#ffffff", 0.24);
  const deep = mix(fill, "#000000", 0.45);

  if (def.pattern === "glass") {
    const g = withAlpha(fill, 0.3);
    rect(g, 0, 0, S, S);
    rect(withAlpha(top, 0.45), 4, 4, 2, S - 8);
    rect(withAlpha(top, 0.45), 4, 4, S - 8, 2);
    rect(withAlpha(top, 0.5), 9, 27, 16, 3);
    rect(withAlpha(top, 0.35), 15, 21, 10, 3);
    rect(dark, 0, 0, S, 2); rect(dark, 0, S - 2, S, 2);
    rect(dark, 0, 0, 2, S); rect(dark, S - 2, 0, 2, S);
    return;
  }

  if (!TRANSPARENT_PATTERNS.has(def.pattern)) rect(fill, 0, 0, S, S);

  switch (def.pattern) {
    case "log": {
      for (let x = 0; x < S; x += 5) {
        rect(rng() < 0.55 ? top : dark, x + Math.floor(rng() * 2), 0, 2 + Math.floor(rng() * 2), S);
      }
      speckle(rect, rng, [dark, top], 10, 2, 6);
      rect(deep, 0, 0, 2, S); rect(deep, S - 2, 0, 2, S);
      break;
    }
    case "planks": {
      for (let y = 0; y < S; y += 10) {
        rect(top, 0, y, S, 2);
        rect(deep, 0, y + 8, S, 2);
        rect(deep, y % 20 ? 12 : 30, y, 2, 8);
        speckle(rect, rng, [dark, light], 4, 2, 5);
      }
      break;
    }
    case "leaves": {
      for (let i = 0; i < 26; i++) {
        const c = rng() < 0.45 ? top : rng() < 0.5 ? dark : light;
        rect(c, rng() * S, rng() * S, 4 + Math.floor(rng() * 5), 4 + Math.floor(rng() * 4));
      }
      speckle(rect, rng, [top, light, dark], 16, 2, 4);
      break;
    }
    case "ore": {
      speckle(rect, rng, [dark, light], 12, 3, 7);
      for (let i = 0; i < 5; i++) {
        const x = 4 + rng() * (S - 16), y = 4 + rng() * (S - 16);
        rect(top, x, y, 6 + rng() * 4, 5 + rng() * 4);
        rect(mix(top, "#ffffff", 0.45), x + 1, y + 1, 3, 2);
      }
      break;
    }
    case "wool": {
      for (let y = 0; y < S; y += 4) rect(rng() < 0.5 ? top : dark, 0, y, S, 1);
      speckle(rect, rng, [top, dark, light], 26, 2, 5);
      break;
    }
    case "brick": {
      for (let y = 0; y < S; y += 10) {
        rect(deep, 0, y + 8, S, 2);
        const off = (y / 10) % 2 ? 8 : 0;
        for (let x = -off; x < S; x += 16) {
          rect(deep, x + 14, y, 2, 8);
          rect(top, x + 1, y + 1, 13, 2);
        }
      }
      speckle(rect, rng, [dark, light], 8, 2, 4);
      break;
    }
    case "tiles": {
      for (let y = 0; y < S; y += 10) {
        for (let x = 0; x < S; x += 10) {
          rect(rng() < 0.5 ? top : dark, x, y, 8, 8);
          rect(light, x + 1, y + 1, 6, 2);
        }
      }
      break;
    }
    case "smooth": {
      rect(top, 0, 0, S, 4);
      for (let i = 0; i < 5; i++) rect(i % 2 ? light : dark, 0, rng() * S, S, 2);
      rect(deep, 0, 0, 1, S); rect(deep, S - 1, 0, 1, S);
      break;
    }
    case "terracotta": {
      for (let i = 0; i < 4; i++) rect(i % 2 ? light : dark, 0, rng() * S, S, 2 + Math.floor(rng() * 3));
      speckle(rect, rng, [light, dark, top], 14, 2, 6);
      break;
    }
    case "crystal": {
      for (let i = 0; i < 4; i++) {
        const x = rng() * (S - 16), y = rng() * (S - 16);
        rect(top, x, y, 8 + rng() * 8, 8 + rng() * 8);
        rect(mix(top, "#ffffff", 0.55), x + 2, y + 2, 4, 5);
        rect(dark, x + 8, y + 7, 5, 7);
      }
      speckle(rect, rng, [top, light], 10, 2, 4);
      break;
    }
    case "ice": {
      rect(top, 0, 0, S, 3);
      for (let i = 0; i < 3; i++) {
        const x = 4 + i * 12;
        for (let k = 0; k < 5; k++) rect("rgba(255, 255, 255, 0.45)", x + k * 3, 8 + k * 5, 12, 3);
      }
      rect("rgba(255, 255, 255, 0.55)", 2, 2, 14, 2);
      rect("rgba(20, 60, 120, 0.22)", 0, S - 4, S, 4);
      break;
    }
    case "campfire": {
      for (let x = 0; x < S; x += 8) rect(x % 16 ? "#8a5a30" : "#6b4626", x, 28 + (x % 16 ? 2 : 0), 11, 6);
      rect(deep, 0, 34, S, 2);
      for (let i = 0; i < 5; i++) {
        const x = 6 + i * 6;
        rect(top, x, 11 + (i % 2) * 4, 5, 18);
        rect(mix(top, "#ffffff", 0.55), x + 1, 17 + (i % 2) * 3, 3, 8);
      }
      rect(mix(top, "#ffffff", 0.7), 18, 5, 4, 9);
      break;
    }
    case "lantern": {
      rect(deep, 12, 2, 16, 4);
      rect(deep, 16, 6, 8, 3);
      rect(top, 14, 9, 12, 20);
      rect(mix(top, "#ffffff", 0.65), 17, 12, 6, 12);
      rect(deep, 12, 29, 16, 5);
      rect(deep, 17, 34, 6, 3);
      break;
    }
    case "chain": {
      for (let y = 0; y < S; y += 10) {
        rect(top, 15, y, 10, 3);
        rect(deep, 13, y + 2, 3, 6); rect(deep, 24, y + 2, 3, 6);
        rect(fill, 17, y + 1, 6, 2);
      }
      break;
    }
    case "bookshelf": {
      rect(top, 0, 0, S, 3); rect(top, 0, 18, S, 3); rect(top, 0, S - 3, S, 3);
      const spines = ["#b23b3b", "#3b6bb2", "#3ba55c", "#d9b03a", "#8b4fc0", "#d9772f"];
      for (const shelfY of [4, 21]) {
        let x = 3;
        while (x < S - 4) {
          const w = 3 + Math.floor(rng() * 3);
          rect(spines[Math.floor(rng() * spines.length)]!, x, shelfY, w, 13);
          rect("rgba(255, 255, 255, 0.25)", x, shelfY, w, 2);
          x += w + 1;
        }
      }
      break;
    }
    case "ladder": {
      rect(fill, 7, 0, 4, S); rect(fill, 29, 0, 4, S);
      rect(deep, 7, 0, 1, S); rect(deep, 29, 0, 1, S);
      for (let y = 4; y < S; y += 9) { rect(top, 7, y, 26, 4); rect(deep, 7, y + 3, 26, 1); }
      break;
    }
    case "mushroom": {
      speckle(rect, rng, [dark, light], 10, 3, 7);
      for (let i = 0; i < 5; i++) {
        const x = 3 + rng() * (S - 16), y = 3 + rng() * (S - 16);
        rect(top, x, y, 7 + rng() * 5, 6 + rng() * 5);
      }
      break;
    }
    case "petals": {
      for (let i = 0; i < 9; i++) {
        const x = 3 + rng() * (S - 9), y = 12 + rng() * (S - 18);
        rect(fill, x, y, 6, 4);
        rect(top, x + 1, y, 3, 2);
      }
      break;
    }
    case "hay": {
      for (let y = 0; y < S; y += 12) { rect(deep, 0, y + 10, S, 2); rect(top, 0, y, S, 2); }
      speckle(rect, rng, [top, deep, light], 22, 2, 5);
      break;
    }
    case "fence": {
      rect(fill, 4, 4, 8, S - 8); rect(fill, 28, 4, 8, S - 8);
      rect(top, 4, 10, 32, 6); rect(top, 4, 24, 32, 6);
      rect(deep, 4, 4, 3, S - 8); rect(deep, 28, 4, 3, S - 8);
      break;
    }
    case "item": {
      rect(deep, 8, 15, 24, 15);
      rect(fill, 10, 11, 20, 15);
      rect(top, 12, 12, 9, 4);
      rect(mix(fill, "#ffffff", 0.6), 22, 14, 4, 3);
      rect(deep, 10, 24, 20, 2);
      break;
    }
    case "bamboo": {
      rect("#2f6a24",16,0,8,S);rect("#4f9a3a",17,0,5,S);rect("#8be05c",18,0,2,S);
      for(const ny of [8,20,32]){rect("#26561d",15,ny,10,2);rect("#a8f078",16,ny-1,4,1);}
      rect("#3f8a32",24,5,8,3);rect("#6bc748",25,4,5,2);rect("#3f8a32",8,17,8,3);rect("#6bc748",10,16,5,2);break;
    }
    case "glow_berries": {
      rect("#2f6a29",18,0,3,S);rect("#4e9942",19,0,1,S);rect("#3b7d33",12,8,6,3);rect("#3b7d33",21,20,7,3);
      for(const [bx,by] of [[14,13],[22,24],[15,31]] as const){rect("#b86b18",bx,by,6,6);rect("#ffcf54",bx+1,by+1,4,4);rect("#fff4b8",bx+1,by+1,2,2);}break;
    }
    case "mangrove_roots": {
      const d="#3b2618",m="#5a3d28",l="#755238";rect(d,4,0,6,S);rect(m,5,0,3,S);rect(d,30,0,6,S);rect(l,31,0,2,S);
      rect(d,16,6,7,34);rect(m,17,8,4,32);rect(m,4,10,32,5);rect(l,6,10,10,2);rect(d,10,24,20,5);rect(m,12,24,12,2);break;
    }
    case "sculk": {rect("#09161c",0,0,S,S);rect("#112932",2,2,36,36);speckle(rect,rng,["#051015","#18464d","#29a8a6","#58fff0"],34,2,5);break;}
    case "sculk_sensor": {rect("#0a2329",2,28,36,12);rect("#124852",4,29,32,4);rect("#07191d",8,33,24,7);for(const tx of [7,15,23,30]){rect("#1f7c82",tx,15,3,13);rect("#55fff2",tx,13,3,4);rect("#b8fff9",tx,13,2,2);}break;}
    case "sculk_catalyst": {rect("#0a191f",0,0,S,S);rect("#d9d5be",0,0,S,7);rect("#bfb99d",0,5,S,3);rect("#0b2b33",6,8,28,26);speckle(rect,rng,["#15525b","#2ac9c4","#66fff2"],22,2,5);rect("#d9d5be",0,34,S,6);break;}
    case "speckle":
    default: {
      rect(top, 0, 0, S, 4);
      speckle(rect, rng, [top, dark, light], 22, 2, 6);
      break;
    }
  }
}

export function paintExtra(block: string, rect: Rect): boolean {
  const art = ART[block];
  if (art) {
    art[0].forEach((row, y) => [...row].forEach((ch, x) => { const c = art[1][ch]; if (c) rect(c, 2 + x * 3, 5 + y * 3, 3, 3); }));
    return true;
  }
  const brick = BRICK[block];
  if (brick) {
    rect(brick[0], 0, 0, 40, 40);
    for (let y = 0; y < 40; y += 10) {
      rect(brick[1], 0, y + 8, 40, 2);
      rect(brick[1], (y % 20 ? 8 : 28), y, 2, 8);
    }
    return true;
  }
  const def = getExtraBlockDef(block);
  if (!def) return false;
  paintPattern(def, rect);
  return true;
}
