import { describe, expect, it } from "vitest";
import { describeLength } from "@/lib/wordCount";

const words = (count: number) => Array(count).fill("word").join(" ");

describe("describeLength", () => {
  it.each([
    ["nothing for an empty document", " \n\n ", ""],
    ["one word", "Hello", "1 word · 1 min read"],
    ["words across lines and repeated spaces", "One  two\nthree\n\nfour", "4 words · 1 min read"],
    ["no words for punctuation on its own", "One – two & three", "3 words · 1 min read"],
    ["a contraction or hyphenated word as one", "Don't re-read it", "3 words · 1 min read"],
    ["accents and digits", "Übung 42 naïve", "3 words · 1 min read"],
    ["a thousands separator and whole minutes, rounded up", words(1284), "1,284 words · 6 min read"],
  ])("gives %s", (_, text, expected) => {
    expect(describeLength(text)).toBe(expected);
  });
});
