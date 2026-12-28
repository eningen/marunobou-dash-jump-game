// サバイバルワールドの廃坑（本家Minecraft Java版の廃坑を2D横穴向けに調整したもの）
// ・坑道は高さ3マスの横穴で、数チャンクにまたがって続く
// ・5マスごとに板材の梁と柵の支柱（ところどころ松明付き）を立てる
// ・床にはレールが敷かれ、支柱の天井角にはクモの巣がかかる
// ・区間ごとに1つ、チェスト付きトロッコの代わりのチェストが置かれる
import type { BlockType } from "./survivalTerrain";

const W = 16, H = 64;
export const MINESHAFT_REGION_CHUNKS = 16;
const FRAME_SPACING = 5;

function rand(a: number, b: number, seed: number): number {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface MineshaftSpan {
  region: number;
  startChunk: number;
  endChunk: number;
  /** 坑道の左端タイルX */
  originX: number;
  /** 天井の行。坑道の空間は topY..topY+2 の3マス、床は topY+3 */
  topY: number;
}

export function getMineshaftSpan(region: number, seed: number): MineshaftSpan | null {
  if (rand(region, 21, seed) >= 0.7) return null;
  const lengthChunks = 3 + Math.floor(rand(region, 22, seed) * 2);
  const maxOffset = MINESHAFT_REGION_CHUNKS - lengthChunks - 2;
  const startChunk = region * MINESHAFT_REGION_CHUNKS + 1 + Math.floor(rand(region, 23, seed) * maxOffset);
  const topY = 33 + Math.floor(rand(region, 24, seed) * 6);
  return { region, startChunk, endChunk: startChunk + lengthChunks - 1, originX: startChunk * W, topY };
}

export function findMineshaftForChunk(
  cx: number,
  seed: number,
  isAllowed: (span: MineshaftSpan) => boolean,
): MineshaftSpan | null {
  const span = getMineshaftSpan(Math.floor(cx / MINESHAFT_REGION_CHUNKS), seed);
  if (!span || cx < span.startChunk || cx > span.endChunk) return null;
  return isAllowed(span) ? span : null;
}

function spanTiles(span: MineshaftSpan): number {
  return (span.endChunk - span.startChunk + 1) * W;
}

function isFrameColumn(span: MineshaftSpan, x: number): boolean {
  const d = x - span.originX;
  return d % FRAME_SPACING === 0 || d === spanTiles(span) - 1;
}

/** 廃坑のチェストの位置（置かれない区間では null） */
export function getMineshaftChestTile(span: MineshaftSpan, seed: number): { tx: number; ty: number } | null {
  if (rand(span.region, 26, seed) >= 0.75) return null;
  let tx = span.originX + 7 + Math.floor(rand(span.region, 25, seed) * (spanTiles(span) - 12));
  if ((tx - span.originX) % FRAME_SPACING === 0) tx += 1;
  return { tx, ty: span.topY + 2 };
}

export function stampMineshaft(cx: number, span: MineshaftSpan, seed: number, blocks: BlockType[]): void {
  const offset = cx * W;
  const right = span.originX + spanTiles(span) - 1;
  const top = span.topY;
  if (top < 2 || top + 3 >= H) return;

  // 1) 坑道を掘り、支柱・梁・レール・床を置く
  for (let lx = 0; lx < W; lx++) {
    const x = offset + lx;
    if (x < span.originX || x > right) continue;
    for (let y = top; y <= top + 2; y++) blocks[y * W + lx] = "air";

    const floorIdx = (top + 3) * W + lx;
    const floor = blocks[floorIdx];
    if (isFrameColumn(span, x)) {
      blocks[top * W + lx] = "plank";
      blocks[(top + 1) * W + lx] = rand(x, 3, seed + 3301) < 0.45 ? "torch" : "oak_fence";
      blocks[(top + 2) * W + lx] = "oak_fence";
      if (floor !== "air" && floor !== "bedrock") blocks[floorIdx] = "plank";
      continue;
    }
    // レール（本家と同じく、途中で欠けている所がある）
    if (rand(x, 5, seed + 3313) < 0.84) blocks[(top + 2) * W + lx] = "rail";
    // 床は石のほかに砂利や荒い土が混ざる
    if (floor === "stone" || floor === "deepslate") {
      const f = rand(x, 7, seed + 3323);
      blocks[floorIdx] = f < 0.22 ? "gravel" : f < 0.32 ? "coarse_dirt" : floor;
    }
  }

  // 2) 支柱の脇の天井角にクモの巣（本家の廃坑と同じく、いつもあるとは限らない）
  const kStart = Math.ceil((offset - 1 - span.originX) / FRAME_SPACING);
  const kEnd = Math.floor((offset + W - span.originX) / FRAME_SPACING);
  for (let k = kStart; k <= kEnd; k++) {
    const frameX = span.originX + k * FRAME_SPACING;
    if (frameX < span.originX || frameX > right || !isFrameColumn(span, frameX)) continue;
    for (const side of [-1, 1] as const) {
      const x = frameX + side;
      if (x < offset || x >= offset + W || x < span.originX || x > right) continue;
      const lx = x - offset;
      if (rand(frameX, side, seed + 3331) >= (side < 0 ? 0.3 : 0.48)) continue;
      if (blocks[(top + 1) * W + lx] !== "air") continue;
      blocks[(top + 1) * W + lx] = "cobweb";
      if (rand(frameX, side + 9, seed + 3343) < 0.35) blocks[(top + 2) * W + lx] = "cobweb";
    }
  }

  // 3) チェスト（区間のうち1チャンクにだけ置く）
  const chest = getMineshaftChestTile(span, seed);
  if (chest && Math.floor(chest.tx / W) === cx) {
    blocks[chest.ty * W + (chest.tx - offset)] = "chest";
  }
}
