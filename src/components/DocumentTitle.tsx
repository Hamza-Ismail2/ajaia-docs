"use client";

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { toast } from "sonner";
import { clearJustCreated, isJustCreated } from "@/lib/newDocument";
import { registerSource } from "@/lib/pendingSaves";
import { MAX_TITLE_LENGTH } from "@/lib/validation";

export type DocumentTitleHandle = {
  /** Saves what has been typed. Resolves to false if it couldn't. */
  save: () => Promise<boolean>;
};

/** The owner's editable title. Saving is up to the parent. */
export function DocumentTitle({
  id,
  title,
  onRename,
  isUnsaved,
  onEnter,
  ref,
}: {
  id: string;
  title: string;
  /** Resolves to the title that ends up saved. */
  onRename: (title: string) => Promise<string>;
  isUnsaved: (title: string) => boolean;
  onEnter: () => void;
  ref: Ref<DocumentTitleHandle>;
}) {
  const [draft, setDraft] = useState(title);
  /** The draft, for code that runs after this has left the page. */
  const latestDraft = useRef(title);
  const changeDraft = (next: string) => {
    latestDraft.current = next;
    setDraft(next);
  };
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isJustCreated(id)) return;
    input.current?.focus();
    input.current?.select();
    // Cleared later because React runs effects twice in development.
    const timer = setTimeout(clearJustCreated);
    return () => clearTimeout(timer);
  }, [id]);

  const save = async () => {
    const next = latestDraft.current.trim();
    if (!next) {
      changeDraft(title);
      toast("A title can't be empty, so the old one was kept.");
      return true;
    }
    changeDraft(next);
    const saved = await onRename(next);
    // Roll back, unless the title has been edited again since.
    if (latestDraft.current === next) changeDraft(saved);
    return saved === next;
  };

  useImperativeHandle(ref, () => ({ save }));

  // Refreshing, closing the tab or going back must not lose a title that is
  // still being typed. A failed rename rolls back, so it never stays unsaved.
  const latest = useRef({ save, isUnsaved });
  useEffect(() => {
    latest.current = { save, isUnsaved };
  });
  useEffect(() => {
    const hasDraft = () => latest.current.isUnsaved(latestDraft.current);
    return registerSource({
      flush: async () => !hasDraft() || latest.current.save(),
      hasFailed: () => false,
      handOff: () => !hasDraft(),
      discard: () => {},
    });
  }, []);

  return (
    <input
      ref={input}
      aria-label="Document title"
      placeholder="Untitled"
      value={draft}
      maxLength={MAX_TITLE_LENGTH}
      onChange={(event) => changeDraft(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        // Enter can also confirm a character from an input method.
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault(); // Or Enter would also act on the text that gets focus.
        event.currentTarget.blur(); // Saves the title.
        onEnter();
      }}
      className="w-full truncate bg-transparent text-[32px] leading-10 font-[650] tracking-[-0.025em] caret-accent outline-none placeholder:text-muted"
    />
  );
}
