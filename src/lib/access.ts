export type AccessDoc = { ownerId: string; shares: { userId: string }[] };

/* eslint-disable @typescript-eslint/no-unused-vars -- stubs for the red step */
export function canView(userId: string, doc: AccessDoc): boolean {
  throw new Error("not implemented");
}

export function canEdit(userId: string, doc: AccessDoc): boolean {
  throw new Error("not implemented");
}

export function canManage(userId: string, doc: AccessDoc): boolean {
  throw new Error("not implemented");
}
