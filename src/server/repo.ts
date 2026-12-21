import type { DocContent } from "@/lib/validation";
import type { SessionUser } from "./session";

export type DocumentSummary = {
  id: string;
  title: string;
  ownerId: string;
  owner: { name: string };
  updatedAt: Date;
};

export type DocumentRecord = DocumentSummary & {
  content: DocContent;
  shares: { userId: string; user: { name: string; email: string } }[];
};

export interface DocumentRepo {
  /** Documents the user owns or has been given, most recently updated first. */
  listForUser(userId: string): Promise<DocumentSummary[]>;
  findById(id: string): Promise<DocumentRecord | null>;
  create(input: {
    ownerId: string;
    title?: string;
    content: DocContent;
  }): Promise<DocumentRecord>;
  update(
    id: string,
    changes: { title?: string; content?: DocContent },
  ): Promise<DocumentRecord>;
  delete(id: string): Promise<void>;
  findUserByEmail(email: string): Promise<SessionUser | null>;
  /** Does nothing if the user already has access. */
  addShare(documentId: string, userId: string): Promise<void>;
  /** Does nothing if the user has no access. */
  removeShare(documentId: string, userId: string): Promise<void>;
}
