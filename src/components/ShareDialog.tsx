"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { SessionUser } from "@/server/session";
import type { Share } from "@/server/sharing";
import { Avatar } from "./ui/Avatar";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";

type Props = {
  documentId: string;
  owner: SessionUser;
  /** Everyone who can be suggested. */
  people: SessionUser[];
  initialShares: Share[];
};

const byId = (userId: string) => (share: Share) => share.userId === userId;

/** The owner's Share button and the dialog it opens. */
export function ShareDialog({ documentId, owner, people, initialShares }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [shares, setShares] = useState(initialShares);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isListOpen, setIsListOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const listId = useId();
  // Requests go out in order, so adding and removing someone can't cross over.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const send = <T,>(path: string, options: Parameters<typeof api>[1]) => {
    const result = queue.current.then(() =>
      api<T>(`/api/documents/${documentId}/shares${path}`, options),
    );
    queue.current = result.catch(() => {});
    return result;
  };

  const email = query.trim().toLowerCase();
  const suggestions = email
    ? people.filter(
        (person) =>
          person.id !== owner.id &&
          !shares.some(byId(person.id)) &&
          (person.name.toLowerCase().includes(email) ||
            person.email.includes(email)),
      )
    : [];
  const isShowingList = isListOpen && suggestions.length > 0;

  const finish = (share: Share) => {
    toast(`Shared with ${share.name}`);
    // Drops cached pages, so the dashboard shows the new count.
    router.refresh();
  };

  /** Someone we already know: show them at once, roll back if it fails. */
  const shareWith = async (person: SessionUser) => {
    const share = { userId: person.id, name: person.name, email: person.email };
    setQuery("");
    setError(null);
    setIsListOpen(false);
    input.current?.focus();
    setShares((current) => [...current, share]);
    try {
      await send("", { method: "POST", body: { email: person.email } });
      finish(share);
    } catch (cause) {
      setShares((current) => current.filter((other) => other.userId !== person.id));
      setError(`Couldn't share with ${person.name}. ${(cause as Error).message}`);
    }
  };

  /** Anything else that was typed: the server decides. */
  const shareWithEmail = async () => {
    setIsListOpen(false);
    const existing = shares.find((share) => share.email === email);
    if (existing) {
      setError(`${existing.name} already has access.`);
      return;
    }
    const known = people.find((person) => person.email === email);
    if (known && known.id !== owner.id) return shareWith(known);

    setIsChecking(true);
    try {
      const share = await send<Share>("", { method: "POST", body: { email } });
      setShares((current) =>
        current.some(byId(share.userId)) ? current : [...current, share],
      );
      setQuery("");
      setError(null);
      finish(share);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setIsChecking(false);
    }
  };

  const remove = async (share: Share) => {
    const index = shares.findIndex(byId(share.userId));
    setError(null);
    input.current?.focus();
    setShares((current) => current.filter((other) => other.userId !== share.userId));
    try {
      await send(`/${share.userId}`, { method: "DELETE" });
      toast(`Removed ${share.name}'s access`);
      router.refresh();
    } catch (cause) {
      setShares((current) =>
        current.some(byId(share.userId))
          ? current
          : current.toSpliced(index, 0, share),
      );
      setError(`Couldn't remove ${share.name}. ${(cause as Error).message}`);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (isChecking) return;
      if (isShowingList) void shareWith(suggestions[activeIndex]);
      else void shareWithEmail();
    }
    if (!isShowingList) return;
    if (event.key === "Escape") {
      event.preventDefault(); // Closes the suggestions, not the dialog.
      setIsListOpen(false);
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex(
        (index) => (index + step + suggestions.length) % suggestions.length,
      );
    }
  };

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Share</Button>
      <Dialog
        title="Share document"
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          setQuery("");
          setError(null);
        }}
      >
        <div className="relative mt-4 flex gap-2">
          <input
            ref={input}
            type="text"
            inputMode="email"
            autoComplete="off"
            role="combobox"
            aria-label="Email address"
            aria-expanded={isShowingList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              isShowingList ? `${listId}-${activeIndex}` : undefined
            }
            aria-invalid={error !== null}
            aria-describedby={error ? errorId : undefined}
            placeholder="Email address"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setError(null);
              setActiveIndex(0);
              setIsListOpen(true);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => setIsListOpen(false)}
            className="h-8 min-w-0 flex-1 rounded-md border border-line-strong bg-bg px-2.5 placeholder:text-muted"
          />
          <Button
            disabled={isChecking || !email}
            onClick={() => void shareWithEmail()}
            className="w-20"
          >
            {isChecking ? "Sharing…" : "Share"}
          </Button>
          <ul
            id={listId}
            role="listbox"
            aria-label="Suggestions"
            hidden={!isShowingList}
            className="absolute top-full right-0 left-0 z-10 mt-1 rounded-lg bg-bg p-1 shadow-pop"
          >
            {suggestions.map((person, index) => (
              <li
                key={person.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                // Keeps focus in the field, so the list isn't closed first.
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => setActiveIndex(index)}
                onClick={() => void shareWith(person)}
                className="cursor-pointer rounded-md aria-selected:bg-hover"
              >
                <Person person={person} className="px-2" />
              </li>
            ))}
          </ul>
        </div>
        {error && (
          <p id={errorId} role="alert" className="mt-2 text-meta text-danger-text">
            {error}
          </p>
        )}

        <h3 className="mt-5 mb-1 text-meta text-muted">People with access</h3>
        <ul>
          <li>
            <Person person={owner}>
              <span className="text-meta text-muted">Owner</span>
            </Person>
          </li>
          <AnimatePresence initial={false}>
            {shares.map((share) => (
              <motion.li
                key={share.userId}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1, transition: { duration: 0.2 } }}
                exit={{ height: 0, opacity: 0, transition: { duration: 0.15 } }}
                className="group overflow-hidden"
              >
                <Person person={share}>
                  <button
                    type="button"
                    aria-label={`Remove ${share.name}`}
                    onClick={() => void remove(share)}
                    className="mr-1 rounded-sm text-meta text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-danger-text focus-visible:opacity-100 pointer-coarse:opacity-100"
                  >
                    Remove
                  </button>
                </Person>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </Dialog>
    </>
  );
}

function Person({
  person,
  className = "",
  children,
}: {
  person: { name: string; email: string };
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`flex h-12 items-center gap-3 ${className}`}>
      <Avatar name={person.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{person.name}</span>
        <span className="block truncate text-meta text-muted">{person.email}</span>
      </span>
      {children}
    </div>
  );
}
