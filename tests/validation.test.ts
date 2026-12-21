import { describe, expect, it } from "vitest";
import {
  contentSchema,
  emailSchema,
  MAX_CONTENT_BYTES,
  MAX_TITLE_LENGTH,
  titleSchema,
} from "@/lib/validation";

const byteLength = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value)).length;

const docWithText = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

const EMPTY_TEXT_DOC_BYTES = byteLength(docWithText(""));

const docOfBytes = (bytes: number) =>
  docWithText("a".repeat(bytes - EMPTY_TEXT_DOC_BYTES));

describe("titleSchema", () => {
  it("trims surrounding whitespace", () => {
    const result = titleSchema.safeParse(" \t My document \n");
    expect(result.success).toBe(true);
    expect(result.data).toBe("My document");
  });

  it.each([1, MAX_TITLE_LENGTH])("accepts a title of %i characters", (length) => {
    const title = "a".repeat(length);
    const result = titleSchema.safeParse(title);
    expect(result.success).toBe(true);
    expect(result.data).toBe(title);
  });

  it("measures length after trimming", () => {
    const title = "a".repeat(MAX_TITLE_LENGTH);
    const result = titleSchema.safeParse(`  ${title}  `);
    expect(result.success).toBe(true);
    expect(result.data).toBe(title);
  });

  it.each([
    ["an empty title", ""],
    ["a whitespace-only title", " \t\n "],
    ["a title one character over the limit", "a".repeat(MAX_TITLE_LENGTH + 1)],
    ["a number", 42],
    ["null", null],
    ["a missing title", undefined],
  ])("rejects %s", (_name, input) => {
    expect(titleSchema.safeParse(input).success).toBe(false);
  });
});

describe("contentSchema", () => {
  it("returns a doc unchanged, preserving nested nodes, attrs and marks", () => {
    const createDoc = () => ({
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Title" }],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "styled",
                      marks: [
                        { type: "bold" },
                        { type: "link", attrs: { href: "https://example.com" } },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    const result = contentSchema.safeParse(createDoc());
    expect(result.success).toBe(true);
    expect(result.data).toEqual(createDoc());
  });

  it("accepts a doc without a content array", () => {
    const result = contentSchema.safeParse({ type: "doc" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual({ type: "doc" });
  });

  it.each([
    ["an object of another type", { type: "paragraph", content: [] }],
    ["an object without a type", { content: [] }],
    ["a doc whose content is not an array", { type: "doc", content: "text" }],
    ["null", null],
    ["a string", '{"type":"doc","content":[]}'],
    ["an array", [{ type: "doc", content: [] }]],
  ])("rejects %s", (_name, input) => {
    expect(contentSchema.safeParse(input).success).toBe(false);
  });

  it("accepts a doc of exactly the maximum byte size", () => {
    const doc = docOfBytes(MAX_CONTENT_BYTES);
    expect(byteLength(doc)).toBe(MAX_CONTENT_BYTES);
    expect(contentSchema.safeParse(doc).success).toBe(true);
  });

  it("rejects a doc one byte over the maximum size", () => {
    const doc = docOfBytes(MAX_CONTENT_BYTES + 1);
    expect(byteLength(doc)).toBe(MAX_CONTENT_BYTES + 1);
    expect(contentSchema.safeParse(doc).success).toBe(false);
  });

  it.each([
    ["accented", "é", 2],
    ["emoji", "😀", 4],
  ])(
    "rejects %s text under the limit in characters but over it in bytes",
    (_name, character, bytesPerCharacter) => {
      const doc = docWithText(
        character.repeat(Math.ceil(MAX_CONTENT_BYTES / bytesPerCharacter)),
      );
      expect(JSON.stringify(doc).length).toBeLessThan(MAX_CONTENT_BYTES);
      expect(byteLength(doc)).toBeGreaterThan(MAX_CONTENT_BYTES);
      expect(contentSchema.safeParse(doc).success).toBe(false);
    },
  );
});

describe("emailSchema", () => {
  it.each([
    ["accepts a valid address", "bob@ajaia.test"],
    ["trims and lowercases an address", "  Bob@Ajaia.TEST "],
  ])("%s", (_name, input) => {
    const result = emailSchema.safeParse(input);
    expect(result.success).toBe(true);
    expect(result.data).toBe("bob@ajaia.test");
  });

  it.each([
    ["an address without an @", "not-an-email"],
    ["an address without a domain", "a@"],
    ["an empty address", ""],
    ["a whitespace-only address", "   "],
    ["a missing address", undefined],
  ])("rejects %s", (_name, input) => {
    expect(emailSchema.safeParse(input).success).toBe(false);
  });
});
