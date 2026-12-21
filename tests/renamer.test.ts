import { describe, expect, it, vi } from "vitest";
import { createRenamer } from "@/lib/renamer";

/** Each save waits until the test settles it. */
function setup() {
  const saves: { title: string; ok: () => void; fail: () => void }[] = [];
  let shown = "A";
  const onError = vi.fn();
  const renamer = createRenamer({
    title: "A",
    save: (title) =>
      new Promise<void>((resolve, reject) =>
        saves.push({ title, ok: resolve, fail: () => reject(new Error("offline")) }),
      ),
    onTitle: (title) => {
      shown = title;
    },
    onError,
  });
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  return { ...renamer, saves, onError, settle, shown: () => shown };
}

describe("createRenamer", () => {
  it("shows the new title before the server confirms it", async () => {
    const t = setup();
    const done = t.rename("B");
    expect(t.shown()).toBe("B");
    t.saves[0].ok();
    expect(await done).toBe("B");
  });

  it("rolls back and reports a failed rename", async () => {
    const t = setup();
    const done = t.rename("B");
    t.saves[0].fail();
    expect(await done).toBe("A");
    expect(t.shown()).toBe("A");
    expect(t.onError).toHaveBeenCalledOnce();
  });

  it("sends one rename at a time and skips titles that were replaced", async () => {
    const t = setup();
    void t.rename("B");
    void t.rename("C");
    const done = t.rename("D");
    expect(t.saves.map((save) => save.title)).toEqual(["B"]);
    t.saves[0].ok();
    await t.settle();
    expect(t.saves.map((save) => save.title)).toEqual(["B", "D"]);
    t.saves[1].ok();
    expect(await done).toBe("D");
  });

  it("keeps the newer title when an older rename fails", async () => {
    const t = setup();
    void t.rename("B");
    const done = t.rename("C");
    t.saves[0].fail();
    await t.settle();
    expect(t.shown()).toBe("C");
    t.saves[1].ok();
    expect(await done).toBe("C");
    expect(t.onError).not.toHaveBeenCalled();
  });

  it("rolls back to the last confirmed title, not to one that never saved", async () => {
    const t = setup();
    void t.rename("B");
    const done = t.rename("C");
    t.saves[0].fail();
    await t.settle();
    t.saves[1].fail();
    expect(await done).toBe("A");
    expect(t.shown()).toBe("A");
  });

  it("sends nothing when the title hasn't changed", async () => {
    const t = setup();
    expect(await t.rename("A")).toBe("A");
    expect(t.saves).toHaveLength(0);
  });

  it("can rename again right after a rename finishes", async () => {
    const t = setup();
    const first = t.rename("B");
    t.saves[0].ok();
    await first;
    const second = t.rename("C");
    expect(t.saves).toHaveLength(2);
    t.saves[1].ok();
    expect(await second).toBe("C");
  });

  it("takes a newer title from the server, but not during a rename", async () => {
    const t = setup();
    t.sync("Renamed elsewhere");
    expect(t.shown()).toBe("Renamed elsewhere");
    const done = t.rename("B");
    t.sync("Old response");
    expect(t.shown()).toBe("B");
    t.saves[0].ok();
    expect(await done).toBe("B");
  });

  it.each([
    ["the saved title", "A", false],
    ["the saved title with spaces around it", " A ", false],
    ["an empty title, which is never saved", "  ", false],
    ["a title that is still being typed", "Q3 plan", true],
  ])("tells whether %s would be lost", (_, draft, expected) => {
    expect(setup().isUnsaved(draft)).toBe(expected);
  });

  it("counts a title as unsaved until the server confirms it", async () => {
    const t = setup();
    const done = t.rename("B");
    expect(t.isUnsaved("B")).toBe(true);
    t.saves[0].ok();
    await done;
    expect(t.isUnsaved("B")).toBe(false);
  });
});
