export type QuizQuestion = { id: number; question: string; options: readonly [string, string, string, string] };
export const MARUNOSUKE_QUIZ_QUESTIONS: readonly QuizQuestion[] = [
{ id: 1, question: "ステージ7「ライトニング・パルクール」で紫のダイヤを全部集めてクリアすると手に入る報酬は？", options: ["5コイン＋RAY", "3コイン＋ホーリーサンタ", "10コイン＋ブレイズドラゴン", "6コイン＋スカイウィング"] },
{ id: 2, question: "ステージ7で集める紫のダイヤは全部で何個？", options: ["8個", "10個", "12個", "15個"] },
{ id: 3, question: "丸の助が登場する前、赤・オレンジ系のアイコン色のキャラは全部で何体？", options: ["1体", "2体", "3体", "4体"] },
{ id: 4, question: "コマンドワールドに入るために最初に入力するコマンドはどれ？", options: ["go world", "give @s world", "open creative", "tp @s world"] },
{ id: 5, question: "コマンドワールドでゴールのドアを消して機能をオフにするコマンドは？", options: ["delete end", "no win", "remove goal", "goal clear"] },
{ id: 6, question: "コマンドワールドでプレイヤーの速度を500にするコマンドは？", options: ["speed 500", "give @s speed-up 500", "set @s fast 500", "dash 500"] },
{ id: 7, question: "「ブレイズドラゴン」の炎の竜の攻撃（Gキー）でタレットを何秒間止められる？", options: ["2秒間", "4秒間", "6秒間", "8秒間"] },
{ id: 8, question: "ステージ5／ステージ6で、数字の足場が消えるまでの秒数の組み合わせは？", options: ["3秒 / 1秒", "5秒 / 2秒", "5秒 / 1秒", "4秒 / 2秒"] },
{ id: 9, question: "ステージ8の黄色の床（加速ベルト）を踏むとどうなる？", options: ["自動で加速する", "真上に大きく跳ねる", "1秒後に消える", "落下速度が遅くなる"] },
{ id: 10, question: "毎日ログインボーナスで、通算10・20・30日目にもらえるコインは何枚？", options: ["3コイン", "5コイン", "6コイン", "10コイン"] },
];
export const QUIZ_LABELS = ["A", "B", "C", "D"] as const;
