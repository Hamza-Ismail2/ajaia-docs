import { generateJSON } from "@tiptap/html/server";
import { Marked } from "marked";
import { editorExtensions } from "./editorExtensions";
import { MAX_TITLE_LENGTH, type DocContent } from "./validation";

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

const cutTitle = (title: string) =>
  title.slice(0, MAX_TITLE_LENGTH).replace(/[\ud800-\udbff]$/, ""); // Never half an emoji.

/** "project-notes.md" becomes "Project notes". */
export function titleFromFileName(name: string): string {
  let title = name.replace(/\.[^.]*$/, "").trim();
  // A name with spaces was written for people; its hyphens are meant.
  if (!/\s/.test(title)) title = title.replace(/(?<!\d)[-_]+|[-_]+(?!\d)/g, " ").trim();
  // Leaves names like "iPhone" alone.
  title = title.replace(/^\p{Ll}+(?!\p{L})/u, (word) => word[0].toUpperCase() + word.slice(1));
  return cutTitle(title) || "Untitled document";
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

/** The editor has no links, so the address follows the text. Both are HTML. */
const withAddress = (label: string, href: string) => {
  if (!href) return label;
  return label.trim() ? `${label} (${href})` : href;
};

/**
 * Only what the editor's schema would mangle needs a renderer. For everything
 * else it doesn't support (quotes, small headings), the schema already keeps
 * the text and drops the formatting.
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
    link({ raw, text, href, tokens }) {
      const label = this.parser.parseInline(tokens);
      // A bare address is its own text.
      return raw.startsWith("[") && text !== href ? withAddress(label, escapeHtml(href)) : label;
    },
  },
});

/** HTML that people write inside Markdown for formatting. Anything else is text. */
const HTML_TAGS =
  "a|abbr|address|article|aside|b|big|blockquote|br|caption|center|cite|code|dd|del|details|dfn|div|dl|dt|em|figcaption|figure|font|footer|h[1-6]|header|hr|i|img|ins|kbd|li|main|mark|nav|ol|p|pre|q|s|samp|section|small|span|strike|strong|sub|summary|sup|table|tbody|td|tfoot|th|thead|tr|tt|u|ul|var";
const NOT_A_TAG = new RegExp(`<(?!/?(?:${HTML_TAGS})(?=[\\s/>])[^<>]*>)`, "gi");

/** Removes blocks that are closed. An unclosed one would take the rest of the file with it. */
const removeClosed = (html: string, block: RegExp) =>
  html.replace(block, (match, end) => (end ? "" : match));

/** Writes the address of raw HTML links after their text, even if a link isn't closed. */
function keepAddresses(html: string): string {
  let pending = "";
  const flush = () => {
    const address = pending && ` (${pending})`;
    pending = "";
    return address;
  };
  const result = html.replace(
    /<a\s([^<>]*)>|<\/(?:a|p|li|div|h[1-6])>/gi,
    (tag, attributes?: string) => {
      const address = flush();
      if (attributes === undefined) return address + tag;
      const href = /(?:^|\s)href=(?:"([^"]*)"|'([^']*)'|([^\s"']+))/i.exec(attributes);
      pending = href?.[1] ?? href?.[2] ?? href?.[3] ?? "";
      return address;
    },
  );
  return result + flush();
}

/**
 * Makes raw HTML safe for the schema, which silently drops tags it doesn't
 * know: "<file>" or "List<T>" in someone's notes has to survive as text.
 */
function keepRawText(html: string): string {
  const visible = [
    /<script(?=[\s/>])[^]*?(<\/script>|$)/gi,
    /<style(?=[\s/>])[^]*?(<\/style>|$)/gi,
    /<!--[^]*?(-->|$)/g,
  ].reduce(removeClosed, html);
  return keepAddresses(visible)
    .replace(NOT_A_TAG, "&lt;")
    // A table becomes one paragraph per row, like a Markdown table.
    .replace(/<\/t[dh]>\s*<t[dh](?=[\s>])/gi, "</span> | <span")
    .replace(/(<\/?)t[dh](?=[\s>])/gi, "$1span")
    .replace(/(<\/?)(?:table|thead|tbody|tfoot|tr)(?=[\s>])/gi, "$1div");
}

// Caps on work, well above what fits the storage limit. Building the DOM gets
// quadratically slower with the number of elements, and each table row is padded to the
// width of the header, so a small file can ask for gigabytes.
const MAX_ELEMENTS = 25_000;
const MAX_TABLE_CELLS = 100_000;

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

/** List items count twice, because each holds a paragraph. Escaped brackets cost as much as a tag. */
const countElements = (html: string) =>
  count(html, /<[a-z]|&lt;/gi) + count(html, /<li\b/gi);

/** At least as many cells as the tables will have, found without parsing them. */
function countTableCells(source: string): number {
  let cells = 0;
  let columns = 0;
  for (const line of toLines(source)) {
    if (/^[ \t>]*$/.test(line)) columns = 0;
    // A line of dashes starts a table, or is a row of the one it's in.
    if (/^[\s>|:-]+$/.test(line) && line.includes("-")) {
      columns = Math.max(columns, count(line, /\|/g) + 1);
    }
    cells += columns;
  }
  return cells;
}

/** The editor's schema is the sanitiser: scripts and attributes have no place in it. */
export function markdownToContent(source: string): DocContent {
  try {
    if (countTableCells(source) > MAX_TABLE_CELLS) throw new ImportError("TOO_LARGE");
    const html = keepRawText(markdown.parse(source, { async: false }));
    if (countElements(html) > MAX_ELEMENTS) throw new ImportError("TOO_LARGE");
    return generateJSON(html, editorExtensions) as DocContent;
  } catch (error) {
    // Both libraries recurse, so deep nesting overflows the stack.
    if (error instanceof RangeError) throw new ImportError("TOO_DEEP");
    throw error;
  }
}

type Node = { type: string; text?: string; attrs?: { level?: number }; content?: Node[] };

const textOf = (node: Node): string =>
  node.type === "hardBreak" ? " " : (node.text ?? (node.content ?? []).map(textOf).join(""));

/** Takes a leading level 1 heading out of the content, to be the title. */
export function splitTitle(content: DocContent): { title: string | null; content: DocContent } {
  const blocks = (content.content ?? []) as Node[];
  // A logo above the heading is dropped and leaves an empty paragraph.
  const start = blocks.findIndex((block) => block.type !== "paragraph" || textOf(block).trim());
  const [first, ...rest] = blocks.slice(Math.max(start, 0));
  const isTitle = first?.type === "heading" && first.attrs?.level === 1;
  const text = isTitle ? textOf(first).replace(/\s+/g, " ").trim() : "";
  if (!text) return { title: null, content };

  // Too long for a title: the heading stays, or its end would be lost.
  if (text.length > MAX_TITLE_LENGTH) return { title: cutTitle(text), content };
  return {
    title: text,
    content: { ...content, content: rest.length > 0 ? rest : [{ type: "paragraph" }] },
  };
}
