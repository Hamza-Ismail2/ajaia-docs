import type { Result } from "./result";

export type SessionUser = { id: string; name: string; email: string };

export interface UserRepo {
  findById(id: string): Promise<SessionUser | null>;
  list(): Promise<SessionUser[]>;
}

/* eslint-disable @typescript-eslint/no-unused-vars -- stubs for the red step */
export async function resolveUser(
  repo: UserRepo,
  uid: string | undefined,
): Promise<SessionUser | null> {
  throw new Error("not implemented");
}

export async function signIn(
  repo: UserRepo,
  input: unknown,
): Promise<Result<SessionUser>> {
  throw new Error("not implemented");
}
