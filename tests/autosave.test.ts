import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAutosaver, type SaveStatus } from "@/lib/autosave";

const SAVE_MS = 150;

/** An autosaver whose saves take SAVE_MS and fail while `server.up` is false. */
function setup() {
  const server = { up: true, hasDocument: true, saved: [] as string[], requests: 0 };
  const statuses: SaveStatus[] = [];
  const autosaver = createAutosaver<string>({
    save: async (value) => {
      server.requests++;
      await new Promise((resolve) => setTimeout(resolve, SAVE_MS));
      if (!server.up) throw new Error("offline");
      if (!server.hasDocument) throw new Error("gone");
      server.saved.push(value);
    },
    onStatus: (status) => statuses.push(status),
    isPermanent: (error) => error.message === "gone",
    delayMs: 800,
    retryDelayMs: 2000,
  });
  return { server, autosaver, statuses };
}

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("createAutosaver", () => {
  it("counts as failed while waiting to retry, so closing the tab warns", async () => {
    const { server, autosaver } = setup();
    server.up = false;
    autosaver.change("a");
    await pass(800 + SAVE_MS + 1);
    expect(server.requests).toBe(1);
    expect(autosaver.hasFailed()).toBe(true);
  });

  it("stays failed while a later change is saving, until a save succeeds", async () => {
    const { server, autosaver } = setup();
    server.up = false;
    autosaver.change("a");
    await pass(4000);
    server.up = true;
    autosaver.change("ab");
    await pass(800 + SAVE_MS / 2);
    expect(autosaver.hasFailed()).toBe(true);
    await pass(SAVE_MS);
    expect(autosaver.hasFailed()).toBe(false);
  });

  it("keeps waiting for a pause when typing continues during a save", async () => {
    const { server, autosaver } = setup();
    autosaver.change("start");
    await pass(800);
    for (let i = 0; i < 40; i++) {
      autosaver.change(`typing ${i}`);
      await pass(50);
    }
    expect(server.requests).toBe(1);
    await pass(800 + SAVE_MS);
    expect(server.saved).toEqual(["start", "typing 39"]);
  });

  it("forgets the failure when changes are discarded during an attempt", async () => {
    const { server, autosaver } = setup();
    server.up = false;
    autosaver.change("a");
    await pass(800);
    autosaver.discard();
    await pass(5000);
    expect(autosaver.hasFailed()).toBe(false);
    expect(server.requests).toBe(1);
  });

  it("doesn't report a failure for changes discarded while they were being sent", async () => {
    const { server, autosaver, statuses } = setup();
    server.up = false;
    autosaver.change("a");
    await pass(800);
    autosaver.discard();
    await pass(SAVE_MS + 1);
    expect(autosaver.hasFailed()).toBe(false);
    expect(statuses).not.toContainEqual({ kind: "retrying" });
  });

  it("stops showing a request once it ends, even if newer text is waiting", async () => {
    const { autosaver, statuses } = setup();
    autosaver.change("a");
    await pass(800);
    expect(statuses.at(-1)).toEqual({ kind: "saving", isSending: true });
    autosaver.change("ab");
    await pass(SAVE_MS + 1);
    expect(statuses.at(-1)).toEqual({ kind: "saving", isSending: false });
  });

  it("doesn't retry or hold on to text that can never be saved", async () => {
    const { server, autosaver, statuses } = setup();
    server.hasDocument = false;
    autosaver.change("a");
    await pass(800 + SAVE_MS + 5000);
    expect(server.requests).toBe(1);
    expect(statuses.at(-1)).toEqual({ kind: "rejected" });
    // Nothing left that could block opening another document.
    expect(autosaver.hasFailed()).toBe(false);
    expect(autosaver.unsaved()).toBeNull();
    expect(await autosaver.flush()).toBe(true);
  });

  it("can hand off unsaved text only when no older save could land after it", async () => {
    const { autosaver } = setup();
    autosaver.change("a");
    expect(autosaver.canHandOff()).toBe(true);
    await pass(800);
    expect(autosaver.canHandOff()).toBe(true);
    autosaver.change("ab");
    expect(autosaver.canHandOff()).toBe(false);
  });
});
