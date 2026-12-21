"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useCommand } from "@/lib/commands";
import { createShareList } from "@/lib/shareList";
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

/** Matches the start of any part of the name, or of the email. */
const matches = (person: SessionUser, query: string) =>
  [person.email, person.name, ...person.name.split(" ")].some((text) =>
    text.toLowerCase().startsWith(query),
  );

/** The owner's Share button and the dialog it opens. */
export function ShareDialog({ documentId, owner, people, initialShares }: Props) {
  const router = useRouter();
  const path = `/api/documents/${documentId}/shares`;
  // With reduced motion, rows only fade.
  const collapsed = useReducedMotion() ? { opacity: 0 } : { height: 0, opacity: 0 };
  const [isOpen, setIsOpen] = useState(false);
  useCommand("share", () => setIsOpen(true));
  const [shares, setShares] = useState(initialShares);
  const [shareList] = useState(() =>
    createShareList({
      initial: initialShares,
      onChange: setShares,
      save: (person, hasAccess) =>
        hasAccess
          ? api(path, { method: "POST", body: { email: person.email } })
          : api(`${path}/${person.userId}`, { method: "DELETE" }),
    }),
  );
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isListOpen, setIsListOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const listId = useId();
  /** What is in the field now, for answers that arrive later. */
  const latestQuery = useRef("");

  const changeQuery = (value: string) => {
    latestQuery.current = value;
    setQuery(value);
    setError(null);
    setActiveIndex(0);
  };

  const email = query.trim().toLowerCase();
  const suggestions = email
    ? people.filter(
        (person) =>
          person.id !== owner.id &&
          !shares.some((share) => share.userId === person.id) &&
          matches(person, email),
      )
    : [];
  const isShowingList = isListOpen && suggestions.length > 0;

  /**
   * Shows the change at once. A failure is a toast, not a message in the
   * dialog, because the dialog may be closed by then.
   */
  const change = async (person: Share, hasAccess: boolean) => {
    changeQuery("");
    setIsListOpen(false);
    input.current?.focus();
    const failure = await shareList.change(person, hasAccess);
    if (failure === undefined) return;
    if (failure) {
      toast.error(
        hasAccess
          ? `Couldn't share with ${person.name}. ${failure.message}`
          : `${person.name} still has access. ${failure.message}`,
      );
      return;
    }
    toast(hasAccess ? `Shared with ${person.name}` : `Removed ${person.name}'s access`);
    // Drops cached pages, so the dashboard shows the new count.
    router.refresh();
  };

  const shareWith = ({ id, name, email }: SessionUser) =>
    change({ userId: id, name, email }, true);

  /** Shares with whatever was typed. */
  const submit = async () => {
    if (!email || isChecking) return;
    setIsListOpen(false);
    input.current?.focus();
    const existing = shares.find((share) => share.email === email);
    if (existing) {
      setError(`${existing.name} already has access.`);
      return;
    }
    const known = people.find((person) => person.email === email);
    if (known && known.id !== owner.id) return shareWith(known);

    // Nobody we know: the server decides.
    setIsChecking(true);
    try {
      const share = await api<Share>(path, { method: "POST", body: { email } });
      shareList.confirm(share);
      if (latestQuery.current === query) changeQuery("");
      toast(`Shared with ${share.name}`);
      router.refresh();
    } catch (cause) {
      if (latestQuery.current === query) setError((cause as Error).message);
    } finally {
      setIsChecking(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (isShowingList) void shareWith(suggestions[activeIndex]);
      else void submit();
    }
    if (!isShowingList) {
      if (event.key === "ArrowDown") setIsListOpen(true);
      return;
    }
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
          changeQuery("");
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
              changeQuery(event.target.value);
              setIsListOpen(true);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => setIsListOpen(false)}
            className="h-8 min-w-0 flex-1 rounded-md border border-line-strong bg-bg px-2.5 placeholder:text-muted"
          />
          <Button
            disabled={isChecking || !email}
            onClick={() => void submit()}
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
                initial={collapsed}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ ...collapsed, transition: { duration: 0.15, inherit: true } }}
                transition={{ duration: 0.2, inherit: true }}
                className="group overflow-hidden"
              >
                <Person person={share}>
                  <button
                    type="button"
                    aria-label={`Remove ${share.name}`}
                    onClick={() => void change(share, false)}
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
