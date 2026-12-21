"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  discardFailedSaves,
  flushPendingSaves,
  hasFailedSaveInClosedEditor,
  onBeforeUnload,
  subscribeToSaves,
} from "@/lib/pendingSaves";

/** Guards unsaved text for the whole app, including after an editor closes. */
export function UnsavedChangesNotice() {
  const [isRetrying, setIsRetrying] = useState(false);
  const isVisible = useSyncExternalStore(
    subscribeToSaves,
    hasFailedSaveInClosedEditor,
    () => false,
  );

  useEffect(() => {
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  if (!isVisible) return null;

  const retry = async () => {
    setIsRetrying(true);
    await flushPendingSaves();
    setIsRetrying(false);
  };

  return (
    <div
      role="alert"
      className="flex items-center justify-center gap-4 border-b border-red-200 bg-red-50 px-6 py-2 text-sm text-red-800"
    >
      <span>Your latest changes to a document couldn&apos;t be saved.</span>
      <button
        type="button"
        disabled={isRetrying}
        onClick={retry}
        className="font-medium underline disabled:opacity-50"
      >
        {isRetrying ? "Trying…" : "Try again"}
      </button>
      <button type="button" onClick={discardFailedSaves} className="underline">
        Discard changes
      </button>
    </div>
  );
}
