export type SaveStatus =
  | { kind: "saved" | "retrying" }
  | { kind: "saving"; isSending: boolean }
  | { kind: "failed"; message: string }
  /** The document is gone, so its text can never be saved. */
  | { kind: "rejected" };

type Options<T> = {
  save: (value: T) => Promise<unknown>;
  onStatus: (status: SaveStatus) => void;
  /** Errors that no retry can fix. */
  isPermanent?: (error: Error) => boolean;
  delayMs?: number;
  retryDelayMs?: number;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Debounced saving with one request in flight at a time, so its own saves can't
 * land out of order. A failed save is retried once with the latest value, then
 * kept as unsaved until the next change or an explicit flush.
 */
export function createAutosaver<T>({
  save,
  onStatus,
  isPermanent = () => false,
  delayMs = 800,
  retryDelayMs = 2000,
}: Options<T>) {
  let pending: { value: T } | null = null;
  let sending: { value: T } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<boolean> | null = null;
  /** The pending value should go out now rather than after a pause in typing. */
  let isDue = false;
  let retrying = false;
  let failed = false;

  const takeLatest = () => {
    clearTimeout(timer);
    isDue = false;
    sending = pending ?? sending;
    pending = null;
    return sending;
  };

  /** Lets go of the text, so it can't block anything else on the page. */
  const reject = () => {
    clearTimeout(timer);
    pending = null;
    sending = null;
    failed = false;
    onStatus({ kind: "rejected" });
    return true;
  };

  async function drain(): Promise<boolean> {
    while (pending && isDue) {
      const next = takeLatest()!;
      onStatus({ kind: "saving", isSending: true });
      try {
        await save(next.value);
      } catch (error) {
        if (!pending && !sending) {
          failed = false; // Discarded in the meantime.
          return true;
        }
        if (isPermanent(error as Error)) return reject();
        failed = true;
        retrying = true;
        onStatus({ kind: "retrying" });
        await wait(retryDelayMs);
        retrying = false;
        const latest = takeLatest();
        if (!latest) {
          failed = false; // Discarded in the meantime.
          return true;
        }
        try {
          await save(latest.value);
        } catch (error) {
          pending ??= sending;
          sending = null;
          if (!pending) {
            failed = false;
            return true;
          }
          if (isPermanent(error as Error)) return reject();
          onStatus({
            kind: "failed",
            message: error instanceof Error ? error.message : "Couldn't save.",
          });
          return false;
        }
      }
      sending = null;
      failed = false;
    }
    onStatus(pending ? { kind: "saving", isSending: false } : { kind: "saved" });
    return true;
  }

  /** Saves anything outstanding now. Resolves to false if it couldn't. */
  function flush(): Promise<boolean> {
    clearTimeout(timer);
    isDue = true;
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
      if (!retrying) onStatus({ kind: "saving", isSending: sending !== null });
      clearTimeout(timer);
      timer = setTimeout(flush, delayMs);
    },
    flush,
    /** Gives up on unsaved changes. */
    discard() {
      clearTimeout(timer);
      pending = null;
      sending = null;
      failed = false;
    },
    /** The newest value the server hasn't confirmed, if any. */
    unsaved: () => pending ?? sending,
    /** True from the first failed attempt until a save succeeds. */
    hasFailed: () => failed,
    /**
     * Whether the page can close and leave the last save to the browser. Not
     * after a failure, and not while an older save could still land after it.
     */
    canHandOff: () => !failed && !(pending && sending),
  };
}
