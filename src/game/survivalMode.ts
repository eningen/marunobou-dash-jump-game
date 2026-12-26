// src/game/survivalMode.ts
// サバイバルワールドの物理・当たり判定・描画（既存ステージとは完全分離）

import type { Input } from "./engine";
import {
  BLOCK_STYLES,
  CHUNK_HEIGHT,
  CHUNK_PX,
  CHUNK_WIDTH,
  SURVIVAL_BORDER_X,
  SURVIVAL_MIN_CHUNK,
  SurvivalWorld,
  TILE_SIZE,
  createRandomSeed,
  type BiomeType,
  type BlockType,
} from "./survivalTerrain";

export interface SurvivalState {
  world: SurvivalWorld;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  grounded: boolean;
  coyote: number;
  jumps: number;
  dashTimer: number;
  dashCooldown: number;
  facing: 1 | -1;
  camX: number;
  camY: number;
  biome: BiomeType;
  seed: number;
  depthTiles: number;
  coordRight: number;
}

const MOVE_SPEED = 265;
const GRAVITY = 1350;
const JUMP_VY = -540;
const DASH_SPEED = 560;
const DASH_TIME = 0.14;
const DASH_COOLDOWN = 0.55;
const COYOTE_MAX = 0.11;
const MAX_FALL = 860;
const WORLD_BOTTOM_PX = CHUNK_HEIGHT * TILE_SIZE;
// コマンドワールドと同じ座標換算（通常速度265で5秒=1）
const RIGHT_COORD_SCALE = MOVE_SPEED * 5;

const BIOME_LABELS: Record<BiomeType, string> = {
  plains: "草原",
  forest: "森",
  desert: "砂漠",
  mountains: "山岳",
  snow: "雪原",
};

export function createSurvivalState(seed?: number): SurvivalState {
  const world = new SurvivalWorld(seed ?? createRandomSeed());
  const spawn = world.getSpawnPoint();
  const biome = world.getChunk(0).biome;
  return {
    world,
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    w: 24,
    h: 36,
    grounded: false,
    coyote: 0,
    jumps: 0,
    dashTimer: 0,
    dashCooldown: 0,
    facing: 1,
    camX: Math.max(0, spawn.x - 240),
    camY: Math.max(0, spawn.y - 220),
    biome,
    seed: world.seed,
    depthTiles: 0,
    coordRight: Number((spawn.x / RIGHT_COORD_SCALE).toFixed(1)),
  };
}

function isSolid(world: SurvivalWorld, tx: number, ty: number): boolean {
  const block = world.getBlockAtTile(tx, ty);
  return BLOCK_STYLES[block].solid;
}

function collides(world: SurvivalWorld, x: number, y: number, w: number, h: number): boolean {
  const minTx = Math.floor(x / TILE_SIZE);
  const maxTx = Math.floor((x + w - 0.01) / TILE_SIZE);
  const minTy = Math.floor(y / TILE_SIZE);
  const maxTy = Math.floor((y + h - 0.01) / TILE_SIZE);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (isSolid(world, tx, ty)) return true;
    }
  }
  return false;
}

export function stepSurvival(s: SurvivalState, input: Input, dt: number): void {
  const clampedDt = Math.min(dt, 0.05);

  if (s.dashCooldown > 0) s.dashCooldown = Math.max(0, s.dashCooldown - clampedDt);
  if (s.dashTimer > 0) s.dashTimer = Math.max(0, s.dashTimer - clampedDt);

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) s.facing = dir > 0 ? 1 : -1;

  // ダッシュ
  if (input.dash && s.dashCooldown <= 0) {
    s.dashTimer = DASH_TIME;
    s.dashCooldown = DASH_COOLDOWN;
    s.vx = s.facing * DASH_SPEED;
    s.vy = Math.min(s.vy, 0);
  }

  // 横移動
  if (s.dashTimer > 0) {
    s.vx = s.facing * DASH_SPEED;
  } else {
    const targetVx = dir * MOVE_SPEED;
    s.vx += (targetVx - s.vx) * Math.min(1, clampedDt * 18);
    if (dir === 0 && Math.abs(s.vx) < 4) s.vx = 0;
  }

  // コヨーテタイム & 二段ジャンプ
  if (s.grounded) {
    s.coyote = COYOTE_MAX;
    s.jumps = 0;
  } else if (s.coyote > 0) {
    s.coyote = Math.max(0, s.coyote - clampedDt);
  }

  if (input.jump) {
    if (s.coyote > 0 || s.jumps === 0) {
      s.vy = JUMP_VY;
      s.grounded = false;
      s.coyote = 0;
      s.jumps = 1;
    } else if (s.jumps < 2) {
      s.vy = JUMP_VY * 0.92;
      s.jumps = 2;
    }
  }

  // 重力
  if (s.dashTimer <= 0) {
    s.vy = Math.min(MAX_FALL, s.vy + GRAVITY * clampedDt);
  }

  // X方向移動と衝突解決（1マス段差なら自動で軽く登れる補助付き）
  const nextX = Math.max(-SURVIVAL_BORDER_X, Math.min(SURVIVAL_BORDER_X - s.w, s.x + s.vx * clampedDt));
  if (!collides(s.world, nextX, s.y, s.w, s.h)) {
    s.x = nextX;
  } else {
    // 足元が地面にあって、1マス分だけ上へ避ければ通れる場合は少し押し上げ
    const stepUpY = s.y - TILE_SIZE;
    if (s.grounded && stepUpY >= 0 && !collides(s.world, nextX, stepUpY, s.w, s.h)) {
      s.x = nextX;
      s.y = stepUpY;
    } else {
      // タイル境界へ寄せる
      if (s.vx > 0) {
        const rightTile = Math.floor((nextX + s.w - 0.01) / TILE_SIZE);
        s.x = rightTile * TILE_SIZE - s.w;
      } else if (s.vx < 0) {
        const leftTile = Math.floor(nextX / TILE_SIZE);
        s.x = (leftTile + 1) * TILE_SIZE;
      }
      s.vx = 0;
    }
  }

  // Y方向移動と衝突解決（穴に入るとそのまま洞窟へ落ちる）
  const nextY = Math.max(0, Math.min(WORLD_BOTTOM_PX - s.h, s.y + s.vy * clampedDt));
  if (!collides(s.world, s.x, nextY, s.w, s.h)) {
    s.y = nextY;
    s.grounded = false;
  } else {
    if (s.vy > 0) {
      const bottomTile = Math.floor((nextY + s.h - 0.01) / TILE_SIZE);
      s.y = bottomTile * TILE_SIZE - s.h;
      s.grounded = true;
    } else if (s.vy < 0) {
      const topTile = Math.floor(nextY / TILE_SIZE);
      s.y = (topTile + 1) * TILE_SIZE;
    }
    s.vy = 0;
  }

  // 現在地のバイオーム・座標・深さを更新
  const footTx = Math.floor((s.x + s.w * 0.5) / TILE_SIZE);
  const footTy = Math.floor((s.y + s.h) / TILE_SIZE);
  const cx = Math.floor(footTx / CHUNK_WIDTH);
  const lx = footTx - cx * CHUNK_WIDTH;
  const chunk = s.world.getChunk(cx);
  s.biome = chunk.biome;
  const surf = chunk.surfaceY[Math.max(0, Math.min(CHUNK_WIDTH - 1, lx))] ?? 22;
  s.depthTiles = Math.max(0, footTy - surf);
  s.coordRight = Number((s.x / RIGHT_COORD_SCALE).toFixed(1));
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  block: BlockType,
  px: number,
  py: number,
): void {
  const style = BLOCK_STYLES[block];
  ctx.fillStyle = style.fill;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

  // 表層の帯（草・雪）
  if (block === "grass" || block === "snow") {
    ctx.fillStyle = style.top ?? style.fill;
    ctx.fillRect(px, py, TILE_SIZE, 9);
    return;
  }

  // 鉱石のドット
  if (block === "coal_ore" || block === "iron_ore" || block === "gold_ore" || block === "diamond_ore") {
    ctx.fillStyle = style.top ?? style.fill;
    ctx.fillRect(px + 6, py + 8, 7, 7);
    ctx.fillRect(px + 22, py + 12, 8, 8);
    ctx.fillRect(px + 12, py + 24, 9, 7);
    ctx.fillRect(px + 27, py + 27, 6, 6);
    return;
  }

  // 廃坑の木の足場
  if (block === "plank") {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(px, py + 12, TILE_SIZE, 2);
    ctx.fillRect(px, py + 26, TILE_SIZE, 2);
  }
}

export function drawSurvivalWorld(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: SurvivalState,
): void {
  // カメラをプレイヤーへ滑らかに追従
  const targetCamX = Math.max(-SURVIVAL_BORDER_X, Math.min(SURVIVAL_BORDER_X - w, s.x - w * 0.42));
  const targetCamY = Math.max(0, Math.min(WORLD_BOTTOM_PX - h, s.y - h * 0.55));
  s.camX += (targetCamX - s.camX) * 0.14;
  s.camY += (targetCamY - s.camY) * 0.14;

  // 背景（地下に入るほど暗くなる）
  const caveFactor = Math.min(1, s.depthTiles / 14);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (caveFactor > 0.6) {
    bg.addColorStop(0, "#10131c");
    bg.addColorStop(1, "#1c202e");
  } else if (s.biome === "desert") {
    bg.addColorStop(0, "#63a9d9");
    bg.addColorStop(1, "#f4d7a1");
  } else if (s.biome === "snow") {
    bg.addColorStop(0, "#759ec9");
    bg.addColorStop(1, "#dcebf7");
  } else {
    bg.addColorStop(0, "#4f9ad8");
    bg.addColorStop(1, "#b8e1ff");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 地下に入ったときの軽い薄暗さ
  if (caveFactor > 0 && caveFactor <= 0.6) {
    ctx.fillStyle = `rgba(10, 14, 24, ${caveFactor * 0.85})`;
    ctx.fillRect(0, 0, w, h);
  }

  // 見えるチャンクとタイルだけを描画（スマホ軽量化）
  const minTy = Math.max(0, Math.floor(s.camY / TILE_SIZE) - 1);
  const maxTy = Math.min(CHUNK_HEIGHT - 1, Math.ceil((s.camY + h) / TILE_SIZE) + 1);
  const chunks = s.world.getVisibleChunks(s.camX - CHUNK_PX, w + CHUNK_PX * 2);

  ctx.save();
  ctx.translate(-Math.round(s.camX), -Math.round(s.camY));

  for (const chunk of chunks) {
    const basePx = chunk.cx * CHUNK_PX;
    for (let ty = minTy; ty <= maxTy; ty++) {
      const py = ty * TILE_SIZE;
      const rowOffset = ty * CHUNK_WIDTH;
      for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
        const block = chunk.blocks[rowOffset + lx];
        if (!block || block === "air") continue;
        drawTile(ctx, block, basePx + lx * TILE_SIZE, py);
      }
    }
  }

  // プレイヤー描画
  ctx.fillStyle = "#ff6b6b";
  ctx.fillRect(Math.round(s.x), Math.round(s.y), s.w, s.h);
  ctx.fillStyle = "#fff5f5";
  const eyeX = s.facing > 0 ? s.x + s.w - 9 : s.x + 4;
  ctx.fillRect(Math.round(eyeX), Math.round(s.y + 9), 5, 6);

  ctx.restore();

  // 左上のコンパクト情報ラベル
  const posLabel = s.coordRight < 0 ? `左 ${Math.abs(s.coordRight)}` : `右 ${s.coordRight}`;
  const label = `サバイバル｜${BIOME_LABELS[s.biome]}｜${posLabel}｜地下 ${s.depthTiles}マス｜シード ${s.seed}`;
  ctx.font = "600 12px system-ui, sans-serif";
  const padX = 10;
  const textW = ctx.measureText(label).width;
  ctx.fillStyle = "rgba(10, 14, 24, 0.72)";
  ctx.fillRect(10, 10, textW + padX * 2, 26);
  ctx.fillStyle = "#f4f7ff";
  ctx.fillText(label, 10 + padX, 27);
}
