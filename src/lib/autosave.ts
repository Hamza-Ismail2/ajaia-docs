export type SaveStatus =
  | { kind: "saved" | "saving" | "retrying" }
  | { kind: "failed"; message: string };

type Options<T> = {
  save: (value: T) => Promise<unknown>;
  onStatus: (status: SaveStatus) => void;
  delayMs?: number;
  retryDelayMs?: number;
};

export type Autosaver<T> = ReturnType<typeof createAutosaver<T>>;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Debounced saving with one request in flight at a time, so an older save can
 * never land after a newer one. A failed save is retried once with the latest
 * value, then kept as unsaved until the next change or an explicit flush.
 */
export function createAutosaver<T>({
  save,
  onStatus,
  delayMs = 800,
  retryDelayMs = 2000,
}: Options<T>) {
  let pending: { value: T } | null = null;
  let sending: { value: T } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<boolean> | null = null;
  let retrying = false;
  let failed = false;

  const takeLatest = () => {
    clearTimeout(timer);
    sending = pending ?? sending;
    pending = null;
    return sending;
  };

  async function drain(): Promise<boolean> {
    while (pending) {
      let next = takeLatest()!;
      failed = false;
      onStatus({ kind: "saving" });
      try {
        await save(next.value);
      } catch {
        retrying = true;
        onStatus({ kind: "retrying" });
        await wait(retryDelayMs);
        retrying = false;
        next = takeLatest()!;
        try {
          await save(next.value);
        } catch (error) {
          pending ??= next;
          sending = null;
          failed = true;
          onStatus({
            kind: "failed",
            message: error instanceof Error ? error.message : "Couldn't save.",
          });
          return false;
        }
      }
      sending = null;
    }
    onStatus({ kind: "saved" });
    return true;
  }

  /** Saves anything outstanding now. Resolves to false if it couldn't. */
  function flush(): Promise<boolean> {
    clearTimeout(timer);
    if (!running) {
      if (!pending) return Promise.resolve(true);
      running = drain().finally(() => {
        running = null;
      });
    }
    return running;
  }

  return {
    change(value: T) {
      pending = { value };
      if (!retrying) onStatus({ kind: "saving" });
      clearTimeout(timer);
      timer = setTimeout(flush, delayMs);
    },
    flush,
    /** The newest value the server hasn't confirmed, if any. */
    unsaved: () => pending ?? sending,
    hasFailed: () => failed,
    /** Whether the page can close and leave the last save to the browser. */
    canHandOff: (): boolean => {
      throw new Error("not implemented");
    },
  };
}
