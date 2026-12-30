import { describe, expect, it } from "vitest";
import {
  CHUNK_WIDTH,
  generateChunk,
  getMineshaftSpanForChunk,
  isMineshaftChunk,
  isMineshaftChestAt,
  isPyramidChunk,
  isVillageChunk,
} from "../game/survivalTerrain";
import { getMineshaftChestTile, type MineshaftSpan } from "../game/mineshaft";
import { NEW_IDS } from "../game/newItems";
import { SURVIVAL_ZOOM, createSurvivalState, getChestSlots, interactSurvivalAtScreen } from "../game/survivalMode";

const SEED = 24681357;

function blockAt(seed: number, tx: number, ty: number) {
  const cx = Math.floor(tx / CHUNK_WIDTH);
  const lx = tx - cx * CHUNK_WIDTH;
  return generateChunk(cx, seed).blocks[ty * CHUNK_WIDTH + lx]!;
}

function findMineshaft(seed: number): { cx: number; span: MineshaftSpan } {
  for (let cx = -300; cx < 1200; cx++) {
    const span = getMineshaftSpanForChunk(cx, seed);
    if (span) return { cx, span };
  }
  throw new Error(`廃坑が見つかりません: seed=${seed}`);
}

describe("abandoned mineshaft placement", () => {
  it("places a multi-chunk mineshaft in most regions, never on village or pyramid chunks", () => {
    let chunksWithShaft = 0;
    for (let cx = -96; cx < 96; cx++) {
      if (!isMineshaftChunk(cx, SEED)) continue;
      chunksWithShaft++;
      expect(isVillageChunk(cx, SEED)).toBe(false);
      expect(isPyramidChunk(cx, SEED)).toBe(false);
    }
    expect(chunksWithShaft).toBeGreaterThan(0);
    const { span } = findMineshaft(SEED);
    const length = span.endChunk - span.startChunk + 1;
    expect(length).toBeGreaterThanOrEqual(3);
    expect(length).toBeLessThanOrEqual(4);
    // 区間内のどのチャンクから見ても同じ廃坑になる（チャンク境界で途切れない）
    for (let c = span.startChunk; c <= span.endChunk; c++) {
      expect(getMineshaftSpanForChunk(c, SEED)).toEqual(span);
    }
  });
});

describe("abandoned mineshaft structure", () => {
  it("carves a 3-tall corridor with plank beams, fence posts, torches, rails and cobwebs", () => {
    const { span } = findMineshaft(SEED);
    const originX = span.originX;
    const tiles = (span.endChunk - span.startChunk + 1) * CHUNK_WIDTH;
    const top = span.topY;

    // 坑道の3マス分は空洞で、木製の足場・レール・クモの巣・チェスト以外はない
    const allowed = new Set(["air", "plank", "oak_fence", "torch", "rail", "cobweb", "chest"]);
    const seen = new Map<string, number>();
    for (let tx = originX; tx < originX + tiles; tx++) {
      for (let y = top; y <= top + 2; y++) {
        const block = blockAt(SEED, tx, y);
        expect(allowed.has(block)).toBe(true);
        seen.set(block, (seen.get(block) ?? 0) + 1);
      }
    }
    expect(seen.get("plank") ?? 0).toBeGreaterThan(0);
    expect(seen.get("oak_fence") ?? 0).toBeGreaterThan(0);
    expect(seen.get("rail") ?? 0).toBeGreaterThan(0);
    expect(seen.get("cobweb") ?? 0).toBeGreaterThan(0);

    // 5マスごとの支柱: 天井の梁が板材、柵の柱（ところどころ松明付き）、床の梁が板材
    for (let d = 0; d < tiles; d += 5) {
      const x = originX + d;
      expect(blockAt(SEED, x, top)).toBe("plank");
      expect(["oak_fence", "torch"]).toContain(blockAt(SEED, x, top + 1));
      expect(blockAt(SEED, x, top + 2)).toBe("oak_fence");
    }

    // クモの巣は支柱の脇の天井角（坑道上部）にかかっている
    let cobwebs = 0;
    for (let tx = originX; tx < originX + tiles; tx++) {
      for (const y of [top + 1, top + 2]) {
        if (blockAt(SEED, tx, y) !== "cobweb") continue;
        cobwebs++;
        const nearFrame = [tx - 1, tx + 1].some((x) => (x - originX) % 5 === 0);
        expect(nearFrame).toBe(true);
      }
    }
    expect(cobwebs).toBeGreaterThan(0);
  });

  it("puts a chest in the corridor and gives it mineshaft loot on first open", () => {
    const s = createSurvivalState(SEED);
    let chest: { tx: number; ty: number } | null = null;
    for (let cx = -300; cx < 1200 && !chest; cx++) {
      const span = getMineshaftSpanForChunk(cx, SEED);
      if (span) chest = getMineshaftChestTile(span, SEED);
    }
    expect(chest).not.toBeNull();
    expect(blockAt(SEED, chest!.tx, chest!.ty)).toBe("chest");
    expect(isMineshaftChestAt(chest!.tx, chest!.ty, SEED)).toBe(true);
    expect(isMineshaftChestAt(chest!.tx + 1, chest!.ty, SEED)).toBe(false);

    const slots = getChestSlots(s, `${chest!.tx},${chest!.ty}`);
    const loot = slots.filter((slot) => slot && slot.count > 0);
    expect(loot.length).toBeGreaterThanOrEqual(1);
    const allowed = new Set<string>([
      "apple", "rail", "torch", "bread", "iron_ingot", "coal_ore", "gold_ingot", "diamond",
      "sugar_cane", "totem_of_undying", ...NEW_IDS,
    ]);
    for (const slot of loot) expect(allowed.has(slot!.type)).toBe(true);
    // 開き直しても中身は変わらない
    expect(getChestSlots(s, `${chest!.tx},${chest!.ty}`)).toBe(slots);
    // 廃坑のチェスト以外は空のまま
    expect(getChestSlots(s, "10,10").every((slot) => slot === null)).toBe(true);
  });

  it("drops string only when a cobweb is broken with a sword", () => {
    let target: { tx: number; ty: number } | null = null;
    for (let cx = -300; cx < 1200 && !target; cx++) {
      const span = getMineshaftSpanForChunk(cx, SEED);
      if (!span) continue;
      for (let c = span.startChunk; c <= span.endChunk && !target; c++) {
        const chunk = generateChunk(c, SEED);
        for (let y = span.topY + 1; y <= span.topY + 2 && !target; y++) {
          for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
            if (chunk.blocks[y * CHUNK_WIDTH + lx] === "cobweb") {
              target = { tx: c * CHUNK_WIDTH + lx, ty: y };
              break;
            }
          }
        }
      }
    }
    expect(target).not.toBeNull();
    const { tx, ty } = target!;
    const s = createSurvivalState(SEED);
    s.camX = 0;
    s.camY = 0;
    s.x = tx * 40;
    s.y = ty * 40;
    const sx = (tx * 40 + 20) * SURVIVAL_ZOOM;
    const sy = (ty * 40 + 20) * SURVIVAL_ZOOM;

    // 素手で壊しても何も落ちない
    s.selectedSlot = 0;
    s.inventory[0] = null;
    expect(interactSurvivalAtScreen(s, sx, sy, "mine")).toBe(true);
    expect(s.drops.some((drop) => drop.type === "string")).toBe(false);

    // 剣で壊すと糸が落ちる
    s.world.setBlockAtTile(tx, ty, "cobweb");
    s.inventory[0] = { type: "iron_sword", count: 1 };
    expect(interactSurvivalAtScreen(s, sx, sy, "mine")).toBe(true);
    expect(s.drops.some((drop) => drop.type === "string")).toBe(true);
  });
});
