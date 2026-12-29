import { describe, expect, it } from "vitest";
import {
  CHUNK_WIDTH,
  generateChunk,
  getBiomeForChunk,
  isPyramidChunk,
  isVillageChunk,
} from "../game/survivalTerrain";
import { canHaveVillage, villageStartChunk } from "../game/village";
import { getVillageLoot } from "../game/survivalTerrain";

function findChunk(seed: number, pick: (cx: number) => boolean, from = -200, to = 2000): number {
  for (let cx = from; cx < to; cx++) if (pick(cx)) return cx;
  throw new Error(`条件に合うチャンクが見つかりません: seed=${seed}`);
}

function findVillageStart(seed: number): number {
  for (let region = -40; region < 200; region++) {
    const start = villageStartChunk(region, seed);
    if (start === null) continue;
    if (!canHaveVillage(getBiomeForChunk(start + 1, seed))) continue;
    if (isPyramidChunk(start + 1, seed)) continue;
    return start;
  }
  throw new Error(`村が見つかりません: seed=${seed}`);
}

describe("terrain blocks", () => {
  it("mixes granite, diorite, andesite, gravel, tuff and coarse dirt into the strata", () => {
    const seed = 555;
    const found = new Set<string>();
    for (let cx = 0; cx < 80; cx++) {
      for (const block of generateChunk(cx, seed).blocks) found.add(block);
    }
    for (const type of ["granite", "diorite", "andesite", "gravel", "tuff", "coarse_dirt"]) {
      expect(found.has(type), type).toBe(true);
    }
  });

  it("puts a sandstone layer under the desert sand like vanilla deserts", () => {
    const seed = 424242;
    const cx = findChunk(
      seed,
      (c) => getBiomeForChunk(c, seed) === "desert" && !isPyramidChunk(c, seed) && !isVillageChunk(c, seed),
    );
    const chunk = generateChunk(cx, seed);
    let sandOverSandstone = 0;
    for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
      const top = chunk.surfaceY[lx]!;
      if (chunk.blocks[top * CHUNK_WIDTH + lx] !== "sand") continue;
      if (chunk.blocks[(top + 2) * CHUNK_WIDTH + lx] === "sandstone") sandOverSandstone++;
    }
    expect(sandOverSandstone).toBeGreaterThan(CHUNK_WIDTH / 2);
  });
});

describe("village well", () => {
  it("builds a cobblestone well with a water pool, fence posts and a slab roof", () => {
    const seed = 13579;
    const start = findVillageStart(seed);
    const middle = generateChunk(start + 1, seed);
    const base = start * CHUNK_WIDTH;
    const g = middle.surfaceY[8]!; // 村の地面（村の24列目 = 真ん中のチャンクの8列目）
    const at = (villageX: number, y: number) =>
      middle.blocks[y * CHUNK_WIDTH + (base + villageX - (start + 1) * CHUNK_WIDTH)];

    // 2マス幅・深さ2マスの水面と、そのまわりの丸石の縁
    for (const x of [19, 20]) {
      expect(at(x, g)).toBe("water");
      expect(at(x, g + 1)).toBe("water");
    }
    for (const x of [18, 21]) {
      expect(at(x, g)).toBe("cobblestone");
      expect(at(x, g + 1)).toBe("cobblestone");
    }
    expect(at(19, g + 2)).toBe("mossy_cobblestone");
    expect(at(20, g + 2)).toBe("mossy_cobblestone");

    // オークのフェンスの柱（左右2本）と、丸石のハーフブロック2段の屋根
    for (const x of [18, 21]) {
      for (let y = g - 3; y <= g - 1; y++) expect(at(x, y)).toBe("oak_fence");
    }
    for (let x = 18; x <= 21; x++) expect(at(x, g - 5)).toBe("cobblestone_slab");
    for (let x = 17; x <= 22; x++) expect(at(x, g - 4)).toBe("cobblestone_slab");

    // 村の家のチェストは今までどおり村の宝物チェストとして扱われる
    const house = generateChunk(start, seed);
    const chestX = 7;
    const chestY = g - 3;
    expect(house.blocks[chestY * CHUNK_WIDTH + chestX]).toBe("chest");
    expect(getVillageLoot(start * CHUNK_WIDTH + chestX, chestY, seed, 27)).not.toBeNull();
  });
});
