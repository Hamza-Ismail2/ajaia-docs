import {
  decodeText,
  ImportError,
  markdownToContent,
  textToContent,
  titleFromFileName,
} from "@/lib/import";
import { checkImportFile } from "@/lib/importRules";
import { contentSchema, type DocContent } from "@/lib/validation";
import type { DocumentRepo } from "./repo";
import type { Result } from "./result";

export type ImportFile = { name: string; bytes: Uint8Array };

const tooLarge = {
  ok: false,
  error: "TOO_LARGE",
  message: "This file has too much text for one document (500 KB maximum).",
} as const;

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

  let converted: DocContent;
  try {
    converted = check.extension === ".md" ? markdownToContent(text) : textToContent(text);
  } catch (error) {
    if (!(error instanceof ImportError)) throw error;
    return error.reason === "TOO_LARGE"
      ? tooLarge
      : { ok: false, error: "INVALID", message: "This file is nested too deeply to import." };
  }

  // The same limit as saving: a document that opens must also be editable.
  const content = contentSchema.safeParse(converted);
  if (!content.success) return tooLarge;

  const { id, title } = await repo.create({
    ownerId: userId,
    title: titleFromFileName(name),
    content: content.data,
  });
  return { ok: true, value: { id, title } };
}
