"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Shortcut } from "./Shortcut";

const DELAY_MS = 400;
const SKIP_DELAY_MS = 500;

// Shared by all tooltips: moving between neighbours skips the delay.
let lastHiddenAt = 0;

/** Repeats the control's accessible name, so it is hidden from screen readers. */
export function Tooltip({
  label,
  shortcut,
  isPinned = false,
  children,
}: {
  label: ReactNode;
  shortcut?: string;
  /** Shows it regardless of the pointer. */
  isPinned?: boolean;
  children: ReactNode;
}) {
  const [state, setState] = useState<"hidden" | "delayed" | "instant">("hidden");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = () => {
    clearTimeout(timer.current);
    if (Date.now() - lastHiddenAt < SKIP_DELAY_MS) setState("instant");
    else timer.current = setTimeout(() => setState("delayed"), DELAY_MS);
  };
  const hide = () => {
    clearTimeout(timer.current);
    if (state !== "hidden") lastHiddenAt = Date.now();
    setState("hidden");
  };

  return (
    <span
      className="relative inline-flex"
      onPointerEnter={(event) => event.pointerType === "mouse" && show()}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={(event) => event.target.matches(":focus-visible") && show()}
      onBlur={hide}
      onKeyDown={(event) => event.key === "Escape" && hide()}
    >
      {children}
      {(isPinned || state !== "hidden") && (
        <span
          aria-hidden
          data-tooltip={isPinned ? "instant" : state}
          className={`pointer-events-none absolute top-full left-1/2 z-50 mt-2 flex -translate-x-1/2 items-center gap-2 rounded-md bg-ink px-2 py-1 text-meta whitespace-nowrap text-white ${
            state === "delayed" ? "animate-[fade-in_120ms_var(--ease-out)]" : ""
          }`}
        >
          {label}
          {shortcut && (
            <span className="opacity-70">
              <Shortcut keys={shortcut} />
            </span>
          )}
        </span>
      )}
    </span>
  );
}
