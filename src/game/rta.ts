import { createGame, levels, step } from "./engine";
import type { Input } from "./engine";
export const MAX_TICKS = 72000;
export function encodeInput(input: Input) {
  return (
    Number(input.left) |
    (Number(input.right) << 1) |
    (Number(input.jump) << 2) |
    (Number(input.dash) << 3)
  );
}
export function verifyReplay(stage: number, frames: number[]) {
  const level = levels[stage];
  if (!level || !Number.isInteger(stage) || !frames.length || frames.length > MAX_TICKS)
    throw new Error("無効な操作記録です。");
  const game = createGame();
  for (const frame of frames) {
    if (!Number.isInteger(frame) || frame < 0 || frame > 15 || game.won)
      throw new Error("無効な操作記録です。");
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
    );
  }
  if (!game.won) throw new Error("ゴールを確認できませんでした。");
  return Math.round(game.time * 1000);
}
