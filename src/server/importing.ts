import type { DocumentRepo } from "./repo";
import type { Result } from "./result";

export type ImportFile = { name: string; bytes: Uint8Array };

/** Creates a document from a file, owned by the user who uploaded it. */
export async function importDocument(
  repo: DocumentRepo,
  userId: string,
  file: ImportFile,
): Promise<Result<{ id: string; title: string }>> {
  void [repo, userId, file];
  throw new Error("not implemented");
}
