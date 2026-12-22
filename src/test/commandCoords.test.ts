import { describe, expect, it } from "vitest";
import { createGame, step } from "../game/engine";
import type { Level } from "../game/engine";
import {
  COORD_HORIZONTAL_UNIT,
  COORD_UP_UNIT,
  COMMAND_START_FLOOR_Y,
  COMMAND_START_X,
  commandWorldCoords,
  formatCommandCoordsLine,
} from "../game/commandCoords";

describe("command world coordinates (left, up, right)", () => {
  it("shows 0.0, 0.0, 0.0 when standing at the start point", () => {
    const s = createGame();
    s.x = COMMAND_START_X;
    s.y = COMMAND_START_FLOOR_Y - 32;
    expect(commandWorldCoords(s)).toEqual({ left: 0, up: 0, right: 0 });
    expect(formatCommandCoordsLine(commandWorldCoords(s))).toBe("0.0, 0.0, 0.0");
  });
  it("1 unit left/right equals 5 seconds at the normal run speed (265px/s)", () => {
    const s = createGame();
    s.y = COMMAND_START_FLOOR_Y - 32;
    s.x = COMMAND_START_X + 265 * 5; // 右へ1ユニット
    expect(commandWorldCoords(s).right).toBe(1);
    expect(commandWorldCoords(s).left).toBe(-1);
    expect(formatCommandCoordsLine(commandWorldCoords(s))).toBe("-1.0, 0.0, 1.0");
    s.x = COMMAND_START_X - 265 * 5; // 左へ1ユニット
    expect(commandWorldCoords(s).left).toBe(1);
    expect(commandWorldCoords(s).right).toBe(-1);
    expect(formatCommandCoordsLine(commandWorldCoords(s))).toBe("1.0, 0.0, -1.0");
    expect(COORD_HORIZONTAL_UNIT).toBe(1325);
  });
  it("30 units left reads 30.0, 0.0, -30.0 and 30 right reads -30.0, 0.0, 30.0", () => {
    const s = createGame();
    s.y = COMMAND_START_FLOOR_Y - 32;
    s.x = COMMAND_START_X - COORD_HORIZONTAL_UNIT * 30;
    expect(formatCommandCoordsLine(commandWorldCoords(s))).toBe("30.0, 0.0, -30.0");
    s.x = COMMAND_START_X + COORD_HORIZONTAL_UNIT * 30;
    expect(formatCommandCoordsLine(commandWorldCoords(s))).toBe("-30.0, 0.0, 30.0");
  });
  it("1 unit up equals the apex of one normal jump", () => {
    const level: Level = {
      name: "coord-test",
      subtitle: "",
      difficulty: "TEST",
      length: 1200,
      platforms: [{ x: 0, y: COMMAND_START_FLOOR_Y, w: 1200 }],
    };
    const s = createGame();
    s.x = COMMAND_START_X;
    s.y = COMMAND_START_FLOOR_Y - 32;
    s.grounded = true;
    step(s, { left: false, right: false, jump: true, dash: false }, level, 1 / 120);
    let apexUp = 0;
    for (let i = 0; i < 120 && !s.grounded; i++) {
      step(s, { left: false, right: false, jump: false, dash: false }, level, 1 / 120);
      apexUp = Math.max(apexUp, commandWorldCoords(s).up);
    }
    expect(COORD_UP_UNIT).toBeCloseTo(96.33, 1);
    expect(apexUp).toBeCloseTo(1, 1);
    s.y = COMMAND_START_FLOOR_Y - 32 - COORD_UP_UNIT;
    s.grounded = false;
    expect(formatCommandCoordsLine(commandWorldCoords(s))).toBe("0.0, 1.0, 0.0");
  });
});
