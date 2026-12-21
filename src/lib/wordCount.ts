const WORDS_PER_MINUTE = 230;

/** For example "1,284 words · 6 min read"; empty if there are no words. */
export function describeLength(text: string): string {
  const count = text.split(/\s+/).filter((part) => /[\p{L}\p{N}]/u.test(part)).length;
  if (count === 0) return "";
  const minutes = Math.ceil(count / WORDS_PER_MINUTE);
  return `${count.toLocaleString("en-US")} ${count === 1 ? "word" : "words"} · ${minutes} min read`;
}
