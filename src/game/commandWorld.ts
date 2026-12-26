import type { Level, Platform, Wall, JumpPad } from "./engine";
import { BORDER_X, farLandsPlatforms, parseTeleport } from "./farLands";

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

export type BuildTool = "platform" | "wall" | "spikes" | "jumpPad" | "erase";
export const GRID_SIZE = 40;

export function createCommandWorldLevel(): Level {
  return {
    ...COMMAND_WORLD_LEVEL,
    length: BORDER_X,
    farLands: true,
    platforms: [...COMMAND_WORLD_LEVEL.platforms.map((p) => ({ ...p })), ...farLandsPlatforms()],
    walls: [...(COMMAND_WORLD_LEVEL.walls ?? []).map((w) => ({ ...w })), { x: 6000, y: -1600, w: 24, h: 2020 }],
    jumpPads: (COMMAND_WORLD_LEVEL.jumpPads ?? []).map((p) => ({ ...p })),
    diamonds: [],
    hollows: [],
  };
}

export function drawBuildGrid(ctx: CanvasRenderingContext2D, cameraX: number, width: number = 1100, height: number = 560, enabled = true) {
  if (!enabled) return;
  ctx.save();
  ctx.strokeStyle = "rgba(120, 220, 255, 0.14)";
  ctx.lineWidth = 1;
  const startX = Math.floor(cameraX / GRID_SIZE) * GRID_SIZE;
  for (let x = startX; x <= cameraX + width; x += GRID_SIZE) {
    const sx = x - cameraX;
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, height); ctx.stroke();
  }
  for (let y = 0; y <= height; y += GRID_SIZE) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }
  ctx.restore();
}

function snap(value: number) {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

export function placeBuildObject(level: Level, tool: Exclude<BuildTool, "erase">, x: number, y: number) {
  const sx = snap(x), sy = snap(y);
  if (tool === "platform") {
    const item: Platform = { x: sx, y: sy, w: GRID_SIZE * 3 };
    level.platforms.push(item);
  } else if (tool === "spikes") {
    const item: Platform = { x: sx, y: sy, w: GRID_SIZE * 3, spikes: true };
    level.platforms.push(item);
  } else if (tool === "wall") {
    const item: Wall = { x: sx, y: sy - GRID_SIZE * 3, w: GRID_SIZE, h: GRID_SIZE * 4 };
    (level.walls ??= []).push(item);
  } else {
    const item: JumpPad = { x: sx, y: sy, w: GRID_SIZE * 2 };
    (level.jumpPads ??= []).push(item);
  }
}

export function removeBuildObjectNear(level: Level, x: number, y: number): boolean {
  const hitPlatform = level.platforms.findIndex((p) => x >= p.x && x <= p.x + p.w && Math.abs(y - p.y) <= GRID_SIZE);
  if (hitPlatform >= 0 && hitPlatform !== 0) {
    level.platforms.splice(hitPlatform, 1);
    return true;
  }
  const walls = level.walls ?? [];
  const hitWall = walls.findIndex((w) => x >= w.x - GRID_SIZE && x <= w.x + w.w + GRID_SIZE && y >= w.y - GRID_SIZE && y <= w.y + w.h + GRID_SIZE);
  if (hitWall >= 0) { walls.splice(hitWall, 1); return true; }
  const pads = level.jumpPads ?? [];
  const hitPad = pads.findIndex((p) => x >= p.x - GRID_SIZE && x <= p.x + p.w + GRID_SIZE && Math.abs(y - p.y) <= GRID_SIZE);
  if (hitPad >= 0) { pads.splice(hitPad, 1); return true; }
  const hollows = level.hollows ?? [];
  const hitHollow = hollows.findIndex((h) => Math.hypot(x - h.x, y - h.y) <= GRID_SIZE);
  if (hitHollow >= 0) { hollows.splice(hitHollow, 1); return true; }
  return false;
}

export type CommandResult = {
  success: boolean;
  message: string;
  action?: "ENTER_WORLD" | "ENTER_SURVIVAL" | "HELP" | "SET_SPEED" | "SET_GOAL" | "TELEPORT" | "SUMMON_HOLLOW" | "CLEAR_HOLLOW";
  seed?: number;
  x?: number;
  y?: number;
  speed?: number;
  goal?: boolean;
};

export function executeCommand(rawInput: string): CommandResult {
  const trimmed = rawInput.trim();
  const normalized = trimmed.toLowerCase().replace(/\s+/g, " ");
  if (!normalized) return { success: false, message: "コマンドを入力してください。" };
  if (normalized === "give @s world") {
    return { success: true, message: "コマンドワールドへテレポートしました！", action: "ENTER_WORLD" };
  }
  const survivalMatch = normalized.match(/^give\s+@s\s+survival(?:\s+(\d+))?$/);
  if (survivalMatch) {
    const parsedSeed = survivalMatch[1] ? Number(survivalMatch[1]) : undefined;
    return {
      success: true,
      message: parsedSeed
        ? `⛏️ サバイバルワールドへ移動しました！（シード: ${parsedSeed}）`
        : "⛏️ ランダムなサバイバルワールドへ移動しました！",
      action: "ENTER_SURVIVAL",
      ...(parsedSeed !== undefined ? { seed: parsedSeed } : {}),
    };
  }
  const speedMatch = normalized.match(/^give @s speed-up\s+(\d+(?:\.\d+)?)$/);
  if (speedMatch) {
    const rawVal = parseFloat(speedMatch[1]!);
    if (rawVal <= 0) return { success: false, message: "速度は0より大きい数字を指定してください。" };
    const targetSpeed = rawVal <= 10 ? Math.round(rawVal * 265) : Math.round(rawVal);
    return { success: true, message: `⚡ プレイヤーの速度を ${targetSpeed} に設定しました！（通常: 265）`, action: "SET_SPEED", speed: targetSpeed };
  }
  if (normalized === "remove goal" || normalized === "goal off" || normalized === "set goal off" || normalized === "set goal false" || normalized === "give @s no-goal") {
    return { success: true, message: "🚫 ゴールのドアを削除し、ゴール機能を無効化しました！", action: "SET_GOAL", goal: false };
  }
  if (normalized === "goal on" || normalized === "set goal on" || normalized === "set goal true" || normalized === "give @s goal") {
    return { success: true, message: "🏁 ゴールのドアと機能を復活させました！", action: "SET_GOAL", goal: true };
  }
  if (normalized === "summon hollow" || normalized === "spawn hollow" || normalized === "give @s hollow") {
    return { success: true, message: "👻 ホロウを召喚しました！（削除: remove hollow）", action: "SUMMON_HOLLOW" };
  }
  if (normalized === "remove hollow" || normalized === "clear hollow" || normalized === "kill hollow") {
    return { success: true, message: "✨ コマンドワールドのホロウをすべて消しました！", action: "CLEAR_HOLLOW" };
  }
  const tp = parseTeleport(normalized);
  if (tp) return { success: true, message: tp.message, action: "TELEPORT", x: tp.x, y: tp.y };
  if (normalized === "help" || normalized === "?") {
    return { success: true, message: "利用可能なコマンド:\n・give @s world: コマンドワールドへ移動\n・give @s speed-up <数字>: 速度を変更\n・remove goal / goal on: ゴールの切替\n・tp @s farlands: 世界の果てへ\n・tp @s border: ワールドボーダーへ\n・tp @s <X座標>: その座標へ（最大 29999984）\n・tp @s spawn: スタートへ", action: "HELP" };
  }
  return { success: false, message: `不明なコマンド: "${trimmed}" (ヒント: give @s speed-up 500)` };
}
