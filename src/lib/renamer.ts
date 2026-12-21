type Options = {
  /** The title the server has now. */
  title: string;
  save: (title: string) => Promise<unknown>;
  onTitle: (title: string) => void;
  onError: (error: Error) => void;
};

/**
 * Shows a new title at once and saves it. Renames go out one at a time, and a
 * failed one rolls back to the last title the server confirmed.
 */
export function createRenamer(options: Options): {
  /** Resolves to the title that ends up saved. */
  rename: (title: string) => Promise<string>;
  /** Takes over a title that arrived from the server. */
  sync: (title: string) => void;
} {
  void options;
  throw new Error("not implemented");
}
