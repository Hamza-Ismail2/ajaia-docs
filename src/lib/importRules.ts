/** Shared by the browser and the server, so both give the same answer. */
export const MAX_IMPORT_BYTES = 1024 * 1024;
export const IMPORT_EXTENSIONS = [".txt", ".md"] as const;
export type ImportExtension = (typeof IMPORT_EXTENSIONS)[number];

export type ImportCheck =
  | { ok: true; extension: ImportExtension }
  | { ok: false; error: "INVALID" | "TOO_LARGE"; message: string };

/** Checks the name and size before anything is read. */
export function checkImportFile({ name, size }: { name: string; size: number }): ImportCheck {
  const extension = IMPORT_EXTENSIONS.find((ext) => name.toLowerCase().endsWith(ext));
  if (!extension) {
    return { ok: false, error: "INVALID", message: "Only .txt and .md files can be imported." };
  }
  if (size === 0) return { ok: false, error: "INVALID", message: "This file is empty." };
  if (size > MAX_IMPORT_BYTES) {
    return { ok: false, error: "TOO_LARGE", message: "This file is larger than 1 MB." };
  }
  return { ok: true, extension };
}
