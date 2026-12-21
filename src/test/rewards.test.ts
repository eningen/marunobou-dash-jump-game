import { describe, expect, it } from "vitest";
import { loginReward, japanDate, prizes, prizeForRoll, canUseWing, isSantaEventActive, prizeChance, specialCharacter } from "../game/rewards";
import { createGame, levels, step } from "../game/engine";
import { getMissionsList } from "../game/missions";
describe("login rewards", () => {
  it("grants 3 coins on ordinary cumulative days", () => { for (const day of [1,2,9,11,19,51]) expect(loginReward(day)).toBe(3); });
  it("grants 6 coins on each multiple of ten", () => { for (const day of [10,20,30,40,50,100]) expect(loginReward(day)).toBe(6); });
  it("switches daily eligibility at midnight in Japan", () => {
    expect(japanDate(new Date("2026-12-19T14:59:59Z"))).toBe("2026-12-19");
    expect(japanDate(new Date("2026-12-19T15:00:00Z"))).toBe("2026-12-20");
  });
});
describe("gacha rules", () => {
  const afterEvent = Date.parse("2027-01-01T00:00:00+09:00");
  it("uses the standard rates after the event and restores sky to 30%", () => {
    expect(prizes.map(p => p.chance)).toEqual([55,29.5,12,3,0.5]);
    expect(isSantaEventActive(afterEvent - 1)).toBe(true);
    expect(isSantaEventActive(afterEvent)).toBe(false);
    expect(prizeChance("sky", afterEvent)).toBe(30);
    expect(prizeChance("santa", afterEvent)).toBe(0);
    for (const [roll,id] of [[0,"mint"],[.54999,"mint"],[.55,"sky"],[.84999,"sky"],[.85,"wing"],[.96999,"wing"],[.97,"aurora"],[.99999,"aurora"]] as const) expect(prizeForRoll(roll, afterEvent).id).toBe(id);
  });
  it("includes Santa at the 0.5% tail only during the JST event", () => {
    const beforeEnd = Date.parse("2026-12-31T23:59:59+09:00");
    expect(prizeForRoll(.995, beforeEnd).id).toBe("santa");
    expect(prizeForRoll(.995, afterEvent).id).toBe("aurora");
  });
  it("only permits owned wings in ordinary active play", () => {
    expect(canUseWing(true,false,1,0)).toBe(true);
    expect(canUseWing(true,true,1,0)).toBe(false);
    expect(canUseWing(false,false,1,0)).toBe(false);
    expect(canUseWing(true,false,0,0)).toBe(false);
    expect(canUseWing(true,false,1,2)).toBe(false);
  });
  it("flies for four seconds then restores gravity", () => {
    const s = createGame(); s.flight = 4;
    const idle = { left:false,right:false,jump:false,dash:false };
    for(let tick=0;tick<479;tick++) step(s,idle,levels[0]!,1/120);
    expect(s.flight).toBeGreaterThan(0); expect(s.vy).toBe(-80);
    step(s,idle,levels[0]!,1/120); expect(s.flight).toBe(0);
    step(s,idle,levels[0]!,1/120); expect(s.vy).toBeGreaterThan(-80);
  });
});

describe("daily and achievement missions", () => {
  it("contains one-time starter missions and daily tasks keyed to Japan's date", () => {
    const missions = getMissionsList();
    const today = japanDate(new Date());
    expect(missions.map((m) => m.id)).toContain("play_first");
    expect(missions.map((m) => m.id)).toContain("rta_stage_0_15s");
    expect(missions.map((m) => m.id)).toContain(`daily_clear_${today}`);
    expect(missions.map((m) => m.id)).toContain(`daily_jump_${today}`);
    expect(missions.map((m) => m.id)).toContain(`daily_dash_${today}`);
    expect(missions.find((m) => m.id === "jump_50")?.reward).toBe(3);
    expect(missions.find((m) => m.id === "rta_stage_0_15s")?.target).toBe(15000);
  });
});
describe("gacha skin categories", () => {
  it("groups gacha skins by category and keeps RAY out of the gacha pool", () => {
    expect(prizes.filter((p) => p.kind === "skin" && p.category === "normal").map((p) => p.id)).toEqual(["mint", "sky", "aurora"]);
    expect(prizes.filter((p) => p.kind === "skin" && p.category === "limited").map((p) => p.id)).toEqual(["santa"]);
    expect(prizes.some((p) => p.id === "ray")).toBe(false);
    expect(specialCharacter.id).toBe("ray");
    expect(specialCharacter.category).toBe("special");
  });
});

