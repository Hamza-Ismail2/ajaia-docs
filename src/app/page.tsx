import { CommandPalette, SearchButton } from "@/components/CommandPalette";
import { DocumentList } from "@/components/DocumentList";
import { ImportButton } from "@/components/ImportButton";
import { NewDocumentButton } from "@/components/NewDocumentButton";
import { SignInPicker } from "@/components/SignInPicker";
import { UserMenu } from "@/components/UserMenu";
import { getCurrentUser } from "@/lib/auth";
import { listDocuments } from "@/server/documents";
import { documentRepo } from "@/server/repo";
import { userRepo } from "@/server/userRepo";

const getNow = () => Date.now();

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) return <SignInPicker users={await userRepo.list()} />;

  const { owned, shared } = await listDocuments(documentRepo, user.id);
  const now = getNow();

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b border-line px-4">
        <span className="font-semibold tracking-[-0.01em]">Ajaia Docs</span>
        <div className="flex items-center gap-3">
          <SearchButton />
          <span id="import-hint" className="text-meta text-muted">
            .txt or .md, up to 1 MB
          </span>
          <ImportButton />
          <NewDocumentButton />
          <UserMenu user={user} />
        </div>
      </header>
      <CommandPalette
        key={user.id}
        user={user}
        documents={[...owned, ...shared]}
        isDashboard
      />
      <main className="mx-auto w-full max-w-[960px] px-4 pt-10 pb-24">
        <h1 className="sr-only">Documents</h1>
        <section aria-labelledby="mine">
          <h2 id="mine" className="mb-3 px-2 font-semibold">
            My documents
          </h2>
          <DocumentList key={user.id} documents={owned} now={now} />
        </section>
        <section aria-labelledby="shared" className="mt-12">
          <h2 id="shared" className="mb-3 px-2 font-semibold">
            Shared with me
          </h2>
          <DocumentList key={user.id} documents={shared} now={now} isShared />
        </section>
      </main>
    </>
  );
}
