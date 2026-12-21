"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { api } from "@/lib/api";
import type { SessionUser } from "@/server/session";
import { Avatar } from "./ui/Avatar";

export function SignInPicker({ users }: { users: SessionUser[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const signInAs = (userId: string) =>
    startTransition(async () => {
      setError(null);
      try {
        await api("/api/session", { method: "POST", body: { userId } });
        router.refresh();
      } catch (cause) {
        setError((cause as Error).message);
      }
    });

  return (
    <main className="mx-auto w-[360px] max-w-full px-4 pt-[18vh]">
      <h1 className="text-xl font-semibold tracking-[-0.02em]">Ajaia Docs</h1>
      <p className="mt-1 text-muted">
        Choose a demo account. Auth is mocked for this prototype.
      </p>
      {users.length === 0 ? (
        <p className="mt-6">No accounts found. Run the database seed first.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {users.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                disabled={isPending}
                onClick={() => signInAs(user.id)}
                className="group flex w-full items-center gap-3 px-2 py-3 text-left transition-colors hover:bg-hover disabled:opacity-50"
              >
                <Avatar name={user.name} size={32} />
                <span className="flex-1">
                  <span className="block font-medium">{user.name}</span>
                  <span className="block text-meta text-muted">{user.email}</span>
                </span>
                <ArrowRight
                  size={16}
                  strokeWidth={1.75}
                  className="text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-4 text-danger-text">
          {error}
        </p>
      )}
    </main>
  );
}
