// src/game/SurvivalHealth.tsx
// 体力表示（Minecraftと同じハート10個・見た目もドット絵ハート）

import { MAX_HEALTH } from "./survivalMode";

type HeartState = "full" | "half" | "empty";

const HEART_SHAPE = [
  ".BB...BB.",
  "BHHB.BRRB",
  "BHRBBRRRB",
  "BRRRRRRRB",
  "BRRRRRRRB",
  ".BRRRRRB.",
  "..BRRRB..",
  "...BRB...",
  "....B....",
];

const FILLED_COLORS: Record<string, string> = { B: "#1c0505", H: "#ff9a9a", R: "#d62222" };
const EMPTY_COLORS: Record<string, string> = { B: "#170606", H: "#3d1b1b", R: "#3d1b1b" };

function heartPixels(state: HeartState) {
  const rects: { x: number; y: number; fill: string }[] = [];
  HEART_SHAPE.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const cell = row[x]!;
      if (cell === ".") continue;
      const filled = state === "full" || (state === "half" && x < 5);
      const palette = filled ? FILLED_COLORS : EMPTY_COLORS;
      rects.push({ x, y, fill: palette[cell]! });
    }
  });
  return rects;
}

export default function SurvivalHealth({ health, hunger }: { health: number; hunger: number }) {
  const heartCount = Math.ceil(MAX_HEALTH / 2);
  const clamped = Math.ceil(Math.max(0, Math.min(MAX_HEALTH, health)));
  const states: HeartState[] = Array.from({ length: heartCount }, (_, i) => {
    if (clamped >= (i + 1) * 2) return "full";
    if (clamped === i * 2 + 1) return "half";
    return "empty";
  });
  return (
    <div className="survival-health">
      <div className="survival-health-row" role="img" aria-label={`体力 ${Math.ceil(clamped / 2)} / ${heartCount}`}>
        <svg
          className="survival-heartbar"
          viewBox={`0 0 ${heartCount * 10 - 1} 9`}
          shapeRendering="crispEdges"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            {(["full", "half", "empty"] as const).map((state) => (
              <g key={state} id={`survival-heart-${state}`}>
                {heartPixels(state).map((px) => (
                  <rect key={`${px.x}-${px.y}`} x={px.x} y={px.y} width="1" height="1" fill={px.fill} />
                ))}
              </g>
            ))}
          </defs>
          {states.map((state, i) => (
            <use key={i} href={`#survival-heart-${state}`} x={i * 10} y={0} />
          ))}
        </svg>
      </div>
      <div className="survival-hungerbar" role="img" aria-label={`満腹度 ${hunger} / 20`}>
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className="survival-hunger-icon"
            style={{ opacity: hunger >= i * 2 + 2 ? 1 : hunger === i * 2 + 1 ? 0.55 : 0.22 }}
          >
            🍗
          </span>
        ))}
      </div>
    </div>
  );
}
