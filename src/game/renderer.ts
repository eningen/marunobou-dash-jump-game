import { drawFarLands, farJitter } from "./farLands";
import { DIAMOND_SIZE, PLATFORM_TIMER, SPIKE_H, turretPhase, platformPos } from "./engine";
import type { GameState, Level } from "./engine";
import type { GhostDrawItem } from "./ghost";

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const pulse = 1 + Math.sin(time * 5 + x * 0.01) * 0.08;
  ctx.save(); ctx.translate(x + DIAMOND_SIZE / 2, y + DIAMOND_SIZE / 2); ctx.scale(pulse, pulse);
  ctx.shadowColor = "#c084fc"; ctx.shadowBlur = 22;
  const g = ctx.createLinearGradient(-12, -14, 12, 14);
  g.addColorStop(0, "#f5d0fe"); g.addColorStop(0.35, "#d8b4fe"); g.addColorStop(0.7, "#a855f7"); g.addColorStop(1, "#6b21a8");
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(12, 0); ctx.lineTo(0, 14); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = "#f3e8ff"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(2, -5); ctx.lineTo(-1, 1); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i++) { const a = time * 2 + i * Math.PI / 2; const r = 20 + Math.sin(time * 4 + i) * 3; ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 7 + i); ctx.fillStyle = "#e9d5ff"; ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2); }
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawDiamondBurst(ctx: CanvasRenderingContext2D, fx: GameState["diamondFx"][number], time: number) {
  const age = time - fx.at; if (age < 0 || age > 0.8) return;
  const k = age / 0.8; ctx.save(); ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = "#e9d5ff"; ctx.shadowColor = "#c084fc"; ctx.shadowBlur = 16; ctx.lineWidth = 3 - k * 2;
  ctx.beginPath(); ctx.arc(fx.x, fx.y, 8 + k * 42, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + 0.4; const r = 8 + k * 35; const px = fx.x + Math.cos(a) * r; const py = fx.y + Math.sin(a) * r; ctx.fillStyle = i % 2 ? "#c084fc" : "#fff"; ctx.fillRect(px, py, 3, 3); }
  const size = DIAMOND_SIZE * (1 - k); ctx.translate(fx.x, fx.y); ctx.scale(Math.max(0.01, 1 - k), Math.max(0.01, 1 - k)); ctx.fillStyle = "#d8b4fe"; ctx.beginPath(); ctx.moveTo(0, -size / 2); ctx.lineTo(size / 2, 0); ctx.lineTo(0, size / 2); ctx.lineTo(-size / 2, 0); ctx.closePath(); ctx.fill(); ctx.restore();
}
function drawRayLightning(ctx: CanvasRenderingContext2D, s: GameState) {
  if (s.trail.length < 2) return;
  const prev = s.trail[1]!, moved = Math.abs(s.x - prev.x) + Math.abs(s.y - prev.y);
  if (moved < 1.5) return;
  const direction = s.facing || 1, t = s.time * 18;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let n = 0; n < 3; n++) {
    const length = 22 + Math.abs(Math.sin(t - n * 0.8)) * 62;
    const shrink = 0.55 + Math.abs(Math.sin(t * 0.7 + n)) * 0.45;
    ctx.globalAlpha = 0.8 - n * 0.18; ctx.strokeStyle = n === 1 ? "#e0ffff" : "#67e8f9"; ctx.shadowColor = "#22d3ee"; ctx.shadowBlur = 14; ctx.lineWidth = 2.5 - n * 0.5;
    ctx.beginPath(); ctx.moveTo(s.x + 12 - direction * 4, s.y + 14 + (n - 1) * 5);
    const segments = 5, span = length * shrink;
    for (let i = 1; i <= segments; i++) { const px = s.x + 12 - direction * 4 - direction * span * i / segments; const py = s.y + 14 + (n - 1) * 5 + Math.sin(t + i * 2.4 + n) * (3 + n); ctx.lineTo(px, py); }
    ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
}

const ink = "#101c26",
  teal = "#63e6cf",
  coral = "#ff7865";
export function renderGame(
  ctx: CanvasRenderingContext2D,
  s: GameState,
  level: Level,
  width: number,
  height: number,
  zoom: number,
  anchor: { x: number; y: number },
  skin = "default",
  ghosts: GhostDrawItem[] = [],
) {
  ctx.clearRect(0, 0, width, height);
  const scale = width / 1100;
  ctx.save();
  ctx.scale(scale, height / 560);
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, "#101c27");
  sky.addColorStop(0.65, "#162c38");
  sky.addColorStop(1, "#234451");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1100, 560);
  const camera = Math.max(0, Math.min(level.length - 900, s.x - 260));
  // Deterministic stars, moon and parallax skyline; no external artwork needed.
  for (let i = 0; i < 60; i++) {
    ctx.globalAlpha = 0.2 + (i % 4) * 0.15;
    ctx.fillStyle = "#b9ded9";
    ctx.fillRect((i * 137 + 35) % 1100, (i * 53 + 15) % 260, i % 7 === 0 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#acc8be";
  ctx.beginPath();
  ctx.arc(895 - camera * 0.04, 110, 37, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#152630";
  ctx.beginPath();
  ctx.arc(880 - camera * 0.04, 98, 36, 0, Math.PI * 2);
  ctx.fill();
  for (let layer = 0; layer < 3; layer++) {
    for (let i = -1; i < 20; i++) {
      const bw = 60 + ((i * 31 + 500) % 65),
        bh = 70 + (((i + 20) * 47 + layer * 57) % 160);
      const bx = i * 95 - camera * (0.1 + layer * 0.14),
        by = 485 - bh + layer * 25;
      ctx.fillStyle = ["#1b3440", "#142b36", "#11242e"][layer]!;
      ctx.fillRect(bx, by, bw, 560 - by);
      if (i % 3 === 0) {
        ctx.fillRect(bx + bw * 0.4, by - 20, 4, 20);
      }
      for (let r = 0; r < Math.floor(bh / 22); r++)
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (i + r + c) % 4 === 0 ? "#44605c" : "#243f49";
          ctx.fillRect(bx + 10 + c * 13, by + 15 + r * 22, 4, 6);
        }
    }
  }
  ctx.strokeStyle = "#41636a";
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1;
  for (let y = 475; y < 560; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1100, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(anchor.x, anchor.y);
  ctx.scale(zoom, zoom);
  ctx.translate(-anchor.x, -anchor.y);
  ctx.translate(-camera, 0);
  if (level.farLands) {
    const j = farJitter(s);
    ctx.translate(j.x, j.y);
    drawFarLands(ctx, s, camera);
  }
  const kickGold = "#ffd16b";
  (level.walls ?? []).forEach((wall, wallIdx) => {
    if (wall.spikes) {
      const body = ctx.createLinearGradient(wall.x, 0, wall.x + wall.w, 0);
      body.addColorStop(0, "#4a1a24"); body.addColorStop(0.5, "#240f16"); body.addColorStop(1, "#4a1a24");
      ctx.fillStyle = body; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.shadowColor = coral; ctx.shadowBlur = 14; ctx.fillStyle = coral;
      ctx.fillRect(wall.x, wall.y, wall.w, 3); ctx.fillRect(wall.x, wall.y + wall.h - 3, wall.w, 3);
      ctx.beginPath();
      for (let y = wall.y + 7; y + 10 <= wall.y + wall.h - 6; y += 14) {
        ctx.moveTo(wall.x + 1, y); ctx.lineTo(wall.x + 10, y + 5); ctx.lineTo(wall.x + 1, y + 10);
        ctx.moveTo(wall.x + wall.w - 1, y); ctx.lineTo(wall.x + wall.w - 10, y + 5); ctx.lineTo(wall.x + wall.w - 1, y + 10);
      }
      ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = coral; ctx.font = "bold 9px monospace";
      ctx.fillText("SPIKE", wall.x - 11, wall.y - 7); return;
    }
    if (wall.turret) {
      const phase = turretPhase(s, wallIdx);
      const body = ctx.createLinearGradient(wall.x, 0, wall.x + wall.w, 0);
      body.addColorStop(0, "#3a1525"); body.addColorStop(0.5, "#1f0c15"); body.addColorStop(1, "#3a1525");
      ctx.fillStyle = body; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.fillStyle = phase === "fire" ? "#ff4d6d" : phase === "warn" ? "#ffd16b" : "#722e43";
      ctx.fillRect(wall.x + 2, wall.y + wall.h / 2 - 8, wall.w - 4, 16);
      if (phase === "warn") {
        ctx.strokeStyle = "#ffd16b"; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(wall.x - 140, wall.y + wall.h / 2); ctx.lineTo(wall.x + wall.w + 140, wall.y + wall.h / 2);
        ctx.stroke(); ctx.setLineDash([]);
      } else if (phase === "fire") {
        ctx.fillStyle = "#ff4d6d"; ctx.shadowColor = "#ff4d6d"; ctx.shadowBlur = 12;
        ctx.fillRect(wall.x - 140, wall.y + wall.h / 2 - 4, 140, 8);
        ctx.fillRect(wall.x + wall.w, wall.y + wall.h / 2 - 4, 140, 8);
        ctx.shadowBlur = 0;
      }
      ctx.fillStyle = "#ff8fa3"; ctx.font = "bold 9px monospace";
      ctx.fillText("TURRET", wall.x - 12, wall.y - 7);
      return;
    }
    const touching =
      s.wallSide !== 0 &&
      s.y + 32 > wall.y &&
      s.y < wall.y + wall.h &&
      ((s.wallSide < 0 && Math.abs(s.x - (wall.x + wall.w)) <= 1.5) ||
        (s.wallSide > 0 && Math.abs(s.x + 24 - wall.x) <= 1.5));
    const body = ctx.createLinearGradient(wall.x, 0, wall.x + wall.w, 0);
    body.addColorStop(0, "#2a2f55");
    body.addColorStop(0.5, "#141a30");
    body.addColorStop(1, "#2a2f55");
    ctx.fillStyle = body;
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
    ctx.shadowColor = kickGold;
    ctx.shadowBlur = touching ? 24 : 10;
    ctx.fillStyle = kickGold;
    ctx.fillRect(wall.x, wall.y, 3, wall.h);
    ctx.fillRect(wall.x + wall.w - 3, wall.y, 3, wall.h);
    ctx.fillRect(wall.x, wall.y, wall.w, 3);
    ctx.fillRect(wall.x, wall.y + wall.h - 3, wall.w, 3);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = kickGold;
    ctx.lineWidth = 2;
    ctx.globalAlpha = touching ? 0.95 : 0.5;
    const scroll = (s.time * 46) % 34;
    for (let y = wall.y + 22 - scroll; y < wall.y + wall.h - 12; y += 34) {
      if (y < wall.y + 8) continue;
      ctx.beginPath();
      ctx.moveTo(wall.x + 8, y);
      ctx.lineTo(wall.x + 16, y + 7);
      ctx.lineTo(wall.x + 8, y + 14);
      ctx.moveTo(wall.x + wall.w - 8, y);
      ctx.lineTo(wall.x + wall.w - 16, y + 7);
      ctx.lineTo(wall.x + wall.w - 8, y + 14);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = kickGold;
    ctx.font = "bold 9px monospace";
    ctx.fillText("WALL KICK", wall.x - 8, wall.y - 7);
  });
  (level.jumpPads ?? []).forEach((pad) => {
    ctx.save();
    ctx.fillStyle = "#2d1645"; ctx.fillRect(pad.x, pad.y, pad.w, 14);
    ctx.shadowColor = "#b391ff"; ctx.shadowBlur = 14; ctx.fillStyle = "#b391ff";
    ctx.fillRect(pad.x, pad.y, pad.w, 4);
    ctx.shadowBlur = 0; ctx.fillStyle = "#e0aaff"; ctx.font = "bold 9px monospace";
    ctx.fillText("BOOST ▲", pad.x + 10, pad.y - 5);
    ctx.restore();
  });
  level.platforms.forEach((p, i) => {
    if (p.ghost) return;
    const pos = platformPos(p, s.time); const px = pos.x, py = pos.y;
    const timer = p.timer ? s.timers[i] : undefined;
    if (p.timer && timer?.phase === "gone") {
      const left = Math.max(0, timer.remaining); const color = left <= 1 ? coral : "#8fd8ff";
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.globalAlpha = 0.45 + 0.2 * Math.sin(s.time * 7);
      ctx.setLineDash([7, 7]); ctx.strokeRect(px + 1, py + 1, p.w - 2, 16); ctx.setLineDash([]);
      ctx.fillStyle = color; ctx.globalAlpha = 0.5;
      for (let x = px + 10; x < px + p.w - 6; x += 18) ctx.fillRect(x, py + 8, 3, 3);
      ctx.globalAlpha = 1; ctx.font = "bold 11px monospace"; ctx.textAlign = "center";
      ctx.fillText(left.toFixed(1), px + p.w / 2, py + 36); ctx.textAlign = "start"; ctx.restore(); return;
    }
    const spike = p.spikes === true; const edge = spike ? coral : p.conveyor ? "#ffd16b" : teal;
    ctx.fillStyle = "#0d1b25";
    ctx.fillRect(px, py, p.w, 560 - py);
    ctx.fillStyle = "#203e48";
    ctx.fillRect(px, py + 8, p.w, 12);
    ctx.shadowColor = edge;
    ctx.shadowBlur = 12;
    ctx.fillStyle = edge;
    ctx.fillRect(px, py, p.w, 3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#36505a";
    for (let x = px + 18; x < px + p.w - 8; x += 25) ctx.fillRect(x, py + 34, 9, 4);
    ctx.fillStyle = "#739498";
    ctx.font = "10px monospace";
    ctx.fillText(String(i + 1).padStart(2, "0"), px + 12, py + 25);
    if (spike) {
      ctx.fillStyle = "#5a1a22"; ctx.fillRect(px, py - 2, p.w, 3);
      ctx.shadowColor = coral; ctx.shadowBlur = 8; ctx.fillStyle = coral; ctx.beginPath();
      for (let x = px + 2; x + 10 <= px + p.w; x += 12) { ctx.moveTo(x, py); ctx.lineTo(x + 5, py - SPIKE_H); ctx.lineTo(x + 10, py); }
      ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = "#ffd0c4"; ctx.beginPath();
      for (let x = px + 2; x + 10 <= px + p.w; x += 12) { ctx.moveTo(x + 3.5, py - 2); ctx.lineTo(x + 5, py - SPIKE_H + 2); ctx.lineTo(x + 6.5, py - 2); }
      ctx.fill();
    }
    if (p.timer) {
      const remaining = timer ? Math.max(0, timer.remaining) : PLATFORM_TIMER;
      const shown = Math.min(PLATFORM_TIMER, Math.ceil(remaining * 10 - 1e-6) / 10);
      const counting = timer?.phase === "counting";
      const color = shown <= 1 ? coral : shown <= 2.5 ? "#ffd16b" : "#8fd8ff";
      ctx.globalAlpha = counting ? 1 : 0.75; ctx.fillStyle = "rgba(8, 16, 24, 0.72)";
      ctx.fillRect(px + p.w / 2 - 20, py + 13, 40, 14); ctx.fillStyle = color;
      ctx.font = "bold 11px monospace"; ctx.textAlign = "center"; ctx.fillText(shown.toFixed(1), px + p.w / 2, py + 24);
      ctx.textAlign = "start"; ctx.globalAlpha = 1;
    }
    if (p.conveyor) { ctx.save(); ctx.shadowColor = "#ffd16b"; ctx.shadowBlur = 12; ctx.fillStyle = "#ffd16b"; ctx.fillRect(px + 2, py + 2, p.w - 4, 3); ctx.shadowBlur = 0; ctx.font = "bold 15px monospace"; ctx.fillText(">>>", px + 12 + ((s.time * 55) % Math.max(30, p.w - 45)), py + 27); ctx.restore(); }
    if (p.checkpoint) {
      const active = s.checkpoint >= i;
      ctx.strokeStyle = active ? teal : "#719798";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 45, py);
      ctx.lineTo(px + 45, py - 48);
      ctx.stroke();
      ctx.fillStyle = active ? teal : "#719798";
      ctx.beginPath();
      ctx.moveTo(px + 45, py - 48);
      ctx.lineTo(px + 70, py - 40);
      ctx.lineTo(px + 45, py - 31);
      ctx.fill();
    }
  });
  (level.dashRings ?? []).forEach((ring) => { ctx.save(); ctx.translate(ring.x, ring.y); ctx.shadowColor = "#67e8f9"; ctx.shadowBlur = 22; ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, ring.r ?? 34, (ring.r ?? 34) * 1.3, 0, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0; ctx.fillStyle = "#cffafe"; for (let k=0;k<4;k++){const a=s.time*2.8+k*Math.PI/2;ctx.beginPath();ctx.arc(Math.cos(a)*40,Math.sin(a)*44,3,0,Math.PI*2);ctx.fill();} ctx.font="bold 10px monospace";ctx.textAlign="center";ctx.fillText("BOOST",0,52);ctx.restore(); });
  (level.orbs ?? []).forEach((orb) => { const pulse=1+Math.sin(s.time*5+orb.x*.01)*.1;ctx.save();ctx.translate(orb.x,orb.y);ctx.scale(pulse,pulse);ctx.shadowColor="#ff79c6";ctx.shadowBlur=22;ctx.fillStyle="#ff79c6";ctx.beginPath();ctx.arc(0,0,orb.r??22,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#fff1f8";ctx.beginPath();ctx.arc(-7,-8,7,0,Math.PI*2);ctx.fill();ctx.restore(); });
  s.burstFx.forEach((fx)=>{const age=s.time-fx.at;const radius=12+age*100;ctx.save();ctx.globalAlpha=Math.max(0,1-age/.45);ctx.strokeStyle=fx.color;ctx.shadowColor=fx.color;ctx.shadowBlur=18;ctx.lineWidth=4;ctx.beginPath();ctx.arc(fx.x,fx.y,radius,0,Math.PI*2);ctx.stroke();ctx.restore();});
  // 未回収ダイヤを発光描画し、回収時は縮小・光輪・粒子で演出
  (level.diamonds ?? []).forEach((d, i) => { if (!s.diamonds.includes(i)) drawDiamond(ctx, d.x, d.y, s.time); });
  s.diamondFx.forEach((fx) => drawDiamondBurst(ctx, fx, s.time));
  if (skin === "ray") drawRayLightning(ctx, s);
  if (!level.noGoal) {
    const last = level.platforms.at(-1)!;
    ctx.strokeStyle = coral;
    ctx.lineWidth = 3;
    ctx.strokeRect(level.length - 27, last.y - 65, 36, 65);
    ctx.fillStyle = coral;
    ctx.font = "bold 11px monospace";
    ctx.fillText("GOAL", level.length - 24, last.y - 77);
  }
  const playerColor =
    skin === "ray"
      ? "#74f0ff"
      : skin === "marunosuke"
        ? "#d90429"
        : skin === "dragon"
          ? "#ff5b2e"
          : skin === "mint"
        ? "#8ef0c8"
        : skin === "sky"
          ? "#8ecbff"
          : skin === "aurora"
            ? "#c9a7ff"
            : skin === "santa"
              ? "#ff5a5a"
              : "#ff9b45";
  for (const ghost of ghosts) {
    const gp = ghost.point;
    const isWorld = ghost.kind === "world";
    const bodyColor = isWorld ? "#c084fc" : "#63e6cf";
    ctx.save();
    ctx.globalAlpha = isWorld ? 0.42 : 0.34;
    ctx.fillStyle = gp.dash > 0 ? "#ffffff" : bodyColor;
    ctx.fillRect(gp.x, gp.y, 24, 26);
    ctx.fillRect(gp.x + 2, gp.y + 27, 7, 5);
    ctx.fillRect(gp.x + 15, gp.y + 27, 7, 5);
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(gp.x, gp.y, 24, 26);
    ctx.fillStyle = "#101c26";
    ctx.fillRect(gp.x + (gp.facing > 0 ? 15 : 5), gp.y + 10, 4, 4);
    ctx.globalAlpha = 0.85;
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = isWorld ? "#e9d5ff" : "#99f6e4";
    ctx.fillText(ghost.label, gp.x + 12, gp.y - 6);
    ctx.restore();
  }
  s.trail.forEach((p, i) => {
    ctx.globalAlpha = (1 - i / 12) * 0.13;
    ctx.fillStyle = s.dash > 0 ? teal : playerColor;
    ctx.fillRect(p.x, p.y, 24, 32);
  });
  ctx.globalAlpha = 1;
  if (skin === "marunosuke") { const t = s.time * 4.5; ctx.strokeStyle = "rgba(255, 45, 85, 0.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x + 12, s.y + 16, 22 + Math.sin(t) * 2.5, 0, Math.PI * 2); ctx.stroke(); for (let i = 0; i < 4; i++) { const a = t + (i * Math.PI) / 2; ctx.fillStyle = i % 2 === 0 ? "#ff2d55" : "#fff1f2"; ctx.fillRect(Math.floor(s.x + 12 + Math.cos(a) * 24) - 2, Math.floor(s.y + 16 + Math.sin(a) * 24) - 2, 4, 4); } }
  if (skin === "aurora") {
    const halo = ctx.createLinearGradient(s.x - 16, s.y, s.x + 40, s.y + 32);
    halo.addColorStop(0, coral); halo.addColorStop(0.5, teal); halo.addColorStop(1, "#b391ff");
    ctx.strokeStyle = halo; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(s.x + 12, s.y + 16, 26, 0, Math.PI * 2); ctx.stroke();
  }
  if (s.flight > 0) {
    ctx.fillStyle = "#b391ff";
    ctx.beginPath(); ctx.moveTo(s.x, s.y + 16); ctx.lineTo(s.x - 23, s.y - 4); ctx.lineTo(s.x - 14, s.y + 28); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s.x + 24, s.y + 16); ctx.lineTo(s.x + 47, s.y - 4); ctx.lineTo(s.x + 38, s.y + 28); ctx.fill();
  }
  const activePlayerColor = s.wallKick > 0 ? "#ffd16b" : s.dash > 0 ? teal : playerColor;
  ctx.shadowColor = activePlayerColor;
  ctx.shadowBlur = s.wallKick > 0 ? 24 : 16;
  if (skin === "aurora" && s.wallKick <= 0 && s.dash <= 0) {
    const auroraBody = ctx.createLinearGradient(s.x, s.y, s.x + 24, s.y + 26);
    auroraBody.addColorStop(0, "#ff7865");
    auroraBody.addColorStop(0.5, "#63e6cf");
    auroraBody.addColorStop(1, "#b391ff");
    ctx.fillStyle = auroraBody;
  } else {
    ctx.fillStyle = activePlayerColor;
  }
  ctx.fillRect(s.x, s.y, 24, 26);
  if (s.wallKick > 0) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = "#ffd16b";
    ctx.fillRect(s.x - s.wallDir * 16, s.y + 2, 8, 28);
    ctx.fillRect(s.x - s.wallDir * 26, s.y + 8, 5, 16);
    ctx.globalAlpha = 1;
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffb49a";
  ctx.fillRect(s.x + 3, s.y + 3, 18, 6);
  ctx.fillStyle = skin === "ray" ? "#083b52" : skin === "dragon" ? "#ffe066" : skin === "marunosuke" ? "#fff1f2" : ink;
  ctx.fillRect(s.x + (s.facing > 0 ? 15 : 5), s.y + 10, 4, 4);
  ctx.fillStyle = "#f9d1b5";
  ctx.fillRect(s.x + 2, s.y + 27, 7, 5);
  ctx.fillRect(s.x + 15, s.y + 27, 7, 5);
  if (skin === "dragon") { ctx.fillStyle = "#ffe066"; ctx.fillRect(s.x + 2, s.y - 7, 5, 7); ctx.fillRect(s.x + 17, s.y - 7, 5, 7); ctx.fillStyle = "#ff5b2e"; ctx.fillRect(s.x + 3, s.y - 11, 3, 4); ctx.fillRect(s.x + 18, s.y - 11, 3, 4); const t = s.time * 3.8; for (let i = 0; i < 6; i++) { const angle = t + (i * Math.PI) / 3; const radius = 26 + Math.sin(t * 1.4 + i) * 4; ctx.fillStyle = i % 2 === 0 ? "#ff5b2e" : "#ffd16b"; ctx.fillRect(Math.floor(s.x + 12 + Math.cos(angle) * radius), Math.floor(s.y + 14 + Math.sin(angle) * radius), 4, 4); } }
  for (const h of s.hollows) {
    const bob = Math.sin(s.time * 4 + h.homeX * 0.02) * 5;
    const gx = h.x, gy = h.y + bob;
    ctx.save();
    ctx.globalAlpha = h.stealth ? 0.28 : 0.96;
    ctx.shadowColor = h.chasing ? "#a855f7" : "#67e8f9";
    ctx.shadowBlur = h.chasing ? 18 : 10;
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.arc(gx, gy - 4, 15, Math.PI, 0, false);
    ctx.lineTo(gx + 15, gy + 12);
    ctx.quadraticCurveTo(gx + 10, gy + 6 + Math.sin(s.time * 9) * 3, gx + 5, gy + 14);
    ctx.quadraticCurveTo(gx, gy + 7 - Math.sin(s.time * 9) * 3, gx - 5, gy + 14);
    ctx.quadraticCurveTo(gx - 10, gy + 6 + Math.sin(s.time * 9) * 3, gx - 15, gy + 12);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = h.chasing ? "#ef4444" : "#1e1b4b";
    const eyeOff = h.facing > 0 ? 4 : -4;
    ctx.fillRect(gx + eyeOff - 5, gy - 7, 4, 6);
    ctx.fillRect(gx + eyeOff + 2, gy - 7, 4, 6);
    ctx.restore();
  }
  for (const d of s.fireDragons) { const fade = Math.max(0, 1 - d.age / 1.1); ctx.save(); ctx.globalAlpha = fade; ctx.shadowColor = "#ff5b2e"; ctx.shadowBlur = 18; for (let seg = 6; seg >= 1; seg--) { const bx = d.x - d.dir * seg * 15; const by = d.y + Math.sin(d.age * 16 - seg * 0.85) * 9; const size = Math.max(8, 22 - seg * 2); ctx.fillStyle = seg % 2 === 0 ? "#ff5b2e" : "#ff9b45"; ctx.fillRect(bx - size / 2, by - size / 2, size, size); ctx.fillStyle = "#ffe066"; ctx.fillRect(bx - size / 4, by - size / 4, size / 2, size / 2); } const hy = d.y + Math.sin(d.age * 16) * 6; ctx.fillStyle = "#ff3b1f"; ctx.fillRect(d.x - 14, hy - 13, 28, 24); ctx.fillStyle = "#ff9b45"; ctx.fillRect(d.x + (d.dir > 0 ? 10 : -20), hy - 8, 12, 16); ctx.fillStyle = "#ffe066"; ctx.fillRect(d.x - 6, hy - 20, 5, 8); ctx.fillRect(d.x + 2, hy - 20, 5, 8); ctx.fillRect(d.x + (d.dir > 0 ? 4 : -10), hy - 6, 5, 5); ctx.restore(); }
  if (skin === "santa") {
    // Pixel-art Santa hat: snowy brim, stepped red cap, and a square pom-pom.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(s.x - 2, s.y - 3, 28, 5);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(s.x + 2, s.y - 8, 19, 5);
    ctx.fillRect(s.x + 6, s.y - 13, 13, 5);
    ctx.fillRect(s.x + 11, s.y - 18, 7, 5);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(s.x + 16, s.y - 22, 5, 5);
    // White and gold pixel sparkles orbit the runner.
    const t = s.time * 2.4;
    for (let i = 0; i < 8; i++) {
      const angle = t + i * Math.PI / 4;
      const radius = 31 + Math.sin(t * 1.7 + i) * 5;
      const px = Math.floor(s.x + 12 + Math.cos(angle) * radius);
      const py = Math.floor(s.y + 14 + Math.sin(angle) * radius);
      ctx.fillStyle = i % 2 ? "#facc15" : "#ffffff";
      ctx.fillRect(px, py, i % 3 === 0 ? 4 : 3, i % 3 === 0 ? 4 : 3);
    }
  }
  if (!s.grounded) {
    ctx.strokeStyle = teal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x + 12, s.y + 16, 23, 0, Math.PI * 2);
    ctx.globalAlpha = 0.25;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.restore();
}
