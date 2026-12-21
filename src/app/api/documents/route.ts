import { createDocument, listDocuments } from "@/server/documents";
import { readJson, respond } from "@/server/handler";
import { documentRepo } from "@/server/repo";

export async function GET() {
  return respond(async (userId) => ({
    ok: true,
    value: await listDocuments(documentRepo, userId),
  }));
}

export async function POST(request: Request) {
  return respond(
    async (userId) =>
      createDocument(documentRepo, userId, await readJson(request)),
    201,
  );
}
