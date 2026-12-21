import { notFound, redirect } from "next/navigation";
import { DocumentLoader } from "@/components/DocumentLoader";
import { getCurrentUser } from "@/lib/auth";
import { getDocument } from "@/server/documents";
import { documentRepo } from "@/server/repo";
import { userRepo } from "@/server/userRepo";

// Don't add a loading.tsx above this page: streaming would start before
// notFound() runs, and the response would be 200 instead of 404.
export default async function DocumentPage({
  params,
}: PageProps<"/documents/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const { id } = await params;
  const result = await getDocument(documentRepo, user.id, id);
  if (!result.ok) notFound();

  const people = result.value.isOwner ? await userRepo.list() : [];
  return <DocumentLoader key={id} id={id} user={user} people={people} />;
}
