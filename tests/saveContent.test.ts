import { beforeEach, expect, it, vi } from "vitest";
import { finishUnloadSave, saveContent, saveOnUnload } from "@/lib/saveContent";

const doc = (text: string) => ({ type: "doc" as const, content: [{ type: "paragraph", text }] });

let sent: unknown[];

beforeEach(() => {
  sent = [];
  const stored = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    sent.push(JSON.parse(init.body as string).content);
    return new Response(null, { status: 204 });
  });
});

it("repeats the save made while the page was closing, once", async () => {
  saveOnUnload("a", doc("last words"));
  await finishUnloadSave("a");
  await finishUnloadSave("a");
  expect(sent).toEqual([doc("last words"), doc("last words")]);
});

it("doesn't bring back older text when the user stayed and saved again", async () => {
  saveOnUnload("a", doc("older"));
  await saveContent("a", doc("newer"));
  await finishUnloadSave("a");
  expect(sent.at(-1)).toEqual(doc("newer"));
});
