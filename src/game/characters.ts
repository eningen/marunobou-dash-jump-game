import { RAY_SPEED, RUN_SPEED } from "./engine";

export type CharacterId = "default" | "mint" | "sky" | "aurora" | "santa" | "ray" | "dragon";
export type CharacterCategory = "normal" | "limited" | "special";
export type CharacterRarity = "N" | "R" | "SR" | "SSR" | "UR" | "EX";

export type CharacterDefinition = {
  id: CharacterId;
  name: string;
  category: CharacterCategory;
  rarity: CharacterRarity;
  color: string;
  /** 通常プレイでの移動速度（px/秒）。ダッシュは全キャラ共通で780 */
  moveSpeed: number;
  description: string;
  /** 将来のスキル／戦闘・ストーリーモード拡張用のフック（現在は移動速度補正のみ） */
  ability: { type: "runSpeed"; value: number } | { type: "fireDragon" } | null;
};

/** ステージ7（ライトニング・パルクール）のインデックス */
export const STAGE7_INDEX = 6;

export const CHARACTER_CATEGORIES: readonly { id: CharacterCategory; label: string; isNew: boolean }[] = [
  { id: "normal", label: "通常キャラ", isNew: false },
  { id: "limited", label: "限定キャラ", isNew: false },
  { id: "special", label: "特殊キャラ", isNew: true },
];

export const CHARACTERS: readonly CharacterDefinition[] = [
  { id: "default", name: "通常ランナー", category: "normal", rarity: "N", color: "#ff7865", moveSpeed: RUN_SPEED, description: "標準カラー。移動速度は265。", ability: null },
  { id: "mint", name: "ミントランナー", category: "normal", rarity: "N", color: "#63e6cf", moveSpeed: RUN_SPEED, description: "夜景に映えるミントの着せ替え。", ability: null },
  { id: "sky", name: "スカイブルー", category: "normal", rarity: "R", color: "#69baff", moveSpeed: RUN_SPEED, description: "青い光をまとって屋根を駆ける。", ability: null },
  { id: "aurora", name: "オーロラランナー", category: "normal", rarity: "SSR", color: "#ffd16b", moveSpeed: RUN_SPEED, description: "虹色のオーラをまとった特別な着せ替え。", ability: null },
  { id: "santa", name: "ホーリーサンタ", category: "limited", rarity: "UR", color: "#facc15", moveSpeed: RUN_SPEED, description: "12月31日までの限定UR。水色ボディにサンタ帽子と白・黄色の光るドット粒子。", ability: null },
  { id: "ray", name: "RAY（レイ）", category: "special", rarity: "EX", color: "#74f0ff", moveSpeed: RAY_SPEED, description: "未来感あふれる明るい水色の特殊キャラ。通常プレイの移動速度が340になり、移動すると水色の雷の残像をまとう。", ability: { type: "runSpeed", value: RAY_SPEED } },
  { id: "dragon", name: "ブレイズドラゴン", category: "special", rarity: "EX", color: "#ff5b2e", moveSpeed: RUN_SPEED, description: "クリエイターコードで解放される隠しスキン。通常プレイでGキーまたは専用ボタンから「炎の竜」を放ち、タレットを一時停止できる。", ability: { type: "fireDragon" } },
];

export function getCharacter(id: string): CharacterDefinition {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0]!;
}

/** 通常プレイではキャラクターの移動速度、ランキングでは全キャラ公平に RUN_SPEED を返す */
export function characterMoveSpeed(id: string, ranked: boolean): number {
  if (ranked) return RUN_SPEED;
  return getCharacter(id).moveSpeed;
}
