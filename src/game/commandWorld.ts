import type { Level } from "./engine";

/**
 * Initial flat sandbox level for the command-only creative world.
 * Kept separate from ranked/regular stages.
 */
export const COMMAND_WORLD_LEVEL: Level = {
  name: "コマンドワールド",
  subtitle: "自由建築・ギミック研究用クリエイティブ空間",
  difficulty: "CREATIVE",
  length: 6000,
  platforms: [
    { x: 0, y: 420, w: 6000, checkpoint: true },
    { x: 300, y: 320, w: 120 },
    { x: 480, y: 240, w: 140 },
    { x: 700, y: 200, w: 160 },
  ],
  walls: [{ x: 640, y: 140, w: 24, h: 280 }],
  jumpPads: [{ x: 200, y: 410, w: 60 }],
};

export type CommandResult = {
  success: boolean;
  message: string;
  action?: "ENTER_WORLD" | "HELP";
};

export function executeCommand(rawInput: string): CommandResult {
  const trimmed = rawInput.trim();
  const normalized = trimmed.toLowerCase().replace(/\s+/g, " ");

  if (!normalized) {
    return { success: false, message: "コマンドを入力してください。" };
  }
  if (normalized === "give @s world") {
    return { success: true, message: "コマンドワールドへテレポートしました！", action: "ENTER_WORLD" };
  }
  if (normalized === "help" || normalized === "?") {
    return { success: true, message: "利用可能なコマンド: give @s world", action: "HELP" };
  }
  return { success: false, message: `不明なコマンド: "${trimmed}" (ヒント: give @s world)` };
}
