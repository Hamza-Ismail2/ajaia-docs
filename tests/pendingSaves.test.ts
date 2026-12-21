import { expect, it } from "vitest";
import {
  flushPendingSaves,
  hasFailedSave,
  registerSource,
} from "@/lib/pendingSaves";

it("keeps an editor's unsaved text after it closes, until a save succeeds", async () => {
  let online = false;
  let failed = false;
  const source = {
    flush: async () => {
      failed = !online;
      return online;
    },
    hasFailed: () => failed,
    handOff: () => false,
    discard: () => {},
  };

  const close = registerSource(source);
  close();
  expect(await flushPendingSaves()).toBe(false);
  expect(hasFailedSave()).toBe(true);

  online = true;
  expect(await flushPendingSaves()).toBe(true);
  expect(hasFailedSave()).toBe(false);
});
