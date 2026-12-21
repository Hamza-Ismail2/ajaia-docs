import { getSchema } from "@tiptap/react";
import { beforeEach, describe, expect, it } from "vitest";
import { editorExtensions } from "@/lib/editorExtensions";
import {
  decodeText,
  markdownToContent,
  splitTitle,
  textToContent,
  titleFromFileName,
} from "@/lib/import";
import { checkImportFile, MAX_IMPORT_BYTES } from "@/lib/importRules";
import { contentSchema } from "@/lib/validation";
import { getDocument, listDocuments } from "@/server/documents";
import { importDocument } from "@/server/importing";
import type { DocumentRepo } from "@/server/repo";
import { createMemoryRepo } from "./fakes/memoryRepo";

const alice = { id: "alice", name: "Alice Owner", email: "alice@ajaia.test" };
const bob = { id: "bob", name: "Bob Reviewer", email: "bob@ajaia.test" };

const failsWith = (error: string, message: string) => ({ ok: false, error, message });

const encode = (text: string) => new TextEncoder().encode(text);

type JsonNode = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string }[];
  content?: JsonNode[];
};

const asNode = (doc: unknown) => doc as JsonNode;

/** The text of a node, with hard breaks as "\n". */
const textOf = (node: JsonNode): string =>
  node.type === "hardBreak" ? "\n" : (node.text ?? (node.content ?? []).map(textOf).join(""));

/** Type and text of each top-level block, e.g. ["paragraph", "Hello"]. */
const blocksOf = (doc: unknown) =>
  (asNode(doc).content ?? []).map((node) => [node.type, textOf(node)]);

/** The marks on the text node that reads exactly `text`; undefined if there is none. */
const marksOn = (doc: unknown, text: string): string[] | undefined => {
  const find = (node: JsonNode): JsonNode | undefined => {
    if (node.text === text) return node;
    for (const child of node.content ?? []) {
      const found = find(child);
      if (found) return found;
    }
  };
  const node = find(asNode(doc));
  return node && (node.marks ?? []).map((mark) => mark.type).sort();
};

const schema = getSchema(editorExtensions);
/** Throws on node types, marks or nesting the editor can't open. */
const expectEditorCanOpen = (doc: unknown) =>
  expect(() => schema.nodeFromJSON(doc).check()).not.toThrow();

const text = (value: string) => ({ type: "text", text: value });
const paragraph = (...content: object[]) => ({ type: "paragraph", content });
const hardBreak = { type: "hardBreak" };
const doc = (...content: object[]) => ({ type: "doc", content });
const item = (value: string) => ({ type: "listItem", content: [paragraph(text(value))] });

describe("checkImportFile", () => {
  it.each([
    ["notes.txt", ".txt"],
    ["notes.md", ".md"],
    ["NOTES.MD", ".md"],
    ["notes.Txt", ".txt"],
  ])("accepts %s and returns the extension %s", (name, extension) => {
    expect(checkImportFile({ name, size: 10 })).toEqual({ ok: true, extension });
  });

  it.each(["report.pdf", "report.docx", "notes", "notes.md.exe"])(
    "returns INVALID for the unsupported file %s",
    (name) => {
      expect(checkImportFile({ name, size: 10 })).toEqual(
        failsWith("INVALID", "Only .txt and .md files can be imported."),
      );
    },
  );

  it("returns INVALID for an empty file", () => {
    expect(checkImportFile({ name: "notes.txt", size: 0 })).toEqual(
      failsWith("INVALID", "This file is empty."),
    );
  });

  it("accepts a file of exactly 1 MB", () => {
    expect(checkImportFile({ name: "notes.txt", size: MAX_IMPORT_BYTES })).toMatchObject({
      ok: true,
    });
  });

  it("returns TOO_LARGE for a file one byte over 1 MB", () => {
    expect(checkImportFile({ name: "notes.txt", size: MAX_IMPORT_BYTES + 1 })).toEqual(
      failsWith("TOO_LARGE", "This file is larger than 1 MB."),
    );
  });
});

describe("decodeText", () => {
  it("decodes UTF-8 accents and emoji", () => {
    expect(decodeText(encode("Café \u{1F680}"))).toBe("Café \u{1F680}");
  });

  it("strips a leading UTF-8 byte order mark", () => {
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x48, 0x69]))).toBe("Hi");
  });

  it.each([
    ["invalid UTF-8", [0x48, 0x69, 0xc3, 0x28]],
    ["UTF-16 LE with a byte order mark", [0xff, 0xfe, 0x48, 0x00]],
    ["UTF-16 BE with a byte order mark", [0xfe, 0xff, 0x00, 0x48]],
    ["text containing a NUL byte", [0x48, 0x00, 0x69]],
  ])("returns null for %s", (_, bytes) => {
    expect(decodeText(new Uint8Array(bytes))).toBeNull();
  });
});

describe("titleFromFileName", () => {
  it.each([
    ["drops the extension", "Plan.txt", "Plan"],
    ["drops only the last extension", "Q3.plan.md", "Q3.plan"],
    ["trims surrounding spaces", "  Plan .md", "Plan"],
    ["falls back when only an extension is given", ".md", "Untitled document"],
    ["falls back when only spaces are left", "  .txt", "Untitled document"],
    ["turns hyphens into spaces and starts with a capital", "project-notes.md", "Project notes"],
    ["turns underscores into spaces", "meeting__notes_v2.txt", "Meeting notes v2"],
    ["keeps the hyphens of a date", "2026-12-21-standup.md", "2026-12-21 standup"],
    ["leaves hyphens in a name that already has spaces", "well-known facts.txt", "Well-known facts"],
    ["keeps a name's own capitals", "iPhone-tips.md", "iPhone tips"],
    ["falls back when only separators are left", "--_.md", "Untitled document"],
  ])("%s", (_, name, title) => {
    expect(titleFromFileName(name)).toBe(title);
  });

  it("cuts the title to 200 characters", () => {
    expect(titleFromFileName(`${"A".repeat(250)}.txt`)).toBe("A".repeat(200));
  });

  it("never cuts an emoji in half", () => {
    expect(titleFromFileName(`${"A".repeat(199)}\u{1F680}.txt`)).toBe("A".repeat(199));
  });
});

describe("splitTitle", () => {
  const split = (markdown: string) => {
    const { title, content } = splitTitle(markdownToContent(markdown));
    return [title, blocksOf(content)];
  };

  it("takes a leading level 1 heading out of the body", () => {
    expect(split("# Road *map*\n\nBody\n\n# Later")).toEqual([
      "Road map",
      [
        ["paragraph", "Body"],
        ["heading", "Later"],
      ],
    ]);
  });

  it.each([
    ["a level 2 heading", "## Two\n\nBody"],
    ["a paragraph before the heading", "Intro\n\n# One"],
    ["an empty heading", "#\n\nBody"],
  ])("finds no title in a document starting with %s", (_, markdown) => {
    expect(split(markdown)).toEqual([null, blocksOf(markdownToContent(markdown))]);
  });

  it("finds the title below a logo, which is dropped", () => {
    expect(split("![logo](a.png)\n\n# Title\n\nBody")).toEqual([
      "Title",
      [["paragraph", "Body"]],
    ]);
  });

  it("leaves an empty paragraph when the heading was everything", () => {
    const { title, content } = splitTitle(markdownToContent("# Only"));
    expect(title).toBe("Only");
    expect(content).toEqual(doc({ type: "paragraph" }));
  });

  it("puts a title with a line break on one line", () => {
    expect(split("# One<br>Two\n\nBody")).toEqual(["One Two", [["paragraph", "Body"]]]);
  });

  it("keeps a heading that is too long for a title in the body, so no text is lost", () => {
    const long = "A".repeat(201);
    expect(split(`# ${long}\n\nBody`)).toEqual([
      "A".repeat(200),
      [
        ["heading", long],
        ["paragraph", "Body"],
      ],
    ]);
  });
});

describe("textToContent", () => {
  it.each([
    ["one blank line", "One\n\nTwo"],
    ["several blank lines", "One\n\n\n\nTwo"],
    ["a line with only spaces", "One\n   \nTwo"],
  ])("separates paragraphs at %s", (_, input) => {
    expect(textToContent(input)).toEqual(doc(paragraph(text("One")), paragraph(text("Two"))));
  });

  it("turns a single line break into a hard break", () => {
    expect(textToContent("One\nTwo")).toEqual(doc(paragraph(text("One"), hardBreak, text("Two"))));
  });

  it("adds nothing for blank lines at the start and end", () => {
    expect(textToContent("\n\nOne\n\n")).toEqual(doc(paragraph(text("One"))));
  });

  it("converts CRLF line endings the same as LF", () => {
    const lf = "One\nTwo\n\nThree\n";
    const result = textToContent(lf.replaceAll("\n", "\r\n"));
    expect(result).toEqual(textToContent(lf));
    expect(result).toEqual(
      doc(paragraph(text("One"), hardBreak, text("Two")), paragraph(text("Three"))),
    );
  });

  it.each(["<b>x</b> & # y", "# Not a heading", "**not bold**", "- not a list"])(
    "keeps %s as literal text",
    (input) => {
      expect(textToContent(input)).toEqual(doc(paragraph(text(input))));
    },
  );
});

describe("markdownToContent", () => {
  it.each([
    ["#", 1],
    ["##", 2],
    ["###", 3],
  ])("turns %s into a level %i heading", (hashes, level) => {
    expect(markdownToContent(`${hashes} Title`)).toMatchObject(
      doc({ type: "heading", attrs: { level }, content: [text("Title")] }),
    );
  });

  it("marks bold and italic text", () => {
    const result = markdownToContent("Some **strong** and *slanted* words");
    expect(blocksOf(result)).toEqual([["paragraph", "Some strong and slanted words"]]);
    expect(marksOn(result, "strong")).toEqual(["bold"]);
    expect(marksOn(result, "slanted")).toEqual(["italic"]);
  });

  it.each([
    ["bullet", "- One\n- Two", "bulletList"],
    ["numbered", "1. One\n2. Two", "orderedList"],
  ])("converts a %s list", (_, markdown, type) => {
    expect(markdownToContent(markdown)).toMatchObject(
      doc({ type, content: [item("One"), item("Two")] }),
    );
  });

  it("nests a list inside its parent item", () => {
    expect(markdownToContent("- Parent\n  - Child")).toMatchObject(
      doc({
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [
              paragraph(text("Parent")),
              { type: "bulletList", content: [item("Child")] },
            ],
          },
        ],
      }),
    );
  });

  it("converts CRLF line endings the same as LF", () => {
    const lf = "# Title\n\nBody\n\n- One\n- Two\n\n```\na\nb\n```\n";
    const result = markdownToContent(lf.replaceAll("\n", "\r\n"));
    expect(result).toEqual(markdownToContent(lf));
    expect(blocksOf(result)).toEqual([
      ["heading", "Title"],
      ["paragraph", "Body"],
      ["bulletList", "OneTwo"],
      ["paragraph", "a\nb"],
    ]);
  });

  it("strips a script and its code but keeps the text around it", () => {
    const result = markdownToContent("Before\n\n<script>alert(1)</script>\n\nAfter");
    expect(blocksOf(result)).toEqual([
      ["paragraph", "Before"],
      ["paragraph", "After"],
    ]);
  });

  it("leaves nothing behind from an inline event handler", () => {
    const result = markdownToContent('<p onclick="alert(1)">Click</p>');
    expect(blocksOf(result)).toEqual([["paragraph", "Click"]]);
    expect(JSON.stringify(result)).not.toMatch(/onclick|alert/);
  });

  it.each([
    ["a placeholder", "Run cmd <file> now", "Run cmd <file> now"],
    ["a generic type", "Use Map<String, Integer> and List<T> here", "Use Map<String, Integer> and List<T> here"],
    ["a tag that would hide its text", "One <title> two", "One <title> two"],
    ["a placeholder on its own line", "<your-name>", "<your-name>"],
    ["an unclosed script", "<script>\nrest of file", "<script> rest of file"],
    ["an unclosed comment", "<!-- note\nrest of file", "<!-- note rest of file"],
  ])("keeps %s as literal text", (_, markdown, expected) => {
    const result = markdownToContent(markdown);
    expect(blocksOf(result)).toEqual([["paragraph", expected]]);
    expectEditorCanOpen(result);
  });

  it("strips a script inside a sentence", () => {
    const result = markdownToContent("One <script>alert(1)</script>two");
    expect(blocksOf(result)).toEqual([["paragraph", "One two"]]);
  });

  it("keeps the formatting of ordinary HTML tags", () => {
    const result = markdownToContent("One <b>two</b><br>three");
    expect(blocksOf(result)).toEqual([["paragraph", "One two\nthree"]]);
    expect(marksOn(result, "two")).toEqual(["bold"]);
  });

  it("separates the cells of an HTML table", () => {
    const result = markdownToContent(
      "<table><tr><th>A</th><th>B</th></tr>\n<tr><td>1</td> <td>2</td></tr></table>",
    );
    expect(blocksOf(result)).toEqual([
      ["paragraph", "A | B"],
      ["paragraph", "1 | 2"],
    ]);
  });

  it.each([
    ["a link", "See [our site](https://example.com) today", "See our site (https://example.com) today"],
    ["a link with formatted text", "[**our** site](https://a.test)", "our site (https://a.test)"],
    ["a link with & in its URL", "[q](https://a.test/?a=1&b=2)", "q (https://a.test/?a=1&b=2)"],
    ["a reference link", "[our site][1]\n\n[1]: https://a.test", "our site (https://a.test)"],
    ["an HTML link", 'See <a class="x" href="https://a.test">our site</a>', "See our site (https://a.test)"],
    ["an HTML link that is never closed", "See <a href=https://a.test>our site", "See our site (https://a.test)"],
    ["a linked image", "[![logo](a.png)](https://a.test)", "https://a.test"],
    ["a bare URL, once", "See https://a.test today", "See https://a.test today"],
    ["a URL in brackets, once", "See <https://a.test>", "See https://a.test"],
    ["a bare www address, once", "See www.a.test today", "See www.a.test today"],
    ["an email address, once", "Ask <me@a.test>", "Ask me@a.test"],
    ["a link whose text is its URL, once", "[https://a.test](https://a.test)", "https://a.test"],
    ["a link without a URL", "[text]()", "text"],
  ])("keeps the text and URL of %s", (_, markdown, expected) => {
    const result = markdownToContent(markdown);
    expect(blocksOf(result)).toEqual([["paragraph", expected]]);
    expectEditorCanOpen(result);
  });

  it("keeps every line of a code block in one paragraph", () => {
    const result = markdownToContent("```js\nconst a = 1;\nconst b = 2;\n```");
    expect(blocksOf(result)).toEqual([["paragraph", "const a = 1;\nconst b = 2;"]]);
    expectEditorCanOpen(result);
  });

  it("keeps the indentation of a code block", () => {
    const result = markdownToContent("```\nif a:\n    b\n```");
    expect(blocksOf(result)).toEqual([["paragraph", "if a:\n    b"]]);
  });

  it("keeps HTML inside a code block as literal text", () => {
    const code = "<b>x</b>\n<script>y()</script>";
    const result = markdownToContent(`\`\`\`html\n${code}\n\`\`\``);
    expect(blocksOf(result)).toEqual([["paragraph", code]]);
    expectEditorCanOpen(result);
  });

  it.each([
    ["inline code", "Run `npm test` now", "Run npm test now"],
    ["inline code containing HTML", "Use `<b>` here", "Use <b> here"],
    ["strikethrough", "An ~~old~~ plan", "An old plan"],
  ])("keeps the text of %s", (_, markdown, expected) => {
    const result = markdownToContent(markdown);
    expect(blocksOf(result)).toEqual([["paragraph", expected]]);
    expectEditorCanOpen(result);
  });

  it("turns a blockquote into plain paragraphs", () => {
    const result = markdownToContent("> First\n>\n> Second");
    expect(blocksOf(result)).toEqual([
      ["paragraph", "First"],
      ["paragraph", "Second"],
    ]);
    expectEditorCanOpen(result);
  });

  it("turns each table row into a paragraph, header included", () => {
    const result = markdownToContent("| Name | Role |\n| --- | --- |\n| Ann | Lead |\n| Ben | Dev |");
    expect(blocksOf(result)).toEqual([
      ["paragraph", "Name | Role"],
      ["paragraph", "Ann | Lead"],
      ["paragraph", "Ben | Dev"],
    ]);
    expectEditorCanOpen(result);
  });

  it.each(["####", "#####", "######"])("turns a %s heading into a paragraph", (hashes) => {
    const result = markdownToContent(`${hashes} Detail`);
    expect(blocksOf(result)).toEqual([["paragraph", "Detail"]]);
    expectEditorCanOpen(result);
  });

  it("keeps task list checkboxes as text", () => {
    const result = markdownToContent("- [x] done\n- [ ] todo");
    const [list] = asNode(result).content ?? [];
    expect(list.type).toBe("bulletList");
    expect(list.content?.map(textOf)).toEqual(["[x] done", "[ ] todo"]);
    expectEditorCanOpen(result);
  });

  it("drops an image and its alt text but keeps the text around it", () => {
    const result = markdownToContent("Before ![secret alt](https://example.com/a.png) after");
    expect(textOf(asNode(result))).toMatch(/^Before\s+after$/);
    expect(JSON.stringify(result)).not.toMatch(/secret alt|example\.com/);
    expectEditorCanOpen(result);
  });

  it.each([
    ["only an image", "![alt](a.png)"],
    ["only a script", "<script>alert(1)</script>"],
    ["only a horizontal rule", "---"],
  ])("returns a valid document with at least one block for %s", (_, markdown) => {
    const result = markdownToContent(markdown);
    expect(contentSchema.safeParse(result).success).toBe(true);
    expect(asNode(result).content?.length).toBeGreaterThanOrEqual(1);
    expect(textOf(asNode(result))).toBe("");
    expectEditorCanOpen(result);
  });
});

describe("importDocument", () => {
  let repo: DocumentRepo;

  beforeEach(() => {
    repo = createMemoryRepo([alice, bob]);
  });

  const importAs = (name: string, content: string | Uint8Array) =>
    importDocument(repo, alice.id, {
      name,
      bytes: typeof content === "string" ? encode(content) : content,
    });

  /** Imports a file that must succeed and returns its id. */
  const importedId = async (name: string, content: string) => {
    const result = await importAs(name, content);
    if (!result.ok) throw new Error(`Import failed: ${result.message}`);
    return result.value.id;
  };

  const ownedByAlice = async () => (await listDocuments(repo, alice.id)).owned;

  it("returns the id and title of the new document", async () => {
    const result = await importAs("Q3 plan.txt", "Hello");
    const [created] = await ownedByAlice();
    expect(result).toEqual({ ok: true, value: { id: created.id, title: "Q3 plan" } });
  });

  it("makes the uploader the owner", async () => {
    const id = await importedId("Plan.txt", "Hello");
    expect(await getDocument(repo, alice.id, id)).toMatchObject({
      ok: true,
      value: { id, title: "Plan", isOwner: true },
    });
  });

  it("stores a .txt file's text without reading it as Markdown", async () => {
    const id = await importedId("Plan.txt", "# One\n\nTwo");
    expect((await repo.findById(id))?.content).toEqual(
      doc(paragraph(text("# One")), paragraph(text("Two"))),
    );
  });

  it.each(["Plan.md", "PLAN.MD"])("converts %s as Markdown", async (name) => {
    const id = await importedId(name, "## One\n\nTwo");
    expect(blocksOf((await repo.findById(id))?.content)).toEqual([
      ["heading", "One"],
      ["paragraph", "Two"],
    ]);
  });

  it("titles a Markdown document after its first heading and removes it from the body", async () => {
    const result = await importAs("roadmap-v3.md", "# Product roadmap\n\nBody");
    expect(result).toMatchObject({ ok: true, value: { title: "Product roadmap" } });
    const [created] = await ownedByAlice();
    expect(created.title).toBe("Product roadmap");
    expect(blocksOf((await repo.findById(created.id))?.content)).toEqual([["paragraph", "Body"]]);
  });

  it("titles a Markdown document without such a heading after its file", async () => {
    expect(await importAs("project-notes.md", "## Goals")).toMatchObject({
      ok: true,
      value: { title: "Project notes" },
    });
  });

  it("states a converted size over 1 MB in megabytes", async () => {
    expect(await importAs("a.txt", "a\n\n".repeat(20_000))).toMatchObject({
      message: "This file is 1.1 MB once converted. A document can hold 500 KB at most.",
    });
  });

  it("states the converted size when it is over the limit", async () => {
    expect(await importAs("a.txt", "a".repeat(600 * 1024))).toEqual(
      failsWith(
        "TOO_LARGE",
        "This file is 601 KB once converted. A document can hold 500 KB at most.",
      ),
    );
  });

  it("returns NOT_FOUND when another user opens the imported document", async () => {
    const id = await importedId("Plan.txt", "Hello");
    expect(await getDocument(repo, bob.id, id)).toMatchObject({ ok: false, error: "NOT_FOUND" });
  });

  it.each([
    [
      "INVALID for an unsupported extension",
      "report.pdf",
      encode("Hello"),
      failsWith("INVALID", "Only .txt and .md files can be imported."),
    ],
    [
      "INVALID for an empty file",
      "a.txt",
      new Uint8Array(),
      failsWith("INVALID", "This file is empty."),
    ],
    [
      "INVALID for a .txt file with only whitespace",
      "a.txt",
      encode(" \r\n\t\n "),
      failsWith("INVALID", "This file is empty."),
    ],
    [
      "INVALID for a .md file with only whitespace",
      "a.md",
      encode(" \n\n "),
      failsWith("INVALID", "This file is empty."),
    ],
    [
      "INVALID for a file with only a byte order mark",
      "a.txt",
      new Uint8Array([0xef, 0xbb, 0xbf]),
      failsWith("INVALID", "This file is empty."),
    ],
    [
      "TOO_LARGE for a file over 1 MB",
      "a.txt",
      new Uint8Array(MAX_IMPORT_BYTES + 1).fill(0x61),
      failsWith("TOO_LARGE", "This file is larger than 1 MB."),
    ],
    [
      "INVALID for a file that isn't UTF-8 text",
      "a.txt",
      new Uint8Array([0xff, 0xfe, 0x48, 0x00]),
      failsWith("INVALID", "This file isn't plain UTF-8 text."),
    ],
    [
      "TOO_LARGE for content over the 500 KB storage limit",
      "a.txt",
      new Uint8Array(900 * 1024).fill(0x61),
      { ok: false, error: "TOO_LARGE", message: expect.stringContaining("500 KB") },
    ],
  ])("returns %s and creates nothing", async (_, name, bytes, failure) => {
    expect(await importAs(name, bytes)).toEqual(failure);
    expect(await ownedByAlice()).toEqual([]);
  });

  it("returns INVALID for Markdown nested too deeply to convert", async () => {
    expect(await importAs("a.md", `${">".repeat(20_000)} x`)).toEqual(
      failsWith("INVALID", "This file is nested too deeply to import."),
    );
    expect(await ownedByAlice()).toEqual([]);
  });

  it("reads a Windows Markdown file that starts with a byte order mark", async () => {
    const id = await importedId("Plan.md", "\uFEFF## One\r\n\r\nTwo\r\n");
    expect(blocksOf((await repo.findById(id))?.content)).toEqual([
      ["heading", "One"],
      ["paragraph", "Two"],
    ]);
  });

  // The parser pads every row to the header's width, so a small file can fill the memory.
  it.each([
    ["|x|", "|x|\n"],
    ["|-|, which looks like a new header", "|-|\n|x|\n"],
    ["a non-breaking space, which looks blank", "\u00A0\n|x|\n"],
  ])("rejects a table expanding to millions of cells before parsing it: %s", async (_, rows) => {
    const body = rows.repeat(8_000 / rows.split("\n").length);
    const wide = `|${"a|".repeat(1_000)}\n|${"-|".repeat(1_000)}\n${body}`;
    const started = performance.now();
    expect(await importAs("a.md", wide)).toMatchObject({ ok: false, error: "TOO_LARGE" });
    expect(performance.now() - started).toBeLessThan(300);
  }, 30_000);

  it("handles a very long line of dashes without slowing down", async () => {
    const started = performance.now();
    expect(await importAs("a.md", `${"-".repeat(200_000)}x`)).toMatchObject({ ok: true });
    expect(performance.now() - started).toBeLessThan(2_000);
  }, 60_000);

  it("rejects a huge list without spending seconds converting it", async () => {
    const started = performance.now();
    expect(await importAs("a.md", "- item\n".repeat(30_000))).toMatchObject({
      ok: false,
      error: "TOO_LARGE",
    });
    expect(performance.now() - started).toBeLessThan(2_000);
  }, 30_000);
});
