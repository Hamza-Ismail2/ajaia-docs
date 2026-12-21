import { beforeEach, describe, expect, it } from "vitest";
import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  updateDocument,
} from "@/server/documents";
import type { DocumentRepo } from "@/server/repo";
import { createMemoryRepo } from "./fakes/memoryRepo";

const alice = { id: "alice", name: "Alice Owner", email: "alice@ajaia.test" };
const bob = { id: "bob", name: "Bob Reviewer", email: "bob@ajaia.test" };
const carol = { id: "carol", name: "Carol Outsider", email: "carol@ajaia.test" };

const docWith = (text: string) => ({
  type: "doc" as const,
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});
const original = docWith("original");
const edited = docWith("edited");

const failsWith = (error: string) => ({ ok: false, error });

let repo: DocumentRepo;
/** Owned by Alice, shared with Bob, not accessible to Carol. */
let docId: string;

beforeEach(async () => {
  repo = createMemoryRepo([alice, bob, carol]);
  const doc = await repo.create({ ownerId: alice.id, title: "Plan", content: original });
  docId = doc.id;
  await repo.addShare(docId, bob.id);
});

describe("createDocument", () => {
  /** Carol starts with no documents, so anything listed for her was created here. */
  const createAsCarol = async (input: unknown) => {
    const result = await createDocument(repo, carol.id, input);
    if (!result.ok) throw new Error(`Expected success, got ${result.error}`);
    return repo.findById(result.value.id);
  };

  it("sets the caller as owner", async () => {
    expect(await createAsCarol({})).toMatchObject({ ownerId: carol.id, shares: [] });
  });

  it("uses the default title when none is given", async () => {
    expect(await createAsCarol({})).toMatchObject({ title: "Untitled document" });
  });

  it("starts with a valid TipTap document", async () => {
    expect(await createAsCarol({})).toMatchObject({ content: { type: "doc" } });
  });

  it("trims a given title", async () => {
    expect(await createAsCarol({ title: "  Notes  " })).toMatchObject({ title: "Notes" });
  });

  it.each([
    ["a blank title", "   "],
    ["a title over 200 characters", "a".repeat(201)],
  ])("returns INVALID and creates nothing for %s", async (_, title) => {
    expect(await createDocument(repo, carol.id, { title })).toMatchObject(failsWith("INVALID"));
    expect(await repo.listForUser(carol.id)).toEqual([]);
  });

  it("ignores an ownerId in the input", async () => {
    expect(await createAsCarol({ title: "Notes", ownerId: alice.id })).toMatchObject({
      ownerId: carol.id,
    });
  });
});

describe("listDocuments", () => {
  it("splits owned documents from shared ones", async () => {
    const own = await repo.create({ ownerId: bob.id, content: original });
    const { owned, shared } = await listDocuments(repo, bob.id);
    expect(owned.map((doc) => doc.id)).toEqual([own.id]);
    expect(shared.map((doc) => doc.id)).toEqual([docId]);
  });

  it("puts the most recently updated owned document first", async () => {
    const newer = await repo.create({ ownerId: alice.id, content: original });
    await repo.update(docId, { content: edited });
    const { owned } = await listDocuments(repo, alice.id);
    expect(owned.map((doc) => doc.id)).toEqual([docId, newer.id]);
  });

  it("puts the most recently updated shared document first", async () => {
    const newer = await repo.create({ ownerId: carol.id, content: original });
    await repo.addShare(newer.id, bob.id);
    await repo.update(docId, { content: edited });
    const { shared } = await listDocuments(repo, bob.id);
    expect(shared.map((doc) => doc.id)).toEqual([docId, newer.id]);
  });

  it("includes the owner's name on shared documents", async () => {
    const { shared } = await listDocuments(repo, bob.id);
    expect(shared).toMatchObject([{ id: docId, owner: { name: alice.name } }]);
  });

  it("leaves out documents the user can't access", async () => {
    const own = await repo.create({ ownerId: carol.id, content: original });
    const { owned, shared } = await listDocuments(repo, carol.id);
    expect([...owned, ...shared].map((doc) => doc.id)).toEqual([own.id]);
  });

  it("returns two empty lists for a user with no documents", async () => {
    expect(await listDocuments(repo, carol.id)).toEqual({ owned: [], shared: [] });
  });
});

describe("getDocument", () => {
  it("gives the owner the document and who it is shared with", async () => {
    expect(await getDocument(repo, alice.id, docId)).toMatchObject({
      ok: true,
      value: {
        id: docId,
        title: "Plan",
        content: original,
        ownerName: alice.name,
        isOwner: true,
        shares: [{ userId: bob.id, name: bob.name, email: bob.email }],
      },
    });
  });

  it("gives a shared user the content but not the share list", async () => {
    expect(await getDocument(repo, bob.id, docId)).toMatchObject({
      ok: true,
      value: { content: original, ownerName: alice.name, isOwner: false, shares: null },
    });
  });

  it("returns NOT_FOUND when an outsider opens a document", async () => {
    expect(await getDocument(repo, carol.id, docId)).toMatchObject(failsWith("NOT_FOUND"));
  });

  it("returns NOT_FOUND for an unknown id", async () => {
    expect(await getDocument(repo, alice.id, "missing")).toMatchObject(failsWith("NOT_FOUND"));
  });
});

describe("updateDocument", () => {
  /** Expects the update to be refused and the stored document to be untouched. */
  const expectRefused = async (userId: string, input: unknown, error: string) => {
    const before = await repo.findById(docId);
    expect(await updateDocument(repo, userId, docId, input)).toMatchObject(failsWith(error));
    expect(await repo.findById(docId)).toEqual(before);
  };

  it("lets the owner rename, trimming the title and keeping the content", async () => {
    const result = await updateDocument(repo, alice.id, docId, { title: "  Roadmap  " });
    const stored = await repo.findById(docId);
    expect(stored).toMatchObject({ title: "Roadmap", content: original });
    expect(result).toEqual({
      ok: true,
      value: { title: "Roadmap", updatedAt: stored?.updatedAt },
    });
  });

  it("lets the owner edit content, keeping the title", async () => {
    const result = await updateDocument(repo, alice.id, docId, { content: edited });
    expect(result).toMatchObject({ ok: true, value: { title: "Plan" } });
    expect(await repo.findById(docId)).toMatchObject({ title: "Plan", content: edited });
  });

  it("lets the owner change title and content together", async () => {
    const input = { title: "Roadmap", content: edited };
    expect(await updateDocument(repo, alice.id, docId, input)).toMatchObject({ ok: true });
    expect(await repo.findById(docId)).toMatchObject(input);
  });

  it("lets a shared user edit content, keeping the title", async () => {
    const result = await updateDocument(repo, bob.id, docId, { content: edited });
    expect(result).toMatchObject({ ok: true });
    expect(await repo.findById(docId)).toMatchObject({ title: "Plan", content: edited });
  });

  it("returns FORBIDDEN when a shared user renames", async () => {
    await expectRefused(bob.id, { title: "Hijacked" }, "FORBIDDEN");
  });

  it("saves nothing when a shared user sends a title with content", async () => {
    await expectRefused(bob.id, { title: "Hijacked", content: edited }, "FORBIDDEN");
  });

  it("returns NOT_FOUND and changes nothing for an outsider", async () => {
    await expectRefused(carol.id, { content: edited }, "NOT_FOUND");
  });

  it("returns NOT_FOUND for an unknown id", async () => {
    const result = await updateDocument(repo, alice.id, "missing", { content: edited });
    expect(result).toMatchObject(failsWith("NOT_FOUND"));
  });

  it.each([
    ["content that isn't a TipTap doc", { content: { type: "paragraph" } }],
    ["a blank title", { title: "   " }],
    ["valid content with a blank title", { title: "   ", content: edited }],
    ["an empty object", {}],
    ["null", null],
  ])("returns INVALID and changes nothing for %s", async (_, input) => {
    await expectRefused(alice.id, input, "INVALID");
  });

  it("returns NOT_FOUND if the document is deleted while it is being updated", async () => {
    const doc = await repo.findById(docId);
    await repo.delete(docId);
    const racing: DocumentRepo = { ...repo, findById: async () => doc };
    expect(await updateDocument(racing, alice.id, docId, { content: edited })).toMatchObject(
      failsWith("NOT_FOUND"),
    );
  });

  it("ignores an ownerId in the input", async () => {
    const input = { title: "Roadmap", ownerId: carol.id };
    expect(await updateDocument(repo, alice.id, docId, input)).toMatchObject({ ok: true });
    expect(await repo.findById(docId)).toMatchObject({ title: "Roadmap", ownerId: alice.id });
  });
});

describe("deleteDocument", () => {
  it("lets the owner delete the document", async () => {
    expect(await deleteDocument(repo, alice.id, docId)).toMatchObject({ ok: true });
    expect(await repo.findById(docId)).toBeNull();
  });

  it.each([
    ["FORBIDDEN", "a shared user", bob.id],
    ["NOT_FOUND", "an outsider", carol.id],
  ])("returns %s and keeps the document for %s", async (error, _, userId) => {
    expect(await deleteDocument(repo, userId, docId)).toMatchObject(failsWith(error));
    expect(await repo.findById(docId)).not.toBeNull();
  });

  it("succeeds if the document is deleted twice at the same time", async () => {
    const doc = await repo.findById(docId);
    await repo.delete(docId);
    const racing: DocumentRepo = { ...repo, findById: async () => doc };
    expect(await deleteDocument(racing, alice.id, docId)).toMatchObject({ ok: true });
  });

  it("returns NOT_FOUND for an unknown id", async () => {
    expect(await deleteDocument(repo, alice.id, "missing")).toMatchObject(failsWith("NOT_FOUND"));
  });
});
