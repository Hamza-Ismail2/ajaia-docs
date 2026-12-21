import { api } from "./api";
import type { DocContent } from "./validation";

// Browsers refuse keepalive requests with bodies over 64 KB.
const MAX_KEEPALIVE_BYTES = 60_000;
const HANDOFF_MAX_AGE_MS = 10_000;
const handoffKey = (id: string) => `unsaved:${id}`;

/** Sends content only: the title has its own owner-only request. */
const send = (id: string, content: DocContent, keepalive: boolean) =>
  api(`/api/documents/${id}`, { method: "PATCH", body: { content }, keepalive });

export function saveContent(id: string, content: DocContent) {
  // The page didn't close after all. Its stored copy is now the older one.
  try {
    sessionStorage.removeItem(handoffKey(id));
  } catch {
    // Storage is unavailable, so nothing was stored.
  }
  return send(id, content, false);
}

/** Saves while the page closes. Returns false if the content is too large. */
export function saveOnUnload(id: string, content: DocContent): boolean {
  const json = JSON.stringify(content);
  if (new TextEncoder().encode(json).length > MAX_KEEPALIVE_BYTES) return false;

  send(id, content, true).catch(() => {});
  try {
    sessionStorage.setItem(
      handoffKey(id),
      JSON.stringify({ at: Date.now(), content }),
    );
  } catch {
    // Storage is unavailable; the request above still saves the content.
  }
  return true;
}

/**
 * After a refresh, the page can load before the unload save has landed and show
 * older text. Repeating that save first guarantees we load the newest version.
 * Old entries are ignored so they can't overwrite later work.
 */
export function finishUnloadSave(id: string): Promise<void> {
  // Shared, because React runs effects twice in development.
  const running = finishing.get(id) ?? repeatUnloadSave(id);
  finishing.set(id, running);
  return running.finally(() => finishing.delete(id));
}

const finishing = new Map<string, Promise<void>>();

async function repeatUnloadSave(id: string): Promise<void> {
  try {
    const stored = sessionStorage.getItem(handoffKey(id));
    if (!stored) return;
    sessionStorage.removeItem(handoffKey(id));
    const { at, content } = JSON.parse(stored);
    if (Date.now() - at < HANDOFF_MAX_AGE_MS) await saveContent(id, content);
  } catch {
    // The unload request was the main attempt; load whatever the server has.
  }
}
