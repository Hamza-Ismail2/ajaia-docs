import { DocumentRow } from "@/components/DocumentRow";
import { Header } from "@/components/Header";
import { NewDocumentButton } from "@/components/NewDocumentButton";
import { SignInPicker } from "@/components/SignInPicker";
import { getCurrentUser } from "@/lib/auth";
import { listDocuments } from "@/server/documents";
import { documentRepo, type DocumentSummary } from "@/server/repo";
import { userRepo } from "@/server/userRepo";

const formatDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
}).format;

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) return <SignInPicker users={await userRepo.list()} />;

  const { owned, shared } = await listDocuments(documentRepo, user.id);

  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto w-full max-w-4xl px-6 py-10">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Documents</h1>
          <NewDocumentButton />
        </div>
        <DocumentSection
          title="My documents"
          documents={owned}
          empty="You haven't created any documents yet."
        />
        <DocumentSection
          title="Shared with me"
          documents={shared}
          empty="Documents other people share with you appear here."
          isShared
        />
      </main>
    </>
  );
}

function DocumentSection({
  title,
  documents,
  empty,
  isShared = false,
}: {
  title: string;
  documents: DocumentSummary[];
  empty: string;
  isShared?: boolean;
}) {
  return (
    <section className="mt-8">
      <h2 className="font-medium">{title}</h2>
      {documents.length === 0 ? (
        <p className="mt-3 text-sm text-gray-600">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
          {documents.map((doc) => (
            <DocumentRow
              key={doc.id}
              id={doc.id}
              title={doc.title}
              updated={formatDate(doc.updatedAt)}
              sharedBy={isShared ? doc.owner.name : undefined}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
