import type { DocumentRecord, DocumentRepo } from "@/server/repo";
import type { SessionUser } from "@/server/session";

/** In-memory DocumentRepo, so service tests need no database. */
export function createMemoryRepo(users: SessionUser[]): DocumentRepo {
  type Row = Pick<
    DocumentRecord,
    "id" | "title" | "ownerId" | "content" | "updatedAt"
  > & { sharedWith: string[] };

  const rows = new Map<string, Row>();
  let nextId = 1;
  let clock = 0;
  // Strictly increasing, so "most recent first" is deterministic in tests.
  const now = () => new Date(++clock * 1000);

  const getUser = (id: string) => {
    const user = users.find((candidate) => candidate.id === id);
    if (!user) throw new Error(`Unknown user ${id}`);
    return user;
  };
  const toRecord = ({ sharedWith, ...row }: Row): DocumentRecord =>
    structuredClone({
      ...row,
      owner: { name: getUser(row.ownerId).name },
      shares: sharedWith.map((userId) => {
        const { name, email } = getUser(userId);
        return { userId, user: { name, email } };
      }),
    });

  return {
    async listForUser(userId) {
      return [...rows.values()]
        .filter((r) => r.ownerId === userId || r.sharedWith.includes(userId))
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .map((row) => {
          const { id, title, ownerId, owner, updatedAt } = toRecord(row);
          const shareCount = row.sharedWith.length;
          return { id, title, ownerId, owner, updatedAt, shareCount };
        });
    },
    async findById(id) {
      const row = rows.get(id);
      return row ? toRecord(row) : null;
    },
    async create({ ownerId, title = "Untitled document", content }) {
      getUser(ownerId);
      const id = `doc-${nextId++}`;
      const row = { id, title, ownerId, content, updatedAt: now(), sharedWith: [] };
      rows.set(id, row);
      return toRecord(row);
    },
    async update(id, changes) {
      const row = rows.get(id);
      if (!row) return null;
      if (changes.title !== undefined) row.title = changes.title;
      if (changes.content !== undefined) row.content = changes.content;
      row.updatedAt = now();
      return toRecord(row);
    },
    async delete(id) {
      rows.delete(id);
    },
    async findUserByEmail(email) {
      return users.find((user) => user.email === email) ?? null;
    },
    async addShare(documentId, userId) {
      const row = rows.get(documentId);
      if (!row || !users.some((user) => user.id === userId)) return false;
      if (!row.sharedWith.includes(userId)) row.sharedWith.push(userId);
      return true;
    },
    async removeShare(documentId, userId) {
      const row = rows.get(documentId);
      if (row) row.sharedWith = row.sharedWith.filter((id) => id !== userId);
    },
  };
}
