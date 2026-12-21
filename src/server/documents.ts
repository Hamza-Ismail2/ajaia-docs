import { z } from "zod";
import { canEdit, canManage, canView } from "@/lib/access";
import {
  contentSchema,
  titleSchema,
  type DocContent,
} from "@/lib/validation";
import type {
  DocumentListItem,
  DocumentRecord,
  DocumentRepo,
  DocumentSummary,
} from "./repo";
import type { Result } from "./result";

export type DocumentView = {
  id: string;
  title: string;
  content: DocContent;
  updatedAt: Date;
  ownerName: string;
  isOwner: boolean;
  /** Who has access. Null unless the viewer is the owner. */
  shares: { userId: string; name: string; email: string }[] | null;
};

const EMPTY_CONTENT: DocContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

const createSchema = z.object({ title: titleSchema.optional() });
const updateSchema = z
  .object({
    title: titleSchema.optional(),
    content: contentSchema.optional(),
  })
  .refine(({ title, content }) => title !== undefined || content !== undefined, {
    message: "Nothing to update.",
  });

export const invalid = (error: z.ZodError) =>
  ({
    ok: false,
    error: "INVALID",
    message: error.issues[0]?.message ?? "Invalid request.",
  }) as const;

export const forbidden = (action: string) =>
  ({
    ok: false,
    error: "FORBIDDEN",
    message: `Only the owner can ${action} this document.`,
  }) as const;

export const notFound = {
  ok: false,
  error: "NOT_FOUND",
  message: "This document doesn't exist or you don't have access.",
} as const;

/** Unknown and inaccessible documents look the same, so IDs aren't leaked. */
export async function findVisible(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
): Promise<Result<DocumentRecord>> {
  const doc = await repo.findById(documentId);
  return doc && canView(userId, doc) ? { ok: true, value: doc } : notFound;
}

export async function listDocuments(
  repo: DocumentRepo,
  userId: string,
): Promise<{ owned: DocumentListItem[]; shared: DocumentSummary[] }> {
  const documents = await repo.listForUser(userId);
  return {
    owned: documents.filter((doc) => doc.ownerId === userId),
    // How many others have access is the owner's business.
    shared: documents
      .filter((doc) => doc.ownerId !== userId)
      .map(({ id, title, ownerId, owner, updatedAt }) => ({
        id,
        title,
        ownerId,
        owner,
        updatedAt,
      })),
  };
}

export async function createDocument(
  repo: DocumentRepo,
  userId: string,
  input: unknown,
): Promise<Result<{ id: string }>> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const { id } = await repo.create({
    ownerId: userId,
    title: parsed.data.title,
    content: EMPTY_CONTENT,
  });
  return { ok: true, value: { id } };
}

export async function getDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
): Promise<Result<DocumentView>> {
  const found = await findVisible(repo, userId, documentId);
  if (!found.ok) return found;

  const { id, title, content, updatedAt, owner, shares } = found.value;
  const isOwner = canManage(userId, found.value);
  return {
    ok: true,
    value: {
      id,
      title,
      content,
      updatedAt,
      ownerName: owner.name,
      isOwner,
      shares: isOwner
        ? shares.map(({ userId, user }) => ({ userId, ...user }))
        : null,
    },
  };
}

export async function updateDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
  input: unknown,
): Promise<Result<{ title: string; updatedAt: Date }>> {
  const found = await findVisible(repo, userId, documentId);
  if (!found.ok) return found;

  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const changes = parsed.data;
  if (changes.title !== undefined && !canManage(userId, found.value)) {
    return forbidden("rename");
  }
  if (changes.content !== undefined && !canEdit(userId, found.value)) {
    return forbidden("edit");
  }

  const updated = await repo.update(documentId, changes);
  if (!updated) return notFound; // Deleted since the check above.
  return {
    ok: true,
    value: { title: updated.title, updatedAt: updated.updatedAt },
  };
}

export async function deleteDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
): Promise<Result<null>> {
  const found = await findVisible(repo, userId, documentId);
  if (!found.ok) return found;
  if (!canManage(userId, found.value)) return forbidden("delete");

  await repo.delete(documentId);
  return { ok: true, value: null };
}
