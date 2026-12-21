export type ErrorCode =
  | "INVALID"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "TOO_LARGE";

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: ErrorCode; message: string };
