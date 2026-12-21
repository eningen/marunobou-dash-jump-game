import { describe, expect, it } from "vitest";
import { createGame, levels, step, respawn, formatTime, timerPhase, timerRemaining, turretPhase, PLATFORM_TIMER, RUN_SPEED, RAY_SPEED } from "../game/engine";
import { CHARACTERS, CHARACTER_CATEGORIES, characterMoveSpeed } from "../game/characters";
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
  it("stage 5 adds timer platforms, spike floors, spike walls and checkpoints", () => {
    const stage5 = levels[4]!;
    expect(stage5.platforms.filter((p) => p.timer).length).toBeGreaterThanOrEqual(3);
    expect(stage5.platforms.filter((p) => p.spikes).length).toBeGreaterThanOrEqual(2);
    expect(stage5.walls?.filter((w) => w.spikes).length).toBeGreaterThanOrEqual(2);
    expect(stage5.platforms.filter((p) => p.checkpoint).length).toBeGreaterThanOrEqual(2);
  });
  it("timer platforms count down in game time, vanish for 3 seconds and revive", () => {
    const level: Level = {
      name: "timer-test",
      subtitle: "",
      difficulty: "TEST",
      length: 1200,
      platforms: [
        { x: 0, y: 500, w: 400 },
        { x: 200, y: 380, w: 120, timer: true },
        { x: 360, y: 380, w: 120, timer: true },
      ],
    };
    const s = createGame();
    s.x = 210;
    s.y = 348;
    s.grounded = true;
    s.vy = 0;
    step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("counting");
    expect(timerRemaining(s, 1)).toBeCloseTo(PLATFORM_TIMER, 5);
    for (let i = 0; i < 590; i++) step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("counting");
    expect(s.grounded).toBe(true);
    // 5秒で消えて、乗っていたプレイヤーは落ちる
    for (let i = 0; i < 20; i++) step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("gone");
    expect(s.grounded).toBe(false);
    // 別のタイマー足場は独立していて、まだ動いていない
    expect(timerPhase(s, 2)).toBe("idle");
    for (let i = 0; i < 80; i++) step(s, idle, level, 1 / 120);
    expect(s.y).toBe(468); // 下の床（y=500）に着地
    expect(s.grounded).toBe(true);
    // 3秒後に復活し、タイマーも5.0秒へ戻る
    for (let i = 0; i < 300; i++) step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("idle");
    expect(timerRemaining(s, 1)).toBe(PLATFORM_TIMER);
    // 復活後に触れると再びカウントダウン
    s.x = 210;
    s.y = 348;
    s.vy = 0;
    s.grounded = false;
    step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("counting");
    expect(timerRemaining(s, 1)).toBeCloseTo(PLATFORM_TIMER, 5);
  });
  it("spike floors kill on contact and respawn at the checkpoint", () => {
    const level: Level = {
      name: "spike-floor-test",
      subtitle: "",
      difficulty: "TEST",
      length: 1200,
      platforms: [
        { x: 0, y: 430, w: 200, checkpoint: true },
        { x: 230, y: 430, w: 150, spikes: true },
        { x: 430, y: 430, w: 200 },
      ],
    };
    const s = createGame();
    s.x = 260;
    s.y = 380;
    s.vy = 100;
    s.grounded = false;
    for (let i = 0; i < 30; i++) step(s, idle, level, 1 / 120);
    expect(s.deaths).toBe(1);
    expect(s.x).toBe(50);
    expect(s.y).toBe(398);
  });
  it("spike walls kill on side contact, cannot be wall kicked and can be jumped over", () => {
    const level: Level = {
      name: "spike-wall-test",
      subtitle: "",
      difficulty: "TEST",
      length: 1200,
      platforms: [{ x: 300, y: 430, w: 330 }],
      walls: [{ x: 500, y: 360, w: 24, h: 70, spikes: true }],
    };
    // 正面から接触するとミス → チェックポイント（platforms[0]）から再開
    const a = createGame();
    a.x = 440;
    a.y = 398;
    a.grounded = true;
    let ticks = 0;
    while (a.deaths === 0 && ticks < 120) {
      step(a, { ...idle, right: true }, level, 1 / 120);
      ticks++;
    }
    expect(a.deaths).toBe(1);
    expect(a.x).toBe(350);
    expect(a.y).toBe(398);
    // トゲ壁は壁キックできない（通常の二段ジャンプになる）
    const b = createGame();
    b.x = 475;
    b.y = 370;
    b.grounded = false;
    b.jumps = 1;
    step(b, { ...idle, jump: true }, level, 1 / 120);
    expect(b.wallKicks).toBe(0);
    expect(b.jumps).toBe(2);
    expect(b.deaths).toBe(0);
    // ジャンプで上を越えられる
    const c = createGame();
    c.x = 390;
    c.y = 398;
    c.grounded = true;
    for (let i = 0; i < 140; i++) step(c, { ...idle, right: i < 70, jump: i === 0 }, level, 1 / 120);
    expect(c.deaths).toBe(0);
    expect(c.wallKicks).toBe(0);
    expect(c.x).toBeGreaterThan(524);
    expect(c.grounded).toBe(true);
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
  it("stage 6 adds 1-second timer platforms, homing turret walls, a jump pad and checkpoints", () => {
    const stage6 = levels[5]!;
    expect(stage6.platforms.filter((p) => p.timer && p.timerDelay === 1).length).toBeGreaterThanOrEqual(6);
    expect(stage6.walls?.filter((w) => w.turret).length).toBeGreaterThanOrEqual(2);
    expect(stage6.jumpPads?.length).toBeGreaterThanOrEqual(1);
    expect(stage6.platforms.filter((p) => p.checkpoint).length).toBeGreaterThanOrEqual(4);
    // ステージ1〜5のタイマー足場は従来どおり5秒のまま
    expect(levels[4]!.platforms.filter((p) => p.timer).every((p) => p.timerDelay === undefined)).toBe(true);
  });
  it("stage 6 timer platforms vanish 1 second after contact and revive after 3 seconds", () => {
    const level: Level = {
      name: "timer-1s-test",
      subtitle: "",
      difficulty: "TEST",
      length: 1200,
      platforms: [
        { x: 0, y: 500, w: 400 },
        { x: 200, y: 380, w: 120, timer: true, timerDelay: 1 },
      ],
    };
    const s = createGame();
    s.x = 210;
    s.y = 348;
    s.grounded = true;
    s.vy = 0;
    step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("counting");
    expect(timerRemaining(s, 1, 1)).toBeCloseTo(1, 5);
    for (let i = 0; i < 110; i++) step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("counting");
    expect(s.grounded).toBe(true);
    // 接触から1秒で消えて、乗っていたプレイヤーは落ちる
    for (let i = 0; i < 15; i++) step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("gone");
    expect(s.grounded).toBe(false);
    for (let i = 0; i < 90; i++) step(s, idle, level, 1 / 120);
    expect(s.y).toBe(468); // 下の床（y=500）に着地
    expect(s.grounded).toBe(true);
    // 3秒後に復活し、タイマーも1.0秒へ戻る
    for (let i = 0; i < 300; i++) step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("idle");
    expect(timerRemaining(s, 1, 1)).toBe(1);
    // 復活後に触れると再びカウントダウン
    s.x = 210;
    s.y = 348;
    s.vy = 0;
    s.grounded = false;
    step(s, idle, level, 1 / 120);
    expect(timerPhase(s, 1)).toBe("counting");
    expect(timerRemaining(s, 1, 1)).toBeCloseTo(1, 5);
  });
  it("formats the elapsed time in minutes and hundredths", () => {
    expect(formatTime(65.25)).toBe("01:05.25");
  });
  it("stage 7 has wall-kick walls, 12 evenly split diamonds and checkpoints", () => {
    const stage7 = levels[6]!;
    expect(stage7.walls?.length).toBeGreaterThanOrEqual(6);
    expect(stage7.diamonds).toHaveLength(12);
    const xs = stage7.diamonds!.map((d) => d.x);
    expect(xs.filter((x) => x < 1700)).toHaveLength(4);
    expect(xs.filter((x) => x >= 1700 && x < 3500)).toHaveLength(4);
    expect(xs.filter((x) => x >= 3500)).toHaveLength(4);
    expect(stage7.platforms.filter((p) => p.checkpoint).length).toBeGreaterThanOrEqual(4);
  });
  it("stage 7 chimneys are climbable with alternating wall kicks", () => {
    const level = levels[6]!;
    const climb = (s: GameState, stop: () => boolean, maxTicks: number) => {
      let dir = s.wallSide || 1;
      let kicks = s.wallKicks;
      for (let tick = 0; tick < maxTicks && !stop(); tick++) {
        if (s.wallSide !== 0) dir = s.wallSide;
        const jump = s.grounded || s.wallSide !== 0;
        step(s, { left: dir < 0, right: dir > 0, jump, dash: false }, level, 1 / 120);
        if (s.wallKicks > kicks) { kicks = s.wallKicks; dir = s.wallDir; }
      }
    };
    const a = createGame(); a.x = 1082; a.y = 383; a.grounded = true; a.checkpoint = 3;
    step(a, idle, level, 1 / 120); expect(a.wallSide).toBe(1);
    climb(a, () => a.grounded && a.y === 193 && a.x > 1130, 400);
    expect(a.y).toBe(193); expect(a.x).toBeGreaterThan(1130); expect(a.wallKicks).toBeGreaterThanOrEqual(3);
    const b = createGame(); b.x = 2412; b.y = 358; b.grounded = true; b.checkpoint = 8;
    step(b, idle, level, 1 / 120); expect(b.wallSide).toBe(1);
    climb(b, () => b.grounded && b.y === 168 && b.x > 2460, 400);
    expect(b.y).toBe(168); expect(b.x).toBeGreaterThan(2460); expect(b.wallKicks).toBeGreaterThanOrEqual(3);
    const d = createGame(); d.x = 4132; d.y = 298; d.grounded = true; d.checkpoint = 14;
    step(d, idle, level, 1 / 120); expect(d.wallSide).toBe(1);
    climb(d, () => d.grounded && d.y === 138 && d.x > 4180, 600);
    expect(d.y).toBe(138); expect(d.x).toBeGreaterThan(4180); expect(d.wallKicks).toBeGreaterThanOrEqual(4);
  });
  it("wall-kick launches reach upper stage 7 checkpoints", () => {
    const level = levels[6]!;
    const launch = (s: GameState) => {
      step(s, { ...idle, jump: true }, level, 1 / 120);
      for (let i = 0; i < 46; i++) step(s, idle, level, 1 / 120);
      step(s, { ...idle, jump: true, right: true }, level, 1 / 120);
      for (let i = 0; i < 46; i++) step(s, { ...idle, right: true }, level, 1 / 120);
      step(s, { ...idle, jump: true, right: true }, level, 1 / 120);
      for (let i = 0; i < 240 && !s.grounded; i++) step(s, { ...idle, right: true }, level, 1 / 120);
    };
    const a = createGame(); a.x = 3000; a.y = 438; a.grounded = true; a.checkpoint = 11;
    step(a, idle, level, 1 / 120); expect(a.wallSide).toBe(-1); launch(a);
    expect(a.wallKicks).toBe(1); expect(a.grounded).toBe(true); expect(a.y).toBe(228); expect(a.x).toBeGreaterThan(3260);
    const b = createGame(); b.x = 4700; b.y = 418; b.grounded = true; b.checkpoint = 17;
    step(b, idle, level, 1 / 120); expect(b.wallSide).toBe(-1); launch(b);
    expect(b.wallKicks).toBe(1); expect(b.grounded).toBe(true); expect(b.y).toBe(198); expect(b.x).toBeGreaterThan(5000);
  });
  it("diamonds collect once, persist after respawn, and reset on a new run", () => {
    const level: Level = { name: "diamond-test", subtitle: "", difficulty: "TEST", length: 1200,
      platforms: [{ x: 0, y: 430, w: 200, checkpoint: true }, { x: 500, y: 430, w: 200 }],
      diamonds: [{ x: 200, y: 380 }, { x: 520, y: 370 }] };
    const s = createGame(); s.x = 205; s.y = 372; s.vy = 0; s.grounded = false;
    step(s, idle, level, 1 / 120); expect(s.diamonds).toEqual([0]); expect(s.diamondFx).toHaveLength(1); expect(s.diamondFx[0]!.index).toBe(0);
    s.x = 195; s.y = 370; for (let i = 0; i < 5; i++) step(s, idle, level, 1 / 120);
    expect(s.diamonds).toEqual([0]);
    s.y = 700; step(s, idle, level, 1 / 120); expect(s.deaths).toBe(1); expect(s.x).toBe(50); expect(s.diamonds).toEqual([0]);
    s.x = 525; s.y = 370; s.vy = 0; s.grounded = false; step(s, idle, level, 1 / 120);
    expect(s.diamonds).toEqual([0, 1]); expect(createGame().diamonds).toEqual([]);
  });
  it("RAY is faster in normal play but ranking uses standard speed", () => {
    expect(characterMoveSpeed("ray", false)).toBe(RAY_SPEED); expect(RAY_SPEED).toBe(300);
    expect(characterMoveSpeed("ray", true)).toBe(RUN_SPEED); expect(RUN_SPEED).toBe(265);
    expect(characterMoveSpeed("default", false)).toBe(265); expect(characterMoveSpeed("santa", false)).toBe(265);
    const s = createGame(); step(s, { ...idle, right: true }, levels[0]!, 1 / 120, characterMoveSpeed("ray", false));
    expect(s.vx).toBe(300);
    step(s, { ...idle, right: true, dash: true }, levels[0]!, 1 / 120, characterMoveSpeed("ray", false)); expect(s.vx).toBe(780);
    const ranked = createGame(); step(ranked, { ...idle, right: true }, levels[0]!, 1 / 120, characterMoveSpeed("ray", true)); expect(ranked.vx).toBe(265);
  });
  it("character categories contain normal, limited and special RAY", () => {
    expect(CHARACTER_CATEGORIES.map((c) => c.id)).toEqual(["normal", "limited", "special"]);
    const ray = CHARACTERS.find((c) => c.id === "ray")!; expect(ray.category).toBe("special"); expect(ray.moveSpeed).toBe(300);
    expect(CHARACTERS.find((c) => c.id === "santa")!.category).toBe("limited");
    expect(CHARACTERS.find((c) => c.id === "mint")!.category).toBe("normal");
  });

});
