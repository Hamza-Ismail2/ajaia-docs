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

export interface DocumentRepo {
  /** Documents the user owns or has been given, most recently updated first. */
  listForUser(userId: string): Promise<DocumentSummary[]>;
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
  /** Does nothing if the user already has access. */
  addShare(documentId: string, userId: string): Promise<void>;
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
const toJson = (content: DocContent) => content as Prisma.InputJsonObject;

export const documentRepo: DocumentRepo = {
  listForUser: (userId) =>
    prisma.document.findMany({
      where: { OR: [{ ownerId: userId }, { shares: { some: { userId } } }] },
      select: summarySelect,
      orderBy: { updatedAt: "desc" },
    }),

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
      const isMissing =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025";
      if (isMissing) return null;
      throw error;
    }
  },

  async delete(id) {
    await prisma.document.deleteMany({ where: { id } });
  },

  findUserByEmail: (email) => prisma.user.findUnique({ where: { email } }),

  async addShare(documentId, userId) {
    await prisma.documentShare.upsert({
      where: { documentId_userId: { documentId, userId } },
      update: {},
      create: { documentId, userId },
    });
  },

  async removeShare(documentId, userId) {
    await prisma.documentShare.deleteMany({ where: { documentId, userId } });
  },
};
