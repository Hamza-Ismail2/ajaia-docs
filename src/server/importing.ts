import {
  decodeText,
  ImportError,
  markdownToContent,
  splitTitle,
  textToContent,
  titleFromFileName,
} from "@/lib/import";
import { checkImportFile } from "@/lib/importRules";
import { byteLength, MAX_CONTENT_BYTES, type DocContent } from "@/lib/validation";
import type { DocumentRepo } from "./repo";
import type { Result } from "./result";

export type ImportFile = { name: string; bytes: Uint8Array };

const tooLarge = (size: string) =>
  ({
    ok: false,
    error: "TOO_LARGE",
    message: `This file is ${size} once converted. A document can hold 500 KB at most.`,
  }) as const;

/** Rounded up, so a file just over the limit never reads as "500 KB". */
const formatSize = (bytes: number) => {
  const kilobytes = Math.ceil(bytes / 1024);
  return kilobytes < 1024 ? `${kilobytes} KB` : `${(kilobytes / 1024).toFixed(1)} MB`;
};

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

  let converted: { title: string | null; content: DocContent };
  try {
    converted =
      check.extension === ".md"
        ? splitTitle(markdownToContent(text))
        : { title: null, content: textToContent(text) };
  } catch (error) {
    if (!(error instanceof ImportError)) throw error;
    return error.reason === "TOO_LARGE"
      ? tooLarge("far too large")
      : { ok: false, error: "INVALID", message: "This file is nested too deeply to import." };
  }

  // The same limit as saving: a document that opens must also be editable.
  const size = byteLength(converted.content);
  if (size > MAX_CONTENT_BYTES) return tooLarge(formatSize(size));

  const { id, title } = await repo.create({
    ownerId: userId,
    title: converted.title ?? titleFromFileName(name),
    content: converted.content,
  });
  return { ok: true, value: { id, title } };
}
