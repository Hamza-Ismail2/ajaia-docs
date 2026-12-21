"use client";

import { useNewDocument } from "@/lib/newDocument";
import { Button } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";

export function NewDocumentButton({ asText = false }: { asText?: boolean }) {
  const { isCreating, create } = useNewDocument();

  return asText ? (
    <button
      type="button"
      disabled={isCreating}
      onClick={create}
      className="rounded-sm font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink disabled:opacity-50"
    >
      Create one
    </button>
  ) : (
    <Tooltip label="New document" shortcut="C">
      <Button
        variant="primary"
        disabled={isCreating}
        onClick={create}
        aria-keyshortcuts="c"
      >
        New document
      </Button>
    </Tooltip>
  );
}
