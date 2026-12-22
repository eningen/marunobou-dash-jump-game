// src/game/commandCoords.ts
// コマンドワールド専用の座標表示用ヘルパー（通常ステージでは使わない）。
//
// 表示順は「左, 上, 右」。
// ・スタート地点より左へ行くと 左が +、右が -（例: 30, 0, -30）
// ・スタート地点より右へ行くと 右が +、左が -（例: -30, 0, 30）
// ・左右の 1 = 通常のプレイヤー速度（RUN_SPEED = 265px/s）で 5 秒ぶんの距離 = 1325px
// ・上の 1 = 通常の 1 回ジャンプの最高到達点 = 510^2 / (2 * 1350) ≒ 96.33px

import { RUN_SPEED } from "./engine";
import type { GameState } from "./engine";

export const COORD_SPEED_SECONDS = 5;
export const COORD_HORIZONTAL_UNIT = RUN_SPEED * COORD_SPEED_SECONDS; // 1325px
// engine.ts の通常ジャンプ初速（-510）と重力（1350）から算出
const NORMAL_JUMP_VELOCITY = 510;
const GRAVITY = 1350;
export const COORD_UP_UNIT = (NORMAL_JUMP_VELOCITY * NORMAL_JUMP_VELOCITY) / (2 * GRAVITY);

// スタート地点: createGame() の初期 x=90 と、コマンドワールドの床（platforms[0].y=420）
export const COMMAND_START_X = 90;
export const COMMAND_START_FLOOR_Y = 420;
const PLAYER_HEIGHT = 32;

export type CommandCoords = { left: number; up: number; right: number };

export function commandWorldCoords(state: Pick<GameState, "x" | "y">): CommandCoords {
  const right = (state.x - COMMAND_START_X) / COORD_HORIZONTAL_UNIT;
  const feetY = state.y + PLAYER_HEIGHT;
  const up = (COMMAND_START_FLOOR_Y - feetY) / COORD_UP_UNIT;
  return { left: -right, up, right };
}

function round1(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(1);
}

export function formatCommandCoords(c: CommandCoords) {
  return { left: round1(c.left), up: round1(c.up), right: round1(c.right) };
}

export function formatCommandCoordsLine(c: CommandCoords) {
  const f = formatCommandCoords(c);
  return `${f.left}, ${f.up}, ${f.right}`;
}
