import type { ErrorCode } from "./result";

/* eslint-disable @typescript-eslint/no-unused-vars -- stub for the red step */
export function errorResponse(error: ErrorCode, message: string): Response {
  throw new Error("not implemented");
}
