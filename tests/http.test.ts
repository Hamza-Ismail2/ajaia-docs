import { describe, expect, it } from "vitest";
import { errorResponse } from "@/server/http";
import type { ErrorCode } from "@/server/result";

// A Record so that adding an ErrorCode without a status fails the typecheck.
const statusByCode: Record<ErrorCode, number> = {
  INVALID: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  TOO_LARGE: 413,
};

const cases = Object.entries(statusByCode) as [ErrorCode, number][];

describe("errorResponse", () => {
  it.each(cases)("maps %s to %i with only the message in a JSON body", async (code, status) => {
    const message = "Something the user can read";

    const response = errorResponse(code, message);

    expect(response.status).toBe(status);
    expect(response.headers.get("content-type")).toMatch(/^application\/json\b/);
    expect(await response.json()).toStrictEqual({ error: message });
  });
});
