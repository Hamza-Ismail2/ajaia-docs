import { useRouter } from "nextjs-toploader/app";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "./api";

let createdId: string | null = null;
/** Shared by the button, the shortcut and the palette. */
let isRunning = false;
/** Documents made here that the list hasn't shown yet. */
const unseen = new Set<string>();

/** Creates an empty document and marks it so the editor focuses its title. */
async function createDocument(): Promise<string> {
  const { id } = await api<{ id: string }>("/api/documents", {
    method: "POST",
    body: {},
  });
  createdId = id;
  unseen.add(id);
  return id;
}

export const isJustCreated = (id: string) => id === createdId;
export const clearJustCreated = () => {
  createdId = null;
};

export const markUnseen = (id: string) => unseen.add(id);
export const isUnseen = (id: string) => unseen.has(id);
export const markSeen = (id: string) => unseen.delete(id);

/** Creates a document and opens it. */
export function useNewDocument() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  const create = async () => {
    if (isRunning) return;
    isRunning = true;
    setIsCreating(true);
    try {
      router.push(`/documents/${await createDocument()}`);
    } catch (error) {
      toast.error(`Couldn't create a document. ${(error as Error).message}`);
      setIsCreating(false);
    } finally {
      isRunning = false;
    }
  };

  return { isCreating, create };
}
