import { describe, expect, it } from "vitest";
import { MAX_HEALTH, createSurvivalState, damageSurvival, stepSurvival, type SurvivalState } from "../game/survivalMode";
import { TILE_SIZE } from "../game/survivalTerrain";

const idle = { left: false, right: false, jump: false, dash: false };
const FLOOR_TY = 40;
const TX = 10;

/** 縦穴を作り、落下テスト用の足場を用意する */
function carveShaft(s: SurvivalState) {
  for (let ty = 4; ty < FLOOR_TY; ty++) s.world.setBlockAtTile(TX, ty, "air");
  s.world.setBlockAtTile(TX, FLOOR_TY, "stone");
  s.world.setBlockAtTile(TX, FLOOR_TY + 1, "stone");
}

/** 指定ブロック数ぶん高い位置から落下させ、着地するまで進める */
function dropFrom(s: SurvivalState, blocks: number) {
  const landingY = FLOOR_TY * TILE_SIZE - s.h;
  s.x = TX * TILE_SIZE + 4;
  s.y = landingY - blocks * TILE_SIZE;
  s.vx = 0;
  s.vy = 0;
  s.grounded = false;
  s.fallStartY = null;
  for (let i = 0; i < 600 && !s.grounded && s.deaths === 0; i++) stepSurvival(s, idle, 1 / 60);
}

describe("体力と落下ダメージ", () => {
  it("starts with Minecraft's 20 health (10 hearts)", () => {
    const s = createSurvivalState(12345);
    expect(MAX_HEALTH).toBe(20);
    expect(s.health).toBe(20);
  });

  it("takes no damage from a fall of 3 blocks or less", () => {
    const s = createSurvivalState(12345);
    carveShaft(s);
    dropFrom(s, 3);
    expect(s.grounded).toBe(true);
    expect(s.health).toBe(20);
  });

  it("takes vanilla fall damage (fall blocks - 3) from 4 blocks or more", () => {
    const s4 = createSurvivalState(12345);
    carveShaft(s4);
    dropFrom(s4, 4);
    expect(s4.grounded).toBe(true);
    expect(s4.health).toBe(19);

    const s7 = createSurvivalState(12345);
    carveShaft(s7);
    dropFrom(s7, 7);
    expect(s7.health).toBe(16);
    expect(s7.hurtTimer).toBeGreaterThan(0);
  });

  it("respawning from a lethal fall keeps items and returns to the initial spawn point", () => {
    const s = createSurvivalState(12345);
    carveShaft(s);
    s.inventory[0] = { type: "dirt", count: 12 };
    s.inventory[1] = { type: "iron_pickaxe", count: 1 };
    s.selectedSlot = 1;
    s.equipment.head = "iron_helmet";
    dropFrom(s, 23);
    expect(s.deaths).toBe(1);
    expect(s.health).toBe(MAX_HEALTH);
    const spawn = s.overworldWorld.getSpawnPoint();
    expect(s.dimension).toBe("overworld");
    expect(s.x).toBe(spawn.x);
    expect(s.y).toBe(spawn.y);
    expect(s.inventory[0]).toEqual({ type: "dirt", count: 12 });
    expect(s.inventory[1]).toEqual({ type: "iron_pickaxe", count: 1 });
    expect(s.selectedSlot).toBe(1);
    expect(s.equipment.head).toBe("iron_helmet");
  });

  it("respawns in the overworld spawn even when dying in the nether", () => {
    const s = createSurvivalState(12345);
    s.dimension = "nether";
    s.world = s.netherWorld;
    s.editedTiles = s.netherEdits;
    damageSurvival(s, 50);
    expect(s.dimension).toBe("overworld");
    expect(s.world).toBe(s.overworldWorld);
    expect(s.health).toBe(MAX_HEALTH);
    const spawn = s.overworldWorld.getSpawnPoint();
    expect(s.x).toBe(spawn.x);
    expect(s.y).toBe(spawn.y);
  });
});
