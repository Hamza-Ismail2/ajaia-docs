"use client";

import { Check, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Tooltip } from "./ui/Tooltip";

const COPIED_MS = 1500;

/** Copies the page's address. The icon turns into a check for a moment. */
export function CopyLinkButton() {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      toast.error("Couldn't copy the link. Copy it from the address bar.");
      return;
    }
    setIsCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsCopied(false), COPIED_MS);
  };

  return (
    <Tooltip label={isCopied ? "Copied" : "Copy link"} isPinned={isCopied}>
      <button
        type="button"
        aria-label="Copy link"
        onClick={() => void copy()}
        data-copied={isCopied}
        className="copy-link press grid size-8 place-items-center rounded-md text-muted hover:bg-hover hover:text-ink"
      >
        <Link2 size={16} strokeWidth={1.75} />
        <Check size={16} strokeWidth={2} className="text-success" />
      </button>
      <span role="status" className="sr-only">
        {isCopied && "Link copied"}
      </span>
    </Tooltip>
  );
}
