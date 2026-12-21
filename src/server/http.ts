import type { ErrorCode } from "./result";

const statusByCode: Record<ErrorCode, number> = {
  INVALID: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  TOO_LARGE: 413,
};

export function errorResponse(error: ErrorCode, message: string): Response {
  return Response.json({ error: message }, { status: statusByCode[error] });
}
