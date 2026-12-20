import { describe, expect, it } from "vitest";
import { createGame, levels, step, respawn, formatTime } from "../game/engine";
import type { GameState, Level } from "../game/engine";
const idle = { left: false, right: false, jump: false, dash: false };
describe("parkour physics", () => {
  it("supports two jumps but rejects a third in the air", () => {
    const s = createGame();
    step(s, { ...idle, jump: true }, levels[0]!, 1 / 120);
    expect(s.jumps).toBe(1);
    step(s, { ...idle, jump: true }, levels[0]!, 1 / 120);
    expect(s.jumps).toBe(2);
    s.vy = 100;
    step(s, { ...idle, jump: true }, levels[0]!, 1 / 120);
    expect(s.vy).toBeGreaterThan(100);
  });
  it("lands on a roof and restores jumping", () => {
    const s = createGame();
    s.y = 390;
    s.vy = 200;
    s.grounded = false;
    s.jumps = 2;
    for (let i = 0; i < 30; i++) step(s, idle, levels[0]!, 1 / 120);
    expect(s.y).toBe(398);
    expect(s.grounded).toBe(true);
    expect(s.jumps).toBe(0);
  });
  it("dashes faster than running and has a cooldown", () => {
    const s = createGame();
    step(s, { ...idle, right: true, dash: true }, levels[0]!, 1 / 120);
    expect(s.vx).toBe(780);
    expect(s.cooldown).toBe(0.85);
    for (let i = 0; i < 30; i++) step(s, { ...idle, right: true }, levels[0]!, 1 / 120);
    step(s, { ...idle, dash: true, right: true }, levels[0]!, 1 / 120);
    expect(s.vx).toBe(265);
  });
  it("respawns at an activated checkpoint and counts the fall", () => {
    const s = createGame();
    s.checkpoint = 3;
    s.y = 700;
    step(s, idle, levels[0]!, 1 / 120);
    expect(s.x).toBe(1000);
    expect(s.y).toBe(363);
    expect(s.deaths).toBe(1);
    expect(s.checkpoint).toBe(3);
  });
  it("activates a checkpoint on landing", () => {
    const s = createGame();
    s.x = 1000;
    s.y = 350;
    s.vy = 200;
    s.grounded = false;
    for (let i = 0; i < 30; i++) step(s, idle, levels[0]!, 1 / 120);
    expect(s.checkpoint).toBe(3);
  });
  it("finishes only on the final rooftop and freezes the timer", () => {
    const s = createGame();
    s.x = 2480;
    s.y = 348;
    step(s, idle, levels[0]!, 1 / 120);
    expect(s.won).toBe(true);
    const time = s.time;
    step(s, idle, levels[0]!, 1);
    expect(s.time).toBe(time);
  });
  it("all courses have reachable gaps with a double jump and dash", () => {
    for (const level of levels.filter((l) => !l.walls?.length)) {
      for (let i = 1; i < level.platforms.length; i++) {
        const previous = level.platforms[i - 1]!,
          next = level.platforms[i]!;
        const s = createGame();
        s.x = previous.x + previous.w - 35;
        s.y = previous.y - 32;
        let landed = false;
        for (let tick = 0; tick < 180; tick++) {
          const delta = next.x + 25 - s.x;
          step(
            s,
            {
              ...idle,
              right: delta > 4,
              left: delta < -4,
              jump: tick === 0 || tick === 35,
              dash: tick === 55,
            },
            level,
            1 / 120,
          );
          if (
            s.grounded &&
            s.x + 24 > next.x &&
            s.x < next.x + next.w &&
            Math.abs(s.y + 32 - next.y) < 1
          ) {
            landed = true;
            break;
          }
        }
        expect(landed, `${level.name} gap ${i}`).toBe(true);
      }
    }
  });

  it("stage 4 adds dedicated wall-kick walls and two checkpoints", () => {
    const stage4 = levels[3]!;
    expect(stage4.walls?.length).toBeGreaterThanOrEqual(4);
    expect(stage4.platforms.filter((p) => p.checkpoint)).toHaveLength(2);
  });
  it("wall kick walls work only in the air and bounce to the opposite side", () => {
    const walled: Level = {
      name: "wall-test",
      subtitle: "",
      difficulty: "TEST",
      length: 1200,
      platforms: [{ x: 0, y: 430, w: 500 }],
      walls: [{ x: 300, y: 200, w: 24, h: 230 }],
    };
    const s = createGame();
    s.x = 276; // 壁（x=300）の左面に接している
    s.y = 398;
    s.grounded = true;
    step(s, { ...idle, jump: true }, walled, 1 / 120); // 地上ジャンプは通常ジャンプ
    expect(s.wallKicks).toBe(0);
    expect(s.jumps).toBe(1);
    step(s, { ...idle, jump: true }, walled, 1 / 120); // 空中で壁に触れてジャンプ → 壁キック
    expect(s.wallKicks).toBe(1);
    expect(s.wallDir).toBe(-1);
    expect(s.facing).toBe(-1);
    expect(s.vx).toBe(-440);
    expect(s.vy).toBeLessThan(-500);
    expect(s.jumps).toBe(1);
  });
  it("wall kick walls block movement and let the player slide down without jumping", () => {
    const walled: Level = {
      name: "wall-test",
      subtitle: "",
      difficulty: "TEST",
      length: 1200,
      platforms: [{ x: 0, y: 430, w: 500 }],
      walls: [{ x: 300, y: 200, w: 24, h: 230 }],
    };
    const s = createGame();
    s.x = 240;
    s.y = 250;
    s.grounded = false;
    for (let i = 0; i < 80; i++) step(s, { ...idle, right: true }, walled, 1 / 120);
    expect(s.x).toBe(276);
    expect(s.wallKicks).toBe(0);
    expect(s.y).toBe(398);
    expect(s.grounded).toBe(true);
  });
  it("ordinary platforms cannot be wall kicked", () => {
    const s = createGame();
    s.x = 420 - 24;
    s.y = 320;
    s.grounded = false;
    s.jumps = 1;
    step(s, { ...idle, jump: true }, levels[0]!, 1 / 120);
    expect(s.wallKicks).toBe(0);
    expect(s.jumps).toBe(2);
    expect(s.facing).toBe(1);
  });
  it("stage 4's chimneys can be climbed by alternating wall kicks", () => {
    const level = levels[3]!;
    const climb = (s: GameState, stop: () => boolean, maxTicks: number) => {
      let dir = s.wallSide || 1;
      let kicks = s.wallKicks;
      for (let tick = 0; tick < maxTicks && !stop(); tick++) {
        if (s.wallSide !== 0) dir = s.wallSide;
        const jump = s.grounded || s.wallSide !== 0;
        step(s, { left: dir < 0, right: dir > 0, jump, dash: false }, level, 1 / 120);
        if (s.wallKicks > kicks) {
          kicks = s.wallKicks;
          dir = s.wallDir;
        }
      }
    };
    // 煙突1: 右壁の足元から登って出口（P4）へ
    const a = createGame();
    a.x = 1092; a.y = 348; a.grounded = true; a.checkpoint = 3;
    step(a, idle, level, 1 / 120);
    expect(a.wallSide).toBe(1);
    climb(a, () => a.grounded && a.y === 158 && a.x > 1140, 400);
    expect(a.x).toBeGreaterThan(1140);
    expect(a.y).toBe(158);
    expect(a.wallKicks).toBeGreaterThanOrEqual(3);
    // 煙突2: 右壁の足元から細い煙突を登ってゴール足場（P9）へ
    const b = createGame();
    b.x = 2640; b.y = 408; b.grounded = true; b.checkpoint = 7;
    step(b, idle, level, 1 / 120);
    expect(b.wallSide).toBe(1);
    climb(b, () => b.grounded && b.y === 148 && b.x > 2688, 1200);
    expect(b.x).toBeGreaterThan(2688);
    expect(b.y).toBe(148);
    expect(b.wallKicks).toBeGreaterThanOrEqual(4);
  });
  it("formats the elapsed time in minutes and hundredths", () => {
    expect(formatTime(65.25)).toBe("01:05.25");
  });
});
