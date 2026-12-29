import { describe, expect, it } from "vitest";
import {
  BLOCK_LABELS,
  createSurvivalState,
  getChestSlots,
  getCraftResult,
  interactSurvivalAtScreen,
  SURVIVAL_ZOOM,
  type InventorySlot,
} from "../game/survivalMode";
import {
  BLOCK_STYLES,
  CHUNK_HEIGHT,
  CHUNK_WIDTH,
  generateChunk,
  getBiomeForChunk,
  getCampsiteInfo,
  isCampsiteChestAt,
  isCampsiteChunk,
  isPyramidChunk,
  isVillageChunk,
  type BiomeType,
  type BlockType,
  type SurvivalChunk,
} from "../game/survivalTerrain";
import { EXTRA_BLOCKS, EXTRA_BLOCK_LABELS } from "../game/extraBlocks";
import { paintExtra } from "../game/itemArt";
import { canHaveVillage, villageStartChunk } from "../game/village";

function findChunks(seed: number, biome: BiomeType, count = 3, from = -400, to = 4000): number[] {
  const found: number[] = [];
  for (let cx = from; cx < to && found.length < count; cx++) {
    if (getBiomeForChunk(cx, seed) === biome) found.push(cx);
  }
  if (found.length < count) throw new Error(`バイオームが見つかりません: ${biome} seed=${seed}`);
  return found;
}

function allBlocks(chunk: SurvivalChunk): BlockType[] {
  return chunk.blocks;
}

describe("extra blocks", () => {
  it("adds around a hundred Minecraft-style blocks with styles, labels and textures", () => {
    const names = Object.keys(EXTRA_BLOCKS);
    expect(names.length).toBeGreaterThanOrEqual(100);
    for (const name of names) {
      const type = name as BlockType;
      expect(BLOCK_STYLES[type], name).toBeTruthy();
      expect(BLOCK_LABELS[type], name).toBeTruthy();
      expect(EXTRA_BLOCK_LABELS[type as keyof typeof EXTRA_BLOCK_LABELS]).toBeTruthy();
      let rects = 0;
      const painted = paintExtra(name, () => { rects++; });
      expect(painted, name).toBe(true);
      expect(rects, name).toBeGreaterThan(0);
    }
  });

  it("keeps vanilla materials distinct: planks come from their own logs and campfires from sticks, coal and a log", () => {
    const slot = (type: BlockType, count = 1): InventorySlot => ({ type, count });
    const grid = Array.from({ length: 4 }, () => null) as (InventorySlot | null)[];
    grid[0] = slot("cherry_log");
    expect(getCraftResult(grid, 2)).toEqual({ type: "cherry_planks", count: 4, consumePerSlot: 1 });

    const camp = Array.from({ length: 4 }, () => null) as (InventorySlot | null)[];
    camp[0] = slot("stick");
    camp[1] = slot("coal");
    camp[2] = slot("birch_log");
    expect(getCraftResult(camp, 2)).toEqual({ type: "campfire", count: 1, consumePerSlot: 1 });
  });
});

describe("vanilla-style biomes", () => {
  const seed = 20261229;

  it("generates cherry groves with cherry trees and pink petals", () => {
    const chunks = findChunks(seed, "cherry_grove", 8).map((cx) => generateChunk(cx, seed));
    const blocks = chunks.flatMap(allBlocks);
    expect(blocks).toContain("cherry_log");
    expect(blocks).toContain("cherry_leaves");
    expect(blocks).toContain("pink_petals");
    // 桜の林には村ができない（本家と同じ）
    expect(canHaveVillage("cherry_grove")).toBe(false);
  });

  it("fills ice caves with ice, packed ice and blue ice underground", () => {
    const chunks = findChunks(seed, "ice_cave", 12).map((cx) => generateChunk(cx, seed));
    const iceBlocks = new Set<BlockType>(["ice", "packed_ice", "blue_ice"]);
    let undergroundIce = 0;
    for (const chunk of chunks) {
      for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
        const top = chunk.surfaceY[lx]!;
        for (let y = top + 4; y < CHUNK_HEIGHT - 2; y++) {
          if (iceBlocks.has(chunk.blocks[y * CHUNK_WIDTH + lx]!)) undergroundIce++;
        }
      }
    }
    expect(undergroundIce).toBeGreaterThan(20);
  });

  it("generates dripstone caves with dripstone blocks and pointed dripstone", () => {
    const chunks = findChunks(seed, "dripstone_cave", 12).map((cx) => generateChunk(cx, seed));
    const blocks = chunks.flatMap(allBlocks);
    expect(blocks).toContain("dripstone_block");
    expect(blocks).toContain("pointed_dripstone");
  });

  it("generates badlands with red sand and layered terracotta", () => {
    const chunks = findChunks(seed, "badlands", 4).map((cx) => generateChunk(cx, seed));
    const blocks = chunks.flatMap(allBlocks);
    expect(blocks).toContain("red_sand");
    expect(blocks).toContain("red_sandstone");
    const bands = new Set(["white_terracotta", "yellow_terracotta", "brown_terracotta", "red_terracotta", "light_gray_terracotta", "cyan_terracotta", "pink_terracotta", "purple_terracotta"]);
    expect(blocks.some((b) => bands.has(b))).toBe(true);
  });

  it("generates taiga, jungle, savanna, swamp and mushroom island flora", () => {
    const blocksOf = (biome: BiomeType, count: number) =>
      findChunks(seed, biome, count).flatMap((cx) => allBlocks(generateChunk(cx, seed)));

    const taiga = blocksOf("taiga", 10);
    expect(taiga).toContain("spruce_wall");
    expect(taiga).toContain("spruce_leaves");
    expect(taiga.some((b) => b === "podzol" || b === "grass")).toBe(true);

    const jungle = blocksOf("jungle", 10);
    expect(jungle).toContain("jungle_log");
    expect(jungle).toContain("jungle_leaves");

    const savanna = blocksOf("savanna", 10);
    expect(savanna).toContain("acacia_log");
    expect(savanna).toContain("acacia_leaves");

    const swamp = blocksOf("swamp", 10);
    expect(swamp.some((b) => b === "mud" || b === "clay")).toBe(true);

    const mushroom = blocksOf("mushroom_fields", 10);
    expect(mushroom).toContain("mycelium");
    expect(mushroom.some((b) => b === "red_mushroom_block" || b === "brown_mushroom_block" || b === "mushroom_stem")).toBe(true);
  });

  it("lets villages spawn in taiga and savanna but not in cherry groves or swamps", () => {
    const villageBiomes = new Set<BiomeType>();
    for (let region = -50; region < 800; region++) {
      const start = villageStartChunk(region, seed);
      if (start === null) continue;
      if (!isVillageChunk(start + 1, seed)) continue;
      const biome = getBiomeForChunk(start + 1, seed);
      expect(canHaveVillage(biome)).toBe(true);
      villageBiomes.add(biome);
    }
    expect(villageBiomes.has("taiga") || villageBiomes.has("savanna")).toBe(true);
    expect(villageBiomes.has("cherry_grove")).toBe(false);
    expect(villageBiomes.has("swamp")).toBe(false);
    expect(villageBiomes.has("jungle")).toBe(false);
  });
});

describe("campsite", () => {
  const seed = 777123;

  function findCampsite(): number {
    for (let cx = 1; cx < 4000; cx++) if (isCampsiteChunk(cx, seed)) return cx;
    throw new Error("キャンプ場が見つかりません");
  }

  it("builds tents, a campfire, a lantern post and a chest on flattened ground", () => {
    const cx = findCampsite();
    const info = getCampsiteInfo(cx, seed)!;
    expect(info).not.toBeNull();
    const chunk = generateChunk(cx, seed);
    const at = (tx: number, ty: number) => chunk.blocks[ty * CHUNK_WIDTH + (tx - cx * CHUNK_WIDTH)];
    const { originX, floorY } = info;

    // 焚き火といす、テント、干し草、樽、ランタン
    expect(["campfire", "soul_campfire"]).toContain(at(originX + 5, floorY - 1));
    expect(at(originX + 4, floorY - 1)).toBe("spruce_wall");
    expect(at(originX + 6, floorY - 1)).toBe("spruce_wall");
    expect(at(originX + 0, floorY - 1)).toBe("white_wool");
    expect(at(originX + 1, floorY - 4)).toBe("red_wool");
    expect(at(originX + 10, floorY - 4)).toBe("yellow_wool");
    expect(at(originX + 3, floorY - 1)).toBe("hay_block");
    expect(at(originX + 10, floorY - 1)).toBe("barrel");
    expect(at(originX + 8, floorY - 3)).toBe("lantern");

    // チェストは中のテントにあり、地面はならされている
    expect(at(info.chest.tx, info.chest.ty)).toBe("chest");
    expect(info.chest.tx).toBe(originX + 1);
    expect(chunk.surfaceY[info.chest.tx - cx * CHUNK_WIDTH]).toBe(floorY);
    expect(isCampsiteChestAt(info.chest.tx, info.chest.ty, seed)).toBe(true);
    expect(isCampsiteChestAt(info.chest.tx + 1, info.chest.ty, seed)).toBe(false);
  });

  it("never overlaps the spawn chunk, villages or pyramids", () => {
    expect(isCampsiteChunk(0, seed)).toBe(false);
    for (let cx = -200; cx <= 600; cx++) {
      if (!isCampsiteChunk(cx, seed)) continue;
      expect(isVillageChunk(cx, seed)).toBe(false);
      expect(isPyramidChunk(cx, seed)).toBe(false);
    }
  });

  it("fills the campsite chest with traveller supplies on first open", () => {
    const cx = findCampsite();
    const info = getCampsiteInfo(cx, seed)!;
    const s = createSurvivalState(seed);
    const slots = getChestSlots(s, `${info.chest.tx},${info.chest.ty}`);
    expect(slots.some((slot) => slot && slot.count > 0)).toBe(true);
    // 同じ場所を2回開いても中身は変わらない
    expect(getChestSlots(s, `${info.chest.tx},${info.chest.ty}`)).toBe(slots);
  });
});

describe("copper ore drops", () => {
  it("drops raw copper when mined with a pickaxe", () => {
    const seed = 31337;
    let target: { tx: number; ty: number } | null = null;
    for (let cx = 1; cx < 400 && !target; cx++) {
      if (isVillageChunk(cx, seed) || isPyramidChunk(cx, seed)) continue;
      const chunk = generateChunk(cx, seed);
      for (let lx = 0; lx < CHUNK_WIDTH && !target; lx++) {
        for (let y = 20; y < 44; y++) {
          if (chunk.blocks[y * CHUNK_WIDTH + lx] === "copper_ore") {
            target = { tx: cx * CHUNK_WIDTH + lx, ty: y };
            break;
          }
        }
      }
    }
    expect(target).not.toBeNull();
    const s = createSurvivalState(seed);
    s.inventory[0] = { type: "stone_pickaxe", count: 1 };
    s.selectedSlot = 0;
    s.camX = 0;
    s.camY = 0;
    s.x = target!.tx * 40;
    s.y = target!.ty * 40;
    expect(
      interactSurvivalAtScreen(
        s,
        (target!.tx * 40 + 20) * SURVIVAL_ZOOM,
        (target!.ty * 40 + 20) * SURVIVAL_ZOOM,
        "mine",
      ),
    ).toBe(true);
    expect(s.drops.some((drop) => drop.type === "raw_copper")).toBe(true);
  });
});
