"use client";

import { Ellipsis, Pencil } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { MAX_TITLE_LENGTH } from "@/lib/validation";
import type { DocumentSummary } from "@/server/repo";
import { NewDocumentButton } from "./NewDocumentButton";
import { RelativeTime } from "./RelativeTime";
import { Avatar } from "./ui/Avatar";
import { HoldToDelete } from "./ui/HoldToDelete";
import { Menu, MenuItem } from "./ui/Menu";

type Props = { documents: DocumentSummary[]; isShared?: boolean; now: number };

export function DocumentList({ documents, isShared = false, now }: Props) {
  const router = useRouter();
  // Shown before the server confirms, and rolled back if it refuses.
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [renamed, setRenamed] = useState<Record<string, string>>({});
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

  const rename = async (id: string, from: string, to: string) => {
    setRenamed((titles) => ({ ...titles, [id]: to }));
    try {
      await api(`/api/documents/${id}`, { method: "PATCH", body: { title: to } });
      router.refresh();
    } catch (error) {
      setRenamed((titles) => ({ ...titles, [id]: from }));
      toast.error(`Couldn't rename ${from}. ${(error as Error).message}`);
    }
  };

  return (
    <>
      <ul className="border-t border-line">
        <AnimatePresence initial={false}>
          {visible.map((doc) => {
            const title = renamed[doc.id] ?? doc.title;
            return (
              <motion.li
                key={doc.id}
                exit={{ height: 0, opacity: 0, overflow: "hidden" }}
                transition={{ duration: 0.2 }}
                className="border-b border-line"
              >
                <Row
                  doc={doc}
                  title={title}
                  isShared={isShared}
                  now={now}
                  onRename={(to) => rename(doc.id, title, to)}
                  onDelete={() => remove(doc.id, title)}
                />
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {visible.length === 0 && (
        <p className="px-2 py-4 text-muted">
          {isShared ? (
            "Nothing shared with you yet."
          ) : (
            <>
              No documents yet. <NewDocumentButton asText />
            </>
          )}
        </p>
      )}
    </>
  );
}

function Row({
  doc,
  title,
  isShared,
  now,
  onRename,
  onDelete,
}: {
  doc: DocumentSummary;
  title: string;
  isShared: boolean;
  now: number;
  onRename: (title: string) => void;
  onDelete: () => void;
}) {
  const [isRenaming, setIsRenaming] = useState(false);

  const finishRename = (value: string) => {
    setIsRenaming(false);
    const next = value.trim();
    if (next && next !== title) onRename(next);
  };

  return (
    <div className="group relative flex h-[52px] items-center gap-3 px-2 transition-colors hover:bg-hover">
      {isRenaming ? (
        <input
          autoFocus
          aria-label={`Rename ${title}`}
          defaultValue={title}
          maxLength={MAX_TITLE_LENGTH}
          onFocus={(event) => event.target.select()}
          onBlur={(event) => finishRename(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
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
          href={`/documents/${doc.id}`}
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
        <span>
          Edited{" "}
          <span className="relative">
            <RelativeTime date={doc.updatedAt} now={now} />
          </span>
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
                    onDelete();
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
