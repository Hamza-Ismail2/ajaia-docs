"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function Header({ userName }: { userName: string }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  const switchUser = () =>
    startTransition(async () => {
      const response = await fetch("/api/session", { method: "DELETE" }).catch(
        () => null,
      );
      setFailed(!response?.ok);
      if (response?.ok) {
        router.push("/");
        router.refresh();
      }
    });

  return (
    <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
      <Link href="/" className="font-semibold">
        Ajaia Docs
      </Link>
      <div className="flex items-center gap-4 text-sm">
        {failed && (
          <span role="alert" className="text-red-700">
            Couldn&apos;t switch user. Try again.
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
