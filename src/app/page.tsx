import { Header } from "@/components/Header";
import { SignInPicker } from "@/components/SignInPicker";
import { getCurrentUser } from "@/lib/auth";
import { userRepo } from "@/server/userRepo";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) return <SignInPicker users={await userRepo.list()} />;

  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto w-full max-w-4xl px-6 py-10">
        <h1 className="text-xl font-semibold">Documents</h1>
        <p className="mt-2 text-gray-600">Signed in as {user.email}.</p>
      </main>
    </>
  );
}
