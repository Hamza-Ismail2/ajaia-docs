"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";

type Props = {
  label: string;
  trigger: ReactNode;
  triggerClassName: string;
  disabled?: boolean;
  align?: "start" | "end";
  /** Receives a function that closes the menu. */
  children: (close: () => void) => ReactNode;
};

// Closing is faster than opening, and nothing animates for keyboard users,
// who repeat these actions the most.
const popover = {
  closed: (isInstant: boolean) => ({
    opacity: 0,
    scale: 0.96,
    transition: { duration: isInstant ? 0 : 0.12, inherit: true },
  }),
  open: (isInstant: boolean) => ({
    opacity: 1,
    scale: 1,
    transition: { duration: isInstant ? 0 : 0.18, inherit: true },
  }),
};

const ITEMS = '[role^="menuitem"]:not(:disabled)';

export function Menu({
  label,
  trigger,
  triggerClassName,
  disabled,
  align = "end",
  children,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [isInstant, setIsInstant] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const triggerId = useId();

  useEffect(() => {
    if (!isOpen) return;
    root.current?.querySelector<HTMLElement>(ITEMS)?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (root.current?.contains(event.target as Node)) return;
      setIsInstant(false);
      setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    document.getElementById(triggerId)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!isOpen) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
    if (event.key === "Tab") setIsOpen(false);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const items = [...root.current!.querySelectorAll<HTMLElement>(ITEMS)];
      const step = event.key === "ArrowDown" ? 1 : -1;
      const current = items.indexOf(document.activeElement as HTMLElement);
      items[(current + step + items.length) % items.length]?.focus();
    }
  };

  return (
    <div
      ref={root}
      className="relative inline-flex"
      onKeyDownCapture={() => setIsInstant(true)}
      onPointerDownCapture={() => setIsInstant(false)}
      onKeyDown={onKeyDown}
    >
      <button
        id={triggerId}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={() => setIsOpen((open) => !open)}
        // A key still held from a menu item must not reopen the menu.
        onKeyDown={(event) => event.repeat && event.preventDefault()}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <AnimatePresence custom={isInstant}>
        {isOpen && (
          <motion.div
            role="menu"
            aria-label={label}
            custom={isInstant}
            variants={popover}
            initial="closed"
            animate="open"
            exit="closed"
            style={{ transformOrigin: align === "end" ? "top right" : "top left" }}
            className={`absolute top-full z-40 mt-1 w-max min-w-44 overscroll-contain rounded-lg bg-bg p-1 shadow-pop ${
              align === "end" ? "right-0" : "left-0"
            }`}
          >
            {children(close)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const menuItemClass =
  "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left whitespace-nowrap outline-offset-0 hover:bg-hover focus-visible:bg-hover";

export function MenuItem({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={`${menuItemClass} ${className}`}
      {...props}
    />
  );
}
