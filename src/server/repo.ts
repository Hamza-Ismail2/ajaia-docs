import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { DocContent } from "@/lib/validation";
import type { SessionUser } from "./session";

export type DocumentSummary = {
  id: string;
  title: string;
  ownerId: string;
  owner: { name: string };
  updatedAt: Date;
};

export type DocumentRecord = DocumentSummary & {
  content: DocContent;
  shares: { userId: string; user: { name: string; email: string } }[];
};

export type DocumentListItem = DocumentSummary & {
  /** How many people the owner has shared it with. */
  shareCount: number;
};

export interface DocumentRepo {
  /** Documents the user owns or has been given, most recently updated first. */
  listForUser(userId: string): Promise<DocumentListItem[]>;
  findById(id: string): Promise<DocumentRecord | null>;
  create(input: {
    ownerId: string;
    title?: string;
    content: DocContent;
  }): Promise<DocumentRecord>;
  /** Returns null if the document no longer exists. */
  update(
    id: string,
    changes: { title?: string; content?: DocContent },
  ): Promise<DocumentRecord | null>;
  /** Does nothing if the document no longer exists. */
  delete(id: string): Promise<void>;
  findUserByEmail(email: string): Promise<SessionUser | null>;
  /**
   * Does nothing if the user already has access. Returns false if the document
   * or the user no longer exists.
   */
  addShare(documentId: string, userId: string): Promise<boolean>;
  /** Does nothing if the user has no access. */
  removeShare(documentId: string, userId: string): Promise<void>;
}

const summarySelect = {
  id: true,
  title: true,
  ownerId: true,
  owner: { select: { name: true } },
  updatedAt: true,
} satisfies Prisma.DocumentSelect;

const recordSelect = {
  ...summarySelect,
  content: true,
  shares: {
    select: { userId: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.DocumentSelect;

type RecordRow = Prisma.DocumentGetPayload<{ select: typeof recordSelect }>;

// Content is validated before every write, so reads can trust its shape.
const toRecord = (row: RecordRow): DocumentRecord => ({
  ...row,
  content: row.content as DocContent,
});
/** P2025: the row to update is gone. P2003: a referenced row is gone. */
const hasCode = (error: unknown, code: "P2025" | "P2003") =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
const toJson = (content: DocContent) => content as Prisma.InputJsonObject;

export const documentRepo: DocumentRepo = {
  async listForUser(userId) {
    const rows = await prisma.document.findMany({
      where: { OR: [{ ownerId: userId }, { shares: { some: { userId } } }] },
      select: { ...summarySelect, _count: { select: { shares: true } } },
      orderBy: { updatedAt: "desc" },
    });
    return rows.map(({ _count, ...summary }) => ({
      ...summary,
      shareCount: _count.shares,
    }));
  },

  async findById(id) {
    const row = await prisma.document.findUnique({
      where: { id },
      select: recordSelect,
    });
    return row && toRecord(row);
  },

  async create({ ownerId, title, content }) {
    const row = await prisma.document.create({
      data: { ownerId, title, content: toJson(content) },
      select: recordSelect,
    });
    return toRecord(row);
  },

  async update(id, { title, content }) {
    try {
      const row = await prisma.document.update({
        where: { id },
        data: { title, content: content && toJson(content) },
        select: recordSelect,
      });
      return toRecord(row);
    } catch (error) {
      if (hasCode(error, "P2025")) return null;
      throw error;
    }
  },

  async delete(id) {
    await prisma.document.deleteMany({ where: { id } });
  },

  findUserByEmail: (email) => prisma.user.findUnique({ where: { email } }),

  async addShare(documentId, userId) {
    try {
      await prisma.documentShare.createMany({
        data: [{ documentId, userId }],
        skipDuplicates: true,
      });
      return true;
    } catch (error) {
      if (hasCode(error, "P2003")) return false;
      throw error;
    }
  },

  async removeShare(documentId, userId) {
    await prisma.documentShare.deleteMany({ where: { documentId, userId } });
  },
};
