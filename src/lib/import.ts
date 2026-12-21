import { generateJSON } from "@tiptap/html/server";
import { Marked } from "marked";
import { editorExtensions } from "./editorExtensions";
import { MAX_CONTENT_BYTES, MAX_TITLE_LENGTH, type DocContent } from "./validation";

/** Markdown that can't become a document. */
export class ImportError extends Error {
  constructor(readonly reason: "TOO_LARGE" | "TOO_DEEP") {
    super(reason);
  }
}

/** Null if the bytes aren't UTF-8 text. */
export function decodeText(bytes: Uint8Array): string | null {
  try {
    // "fatal" rejects other encodings instead of filling the document with "�".
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    // Postgres can't store NUL, and only binary files contain it.
    return text.includes("\0") ? null : text;
  } catch {
    return null;
  }
}

export function titleFromFileName(name: string): string {
  const title = name.replace(/\.[^.]*$/, "").trim().slice(0, MAX_TITLE_LENGTH);
  return title || "Untitled document";
}

const toLines = (text: string) => text.split(/\r\n|\r|\n/);

/** Built as JSON, never as HTML, so every character stays literal. */
export function textToContent(text: string): DocContent {
  const paragraphs: string[][] = [[]];
  for (const line of toLines(text)) {
    if (line.trim()) paragraphs[paragraphs.length - 1].push(line);
    else paragraphs.push([]);
  }
  const content = paragraphs
    .filter((lines) => lines.length > 0)
    .map((lines) => ({
      type: "paragraph",
      content: lines.flatMap((line, index) => [
        ...(index > 0 ? [{ type: "hardBreak" }] : []),
        { type: "text", text: line },
      ]),
    }));
  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/**
 * Only what the editor's schema would mangle needs a renderer. For everything
 * else it doesn't support (links, quotes, small headings), the schema already
 * keeps the text and drops the formatting.
 */
const markdown = new Marked({
  renderer: {
    // The parser keeps indentation inside <pre>, but would lose bare line breaks.
    code: ({ text }) => `<pre>${toLines(escapeHtml(text)).join("<br>")}</pre>`,
    table({ header, rows }) {
      return [header, ...rows]
        .map((row) => row.map((cell) => this.parser.parseInline(cell.tokens)).join(" | "))
        .map((row) => `<p>${row}</p>`)
        .join("");
    },
    checkbox: ({ checked }) => (checked ? "[x] " : "[ ] "),
    image: () => "",
  },
});

/** The smallest node the editor stores, {"type":"hardBreak"}, takes 20 bytes. */
const MAX_ELEMENTS = MAX_CONTENT_BYTES / 20;

/** True if the result can't fit the storage limit. List items count twice: each holds a paragraph. */
const hasTooManyElements = (html: string) =>
  (html.match(/<[a-z]/gi)?.length ?? 0) + (html.match(/<li\b/gi)?.length ?? 0) > MAX_ELEMENTS;

/** The editor's schema is the sanitiser: scripts and attributes have no place in it. */
export function markdownToContent(source: string): DocContent {
  try {
    const html = markdown.parse(source, { async: false });
    // Building the DOM is quadratic, so find out before it rather than after.
    if (hasTooManyElements(html)) throw new ImportError("TOO_LARGE");
    return generateJSON(html, editorExtensions) as DocContent;
  } catch (error) {
    // Both libraries recurse, so deep nesting overflows the stack.
    if (error instanceof RangeError) throw new ImportError("TOO_DEEP");
    throw error;
  }
}
