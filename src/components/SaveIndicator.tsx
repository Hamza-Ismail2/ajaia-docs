import type { SaveStatus } from "@/lib/autosave";

const labels = {
  saved: "Saved",
  saving: "Saving…",
  retrying: "Couldn't save — retrying",
};

export function SaveIndicator({
  status,
  onRetry,
}: {
  status: SaveStatus;
  onRetry: () => void;
}) {
  if (status.kind === "failed") {
    return (
      <p role="alert" className="max-w-xs pt-2 text-right text-sm text-red-700">
        Couldn&apos;t save. {status.message}{" "}
        <button type="button" onClick={onRetry} className="font-medium underline">
          Try again
        </button>
      </p>
    );
  }
  return (
    <p
      role="status"
      className={`shrink-0 pt-2 text-sm ${
        status.kind === "retrying" ? "text-amber-800" : "text-gray-600"
      }`}
    >
      {labels[status.kind]}
    </p>
  );
}
