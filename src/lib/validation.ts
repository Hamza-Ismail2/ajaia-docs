import { z } from "zod";

export const MAX_TITLE_LENGTH = 200;
export const MAX_CONTENT_BYTES = 500 * 1024;

export const titleSchema = z
  .string("Enter a title.")
  .trim()
  .min(1, "Enter a title.")
  .max(MAX_TITLE_LENGTH, `Keep the title under ${MAX_TITLE_LENGTH + 1} characters.`);

/** The size of a value as stored. */
export const byteLength = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value)).length;

/** Checks the envelope only; unknown keys are kept so no user content is lost. */
export const contentSchema = z
  .looseObject(
    { type: z.literal("doc"), content: z.array(z.unknown()).optional() },
    "This isn't a valid document.",
  )
  .refine((doc) => byteLength(doc) <= MAX_CONTENT_BYTES, {
    message: "This document is too large to save (500 KB maximum).",
  });

export type DocContent = z.infer<typeof contentSchema>;

export const emailSchema = z
  .string("Enter an email address.")
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));
