import { describe, it, expect } from "vitest";
import { createGame, step } from "../game/engine";
import { createCommandWorldLevel, executeCommand } from "../game/commandWorld";
import { BORDER_X, FAR_START, FLOAT_ZONE, LOOP_ZONE, farGravityScale, farLandsWarp, farCheckpointIndex } from "../game/farLands";

describe("far lands", () => {
  it("puts the world border at the far end of the command world", () => {
    const level = createCommandWorldLevel();
    expect(level.length).toBe(BORDER_X);
    expect(level.farLands).toBe(true);
  });
  it("teleports to the far lands and to a Minecraft-style X", () => {
    const far = executeCommand("tp @s farlands");
    expect(far.action).toBe("TELEPORT");
    expect(far.x).toBe(FAR_START + 100);
    expect(executeCommand("tp @s 29999984").x).toBe(BORDER_X - 24);
  });
  it("uses quarter gravity only inside the anomaly zone", () => {
    const level = createCommandWorldLevel();
    expect(farGravityScale({ x: FLOAT_ZONE.from + 10 }, level)).toBe(0.25);
    expect(farGravityScale({ x: FAR_START }, level)).toBe(1);
  });
  it("loops the low corridor but not the invisible path above", () => {
    const s = createGame();
    s.x = LOOP_ZONE.from + LOOP_ZONE.len + 5; s.y = 388; farLandsWarp(s);
    expect(s.x).toBe(LOOP_ZONE.from + 5);
    s.x = LOOP_ZONE.from + LOOP_ZONE.len + 5; s.y = 208; farLandsWarp(s);
    expect(s.x).toBe(LOOP_ZONE.from + LOOP_ZONE.len + 5);
  });
  it("stops the player at the world border", () => {
    const level = createCommandWorldLevel();
    const s = createGame();
    s.x = BORDER_X - 30; s.y = 388; s.checkpoint = farCheckpointIndex(level, s.x);
    for (let i = 0; i < 120; i++) step(s, { left: false, right: true, jump: false, dash: false }, level, 1 / 120);
    expect(s.x).toBeLessThanOrEqual(BORDER_X - 24);
  });
});
