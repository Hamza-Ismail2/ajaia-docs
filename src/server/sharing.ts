import type { DocumentRepo } from "./repo";
import type { Result } from "./result";

export type Share = { userId: string; name: string; email: string };

export async function shareDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
  input: unknown,
): Promise<Result<Share>> {
  void [repo, userId, documentId, input];
  throw new Error("not implemented");
}

export async function unshareDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
  shareUserId: string,
): Promise<Result<null>> {
  void [repo, userId, documentId, shareUserId];
  throw new Error("not implemented");
}
