import { MAX_IMPORT_BYTES } from "@/lib/importRules";
import { respond } from "@/server/handler";
import { importDocument } from "@/server/importing";
import { documentRepo } from "@/server/repo";

// The form around the file takes a little space of its own.
const MAX_REQUEST_BYTES = MAX_IMPORT_BYTES + 16 * 1024;

export async function POST(request: Request) {
  return respond(async (userId) => {
    // Refused before reading, so a huge upload isn't held in memory.
    if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) {
      return {
        ok: false,
        error: "TOO_LARGE",
        message: "This file is larger than 1 MB.",
      };
    }
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) {
      return { ok: false, error: "INVALID", message: "Choose a file to import." };
    }
    return importDocument(documentRepo, userId, {
      name: file.name,
      bytes: new Uint8Array(await file.arrayBuffer()),
    });
  }, 201);
}
