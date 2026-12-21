"use client";

import { Trash2 } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { menuItemClass } from "./Menu";

const HOLD_MS = 1200;
const TAP_MS = 150;

const isActivationKey = (event: KeyboardEvent) =>
  event.key === "Enter" || event.key === " ";

/** A menu item that needs a deliberate hold, by pointer or keyboard. */
export function HoldToDelete({ onDelete }: { onDelete: () => void }) {
  const [isHolding, setIsHolding] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => {
    clearTimeout(timer.current);
    startedAt.current = Date.now();
    setIsHolding(true);
    timer.current = setTimeout(() => {
      setIsHolding(false);
      onDelete();
    }, HOLD_MS);
  };
  const cancel = () => {
    clearTimeout(timer.current);
    if (!isHolding) return;
    setIsHolding(false);
    if (Date.now() - startedAt.current < TAP_MS) setIsShaking(true);
  };

  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      data-holding={isHolding}
      data-shaking={isShaking}
      style={{ "--hold-ms": `${HOLD_MS}ms` } as CSSProperties}
      onAnimationEnd={() => setIsShaking(false)}
      onPointerDown={(event) => event.button === 0 && start()}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!isActivationKey(event)) return;
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event) => isActivationKey(event) && cancel()}
      onBlur={cancel}
      className={`${menuItemClass} relative touch-none overflow-hidden text-danger-text transition-[scale] select-none motion-safe:data-[holding=true]:scale-[0.98]`}
    >
      <span aria-hidden className="hold-fill absolute inset-0 bg-danger-soft" />
      <Trash2 size={16} strokeWidth={1.75} className="relative" />
      <span className="relative">Hold to delete</span>
    </button>
  );
}
