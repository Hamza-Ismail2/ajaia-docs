import { describe, expect, it } from "vitest";
import { canEdit, canManage, canView } from "@/lib/access";

const doc = { ownerId: "owner", shares: [{ userId: "shared" }] };
const unsharedDoc = { ownerId: "owner", shares: [] };

describe("document access", () => {
  it.each([
    { name: "lets the owner view", check: canView, userId: "owner", expected: true },
    { name: "lets the owner edit", check: canEdit, userId: "owner", expected: true },
    { name: "lets the owner manage", check: canManage, userId: "owner", expected: true },
    { name: "lets a shared user view", check: canView, userId: "shared", expected: true },
    { name: "lets a shared user edit", check: canEdit, userId: "shared", expected: true },
    { name: "stops a shared user from managing", check: canManage, userId: "shared", expected: false },
    { name: "stops an outsider from viewing", check: canView, userId: "outsider", expected: false },
    { name: "stops an outsider from editing", check: canEdit, userId: "outsider", expected: false },
    { name: "stops an outsider from managing", check: canManage, userId: "outsider", expected: false },
  ])("$name", ({ check, userId, expected }) => {
    expect(check(userId, doc)).toBe(expected);
  });

  it("lets the owner view a document with no shares", () => {
    expect(canView("owner", unsharedDoc)).toBe(true);
  });
});
