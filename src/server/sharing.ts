import { z } from "zod";
import { canManage } from "@/lib/access";
import { emailSchema } from "@/lib/validation";
import { findVisible, forbidden, invalid, notFound } from "./documents";
import type { DocumentRepo } from "./repo";
import type { Result } from "./result";

export type Share = { userId: string; name: string; email: string };

const shareSchema = z.object({ email: emailSchema });

const refuse = (message: string) =>
  ({ ok: false, error: "INVALID", message }) as const;

/** Sharing again with someone who has access succeeds and changes nothing. */
export async function shareDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
  input: unknown,
): Promise<Result<Share>> {
  const found = await findVisible(repo, userId, documentId);
  if (!found.ok) return found;
  if (!canManage(userId, found.value)) return forbidden("share");

  const parsed = shareSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const person = await repo.findUserByEmail(parsed.data.email);
  if (!person) return refuse("No user with that email.");
  if (person.id === userId) return refuse("You already own this document.");

  const added = await repo.addShare(documentId, person.id);
  if (!added) return notFound; // Deleted since the check above.
  return {
    ok: true,
    value: { userId: person.id, name: person.name, email: person.email },
  };
}

export async function unshareDocument(
  repo: DocumentRepo,
  userId: string,
  documentId: string,
  shareUserId: string,
): Promise<Result<null>> {
  const found = await findVisible(repo, userId, documentId);
  if (!found.ok) return found;
  if (!canManage(userId, found.value)) {
    return forbidden("change who has access to");
  }

  await repo.removeShare(documentId, shareUserId);
  return { ok: true, value: null };
}
