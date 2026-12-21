type Recent = { id: string }[] | null;

let count = 0;
/**
 * Matches no item. It is different every time, because cmdk only drops its own
 * choice when the value it is given changes.
 */
const nothing = () => `nothing-${++count}`;

/** The newest document, never an action: Enter must not create one by accident. */
export const startingSelection = (documents: Recent) => documents?.[0]?.id ?? nothing();

/** Spaces on their own aren't a search. The list would treat them as one. */
export const searchText = (typed: string) => (typed.trim() ? typed : "");

/** What to select when the list proposes an item, by itself or for the user. */
export const nextSelection = (
  id: string,
  {
    hasMoved,
    query,
    documents,
  }: { hasMoved: boolean; query: string; documents: Recent },
) => (hasMoved || query.trim() ? id : startingSelection(documents));
