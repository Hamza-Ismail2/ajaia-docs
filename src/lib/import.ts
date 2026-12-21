import type { DocContent } from "./validation";

/** Null if the bytes aren't UTF-8 text. */
export function decodeText(bytes: Uint8Array): string | null {
  void bytes;
  throw new Error("not implemented");
}

export function titleFromFileName(name: string): string {
  void name;
  throw new Error("not implemented");
}

export function textToContent(text: string): DocContent {
  void text;
  throw new Error("not implemented");
}

export function markdownToContent(markdown: string): DocContent {
  void markdown;
  throw new Error("not implemented");
}
