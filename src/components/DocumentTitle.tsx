"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { clearJustCreated, isJustCreated } from "@/lib/newDocument";
import { MAX_TITLE_LENGTH } from "@/lib/validation";

/** The owner's editable title. Saving is up to the parent. */
export function DocumentTitle({
  id,
  title,
  onRename,
  onEnter,
}: {
  id: string;
  title: string;
  /** Resolves to false if the rename was refused. */
  onRename: (title: string) => Promise<boolean>;
  onEnter: () => void;
}) {
  const [draft, setDraft] = useState(title);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isJustCreated(id)) return;
    input.current?.select();
    // Cleared later because React runs effects twice in development.
    const timer = setTimeout(clearJustCreated);
    return () => clearTimeout(timer);
  }, [id]);

  const rename = async () => {
    const next = draft.trim();
    if (!next) {
      setDraft(title);
      toast("A title can't be empty, so the old one was kept.");
      return;
    }
    setDraft(next);
    if (next === title || (await onRename(next))) return;
    // Roll back, unless the title has been edited again since.
    setDraft((current) => (current === next ? title : current));
  };

  return (
    <input
      ref={input}
      aria-label="Document title"
      placeholder="Untitled"
      value={draft}
      maxLength={MAX_TITLE_LENGTH}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={rename}
      onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        event.currentTarget.blur(); // Saves the title.
        onEnter();
      }}
      className="w-full truncate bg-transparent text-[32px] leading-10 font-[650] tracking-[-0.025em] caret-accent outline-none placeholder:text-faint"
    />
  );
}
