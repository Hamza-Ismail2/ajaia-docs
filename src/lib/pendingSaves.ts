/**
 * Lets other parts of the page wait for the open editor's autosave, so that
 * switching user or reopening a document can't race an unfinished save.
 */
type Source = { flush: () => Promise<boolean>; hasFailed: () => boolean };

const sources = new Set<Source>();
let leaving: Promise<boolean> = Promise.resolve(true);

/** Returns a cleanup function that flushes the source as its editor closes. */
export function registerSource(source: Source) {
  sources.add(source);
  return () => {
    sources.delete(source);
    leaving = source.flush();
  };
}

export async function flushPendingSaves(): Promise<boolean> {
  const results = await Promise.all([
    leaving,
    ...[...sources].map((source) => source.flush()),
  ]);
  return results.every(Boolean);
}

export const hasFailedSave = () =>
  [...sources].some((source) => source.hasFailed());
