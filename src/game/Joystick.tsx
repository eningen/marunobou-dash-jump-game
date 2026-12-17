import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { stickPosition } from "./joystick";

type Props = { disabled: boolean; onMove: (left: boolean, right: boolean) => void };
export default function Joystick({ disabled, onMove }: Props) {
  const pointer = useRef<number | null>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const callback = useRef(onMove);
  callback.current = onMove;
  const reset = () => {
    pointer.current = null;
    setPosition({ x: 0, y: 0 });
    callback.current(false, false);
  };
  useEffect(() => {
    if (disabled) reset();
  }, [disabled]);
  useEffect(() => () => callback.current(false, false), []);
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.pointerId !== pointer.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const next = stickPosition(
      e.clientX - rect.left - rect.width / 2,
      e.clientY - rect.top - rect.height / 2,
    );
    setPosition({ x: next.x, y: next.y });
    callback.current(next.left, next.right);
  };
  return (
    <div className="stick-control">
      <button
        type="button"
        className="joystick"
        aria-label="移動スティック"
        aria-describedby="stick-description"
        disabled={disabled}
        data-direction={position.x < -8 ? "left" : position.x > 8 ? "right" : "neutral"}
        onPointerDown={(e) => {
          if (pointer.current !== null) return;
          e.preventDefault();
          pointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={(e) => {
          if (pointer.current === e.pointerId) reset();
        }}
        onPointerCancel={(e) => {
          if (pointer.current === e.pointerId) reset();
        }}
        onLostPointerCapture={(e) => {
          if (pointer.current === e.pointerId) reset();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const left = e.key === "ArrowLeft";
            setPosition({ x: left ? -32 : 32, y: 0 });
            callback.current(left, !left);
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") reset();
        }}
        onBlur={reset}
      >
        <ChevronLeft className="stick-left" size={13} />
        <ChevronRight className="stick-right" size={13} />
        <span
          className="stick-knob"
          style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
        />
      </button>
      <span id="stick-description">指で左右に動かす</span>
    </div>
  );
}
