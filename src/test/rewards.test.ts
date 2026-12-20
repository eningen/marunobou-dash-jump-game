import { describe, expect, it } from "vitest";
import { loginReward, japanDate, prizes, prizeForRoll, canUseWing, isSantaEventActive, prizeChance } from "../game/rewards";
import { createGame, levels, step } from "../game/engine";
describe("login rewards", () => {
  it("grants 3 coins on ordinary cumulative days", () => { for (const day of [1,2,9,11,19,51]) expect(loginReward(day)).toBe(3); });
  it("grants 6 coins on each multiple of ten", () => { for (const day of [10,20,30,40,50,100]) expect(loginReward(day)).toBe(6); });
  it("switches daily eligibility at midnight in Japan", () => {
    expect(japanDate(new Date("2026-12-19T14:59:59Z"))).toBe("2026-12-19");
    expect(japanDate(new Date("2026-12-19T15:00:00Z"))).toBe("2026-12-20");
  });
});
describe("gacha rules", () => {
  it("uses the agreed rarity probabilities and exact boundaries", () => {
    expect(prizes.map(p => p.chance)).toEqual([55,30,12,3]);
    for (const [roll,id] of [[0,"mint"],[.54999,"mint"],[.55,"sky"],[.84999,"sky"],[.85,"wing"],[.96999,"wing"],[.97,"aurora"],[.99999,"aurora"]] as const) expect(prizeForRoll(roll).id).toBe(id);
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