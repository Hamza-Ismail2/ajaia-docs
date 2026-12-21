"use client";

import { Command, defaultFilter } from "cmdk";
import { FileText, FileUp, LogOut, Plus, Search, UserPlus } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { api } from "@/lib/api";
import { runCommand, useCommand } from "@/lib/commands";
import { useNewDocument } from "@/lib/newDocument";
import { nextSelection, searchText, startingSelection } from "@/lib/paletteSelection";
import type { DocumentSummary } from "@/server/repo";
import type { SessionUser } from "@/server/session";
import { useImport } from "./ImportButton";
import { Button } from "./ui/Button";
import { isMac, Shortcut } from "./ui/Shortcut";

const RECENT_COUNT = 5;

// Kept between pages, so the palette opens with content instead of empty.
let known: { userId: string; documents: DocumentSummary[] } | null = null;

const newestFirst = (documents: DocumentSummary[]) =>
  [...documents].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));

/** Ids aren't words, so only the visible text is searched. */
const filter = (_id: string, search: string, keywords: string[] = []) =>
  defaultFilter(keywords.join(" "), search);

/**
 * Search and actions, opened with ⌘K or Ctrl+K. It opens and closes without
 * animation, because it is used from the keyboard and often.
 */
export function CommandPalette({
  user,
  documents,
  canShare = false,
  isDashboard = false,
}: {
  user: SessionUser;
  /** The user's documents, if the page has them already. */
  documents?: DocumentSummary[];
  canShare?: boolean;
  /** Turns on the single-key shortcuts, which need a page without an editor. */
  isDashboard?: boolean;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  /** Whether the user picked an item with the arrow keys or the pointer. */
  const hasMoved = useRef(false);
  const [loaded, setLoaded] = useState<DocumentSummary[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const { create } = useNewDocument();
  const { choose, input } = useImport();

  const load = async (hadDocuments: boolean) => {
    setHasFailed(false);
    try {
      const { owned, shared } = await api<Record<"owned" | "shared", DocumentSummary[]>>(
        "/api/documents",
      );
      const documents = newestFirst([...owned, ...shared]);
      known = { userId: user.id, documents };
      setLoaded(documents);
      if (!hasMoved.current && documents.length > 0) {
        const typed = field.current?.value.trim();
        // Empty lets the list select the best match among the new items.
        if (!typed) setSelected(startingSelection(documents));
        else if (!hadDocuments) setSelected("");
      }
    } catch {
      setHasFailed(true);
    }
  };

  const open = () => {
    if (document.querySelector("dialog[open]")) return;
    const ready = documents ?? (known?.userId === user.id ? known.documents : null);
    const recent = ready && newestFirst(ready);
    hasMoved.current = false;
    // Rendered before the dialog opens, so the first keys typed aren't lost.
    flushSync(() => {
      setQuery("");
      setLoaded(recent);
      setSelected(startingSelection(recent));
      setIsOpen(true);
    });
    dialog.current?.showModal();
    field.current?.focus();
    void load(!!recent?.length);
  };
  useCommand("palette", open);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented || event.altKey) return;
      const key = event.key.toLowerCase();
      const hasModifier = event.metaKey || event.ctrlKey;

      if (key === "k" && !event.shiftKey && (isMac() ? event.metaKey : event.ctrlKey)) {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else runCommand("palette");
        return;
      }

      const target = event.target as HTMLElement;
      if (!isDashboard || hasModifier) return;
      if (target.closest("input, [role=menu]")) return;
      if (document.querySelector("dialog[open]")) return;

      if (key === "arrowdown" || key === "arrowup") {
        const rows = [...document.querySelectorAll<HTMLElement>("[data-row-link]")];
        const current = rows.indexOf(target);
        // Other controls and the page itself keep their own arrow keys.
        if (current < 0 && target !== document.body) return;
        event.preventDefault();
        const step = key === "arrowdown" ? 1 : -1;
        rows[Math.min(Math.max(current + step, 0), rows.length - 1)]?.focus();
        return;
      }
      if (event.repeat) return;
      if (key === "/") {
        event.preventDefault();
        runCommand("palette");
      }
      if (event.shiftKey) return;
      if (key === "c") void create();
      if (key === "i") choose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  /** Closes first, so focus is back where it was before the action moves it. */
  const run = (action: () => void) => () => {
    dialog.current?.close();
    action();
  };

  const search = (typed: string) => {
    const next = searchText(typed);
    hasMoved.current = false;
    setQuery(next);
    if (!next) setSelected(startingSelection(loaded));
  };

  const isSearching = query !== "";
  const listed = (loaded ?? []).slice(0, isSearching ? undefined : RECENT_COUNT);

  return (
    <>
      {input}
      <dialog
        ref={dialog}
        aria-label="Search and actions"
        onClose={() => setIsOpen(false)}
        onPointerDown={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
        className="palette mx-auto mt-[16vh] w-[560px] max-w-[calc(100vw-32px)] overflow-hidden rounded-lg bg-bg p-0 text-ink shadow-pop"
      >
        {isOpen && (
          <Command
            label="Search and actions"
            filter={filter}
            loop
            vimBindings={false}
            value={selected}
            onValueChange={(id) =>
              setSelected(
                nextSelection(id, { hasMoved: hasMoved.current, query, documents: loaded }),
              )
            }
            onKeyDown={(event) => {
              if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
                hasMoved.current = true;
              }
            }}
            onPointerMoveCapture={(event) => {
              if ((event.target as Element).closest("[cmdk-item]")) hasMoved.current = true;
            }}
          >
            <Command.Input
              ref={field}
              value={query}
              onValueChange={search}
              placeholder="Search documents or run a command"
              className="h-12 w-full border-b border-line bg-bg px-4 text-[15px] outline-none placeholder:text-muted"
            />
            {/* The key puts recent documents back on top once a search is cleared:
                cmdk reorders the items itself and doesn't undo it. */}
            <Command.List
              key={isSearching ? "results" : "recent"}
              className="max-h-[min(360px,50vh)] scroll-py-1 overflow-y-auto overscroll-contain p-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-meta [&_[cmdk-group-heading]]:text-muted"
            >
              {(loaded || !hasFailed) && (
                <Command.Empty className="px-3 py-6 text-center text-muted">
                  {loaded ? `Nothing matches “${query.trim()}”.` : "Loading documents…"}
                </Command.Empty>
              )}
              {listed.length > 0 && (
                <Command.Group heading={isSearching ? "Documents" : "Recent documents"}>
                  {listed.map((doc) => (
                    <Item
                      key={doc.id}
                      id={doc.id}
                      label={doc.title}
                      icon={<FileText size={16} strokeWidth={1.75} />}
                      onSelect={run(() => router.push(`/documents/${doc.id}`))}
                    >
                      {doc.ownerId !== user.id && (
                        <span className="shrink-0 text-meta text-muted">
                          Shared by {doc.owner.name}
                        </span>
                      )}
                    </Item>
                  ))}
                </Command.Group>
              )}
              <Command.Group heading="Actions">
                <Item
                  id="new"
                  label="New document"
                  icon={<Plus size={16} strokeWidth={1.75} />}
                  onSelect={run(() => void create())}
                >
                  {isDashboard && <Key name="C" />}
                </Item>
                <Item
                  id="import"
                  label="Import file"
                  icon={<FileUp size={16} strokeWidth={1.75} />}
                  onSelect={run(choose)}
                >
                  {isDashboard ? <Key name="I" /> : null}
                </Item>
                {canShare && (
                  <Item
                    id="share"
                    label="Share current document"
                    icon={<UserPlus size={16} strokeWidth={1.75} />}
                    onSelect={run(() => runCommand("share"))}
                  />
                )}
                <Item
                  id="switch"
                  label="Switch user"
                  icon={<LogOut size={16} strokeWidth={1.75} />}
                  onSelect={run(() => runCommand("switch-user"))}
                />
              </Command.Group>
            </Command.List>
            {hasFailed && (
              <p role="alert" className="border-t border-line px-4 py-2 text-meta text-danger-text">
                Couldn&apos;t load your documents.
              </p>
            )}
          </Command>
        )}
      </dialog>
    </>
  );
}

const Key = ({ name }: { name: string }) => (
  <span className="text-muted">
    <Shortcut keys={name} />
  </span>
);

function Item({
  id,
  label,
  icon,
  onSelect,
  children,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  children?: ReactNode;
}) {
  return (
    <Command.Item
      value={id}
      keywords={[label]}
      onSelect={onSelect}
      className="flex h-10 cursor-pointer items-center gap-3 rounded-md px-3 data-[selected=true]:bg-hover"
    >
      <span className="shrink-0 text-muted">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {children}
    </Command.Item>
  );
}

/** Makes the palette discoverable without knowing the shortcut. */
export function SearchButton() {
  return (
    <Button
      variant="ghost"
      aria-label="Search and actions"
      onClick={() => runCommand("palette")}
    >
      <Search size={16} strokeWidth={1.75} />
      Search
      <Shortcut keys="Mod+K" />
    </Button>
  );
}
