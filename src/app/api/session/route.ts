import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/auth";
import { errorResponse } from "@/server/http";
import { signIn } from "@/server/session";
import { userRepo } from "@/server/userRepo";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = await signIn(userRepo, body);
  if (!result.ok) return errorResponse(result.error, result.message);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, result.value.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return Response.json({ user: result.value });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  return new Response(null, { status: 204 });
}
