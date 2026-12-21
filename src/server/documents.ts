import type { DocContent } from "@/lib/validation";
import type { DocumentRepo, DocumentSummary } from "./repo";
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

/* eslint-disable @typescript-eslint/no-unused-vars -- stubs for the red step */
export async function listDocuments(
  repo: DocumentRepo,
  userId: string,
): Promise<{ owned: DocumentSummary[]; shared: DocumentSummary[] }> {
  throw new Error("not implemented");
}

export async function createDocument(
  repo: DocumentRepo,
  userId: string,
  input: unknown,
): Promise<Result<{ id: string }>> {
  throw new Error("not implemented");
}

export async function getDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
): Promise<Result<DocumentView>> {
  throw new Error("not implemented");
}

export async function updateDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
  input: unknown,
): Promise<Result<{ title: string; updatedAt: Date }>> {
  throw new Error("not implemented");
}

export async function deleteDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
): Promise<Result<null>> {
  throw new Error("not implemented");
}
