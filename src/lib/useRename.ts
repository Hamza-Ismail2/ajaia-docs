import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "./api";
import { createRenamer } from "./renamer";

/** A document title that updates at once and rolls back if saving fails. */
export function useRename(id: string, serverTitle: string) {
  const router = useRouter();
  const [title, setTitle] = useState(serverTitle);
  const [renamer] = useState(() =>
    createRenamer({
      title: serverTitle,
      save: (next) =>
        api(`/api/documents/${id}`, { method: "PATCH", body: { title: next } }),
      onTitle: setTitle,
      onError: (error) => toast.error(`Couldn't rename. ${error.message}`),
    }),
  );

  useEffect(() => renamer.sync(serverTitle), [renamer, serverTitle]);

  const rename = async (next: string) => {
    const isChange = next !== title;
    const saved = await renamer.rename(next);
    // Drops cached pages, so other screens don't show the old title.
    if (isChange) router.refresh();
    return saved;
  };

  return { title, rename, isUnsaved: renamer.isUnsaved };
}
