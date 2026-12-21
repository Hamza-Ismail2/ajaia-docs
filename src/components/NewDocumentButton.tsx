"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { api } from "@/lib/api";

export function NewDocumentButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const create = () =>
    startTransition(async () => {
      setError(null);
      try {
        const { id } = await api<{ id: string }>("/api/documents", {
          method: "POST",
          body: {},
        });
        router.push(`/documents/${id}`);
      } catch (cause) {
        setError((cause as Error).message);
      }
    });

  return (
    <div className="flex items-center gap-3">
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={isPending}
        onClick={create}
        className="rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
      >
        {isPending ? "Creating…" : "New document"}
      </button>
    </div>
  );
}
