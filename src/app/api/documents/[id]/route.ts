import {
  deleteDocument,
  getDocument,
  updateDocument,
} from "@/server/documents";
import { readJson, respond } from "@/server/handler";
import { documentRepo } from "@/server/repo";

type Context = RouteContext<"/api/documents/[id]">;

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  return respond((userId) => getDocument(documentRepo, userId, id));
}

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  return respond(async (userId) =>
    updateDocument(documentRepo, userId, id, await readJson(request)),
  );
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  return respond((userId) => deleteDocument(documentRepo, userId, id));
}
