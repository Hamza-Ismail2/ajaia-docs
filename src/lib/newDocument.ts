import { api } from "./api";

let createdId: string | null = null;

/** Creates an empty document and marks it so the editor focuses its title. */
export async function createDocument(): Promise<string> {
  const { id } = await api<{ id: string }>("/api/documents", {
    method: "POST",
    body: {},
  });
  createdId = id;
  return id;
}

export const isJustCreated = (id: string) => id === createdId;
export const clearJustCreated = () => {
  createdId = null;
};
