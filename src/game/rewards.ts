export const registrationNotice = "新規登録するとログインボーナス・ガチャ・ランキングに挑戦できます。ゲームは登録不要です。";
export const prizes = [
  { id: "mint", name: "ミントランナー", rarity: "N", chance: 55, kind: "skin", color: "#63e6cf", description: "夜景に映えるミントの着せ替え。" },
  { id: "sky", name: "スカイブルー", rarity: "R", chance: 30, kind: "skin", color: "#69baff", description: "青い光をまとって屋根を駆ける。" },
  { id: "wing", name: "スカイウィング", rarity: "SR", chance: 12, kind: "helper", color: "#b391ff", description: "通常プレイで4秒間飛行。1回使うと1個消費。" },
  { id: "aurora", name: "オーロラランナー", rarity: "SSR", chance: 3, kind: "skin", color: "#ffd16b", description: "虹色のオーラをまとった特別な着せ替え。" },
] as const;
export function loginReward(day: number) { return day > 0 && day % 10 === 0 ? 6 : 3; }
export function japanDate(now: Date) { return new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10); }
export function prizeForRoll(roll: number) {
  if (roll < 0 || roll >= 1 || !Number.isFinite(roll)) throw new Error("Invalid roll");
  return prizes[roll < .55 ? 0 : roll < .85 ? 1 : roll < .97 ? 2 : 3]!;
}
export function canUseWing(playing: boolean, ranked: boolean, quantity: number, flight: number) {
  return playing && !ranked && quantity > 0 && flight <= 0;
}