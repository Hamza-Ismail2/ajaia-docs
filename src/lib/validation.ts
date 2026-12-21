import { z } from "zod";

export type DocContent = { type: "doc"; content?: unknown[] };

export const MAX_TITLE_LENGTH = 200;
export const MAX_CONTENT_BYTES = 500 * 1024;

const notImplemented = () => {
  throw new Error("not implemented");
};

export const titleSchema: z.ZodType<string> = z
  .unknown()
  .transform(notImplemented);
export const contentSchema: z.ZodType<DocContent> = z
  .unknown()
  .transform(notImplemented);
export const emailSchema: z.ZodType<string> = z
  .unknown()
  .transform(notImplemented);
