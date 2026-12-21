import { z } from "zod";
import type { Result } from "./result";

export type SessionUser = { id: string; name: string; email: string };

export interface UserRepo {
  findById(id: string): Promise<SessionUser | null>;
  list(): Promise<SessionUser[]>;
}

const signInSchema = z.object({ userId: z.string().min(1) });

export async function resolveUser(
  repo: UserRepo,
  uid: string | undefined,
): Promise<SessionUser | null> {
  return uid ? repo.findById(uid) : null;
}

export async function signIn(
  repo: UserRepo,
  input: unknown,
): Promise<Result<SessionUser>> {
  const parsed = signInSchema.safeParse(input);
  const user = parsed.success
    ? await repo.findById(parsed.data.userId)
    : null;
  return user
    ? { ok: true, value: user }
    : { ok: false, error: "INVALID", message: "Choose one of the listed users." };
}
