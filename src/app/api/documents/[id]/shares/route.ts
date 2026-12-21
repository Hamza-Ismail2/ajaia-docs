import { readJson, respond } from "@/server/handler";
import { documentRepo } from "@/server/repo";
import { shareDocument } from "@/server/sharing";

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/documents/[id]/shares">,
) {
  const { id } = await params;
  return respond(async (userId) =>
    shareDocument(documentRepo, userId, id, await readJson(request)),
  );
}
