import { getCurrentUser } from "@/lib/auth";
import { errorResponse } from "./http";
import type { Result } from "./result";

/** Runs a service as the signed-in user and turns its Result into a response. */
export async function respond<T>(
  run: (userId: string) => Promise<Result<T>>,
  successStatus = 200,
): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return errorResponse("UNAUTHENTICATED", "You're signed out. Reload the page to sign in.");

    const result = await run(user.id);
    if (!result.ok) return errorResponse(result.error, result.message);
    return result.value === null
      ? new Response(null, { status: 204 })
      : Response.json(result.value, { status: successStatus });
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "Something went wrong. Try again." },
      { status: 500 },
    );
  }
}

/** Malformed JSON becomes null, which every input schema rejects. */
export const readJson = (request: Request): Promise<unknown> =>
  request.json().catch(() => null);
