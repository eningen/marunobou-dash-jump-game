import { STAGE7_INDEX } from "./characters";

export const registrationNotice = "新規登録するとログインボーナス・ガチャ・ランキングに挑戦できます。ゲームは登録不要です。";
export const santaEventEndsAt = Date.parse("2026-12-31T15:00:00.000Z"); // 2027-01-01 00:00 JST
export function isSantaEventActive(now = Date.now()) { return now < santaEventEndsAt; }
export const prizes = [
  { id: "mint", name: "ミントランナー", rarity: "N", chance: 55, kind: "skin", category: "normal", color: "#63e6cf", description: "夜景に映えるミントの着せ替え。" },
  { id: "sky", name: "スカイブルー", rarity: "R", chance: 29.5, kind: "skin", category: "normal", color: "#69baff", description: "青い光をまとって屋根を駆ける。" },
  { id: "wing", name: "スカイウィング", rarity: "SR", chance: 12, kind: "helper", category: "item", color: "#b391ff", description: "通常プレイで4秒間飛行。1回使うと1個消費。" },
  { id: "aurora", name: "オーロラランナー", rarity: "SSR", chance: 3, kind: "skin", category: "normal", color: "#ffd16b", description: "虹色のオーラをまとった特別な着せ替え。" },
  { id: "santa", name: "ホーリーサンタ", rarity: "UR", chance: 0.5, kind: "skin", category: "limited", color: "#facc15", description: "12月31日までの限定UR！水色ボディにサンタ帽子と白・黄色の光るドット粒子。" },
] as const;
// 特殊キャラ（ガチャ対象外・ステージ7の全ダイヤ回収報酬。要参加登録）
export const specialCharacters = [
  { id: "ray", name: "RAY（レイ）", rarity: "EX", kind: "skin", category: "special", color: "#74f0ff", description: "未来感あふれる明るい水色の特殊キャラ。通常プレイの移動速度が340になり、移動すると水色の雷の残像をまとう（ランキングでは速度アップなし）。" },
  { id: "dragon", name: "ブレイズドラゴン", rarity: "EX", kind: "skin", category: "special", color: "#ff5b2e", description: "クリエイターコードで手に入る隠しスキン。Gキーまたはボタンで「炎の竜」を放ち、タレットを4秒間止められる（ランキングでは無効）。" },
  { id: "marunosuke", name: "丸の助（まるのすけ）", rarity: "EX", kind: "skin", category: "special", color: "#d90429", description: "隠しコードと10問クイズ全問正解で解放される最強の隠しキャラ。通常プレイで速度370・高めのジャンプ・少し遅い落下（ランキングでは無効）。" },
] as const;
export const specialCharacter = specialCharacters[0];
export const SPECIAL_CHARACTER_ID = "ray";
export const DRAGON_CHARACTER_ID = "dragon";
export const MARUNOSUKE_CHARACTER_ID = "marunosuke";
export const STAGE7_REWARD_COINS = 5;
export const STAGE7_STAGE_INDEX = STAGE7_INDEX;
export function prizeChance(id: (typeof prizes)[number]["id"], now = Date.now()) {
  if (!isSantaEventActive(now)) return id === "sky" ? 30 : id === "santa" ? 0 : prizes.find(p => p.id === id)!.chance;
  return prizes.find(p => p.id === id)!.chance;
}
export function loginReward(day: number) { return day > 0 && day % 10 === 0 ? 6 : 3; }
export function japanDate(now: Date) { return new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10); }
export function prizeForRoll(roll: number, now = Date.now()) {
  if (roll < 0 || roll >= 1 || !Number.isFinite(roll)) throw new Error("Invalid roll");
  if (isSantaEventActive(now)) {
    return prizes[roll < .55 ? 0 : roll < .845 ? 1 : roll < .965 ? 2 : roll < .995 ? 3 : 4]!;
  }
  return prizes[roll < .55 ? 0 : roll < .85 ? 1 : roll < .97 ? 2 : 3]!;
}
export function canUseWing(playing: boolean, ranked: boolean, quantity: number, flight: number) {
  return playing && !ranked && quantity > 0 && flight <= 0;
}
