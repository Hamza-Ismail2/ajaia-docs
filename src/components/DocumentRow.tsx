"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { api } from "@/lib/api";

type Props = {
  id: string;
  title: string;
  updated: string;
  /** Set for documents shared with the current user. */
  sharedBy?: string;
};

function OpeningHint() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="ml-2 text-sm font-normal text-gray-600">Opening…</span>
  ) : null;
}

export function DocumentRow({ id, title, updated, sharedBy }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const remove = () => {
    if (!window.confirm(`Delete "${title}"? This can't be undone.`)) return;
    startTransition(async () => {
      setError(null);
      try {
        await api(`/api/documents/${id}`, { method: "DELETE" });
        router.refresh();
      } catch (cause) {
        setError((cause as Error).message);
      }
    });
  };

  return (
    <li className="flex items-center gap-4 px-4 py-3">
      <div className="min-w-0 flex-1">
        <Link
          href={`/documents/${id}`}
          className="block truncate font-medium hover:text-blue-700"
        >
          {title}
          <OpeningHint />
        </Link>
        <p className="text-sm text-gray-600">Updated {updated}</p>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
      <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-700">
        {sharedBy ? `Shared by ${sharedBy}` : "Owner"}
      </span>
      {!sharedBy && (
        <button
          type="button"
          disabled={isPending}
          onClick={remove}
          aria-label={`Delete ${title}`}
          className="shrink-0 rounded px-2 py-1 text-sm text-gray-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          {isPending ? "Deleting…" : "Delete"}
        </button>
      )}
    </li>
  );
}
