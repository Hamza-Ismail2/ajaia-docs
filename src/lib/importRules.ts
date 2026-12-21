/** Shared by the browser and the server, so both give the same answer. */
export const MAX_IMPORT_BYTES = 1024 * 1024;
export const IMPORT_EXTENSIONS = [".txt", ".md"] as const;
export type ImportExtension = (typeof IMPORT_EXTENSIONS)[number];

export type ImportCheck =
  | { ok: true; extension: ImportExtension }
  | { ok: false; error: "INVALID" | "TOO_LARGE"; message: string };

/** Checks the name and size before anything is read. */
export function checkImportFile(file: { name: string; size: number }): ImportCheck {
  void file;
  throw new Error("not implemented");
}
