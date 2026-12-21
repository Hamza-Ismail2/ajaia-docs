"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { flushPendingSaves } from "@/lib/pendingSaves";
import { finishUnloadSave } from "@/lib/saveContent";
import type { DocumentView } from "@/server/documents";
import type { SessionUser } from "@/server/session";
import { CommandPalette } from "./CommandPalette";
import { DocumentEditor } from "./DocumentEditor";
import { EditorTopBar } from "./EditorTopBar";
import { Button } from "./ui/Button";

/**
 * Always loads the latest version from the API. Content rendered into the page
 * could come from the browser's back/forward cache, and editing that stale copy
 * would overwrite newer work.
 */
export function DocumentLoader({
  id,
  user,
  people,
}: {
  id: string;
  user: SessionUser;
  /** Who the owner can share with. */
  people: SessionUser[];
}) {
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

  const retry = () => {
    setError(null);
    setAttempt((count) => count + 1);
  };

  return (
    <>
      {/* Here rather than in the top bar, so it survives the end of loading. */}
      <CommandPalette user={user} canShare={!!doc?.shares} />
      {doc ? (
        <DocumentEditor doc={doc} user={user} people={people} />
      ) : (
        <Loading user={user} error={error} onRetry={retry} />
      )}
    </>
  );
}

function Loading({
  user,
  error,
  onRetry,
}: {
  user: SessionUser;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <>
      <EditorTopBar user={user} />
      <main className="mx-auto w-full max-w-[728px] px-6 pt-[92px]">
        {error ? (
          <>
            <p role="alert" className="mb-4">
              {error}
            </p>
            <Button onClick={onRetry}>Try again</Button>
          </>
        ) : (
          <div role="status">
            <span className="sr-only">Loading document</span>
            <div className="h-9 w-2/3 rounded-md bg-hover" />
            <div className="mt-8 h-4 rounded-sm bg-hover" />
            <div className="mt-3 h-4 w-11/12 rounded-sm bg-hover" />
            <div className="mt-3 h-4 w-3/4 rounded-sm bg-hover" />
          </div>
        )}
      </main>
    </>
  );
}
