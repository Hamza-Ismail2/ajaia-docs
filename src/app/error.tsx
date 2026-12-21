"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => console.error(error), [error]);

  return (
    <main className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-gray-600">
        The page couldn&apos;t load. This is usually temporary.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 rounded border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50"
      >
        Try again
      </button>
    </main>
  );
}
