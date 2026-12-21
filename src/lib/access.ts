export type AccessDoc = { ownerId: string; shares: { userId: string }[] };

/** Rename, share, unshare, delete. */
export function canManage(userId: string, doc: AccessDoc): boolean {
  return doc.ownerId === userId;
}

export function canView(userId: string, doc: AccessDoc): boolean {
  return (
    canManage(userId, doc) || doc.shares.some((share) => share.userId === userId)
  );
}

/** Anyone who can view can edit content: there is no read-only sharing. */
export function canEdit(userId: string, doc: AccessDoc): boolean {
  return canView(userId, doc);
}
