import { describe, expect, it } from "vitest";
import { resolveUser, signIn, type UserRepo } from "@/server/session";

const alice = { id: "u-alice", name: "Alice", email: "alice@ajaia.test" };
const bob = { id: "u-bob", name: "Bob", email: "bob@ajaia.test" };

const repo: UserRepo = {
  findById: async (id) => [alice, bob].find((user) => user.id === id) ?? null,
  list: async () => [alice, bob],
};

describe("resolveUser", () => {
  it("returns the user the cookie points to", async () => {
    expect(await resolveUser(repo, bob.id)).toEqual(bob);
  });

  it.each([undefined, "", "deleted-user"])(
    "returns null for a missing or stale cookie (%j)",
    async (uid) => {
      expect(await resolveUser(repo, uid)).toBeNull();
    },
  );
});

describe("signIn", () => {
  it("accepts a seeded user", async () => {
    expect(await signIn(repo, { userId: alice.id })).toEqual({
      ok: true,
      value: alice,
    });
  });

  it.each([null, {}, { userId: "" }, { userId: 42 }, { userId: "nobody" }])(
    "rejects a malformed or unknown user (%j)",
    async (input) => {
      expect(await signIn(repo, input)).toMatchObject({
        ok: false,
        error: "INVALID",
      });
    },
  );
});
