import { describe, expect, it } from "vitest";
import {
  SURVIVAL_ZOOM,
  createSurvivalState,
  getCraftResult,
  interactSurvivalAtScreen,
  stepSurvival,
  tryIgnitePortal,
  type InventorySlot,
} from "../game/survivalMode";
import { NETHER_PORTAL_INTERIOR } from "../game/survivalTerrain";

const slot = (type: InventorySlot["type"], count = 1): InventorySlot => ({ type, count });
const emptyGrid = (size: 2 | 3) => Array.from({ length: size * size }, () => null as InventorySlot | null);

function clickTile(s: ReturnType<typeof createSurvivalState>, tx: number, ty: number, mode: "mine" | "place") {
  s.camX = 0;
  s.camY = 0;
  s.x = tx * 40;
  s.y = ty * 40;
  return interactSurvivalAtScreen(s, (tx * 40 + 20) * SURVIVAL_ZOOM, (ty * 40 + 20) * SURVIVAL_ZOOM, mode);
}

function buildObsidianFrame(s: ReturnType<typeof createSurvivalState>, minX: number, minY: number, maxX: number, maxY: number) {
  for (let x = minX - 1; x <= maxX + 1; x++) {
    for (let y = minY - 1; y <= maxY + 1; y++) {
      const onRing = x === minX - 1 || x === maxX + 1 || y === minY - 1 || y === maxY + 1;
      if (onRing) expect(s.world.setBlockAtTile(x, y, "obsidian")).toBe(true);
    }
  }
}

describe("diamond pickaxe and igniter crafting", () => {
  it("crafts a diamond pickaxe from 3 diamonds and 2 sticks in a 3x3 grid", () => {
    const grid = emptyGrid(3);
    grid[0] = slot("diamond");
    grid[1] = slot("diamond");
    grid[2] = slot("diamond");
    grid[4] = slot("stick");
    grid[7] = slot("stick");
    expect(getCraftResult(grid, 3)).toEqual({ type: "diamond_pickaxe", count: 1, consumePerSlot: 1 });
  });

  it("crafts an igniter from an iron ingot and coal ore in a 2x2 grid", () => {
    const grid = emptyGrid(2);
    grid[0] = slot("iron_ingot");
    grid[3] = slot("coal_ore");
    expect(getCraftResult(grid, 2)).toEqual({ type: "igniter", count: 1, consumePerSlot: 1 });
  });
});

describe("obsidian mining rules", () => {
  it("cannot break obsidian without a diamond pickaxe", () => {
    const s = createSurvivalState(123456);
    s.world.setBlockAtTile(21, 12, "obsidian");
    s.inventory[0] = slot("iron_pickaxe");
    s.selectedSlot = 0;
    expect(clickTile(s, 21, 12, "mine")).toBe(false);
    expect(s.world.getBlockAtTile(21, 12)).toBe("obsidian");
  });

  it("breaks obsidian with a diamond pickaxe and drops obsidian", () => {
    const s = createSurvivalState(123456);
    s.world.setBlockAtTile(21, 12, "obsidian");
    s.inventory[0] = slot("diamond_pickaxe");
    s.selectedSlot = 0;
    expect(clickTile(s, 21, 12, "mine")).toBe(true);
    expect(s.world.getBlockAtTile(21, 12)).toBe("air");
    expect(s.drops.some((d) => d.type === "obsidian")).toBe(true);
  });
});

describe("nether portal", () => {
  it("ignites an obsidian frame with the igniter and fills the interior with portal blocks", () => {
    const s = createSurvivalState(123456);
    buildObsidianFrame(s, 21, 11, 22, 13);
    s.inventory[0] = slot("igniter");
    s.selectedSlot = 0;
    expect(clickTile(s, 21, 12, "place")).toBe(true);
    for (let x = 21; x <= 22; x++) {
      for (let y = 11; y <= 13; y++) expect(s.world.getBlockAtTile(x, y)).toBe("portal");
    }
  });

  it("does not ignite when the obsidian ring is incomplete", () => {
    const s = createSurvivalState(123456);
    buildObsidianFrame(s, 21, 11, 22, 13);
    s.world.setBlockAtTile(20, 12, "air");
    expect(tryIgnitePortal(s, 21, 12)).toBe(false);
    expect(s.world.getBlockAtTile(21, 12)).toBe("air");
  });

  it("travels to the nether through a portal and returns through the nether portal", () => {
    const s = createSurvivalState(123456);
    buildObsidianFrame(s, 21, 11, 22, 13);
    expect(tryIgnitePortal(s, 21, 12)).toBe(true);
    s.overworldReturn = { x: 800, y: 880 };

    // ポータルの中に立つとネザーへ移動する
    s.x = 21 * 40 + 8;
    s.y = 11 * 40 + 2;
    s.grounded = true;
    stepSurvival(s, { left: false, right: false, jump: false, dash: false }, 1 / 60);
    expect(s.dimension).toBe("nether");
    expect(s.world.dimension).toBe("nether");
    expect(s.world.getBlockAtTile(2, 40)).toBe("air");
    expect(s.world.getBlockAtTile(2, 41)).toBe("netherrack");

    // ネザー側の帰還ポータルの中に入ると元の場所へ戻る
    s.portalCooldown = 0;
    s.x = (NETHER_PORTAL_INTERIOR.minX + 0.2) * 40;
    s.y = (NETHER_PORTAL_INTERIOR.minY + 1) * 40;
    stepSurvival(s, { left: false, right: false, jump: false, dash: false }, 1 / 60);
    expect(s.dimension).toBe("overworld");
    expect(s.world.dimension).toBe("overworld");
    expect(s.x).toBe(800);
    expect(s.y).toBe(880);
  });

  it("builds a lit return portal in the nether spawn chunk", () => {
    const s = createSurvivalState(123456);
    for (let x = NETHER_PORTAL_INTERIOR.minX; x <= NETHER_PORTAL_INTERIOR.maxX; x++) {
      for (let y = NETHER_PORTAL_INTERIOR.minY; y <= NETHER_PORTAL_INTERIOR.maxY; y++) {
        expect(s.netherWorld.getBlockAtTile(x, y)).toBe("portal");
      }
    }
    expect(s.netherWorld.getBlockAtTile(4, NETHER_PORTAL_INTERIOR.minY)).toBe("obsidian");
  });
});
