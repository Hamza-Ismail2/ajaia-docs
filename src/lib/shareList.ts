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
export function createShareList({ initial, save, onChange }: Options) {
  let confirmed = initial;
  /** The latest unconfirmed change for each person. */
  const wanted = new Map<string, { person: Share; hasAccess: boolean }>();
  let queue: Promise<unknown> = Promise.resolve();

  const isConfirmed = (userId: string) =>
    confirmed.some((share) => share.userId === userId);
  const hasAccessNow = (userId: string) =>
    wanted.get(userId)?.hasAccess ?? isConfirmed(userId);

  const emit = () => {
    const kept = confirmed.filter((share) => hasAccessNow(share.userId));
    const added = [...wanted.values()]
      .filter((change) => change.hasAccess && !isConfirmed(change.person.userId))
      .map((change) => change.person);
    onChange([...kept, ...added]);
  };

  const setConfirmed = (person: Share, hasAccess: boolean) => {
    if (hasAccess === isConfirmed(person.userId)) return;
    confirmed = hasAccess
      ? [...confirmed, person]
      : confirmed.filter((share) => share.userId !== person.userId);
  };

  return {
    /**
     * Resolves to null on success, or to the error. Undefined means there was
     * nothing to do, or a newer change for the same person took over.
     */
    async change(
      person: Share,
      hasAccess: boolean,
    ): Promise<Error | null | undefined> {
      if (hasAccess === hasAccessNow(person.userId)) return;
      const change = { person, hasAccess };
      wanted.set(person.userId, change);
      emit();

      const request = queue.then(() => save(person, hasAccess));
      queue = request.catch(() => {});
      let failure: Error | null = null;
      try {
        await request;
        setConfirmed(person, hasAccess);
      } catch (error) {
        failure = error as Error;
      }
      if (wanted.get(person.userId) !== change) return;
      wanted.delete(person.userId);
      emit();
      return failure;
    },
    /** Adds someone the server has already given access to. */
    confirm(person: Share) {
      setConfirmed(person, true);
      emit();
    },
  };
}
