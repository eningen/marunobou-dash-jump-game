export const STICK_RADIUS = 32;
export const STICK_DEADZONE = 8;
export function stickPosition(dx: number, dy: number) {
  const distance = Math.hypot(dx, dy);
  const scale = distance > STICK_RADIUS ? STICK_RADIUS / distance : 1;
  const x = dx * scale,
    y = dy * scale;
  return { x, y, left: x < -STICK_DEADZONE, right: x > STICK_DEADZONE };
}
