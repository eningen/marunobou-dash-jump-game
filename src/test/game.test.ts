import { describe, expect, it } from "vitest";
import { createGame, levels, step, respawn, formatTime } from "../game/engine";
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
    for (const level of levels) {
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
  it("formats the elapsed time in minutes and hundredths", () => {
    expect(formatTime(65.25)).toBe("01:05.25");
  });
});
