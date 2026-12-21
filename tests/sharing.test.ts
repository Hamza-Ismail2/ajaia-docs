import { beforeEach, describe, expect, it } from "vitest";
import { getDocument, listDocuments, updateDocument } from "@/server/documents";
import type { DocumentRepo } from "@/server/repo";
import { shareDocument, unshareDocument } from "@/server/sharing";
import { createMemoryRepo } from "./fakes/memoryRepo";

const alice = { id: "alice", name: "Alice Owner", email: "alice@ajaia.test" };
const bob = { id: "bob", name: "Bob Reviewer", email: "bob@ajaia.test" };
const carol = { id: "carol", name: "Carol Outsider", email: "carol@ajaia.test" };

const content = { type: "doc" as const, content: [{ type: "paragraph" }] };

const failsWith = (error: string, message?: string) =>
  message === undefined ? { ok: false, error } : { ok: false, error, message };

let repo: DocumentRepo;
/** Owned by Alice, not shared with anyone. */
let docId: string;

beforeEach(async () => {
  repo = createMemoryRepo([alice, bob, carol]);
  const doc = await repo.create({ ownerId: alice.id, title: "Plan", content });
  docId = doc.id;
});

/** Ids of the people the document is shared with, read straight from the repo. */
const sharedWith = async () =>
  (await repo.findById(docId))?.shares.map((share) => share.userId);

describe("shareDocument", () => {
  it("returns the person the owner shared with", async () => {
    expect(await shareDocument(repo, alice.id, docId, { email: bob.email })).toEqual({
      ok: true,
      value: { userId: bob.id, name: bob.name, email: bob.email },
    });
  });

  it("lists the document as shared for the person it was shared with", async () => {
    await shareDocument(repo, alice.id, docId, { email: bob.email });
    const { owned, shared } = await listDocuments(repo, bob.id);
    expect(owned).toEqual([]);
    expect(shared.map((doc) => doc.id)).toEqual([docId]);
  });

  it("lets the person it was shared with open the document", async () => {
    await shareDocument(repo, alice.id, docId, { email: bob.email });
    expect(await getDocument(repo, bob.id, docId)).toMatchObject({
      ok: true,
      value: { id: docId, isOwner: false },
    });
  });

  it("adds the person to the share list the owner sees", async () => {
    await shareDocument(repo, alice.id, docId, { email: bob.email });
    expect(await getDocument(repo, alice.id, docId)).toMatchObject({
      ok: true,
      value: { shares: [{ userId: bob.id, name: bob.name, email: bob.email }] },
    });
  });

  it.each([
    ["letter case", "BOB@Ajaia.TEST"],
    ["surrounding spaces", "  bob@ajaia.test  "],
  ])("ignores %s in the email", async (_, email) => {
    expect(await shareDocument(repo, alice.id, docId, { email })).toMatchObject({
      ok: true,
      value: { userId: bob.id },
    });
    expect(await sharedWith()).toEqual([bob.id]);
  });

  it("returns INVALID and shares nothing for an unknown email", async () => {
    const result = await shareDocument(repo, alice.id, docId, { email: "nobody@ajaia.test" });
    expect(result).toEqual(failsWith("INVALID", "No user with that email."));
    expect(await sharedWith()).toEqual([]);
  });

  it.each([
    ["text that isn't an email", { email: "bob" }],
    ["an empty email", { email: "" }],
    ["a missing email", {}],
    ["an email that isn't a string", { email: 42 }],
    ["null", null],
  ])("returns INVALID and shares nothing for %s", async (_, input) => {
    expect(await shareDocument(repo, alice.id, docId, input)).toMatchObject(failsWith("INVALID"));
    expect(await sharedWith()).toEqual([]);
  });

  it.each([
    ["their own email", alice.email],
    ["their own email in capitals", alice.email.toUpperCase()],
  ])("returns INVALID and shares nothing when the owner enters %s", async (_, email) => {
    const result = await shareDocument(repo, alice.id, docId, { email });
    expect(result).toEqual(failsWith("INVALID", "You already own this document."));
    expect(await sharedWith()).toEqual([]);
  });

  it("succeeds when shared twice, leaving exactly one share", async () => {
    const share = () => shareDocument(repo, alice.id, docId, { email: bob.email });
    const success = { ok: true, value: { userId: bob.id } };
    expect(await share()).toMatchObject(success);
    expect(await share()).toMatchObject(success);
    expect(await sharedWith()).toEqual([bob.id]);
  });

  it.each([
    ["a valid email", { email: carol.email }],
    ["a malformed email", { email: "nope" }],
    ["an unknown email", { email: "nobody@ajaia.test" }],
  ])("returns FORBIDDEN when a shared user shares with %s", async (_, input) => {
    await repo.addShare(docId, bob.id);
    expect(await shareDocument(repo, bob.id, docId, input)).toMatchObject(failsWith("FORBIDDEN"));
    expect(await sharedWith()).toEqual([bob.id]);
  });

  it.each([
    ["a valid email", { email: bob.email }],
    ["their own email", { email: carol.email }],
    ["a malformed email", { email: "nope" }],
    ["an unknown email", { email: "nobody@ajaia.test" }],
  ])("returns NOT_FOUND when an outsider shares with %s", async (_, input) => {
    expect(await shareDocument(repo, carol.id, docId, input)).toMatchObject(
      failsWith("NOT_FOUND"),
    );
    expect(await sharedWith()).toEqual([]);
  });

  it.each([
    ["a valid email", { email: bob.email }],
    ["a malformed email", { email: "nope" }],
  ])("returns NOT_FOUND for an unknown document with %s", async (_, input) => {
    expect(await shareDocument(repo, alice.id, "missing", input)).toMatchObject(
      failsWith("NOT_FOUND"),
    );
  });

  it("ignores a userId in the input when choosing who gets access", async () => {
    const input = { email: bob.email, userId: carol.id };
    expect(await shareDocument(repo, alice.id, docId, input)).toMatchObject({
      ok: true,
      value: { userId: bob.id },
    });
    expect(await sharedWith()).toEqual([bob.id]);
  });

  it("ignores an ownerId and userId in the input when checking permission", async () => {
    const input = { email: bob.email, ownerId: carol.id, userId: alice.id };
    expect(await shareDocument(repo, carol.id, docId, input)).toMatchObject(
      failsWith("NOT_FOUND"),
    );
    expect(await sharedWith()).toEqual([]);
  });

  it("returns NOT_FOUND if the document is deleted while it is being shared", async () => {
    const racing: DocumentRepo = { ...repo, addShare: async () => false };
    expect(await shareDocument(racing, alice.id, docId, { email: bob.email })).toMatchObject(
      failsWith("NOT_FOUND"),
    );
  });
});

describe("unshareDocument", () => {
  const succeeds = { ok: true, value: null };

  beforeEach(async () => {
    await repo.addShare(docId, bob.id);
  });

  it("stops the removed person from opening the document", async () => {
    expect(await unshareDocument(repo, alice.id, docId, bob.id)).toEqual(succeeds);
    expect(await getDocument(repo, bob.id, docId)).toMatchObject(failsWith("NOT_FOUND"));
  });

  it("stops the removed person from editing the document", async () => {
    await unshareDocument(repo, alice.id, docId, bob.id);
    expect(await updateDocument(repo, bob.id, docId, { content })).toMatchObject(
      failsWith("NOT_FOUND"),
    );
  });

  it("takes the document off the removed person's list", async () => {
    await unshareDocument(repo, alice.id, docId, bob.id);
    expect((await listDocuments(repo, bob.id)).shared).toEqual([]);
  });

  it("leaves other people's access alone", async () => {
    await repo.addShare(docId, carol.id);
    await unshareDocument(repo, alice.id, docId, bob.id);
    expect(await sharedWith()).toEqual([carol.id]);
    expect(await getDocument(repo, carol.id, docId)).toMatchObject({ ok: true });
  });

  it.each([
    ["someone without access", carol.id],
    ["a user who doesn't exist", "missing"],
  ])("succeeds and changes nothing when removing %s", async (_, userId) => {
    expect(await unshareDocument(repo, alice.id, docId, userId)).toEqual(succeeds);
    expect(await sharedWith()).toEqual([bob.id]);
  });

  it("succeeds when the same person is removed twice", async () => {
    expect(await unshareDocument(repo, alice.id, docId, bob.id)).toEqual(succeeds);
    expect(await unshareDocument(repo, alice.id, docId, bob.id)).toEqual(succeeds);
    expect(await sharedWith()).toEqual([]);
  });

  it("keeps the owner's access when the owner removes themselves", async () => {
    expect(await unshareDocument(repo, alice.id, docId, alice.id)).toEqual(succeeds);
    expect(await getDocument(repo, alice.id, docId)).toMatchObject({
      ok: true,
      value: { isOwner: true },
    });
    expect(await sharedWith()).toEqual([bob.id]);
  });

  it.each([
    ["someone else", carol.id],
    ["themselves", bob.id],
  ])("returns FORBIDDEN when a shared user removes %s", async (_, userId) => {
    await repo.addShare(docId, carol.id);
    expect(await unshareDocument(repo, bob.id, docId, userId)).toMatchObject(
      failsWith("FORBIDDEN"),
    );
    expect(await sharedWith()).toEqual([bob.id, carol.id]);
  });

  it("returns NOT_FOUND and changes nothing for an outsider", async () => {
    expect(await unshareDocument(repo, carol.id, docId, bob.id)).toMatchObject(
      failsWith("NOT_FOUND"),
    );
    expect(await sharedWith()).toEqual([bob.id]);
  });

  it("returns NOT_FOUND for an unknown document", async () => {
    expect(await unshareDocument(repo, alice.id, "missing", bob.id)).toMatchObject(
      failsWith("NOT_FOUND"),
    );
  });
});

describe("listDocuments share count", () => {
  const expectShareCount = async (shareCount: number) => {
    const { owned } = await listDocuments(repo, alice.id);
    expect(owned).toMatchObject([{ id: docId, shareCount }]);
  };

  it("is 0 on an owned document that isn't shared", async () => {
    await expectShareCount(0);
  });

  it("goes up and down as access is given and removed", async () => {
    await repo.addShare(docId, bob.id);
    await expectShareCount(1);
    await repo.addShare(docId, carol.id);
    await expectShareCount(2);
    await repo.removeShare(docId, bob.id);
    await expectShareCount(1);
  });

  it("is left out of documents shared with the user", async () => {
    await repo.addShare(docId, bob.id);
    const { shared } = await listDocuments(repo, bob.id);
    expect(shared).toHaveLength(1);
    expect(shared[0]).not.toHaveProperty("shareCount");
  });
});
