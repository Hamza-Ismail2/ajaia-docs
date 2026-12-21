"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { flushPendingSaves } from "@/lib/pendingSaves";
import { finishUnloadSave } from "@/lib/saveContent";
import type { DocumentView } from "@/server/documents";
import { DocumentEditor } from "./DocumentEditor";

/**
 * Always loads the latest version from the API. Content rendered into the page
 * could come from the browser's back/forward cache, and editing that stale copy
 * would overwrite newer work.
 */
export function DocumentLoader({ id }: { id: string }) {
  const [doc, setDoc] = useState<DocumentView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    flushPendingSaves()
      .then((succeeded) => {
        if (!succeeded) {
          throw new Error("Your latest changes haven't been saved yet.");
        }
        return finishUnloadSave(id);
      })
      .then(() => api<DocumentView>(`/api/documents/${id}`))
      .then(
        (loaded) => isCurrent && setDoc(loaded),
        (cause: Error) => isCurrent && setError(cause.message),
      );
    return () => {
      isCurrent = false;
    };
  }, [id, attempt]);

  if (doc) return <DocumentEditor doc={doc} />;

  return (
    <main className="mx-auto max-w-[800px] px-6 py-16 text-center text-gray-600">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setAttempt((count) => count + 1);
            }}
            className="mt-4 rounded border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50"
          >
            Try again
          </button>
        </>
      ) : (
        <p role="status">Loading document…</p>
      )}
    </main>
  );
}
