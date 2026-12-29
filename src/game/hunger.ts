// 満腹度（本家Java版に近い仕組み）
import type { SurvivalState } from "./survivalMode";
import { FOOD_VALUES } from "./foods";
import { NEW_FOOD } from "./newItems";

const regen = new WeakMap<SurvivalState, number>();

export const FOOD: Partial<Record<string, { hunger: number; sat: number }>> = {
  bread: { hunger: 5, sat: 6 }, apple: { hunger: 4, sat: 2.4 }, potato: { hunger: 1, sat: 0.6 },
  ...FOOD_VALUES,
  ...NEW_FOOD,
  cookie: { hunger: 2, sat: 0.4 },
};

export function eatSelected(s: SurvivalState): void {
  const slot = s.inventory[s.selectedSlot];
  if (!slot || !FOOD[slot.type] || s.eatTimer > 0 || (s.hunger >= 20 && slot.type !== "golden_apple")) return;
  s.eatTimer = 1.6; s.eatSlot = s.selectedSlot;
  s.notice = "もぐもぐ…"; s.noticeTimer = 1.6;
}

export function stepHunger(s: SurvivalState, dt: number): void {
  // 走った距離（1マス=1m）とジャンプで消耗する
  const moved = Math.abs(s.x - s.lastX) / 40;
  if (moved < 1) s.exhaustion += moved * 0.008;
  s.lastX = s.x;
  if (s.jumps > s.lastJumps) s.exhaustion += 0.004;
  s.lastJumps = s.jumps;

  if (s.eatTimer > 0) {
    if (s.selectedSlot !== s.eatSlot) s.eatTimer = 0; // 持ちかえたら中止
    else if ((s.eatTimer -= dt) <= 0) {
      const slot = s.inventory[s.eatSlot], food = slot ? FOOD[slot.type] : undefined;
      if (slot && food) {
        if (slot.type === "golden_apple") regen.set(s, 5);
        s.hunger = Math.min(20, s.hunger + food.hunger);
        s.saturation = Math.min(s.hunger, s.saturation + food.sat);
        if (--slot.count <= 0) s.inventory[s.eatSlot] = null;
        s.inventoryVersion++;
      }
    }
  }

  const left = regen.get(s) ?? 0;
  if (left > 0) { s.health = Math.min(20, s.health + 0.8 * dt); regen.set(s, left - dt); }

  // 回復：満腹なら速く、18以上なら2.5秒で1。17以下は回復しない
  const hurt = s.health < 20;
  s.foodTimer += dt;
  if (hurt && s.hunger >= 20 && s.saturation > 0) {
    if (s.foodTimer >= 0.2) {
      s.health = Math.min(20, s.health + 1); s.exhaustion += 1.5; s.foodTimer = 0;
    }
  } else if (hurt && s.hunger >= 20) {
    if (s.foodTimer >= 0.5) {
      s.health = Math.min(20, s.health + 1); s.exhaustion += 2; s.foodTimer = 0;
    }
  } else if (hurt && s.hunger >= 18) {
    if (s.foodTimer >= 2.5) { s.health = Math.min(20, s.health + 1); s.exhaustion += 3; s.foodTimer = 0; }
  } else if (s.hunger <= 0) {
    if (s.foodTimer >= 4) { if (s.health > 1) s.health = Math.max(1, s.health - 1); s.foodTimer = 0; }
  } else s.foodTimer = 0;

  while (s.exhaustion >= 4) {
    s.exhaustion -= 4;
    if (s.saturation > 0) s.saturation = Math.max(0, s.saturation - 1);
    else s.hunger = Math.max(0, s.hunger - 1);
  }
}
