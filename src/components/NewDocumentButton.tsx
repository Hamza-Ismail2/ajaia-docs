"use client";

import { useRouter } from "nextjs-toploader/app";
import { useState } from "react";
import { toast } from "sonner";
import { createDocument } from "@/lib/newDocument";
import { Button } from "./ui/Button";

export function NewDocumentButton({ asText = false }: { asText?: boolean }) {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  const create = async () => {
    setIsCreating(true);
    try {
      router.push(`/documents/${await createDocument()}`);
    } catch (error) {
      toast.error(`Couldn't create a document. ${(error as Error).message}`);
      setIsCreating(false);
    }
  };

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
    <Button variant="primary" disabled={isCreating} onClick={create}>
      New document
    </Button>
  );
}
