"use client";

import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import type { SaveStatus } from "@/lib/autosave";

const SETTLE_MS = 2000;

const formatTime = (date: Date) =>
  date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** One pill that resizes smoothly between save states. */
export function SavePill({
  status,
  mustSignIn,
  onRetry,
}: {
  status: SaveStatus;
  /** The last save was refused because the session is over. */
  mustSignIn: boolean;
  onRetry: () => void;
}) {
  // Opening a document isn't a save, so it doesn't get a time.
  const [initial] = useState(status);
  // The status whose "Saved" has already settled into a time.
  const [settled, setSettled] = useState<{ status: SaveStatus; at: string }>();

  useEffect(() => {
    if (status.kind !== "saved" || status === initial) return;
    const at = formatTime(new Date());
    const timer = setTimeout(() => setSettled({ status, at }), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [status, initial]);

  const isError = status.kind !== "saved" && status.kind !== "saving";
  const settledAt = settled?.status === status ? settled.at : null;

  const content: Record<SaveStatus["kind"], ReactNode> = {
    saving: (
      <>
        <span
          aria-hidden
          className="size-1.5 animate-[pulse-dot_1.2s_ease-in-out_infinite] rounded-full bg-faint"
        />
        Saving…
      </>
    ),
    saved: settledAt ? (
      `Saved ${settledAt}`
    ) : (
      <>
        <Check size={14} strokeWidth={2} className="text-success" />
        Saved
      </>
    ),
    retrying: "Couldn't save — retrying",
    rejected: "Not saved",
    failed: status.kind === "failed" && (
      <>
        <span className="max-w-96 truncate" title={status.message}>
          Couldn&apos;t save.{" "}
          {mustSignIn ? "You're signed out." : status.message}
        </span>
        {mustSignIn && (
          // A new tab, because the unsaved text only exists in this one.
          <a
            href="/"
            target="_blank"
            className="rounded-sm font-medium underline underline-offset-2"
          >
            Sign in
          </a>
        )}
        <button
          type="button"
          onClick={onRetry}
          className="rounded-sm font-medium underline underline-offset-2"
        >
          Try again
        </button>
      </>
    ),
  };

  return (
    <motion.div
      layout
      data-save-status={status.kind}
      role={isError ? "alert" : undefined}
      style={{ borderRadius: 999 }}
      className={`relative flex h-7 items-center overflow-hidden px-3 text-meta whitespace-nowrap tabular-nums transition-colors ${
        isError ? "bg-danger-soft text-danger-text" : "bg-subtle text-muted"
      }`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={settledAt ? "settled" : status.kind}
          layout="position"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="flex items-center gap-1.5"
        >
          {content[status.kind]}
        </motion.span>
      </AnimatePresence>
    </motion.div>
  );
}
