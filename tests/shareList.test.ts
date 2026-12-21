import { describe, expect, it } from "vitest";
import { createShareList } from "@/lib/shareList";

const bob = { userId: "bob", name: "Bob Reviewer", email: "bob@ajaia.test" };
const carol = { userId: "carol", name: "Carol Outsider", email: "carol@ajaia.test" };
const offline = new Error("offline");

/** Each request waits until the test settles it. */
function setup(initial = [bob]) {
  const requests: { change: string; ok: () => void; fail: () => void }[] = [];
  let shown = initial;
  const list = createShareList({
    initial,
    save: (person, hasAccess) =>
      new Promise<void>((resolve, reject) =>
        requests.push({
          change: `${hasAccess ? "add" : "remove"} ${person.userId}`,
          ok: resolve,
          fail: () => reject(offline),
        }),
      ),
    onChange: (shares) => {
      shown = shares;
    },
  });
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  return { ...list, requests, settle, shown: () => shown.map((share) => share.userId) };
}

describe("createShareList", () => {
  it("shows a change at once and keeps it when it succeeds", async () => {
    const t = setup();
    const done = t.change(carol, true);
    expect(t.shown()).toEqual(["bob", "carol"]);
    await t.settle();
    t.requests[0].ok();
    expect(await done).toBeNull();
    expect(t.shown()).toEqual(["bob", "carol"]);
  });

  it("puts a person back in the same place when removing them fails", async () => {
    const t = setup([bob, carol]);
    const done = t.change(bob, false);
    expect(t.shown()).toEqual(["carol"]);
    await t.settle();
    t.requests[0].fail();
    expect(await done).toBe(offline);
    expect(t.shown()).toEqual(["bob", "carol"]);
  });

  it("takes a person off again when adding them fails", async () => {
    const t = setup();
    const done = t.change(carol, true);
    await t.settle();
    t.requests[0].fail();
    expect(await done).toBe(offline);
    expect(t.shown()).toEqual(["bob"]);
  });

  it("sends requests one at a time, in order", async () => {
    const t = setup();
    void t.change(carol, true);
    void t.change(bob, false);
    await t.settle();
    expect(t.requests.map((request) => request.change)).toEqual(["add carol"]);
    t.requests[0].ok();
    await t.settle();
    expect(t.requests.map((request) => request.change)).toEqual(["add carol", "remove bob"]);
  });

  it("still lists a person if removing and re-adding them both fail", async () => {
    const t = setup();
    const removed = t.change(bob, false);
    const added = t.change(bob, true);
    await t.settle();
    t.requests[0].fail();
    await t.settle();
    t.requests[1].fail();
    expect(await removed).toBeUndefined();
    expect(await added).toBe(offline);
    expect(t.shown()).toEqual(["bob"]);
  });

  it("doesn't list a person if adding and removing them both fail", async () => {
    const t = setup();
    void t.change(carol, true);
    const removed = t.change(carol, false);
    await t.settle();
    t.requests[0].fail();
    await t.settle();
    t.requests[1].fail();
    await removed;
    expect(t.shown()).toEqual(["bob"]);
  });

  it("sends nothing for a second click on the same change", async () => {
    const t = setup();
    void t.change(bob, false);
    expect(await t.change(bob, false)).toBeUndefined();
    await t.settle();
    expect(t.requests).toHaveLength(1);
  });

  it("adds a person the server has already confirmed", () => {
    const t = setup();
    t.confirm(carol);
    t.confirm(carol);
    expect(t.shown()).toEqual(["bob", "carol"]);
    expect(t.requests).toHaveLength(0);
  });
});
