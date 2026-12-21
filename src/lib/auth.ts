import { cookies } from "next/headers";
import { resolveUser, type SessionUser } from "@/server/session";
import { userRepo } from "@/server/userRepo";

export const SESSION_COOKIE = "uid";

/** The only way server code learns who the user is. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  return resolveUser(userRepo, cookieStore.get(SESSION_COOKIE)?.value);
}
