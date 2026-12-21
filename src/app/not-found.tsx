import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-[360px] max-w-full px-4 pt-[18vh]">
      <h1 className="text-xl font-semibold tracking-[-0.02em]">
        Document not found
      </h1>
      <p className="mt-1 text-muted">
        This document doesn&apos;t exist or you don&apos;t have access.
      </p>
      <Link
        href="/"
        className="mt-5 inline-block rounded-sm font-medium underline decoration-line-strong underline-offset-4 hover:decoration-ink"
      >
        Go to your documents
      </Link>
    </main>
  );
}
