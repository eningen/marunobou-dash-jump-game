import { createGame, levels, step, RUN_SPEED } from "./engine";
import type { Input } from "./engine";
import { STAGE7_INDEX, characterMoveSpeed } from "./characters";
export const MAX_TICKS = 72000;
export const STAGE7_MAX_TICKS = 144000;
export function encodeInput(input: Input) {
  return (
    Number(input.left) |
    (Number(input.right) << 1) |
    (Number(input.jump) << 2) |
    (Number(input.dash) << 3)
  );
}
function replay(stage: number, frames: number[], runSpeed: number, maxTicks: number, wingBit: boolean) {
  const level = levels[stage];
  if (!level || !Number.isInteger(stage) || !frames.length || frames.length > maxTicks)
    throw new Error("無効な操作記録です。");
  const game = createGame();
  const maxFrame = wingBit ? 31 : 15;
  for (const frame of frames) {
    if (!Number.isInteger(frame) || frame < 0 || frame > maxFrame || game.won)
      throw new Error("無効な操作記録です。");
    if (wingBit && (frame & 16)) game.flight = 4;
    step(
      game,
      {
        left: Boolean(frame & 1),
        right: Boolean(frame & 2),
        jump: Boolean(frame & 4),
        dash: Boolean(frame & 8),
      },
      level,
      1 / 120,
      runSpeed,
    );
  }
  if (!game.won) throw new Error("ゴールを確認できませんでした。");
  return {
    timeMs: Math.round(game.time * 1000),
    collected: game.diamonds.length,
    total: level.diamonds?.length ?? 0,
  };
}
export function verifyReplay(stage: number, frames: number[]) {
  // ランキングは全キャラクター公平な速度（RUN_SPEED）で検証する
  return replay(stage, frames, RUN_SPEED, MAX_TICKS, false).timeMs;
}
export function verifyStage7Replay(character: string, ranked: boolean, frames: number[]) {
  const runSpeed = ranked ? RUN_SPEED : characterMoveSpeed(character, false);
  return replay(STAGE7_INDEX, frames, runSpeed, STAGE7_MAX_TICKS, true);
}
