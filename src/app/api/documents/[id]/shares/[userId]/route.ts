import { respond } from "@/server/handler";
import { documentRepo } from "@/server/repo";
import { unshareDocument } from "@/server/sharing";

export async function DELETE(
  _request: Request,
  { params }: RouteContext<"/api/documents/[id]/shares/[userId]">,
) {
  const { id, userId: shareUserId } = await params;
  return respond((userId) =>
    unshareDocument(documentRepo, userId, id, shareUserId),
  );
}
