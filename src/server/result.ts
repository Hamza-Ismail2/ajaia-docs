export type ErrorCode = "NOT_FOUND" | "FORBIDDEN" | "INVALID";

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: ErrorCode; message: string };
