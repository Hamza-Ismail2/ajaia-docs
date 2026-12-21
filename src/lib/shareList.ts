import type { Share } from "@/server/sharing";

type Options = {
  initial: Share[];
  /** Gives or removes a person's access on the server. */
  save: (person: Share, hasAccess: boolean) => Promise<unknown>;
  onChange: (shares: Share[]) => void;
};

/**
 * Who has access, updated before the server confirms it. Requests go out in
 * order, and a failed one goes back to what the server last confirmed.
 */
export function createShareList(options: Options): {
  /**
   * Resolves to null on success, or to the error. Undefined means there was
   * nothing to do, or a newer change for the same person took over.
   */
  change: (person: Share, hasAccess: boolean) => Promise<Error | null | undefined>;
  /** Adds someone the server has already given access to. */
  confirm: (person: Share) => void;
} {
  void options;
  throw new Error("not implemented");
}
