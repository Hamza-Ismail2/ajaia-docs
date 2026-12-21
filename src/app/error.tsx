"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => console.error(error), [error]);

  return (
    <main className="mx-auto w-[360px] max-w-full px-4 pt-[18vh]">
      <h1 className="text-xl font-semibold tracking-[-0.02em]">
        This page couldn&apos;t load
      </h1>
      <p className="mt-1 mb-5 text-muted">
        The server didn&apos;t respond as expected. This is usually temporary.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
