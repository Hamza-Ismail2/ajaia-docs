"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { api } from "@/lib/api";
import { flushPendingSaves, hasFailedSave } from "@/lib/pendingSaves";

const confirmLosingChanges = () =>
  window.confirm("Your latest changes couldn't be saved. Leave anyway?");

export function Header({ userName }: { userName: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const switchUser = () =>
    startTransition(async () => {
      setError(null);
      // Save first: once the session ends, the save would be refused.
      if (!(await flushPendingSaves()) && !confirmLosingChanges()) return;
      try {
        await api("/api/session", { method: "DELETE" });
        router.push("/");
        router.refresh();
      } catch {
        setError("Couldn't switch user. Try again.");
      }
    });

  return (
    <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
      <Link
        href="/"
        onNavigate={(event) => {
          if (hasFailedSave() && !confirmLosingChanges()) event.preventDefault();
        }}
        className="font-semibold hover:text-blue-700"
      >
        Ajaia Docs
      </Link>
      <div className="flex items-center gap-4 text-sm">
        {error && (
          <span role="alert" className="text-red-700">
            {error}
          </span>
        )}
        <span className="text-gray-600">{userName}</span>
        <button
          type="button"
          disabled={isPending}
          onClick={switchUser}
          className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-50 disabled:opacity-50"
        >
          Switch user
        </button>
      </div>
    </header>
  );
}
