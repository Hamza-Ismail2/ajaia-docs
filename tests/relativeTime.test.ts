import { expect, it } from "vitest";
import { relativeTime } from "@/lib/relativeTime";

const now = Date.UTC(2026, 11, 21, 12);
const SECOND = 1000;
const HOUR = 3600 * SECOND;

it.each([
  [-5 * SECOND, "just now"], // The server's clock can be slightly ahead.
  [59 * SECOND, "just now"],
  [60 * SECOND, "1 min ago"],
  [HOUR - SECOND, "59 min ago"],
  [HOUR, "1h ago"],
  [24 * HOUR - SECOND, "23h ago"],
  [24 * HOUR, "1d ago"],
  [7 * 24 * HOUR - SECOND, "6d ago"],
  [7 * 24 * HOUR, "14 Dec 2026"],
])("an age of %i ms reads %s", (age, expected) => {
  expect(relativeTime(new Date(now - age), now)).toBe(expected);
});
