type Options = {
  /** The title the server has now. */
  title: string;
  save: (title: string) => Promise<unknown>;
  onTitle: (title: string) => void;
  onError: (error: Error) => void;
};

/**
 * Shows a new title at once and saves it. Renames go out one at a time, and a
 * failed one rolls back to the last title the server confirmed.
 */
export function createRenamer({ title, save, onTitle, onError }: Options) {
  let confirmed = title;
  let wanted: string | null = null;
  let running: Promise<string> | null = null;

  async function drain(): Promise<string> {
    while (wanted !== null) {
      const sending: string = wanted;
      try {
        await save(sending);
        confirmed = sending;
        if (wanted === sending) wanted = null;
      } catch (error) {
        if (wanted !== sending) continue; // A newer title replaces this one.
        wanted = null;
        onTitle(confirmed);
        onError(error as Error);
      }
    }
    running = null;
    return confirmed;
  }

  return {
    /** Resolves to the title that ends up saved. */
    rename(next: string): Promise<string> {
      if (next !== (wanted ?? confirmed)) {
        wanted = next;
        onTitle(next);
        running ??= drain();
      }
      return running ?? Promise.resolve(confirmed);
    },
    /** True if this title would be lost by leaving now. */
    isUnsaved(draft: string): boolean {
      const title = draft.trim();
      return title !== "" && title !== confirmed;
    },
    /** Takes over a title that arrived from the server. */
    sync(fromServer: string) {
      if (wanted !== null) return;
      confirmed = fromServer;
      onTitle(fromServer);
    },
  };
}
