import {
  decodeText,
  markdownToContent,
  textToContent,
  titleFromFileName,
} from "@/lib/import";
import { checkImportFile } from "@/lib/importRules";
import { contentSchema } from "@/lib/validation";
import type { DocumentRepo } from "./repo";
import type { Result } from "./result";

export type ImportFile = { name: string; bytes: Uint8Array };

/** Creates a document from a file, owned by the user who uploaded it. */
export async function importDocument(
  repo: DocumentRepo,
  userId: string,
  { name, bytes }: ImportFile,
): Promise<Result<{ id: string; title: string }>> {
  const check = checkImportFile({ name, size: bytes.byteLength });
  if (!check.ok) return check;

  const text = decodeText(bytes);
  if (text === null) {
    return { ok: false, error: "INVALID", message: "This file isn't plain UTF-8 text." };
  }
  if (!text.trim()) return { ok: false, error: "INVALID", message: "This file is empty." };

  // The same limit as saving: a document that opens must also be editable.
  const content = contentSchema.safeParse(
    check.extension === ".md" ? markdownToContent(text) : textToContent(text),
  );
  if (!content.success) {
    return {
      ok: false,
      error: "TOO_LARGE",
      message: "This file has too much text for one document (500 KB maximum).",
    };
  }

  const { id, title } = await repo.create({
    ownerId: userId,
    title: titleFromFileName(name),
    content: content.data,
  });
  return { ok: true, value: { id, title } };
}
