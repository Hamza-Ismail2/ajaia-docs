"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { MAX_TITLE_LENGTH } from "@/lib/validation";
import type { DocumentView } from "@/server/documents";

export function DocumentTitle({ doc }: { doc: DocumentView }) {
  const router = useRouter();
  const [saved, setSaved] = useState(doc.title);
  const [draft, setDraft] = useState(doc.title);
  const [error, setError] = useState<string | null>(null);

  if (!doc.isOwner) {
    return (
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold">{doc.title}</h1>
        <p className="text-sm text-gray-600">Shared by {doc.ownerName}</p>
      </div>
    );
  }

  const rename = async () => {
    const title = draft.trim();
    if (title === saved) return setDraft(saved);
    if (!title) {
      setDraft(saved);
      return setError("A title can't be empty, so the old one was kept.");
    }
    setError(null);
    try {
      const result = await api<{ title: string }>(`/api/documents/${doc.id}`, {
        method: "PATCH",
        body: { title },
      });
      setSaved(result.title);
      // Keep anything typed since the request was sent.
      setDraft((current) => (current === draft ? result.title : current));
      // Drops cached pages, so going back doesn't show the old title.
      router.refresh();
    } catch (cause) {
      setError(`Couldn't rename. ${(cause as Error).message}`);
    }
  };

  return (
    <div className="min-w-0 flex-1">
      <input
        aria-label="Document title"
        value={draft}
        maxLength={MAX_TITLE_LENGTH}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={rename}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        className="-ml-2 w-full truncate rounded border border-transparent bg-transparent px-2 py-0.5 text-2xl font-semibold hover:border-gray-300 focus:border-blue-700 focus:bg-white focus:outline-none"
      />
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
