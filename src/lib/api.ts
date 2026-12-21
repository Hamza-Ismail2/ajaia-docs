export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export const isNotFound = (error: Error) =>
  error instanceof ApiError && error.status === 404;

export const isSignedOut = (error: Error) =>
  error instanceof ApiError && error.status === 401;

/** Calls our JSON API; throws an Error with a message fit to show the user. */
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; keepalive?: boolean } = {},
): Promise<T> {
  const { method = "GET", body, keepalive } = options;
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      keepalive,
      cache: "no-store",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      data?.error ?? "Something went wrong. Try again.",
      response.status,
    );
  }
  return data as T;
}
