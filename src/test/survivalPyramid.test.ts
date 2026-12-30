import { describe, expect, it } from "vitest";
import {
  CHUNK_WIDTH,
  PYRAMID_HEIGHT,
  PYRAMID_REGION_CHUNKS,
  PYRAMID_SEPARATION_CHUNKS,
  generateChunk,
  getBiomeForChunk,
  getDesertPyramidInfo,
  getPyramidCandidateChunk,
  isPyramidChunk,
  isVillageChunk,
} from "../game/survivalTerrain";
import {
  SURVIVAL_ZOOM,
  createSurvivalState,
  getChestSlots,
  interactSurvivalAtScreen,
} from "../game/survivalMode";

function findPyramidChunk(seed: number): number {
  for (let cx = 1; cx < 5000; cx++) if (isPyramidChunk(cx, seed)) return cx;
  throw new Error(`ピラミッドが見つかりません: seed=${seed}`);
}

describe("desert pyramid placement (Minecraft Java rules)", () => {
  it("picks one candidate per 32-chunk region inside the 24-chunk spread", () => {
    const seed = 987654321;
    for (let region = -40; region <= 40; region++) {
      const candidate = getPyramidCandidateChunk(region, seed);
      // 砂漠チャンクが候補ウィンドウに無いリージョンは -1
      if (candidate === -1) continue;
      expect(candidate).toBeGreaterThanOrEqual(region * PYRAMID_REGION_CHUNKS);
      expect(candidate).toBeLessThan(
        region * PYRAMID_REGION_CHUNKS + PYRAMID_REGION_CHUNKS - PYRAMID_SEPARATION_CHUNKS,
      );
      // 隣のリージョンの候補までは8チャンク以上離れる
      const next = getPyramidCandidateChunk(region + 1, seed);
      if (next !== -1) expect(next - candidate).toBeGreaterThanOrEqual(PYRAMID_SEPARATION_CHUNKS);
    }
  });

  it("puts one pyramid in every region whose spread window has a free desert chunk", () => {
    const seed = 20261228;
    const spread = PYRAMID_REGION_CHUNKS - PYRAMID_SEPARATION_CHUNKS;
    const regionCount = 1000;
    let regionsWithDesert = 0;
    for (let region = -regionCount / 2; region < regionCount / 2; region++) {
      const start = region * PYRAMID_REGION_CHUNKS;
      let hasDesert = false;
      let pyramids = 0;
      for (let cx = start; cx < start + PYRAMID_REGION_CHUNKS; cx++) {
        const usableDesert =
          cx !== 0 &&
          cx < start + spread &&
          getBiomeForChunk(cx, seed) === "desert" &&
          !isVillageChunk(cx, seed);
        if (usableDesert) hasDesert = true;
        if (isPyramidChunk(cx, seed)) {
          pyramids++;
          expect(usableDesert).toBe(true);
          expect(getPyramidCandidateChunk(region, seed)).toBe(cx);
        }
      }
      if (hasDesert) regionsWithDesert++;
      expect(pyramids).toBe(hasDesert ? 1 : 0);
    }
    // 砂漠のチャンクが候補ウィンドウにあるリージョンはほぼ確実に1基建つ
    expect(regionsWithDesert / regionCount).toBeGreaterThan(0.75);
  });

  it("never builds a pyramid in the spawn chunk or on a village chunk", () => {
    for (let seed = 1; seed <= 100; seed++) {
      expect(isPyramidChunk(0, seed)).toBe(false);
      for (let cx = -80; cx <= 80; cx++) {
        if (isPyramidChunk(cx, seed)) expect(isVillageChunk(cx, seed)).toBe(false);
      }
    }
  });

  it("leaves chunks without a pyramid (or village) free of terracotta and carved sandstone", () => {
    const seed = 777;
    const cx = findPyramidChunk(seed);
    const pyramidOnly = new Set(["terracotta", "orange_terracotta", "blue_terracotta", "chiseled_sandstone"]);
    let checked = 0;
    for (let other = cx + 1; other < cx + 40 && checked < 10; other++) {
      if (isPyramidChunk(other, seed) || isVillageChunk(other, seed)) continue;
      const chunk = generateChunk(other, seed);
      expect(chunk.blocks.some((block) => pyramidOnly.has(block))).toBe(false);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("desert pyramid structure", () => {
  it("builds a stepped sandstone pyramid with a summit shaft and a treasure room", () => {
    const seed = 424242;
    const cx = findPyramidChunk(seed);
    const info = getDesertPyramidInfo(cx, seed)!;
    expect(info).not.toBeNull();
    expect(info.chests).toHaveLength(2);
    const chunk = generateChunk(cx, seed);
    expect(chunk.biome).toBe("desert");
    const { blocks, surfaceY } = chunk;
    const at = (lx: number, y: number) => blocks[y * CHUNK_WIDTH + lx];
    const P = info.floorY;

    // 土台は水平に均され、一部の列だけが浮いたり埋まったりしない
    for (let lx = 1; lx <= 14; lx++) expect(surfaceY[lx]).toBe(P);

    // 最下段は14マスすべて砂岩
    for (let lx = 1; lx <= 14; lx++) expect(at(lx, P - 1)).toBe("sandstone");

    // 階段状の外形（上に行くほど1マスずつ狭くなる）。段の縁は砂岩にテラコッタの帯を巻き、
    // 入口の両脇は模様入りの砂岩にする（本家の砂漠の寺院の配色）
    const edgeByLayer: Record<number, string> = {
      0: "sandstone", 1: "orange_terracotta", 2: "terracotta", 3: "sandstone", 4: "sandstone", 5: "chiseled_sandstone",
    };
    for (let layer = 0; layer < PYRAMID_HEIGHT - 1; layer++) {
      const y = P - 1 - layer;
      expect(at(1 + layer, y)).toBe(edgeByLayer[layer]);
      expect(at(14 - layer, y)).toBe(edgeByLayer[layer]);
    }
    // 段の外側は削られて空気のまま（シルエットがはみ出さない）
    for (let layer = 1; layer < PYRAMID_HEIGHT - 1; layer++) {
      expect(at(layer, P - 1 - layer)).toBe("air");
      expect(at(15 - layer, P - 1 - layer)).toBe("air");
    }
    expect(at(1, P - 2)).toBe("air");
    expect(at(14, P - 2)).toBe("air");

    // 宝物室の天井（上から3段目）を横切るテラコッタの帯: 砂岩・橙・青・縦穴・青・橙・砂岩
    expect(at(4, P - 4)).toBe("sandstone");
    expect(at(5, P - 4)).toBe("orange_terracotta");
    expect(at(6, P - 4)).toBe("blue_terracotta");
    expect(at(9, P - 4)).toBe("blue_terracotta");
    expect(at(10, P - 4)).toBe("orange_terracotta");
    expect(at(11, P - 4)).toBe("sandstone");
    // その1段上は縁が砂岩、内側がテラコッタ
    expect(at(5, P - 5)).toBe("sandstone");
    expect(at(6, P - 5)).toBe("terracotta");
    expect(at(9, P - 5)).toBe("terracotta");
    expect(at(10, P - 5)).toBe("sandstone");

    // 頂上の入口: 上端2マスが縦穴として空き、その両脇(6列目・9列目)が模様入りの砂岩
    expect(at(7, P - PYRAMID_HEIGHT)).toBe("air");
    expect(at(8, P - PYRAMID_HEIGHT)).toBe("air");
    expect(at(6, P - PYRAMID_HEIGHT)).not.toBe("chiseled_sandstone");
    expect(at(9, P - PYRAMID_HEIGHT)).not.toBe("chiseled_sandstone");
    expect(at(6, P - PYRAMID_HEIGHT + 1)).toBe("chiseled_sandstone");
    expect(at(9, P - PYRAMID_HEIGHT + 1)).toBe("chiseled_sandstone");
    for (let y = P - PYRAMID_HEIGHT; y <= P - 4; y++) {
      expect(at(7, y)).toBe("air");
      expect(at(8, y)).toBe("air");
    }

    // 宝物室（内寸 横8×高さ2）は縦穴の真下にあり、床は砂岩で塞がれている
    for (let lx = 4; lx <= 11; lx++) {
      expect(at(lx, P - 3)).toBe("air");
      expect(at(lx, P - 2)).toBe(lx === 5 || lx === 10 ? "chest" : "air");
      expect(at(lx, P - 1)).toBe("sandstone");
    }
    for (const chest of info.chests) {
      expect(at(chest.tx - cx * CHUNK_WIDTH, chest.ty)).toBe("chest");
    }

    // 部屋の左右の壁と天井（縦穴の部分を除く）
    expect(at(3, P - 3)).toBe("terracotta");
    expect(at(12, P - 3)).toBe("terracotta");
    expect(at(3, P - 2)).toBe("sandstone");
    expect(at(12, P - 2)).toBe("sandstone");
    for (let lx = 4; lx <= 11; lx++) {
      if (lx === 7 || lx === 8) continue;
      expect(at(lx, P - 4)).not.toBe("air");
    }
  });
});

describe("desert pyramid treasure", () => {
  it("fills the pyramid chests with loot on first open and leaves normal chests empty", () => {
    const seed = 20260101;
    const cx = findPyramidChunk(seed);
    const info = getDesertPyramidInfo(cx, seed)!;
    const s = createSurvivalState(seed);
    const chest = info.chests[0]!;
    const slots = getChestSlots(s, `${chest.tx},${chest.ty}`);
    const loot = slots.filter((slot) => slot && slot.count > 0);
    expect(loot.length).toBeGreaterThanOrEqual(1);
    // 同じ場所を2回開いても中身は変わらない
    expect(getChestSlots(s, `${chest.tx},${chest.ty}`)).toBe(slots);
    // ピラミッド以外の場所のチェストには宝物が入っていない
    const plain = getChestSlots(s, "10,10");
    expect(plain.every((slot) => slot === null)).toBe(true);
  });

  it("keeps the loot when a pyramid chest is mined before being opened", () => {
    const seed = 20260101;
    const cx = findPyramidChunk(seed);
    const info = getDesertPyramidInfo(cx, seed)!;
    const s = createSurvivalState(seed);
    const chest = info.chests[1]!;
    s.camX = 0;
    s.camY = 0;
    s.x = chest.tx * 40;
    s.y = chest.ty * 40;
    const mined = interactSurvivalAtScreen(
      s,
      (chest.tx * 40 + 20) * SURVIVAL_ZOOM,
      (chest.ty * 40 + 20) * SURVIVAL_ZOOM,
      "mine",
    );
    expect(mined).toBe(true);
    const carried = s.inventory.find((slot) => slot?.type === "chest");
    expect(carried?.chestId).toBeTruthy();
    const stored = s.chestItemContents.get(carried!.chestId!) ?? [];
    expect(stored.some((slot) => slot && slot.count > 0)).toBe(true);
  });

  it("lets the player mine sandstone and keep it in the inventory", () => {
    const seed = 20260101;
    const cx = findPyramidChunk(seed);
    const info = getDesertPyramidInfo(cx, seed)!;
    const s = createSurvivalState(seed);
    const tx = cx * CHUNK_WIDTH + 2;
    const ty = info.floorY - 1;
    s.camX = 0;
    s.camY = 0;
    s.x = tx * 40;
    s.y = ty * 40;
    expect(
      interactSurvivalAtScreen(
        s,
        (tx * 40 + 20) * SURVIVAL_ZOOM,
        (ty * 40 + 20) * SURVIVAL_ZOOM,
        "mine",
      ),
    ).toBe(true);
    expect(s.drops.some((drop) => drop.type === "sandstone")).toBe(true);
  });
});
