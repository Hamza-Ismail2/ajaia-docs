"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { SessionUser } from "@/server/session";

export function SignInPicker({ users }: { users: SessionUser[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const signInAs = (userId: string) =>
    startTransition(async () => {
      setError(null);
      try {
        const response = await fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        });
        if (!response.ok) {
          setError((await response.json()).error);
          return;
        }
        router.refresh();
      } catch {
        setError("Couldn't sign in. Check your connection and try again.");
      }
    });

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-24">
      <h1 className="text-2xl font-semibold">Ajaia Docs</h1>
      <p className="mt-2 text-sm text-gray-600">
        Sign in as a demo user. No password is needed.
      </p>
      <ul className="mt-6 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
        {users.map((user) => (
          <li key={user.id}>
            <button
              type="button"
              disabled={isPending}
              onClick={() => signInAs(user.id)}
              className="w-full px-4 py-3 text-left hover:bg-gray-50 disabled:opacity-50"
            >
              <span className="block font-medium">{user.name}</span>
              <span className="block text-sm text-gray-600">{user.email}</span>
            </button>
          </li>
        ))}
      </ul>
      {users.length === 0 && (
        <p className="mt-4 text-sm text-gray-600">
          No users found. Run the database seed first.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}
    </main>
  );
}
