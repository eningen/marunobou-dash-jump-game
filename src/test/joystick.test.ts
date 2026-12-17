import { describe, expect, it } from "vitest";
import { stickPosition, STICK_RADIUS } from "../game/joystick";
describe("finger movement stick", () => {
  it("moves right or left when dragged in that direction", () => {
    expect(stickPosition(20, 0)).toMatchObject({ right: true, left: false });
    expect(stickPosition(-20, 0)).toMatchObject({ left: true, right: false });
  });
  it("does not move inside the deadzone or on vertical drags", () => {
    expect(stickPosition(7, 0)).toMatchObject({ left: false, right: false });
    expect(stickPosition(0, 32)).toMatchObject({ left: false, right: false });
    expect(stickPosition(0, 0)).toMatchObject({ left: false, right: false });
  });
  it("keeps the knob inside the ring on long diagonal drags", () => {
    const position = stickPosition(300, -200);
    expect(Math.hypot(position.x, position.y)).toBeCloseTo(STICK_RADIUS);
    expect(position.right).toBe(true);
  });
});
