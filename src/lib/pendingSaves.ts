/**
 * Tracks unsaved text from open editors, and from closed ones until their last
 * save succeeds. A failed save therefore survives leaving the editor, and other
 * parts of the page can wait for saves before switching user or reopening.
 */
export type SaveSource = {
  flush: () => Promise<boolean>;
  hasFailed: () => boolean;
  /** Passes the last save to the closing browser. False if it isn't safe. */
  handOff: () => boolean;
  discard: () => void;
};

const sources = new Map<SaveSource, { isOpen: boolean }>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

async function flushSource(source: SaveSource): Promise<boolean> {
  const succeeded = await source.flush();
  if (succeeded && sources.get(source)?.isOpen === false) {
    sources.delete(source);
  }
  notify();
  return succeeded;
}

/** Returns a cleanup function to call when the editor closes. */
export function registerSource(source: SaveSource) {
  sources.set(source, { isOpen: true });
  return () => {
    sources.set(source, { isOpen: false });
    void flushSource(source);
  };
}

export async function flushPendingSaves(): Promise<boolean> {
  const results = await Promise.all([...sources.keys()].map(flushSource));
  return results.every(Boolean);
}

export function discardFailedSaves() {
  for (const [source, { isOpen }] of sources) {
    if (!source.hasFailed()) continue;
    source.discard();
    if (!isOpen) sources.delete(source);
  }
  notify();
}

export const hasFailedSave = () =>
  [...sources.keys()].some((source) => source.hasFailed());

/** An open editor shows its own error; this is for text left behind. */
export const hasFailedSaveInClosedEditor = () =>
  [...sources].some(([source, { isOpen }]) => !isOpen && source.hasFailed());

export function subscribeToSaves(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function onBeforeUnload(event: BeforeUnloadEvent) {
  for (const source of sources.keys()) {
    if (source.handOff()) continue;
    // Save now, and have the browser ask before closing.
    event.preventDefault();
    void flushSource(source);
  }
}
