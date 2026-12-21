import { describe, expect, it } from "vitest";
import { nextSelection, searchText, startingSelection } from "@/lib/paletteSelection";

const documents = [{ id: "newest" }, { id: "older" }];
const actions = ["new", "import", "share", "switch"];

describe("startingSelection", () => {
  it("is the most recent document", () => {
    expect(startingSelection(documents)).toBe("newest");
  });

  it.each([
    ["are still loading", null],
    ["don't exist", []],
  ])("is no item at all while documents %s, so Enter does nothing", (_, none) => {
    const selection = startingSelection(none);
    expect(selection).not.toBe("");
    expect(actions).not.toContain(selection);
  });
});

describe("searchText", () => {
  // The list would search for the spaces, hide most documents and select an action.
  it("treats spaces on their own as no search", () => {
    expect(searchText("   ")).toBe("");
  });

  it("keeps spaces around words, so typing isn't disturbed", () => {
    expect(searchText("project ")).toBe("project ");
  });
});

describe("nextSelection", () => {
  const untouched = { hasMoved: false, query: "", documents: null };

  it("refuses an action the list preselects by itself", () => {
    expect(actions).not.toContain(nextSelection("new", untouched));
    expect(actions).not.toContain(nextSelection("new", { ...untouched, query: "  " }));
  });

  // The list only drops its own choice when the value it is given changes.
  it("gives a new value each time it refuses", () => {
    expect(nextSelection("new", untouched)).not.toBe(nextSelection("new", untouched));
  });

  it("goes back to the most recent document once there is one", () => {
    expect(nextSelection("new", { ...untouched, documents })).toBe("newest");
  });

  it("accepts any item the user moved to", () => {
    expect(nextSelection("new", { ...untouched, hasMoved: true })).toBe("new");
    expect(nextSelection("older", { ...untouched, hasMoved: true, documents })).toBe("older");
  });

  it("accepts the best match for what the user typed", () => {
    expect(nextSelection("new", { ...untouched, query: "new", documents })).toBe("new");
  });
});
