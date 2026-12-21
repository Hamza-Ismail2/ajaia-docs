"use client";

import { Ellipsis, Pencil } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { isUnseen, markSeen } from "@/lib/newDocument";
import { useRename } from "@/lib/useRename";
import { MAX_TITLE_LENGTH } from "@/lib/validation";
import type { DocumentSummary } from "@/server/repo";
import { ImportButton } from "./ImportButton";
import { NewDocumentButton } from "./NewDocumentButton";
import { RelativeTime } from "./RelativeTime";
import { Avatar } from "./ui/Avatar";
import { HoldToDelete } from "./ui/HoldToDelete";
import { Menu, MenuItem } from "./ui/Menu";

/** The share count is only known to the owner. */
type Item = DocumentSummary & { shareCount?: number };
type Props = { documents: Item[]; isShared?: boolean; now: number };

export function DocumentList({ documents, isShared = false, now }: Props) {
  const router = useRouter();
  // Shown before the server confirms, and rolled back if it refuses.
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  // With reduced motion, rows only fade.
  const collapsed = useReducedMotion() ? { opacity: 0 } : { height: 0, opacity: 0 };
  const visible = documents.filter((doc) => !removed.has(doc.id));

  const remove = async (id: string, title: string) => {
    setRemoved((ids) => new Set(ids).add(id));
    try {
      await api(`/api/documents/${id}`, { method: "DELETE" });
      toast(`Deleted ${title}`);
      router.refresh();
    } catch (error) {
      setRemoved((ids) => new Set([...ids].filter((other) => other !== id)));
      toast.error(`Couldn't delete ${title}. ${(error as Error).message}`);
    }
  };

  return (
    <>
      <ul className="border-t border-line">
        <AnimatePresence initial={false}>
          {visible.map((doc) => (
            <motion.li
              key={doc.id}
              layout="position"
              initial={collapsed}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ ...collapsed, overflow: "hidden" }}
              transition={{ duration: 0.2, inherit: true }}
              className="border-b border-line"
            >
              <Row
                doc={doc}
                isShared={isShared}
                now={now}
                onDelete={(title) => remove(doc.id, title)}
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {visible.length === 0 && (
        <p className="px-2 py-4 text-muted">
          {isShared ? (
            "Nothing shared with you yet."
          ) : (
            <>
              No documents yet. <NewDocumentButton asText /> or{" "}
              <ImportButton asText />.
            </>
          )}
        </p>
      )}
    </>
  );
}

function Row({
  doc,
  isShared,
  now,
  onDelete,
}: {
  doc: Item;
  isShared: boolean;
  now: number;
  onDelete: (title: string) => void;
}) {
  const { title, rename } = useRename(doc.id, doc.title);
  const [isRenaming, setIsRenaming] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  /** Set when a rename ends by keyboard, so focus isn't lost with the input. */
  const shouldFocusLink = useRef(false);
  const href = `/documents/${doc.id}`;
  const [isNew] = useState(() => isUnseen(doc.id));

  useEffect(() => {
    markSeen(doc.id);
  }, [doc.id]);

  useEffect(() => {
    if (isRenaming || !shouldFocusLink.current) return;
    shouldFocusLink.current = false;
    link.current?.focus();
  }, [isRenaming]);

  const finishRename = (value: string) => {
    setIsRenaming(false);
    const next = value.trim();
    if (next && next !== title) void rename(next);
  };

  return (
    <div
      data-new={isNew}
      className="document-row group relative flex h-[52px] items-center gap-3 px-2 transition-colors hover:bg-hover"
    >
      {isRenaming ? (
        <input
          autoFocus
          aria-label={`Rename ${title}`}
          defaultValue={title}
          maxLength={MAX_TITLE_LENGTH}
          onFocus={(event) => event.target.select()}
          onBlur={(event) => finishRename(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") {
              shouldFocusLink.current = true;
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              shouldFocusLink.current = true;
              // Removing a focused input can fire blur, which would save.
              event.currentTarget.value = title;
              setIsRenaming(false);
            }
          }}
          className="h-8 min-w-0 flex-1 rounded-md border border-line-strong bg-bg px-2 font-medium"
        />
      ) : (
        // The link's ::after covers the row, so all of it is clickable.
        <Link
          ref={link}
          data-row-link
          href={href}
          className="min-w-0 flex-1 truncate font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
        >
          {title}
        </Link>
      )}
      <span className="flex shrink-0 items-center gap-2 text-meta text-muted tabular-nums">
        {isShared && (
          <>
            <Avatar name={doc.owner.name} size={20} />
            <span>Shared by {doc.owner.name}</span>
            <span aria-hidden>·</span>
          </>
        )}
        {!!doc.shareCount && (
          <>
            <span>Shared with {doc.shareCount}</span>
            <span aria-hidden>·</span>
          </>
        )}
        <span>
          Edited{" "}
          {/* Above the row's link for its tooltip, so it needs its own link. */}
          <Link href={href} tabIndex={-1} className="relative">
            <RelativeTime date={doc.updatedAt} now={now} />
          </Link>
        </span>
      </span>
      {!isShared && (
        <span className="relative opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
          <Menu
            label={`Actions for ${title}`}
            trigger={<Ellipsis size={16} strokeWidth={1.75} />}
            triggerClassName="press inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-line hover:text-ink aria-expanded:bg-line"
          >
            {(close) => (
              <>
                <MenuItem
                  onClick={() => {
                    close();
                    setIsRenaming(true);
                  }}
                >
                  <Pencil size={16} strokeWidth={1.75} />
                  Rename
                </MenuItem>
                <HoldToDelete
                  onDelete={() => {
                    close();
                    onDelete(title);
                  }}
                />
              </>
            )}
          </Menu>
        </span>
      )}
    </div>
  );
}
