"use client";

import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { Ellipsis } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { createAutosaver, type SaveStatus } from "@/lib/autosave";
import { editorExtensions } from "@/lib/editorExtensions";
import { registerSource } from "@/lib/pendingSaves";
import { saveContent, saveOnUnload } from "@/lib/saveContent";
import type { DocContent } from "@/lib/validation";
import type { DocumentView } from "@/server/documents";
import type { SessionUser } from "@/server/session";
import { DocumentTitle } from "./DocumentTitle";
import { EditorTopBar } from "./EditorTopBar";
import { SavePill } from "./SavePill";
import { Toolbar } from "./Toolbar";
import { HoldToDelete } from "./ui/HoldToDelete";
import { Menu } from "./ui/Menu";

const editorProps = {
  attributes: { "aria-label": "Document content", class: "doc-content" },
};

export function DocumentEditor({
  doc,
  user,
}: {
  doc: DocumentView;
  user: SessionUser;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(doc.title);
  const [status, setStatus] = useState<SaveStatus>({ kind: "saved" });
  const [autosaver] = useState(() =>
    createAutosaver<DocContent>({
      save: (content) => saveContent(doc.id, content),
      onStatus: setStatus,
    }),
  );

  const editor = useEditor({
    extensions: editorExtensions,
    content: doc.content as JSONContent,
    editorProps,
    immediatelyRender: false,
    onUpdate: ({ editor }) => autosaver.change(editor.getJSON() as DocContent),
  });

  // The cleanup covers route changes: it flushes the pending save.
  useEffect(
    () =>
      registerSource({
        flush: autosaver.flush,
        hasFailed: autosaver.hasFailed,
        discard: autosaver.discard,
        handOff: () => {
          const unsaved = autosaver.unsaved();
          if (!unsaved) return true;
          return autosaver.canHandOff() && saveOnUnload(doc.id, unsaved.value);
        },
      }),
    [autosaver, doc.id],
  );

  // Ctrl/⌘+S saves now and confirms it, instead of opening the browser's dialog.
  useEffect(() => {
    const onKeyDown = async (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "s" || event.shiftKey || event.altKey) return;
      if (!event.metaKey && !event.ctrlKey) return;
      event.preventDefault();
      if ((await autosaver.flush()) && !autosaver.unsaved()) {
        setStatus({ kind: "saved" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [autosaver]);

  const rename = async (next: string) => {
    setTitle(next);
    try {
      await api(`/api/documents/${doc.id}`, {
        method: "PATCH",
        body: { title: next },
      });
      // Drops cached pages, so going back doesn't show the old title.
      router.refresh();
      return true;
    } catch (error) {
      setTitle(title);
      toast.error(`Couldn't rename. ${(error as Error).message}`);
      return false;
    }
  };

  const remove = async () => {
    try {
      await api(`/api/documents/${doc.id}`, { method: "DELETE" });
      autosaver.discard();
      toast(`Deleted ${title}`);
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(`Couldn't delete. ${(error as Error).message}`);
    }
  };

  const isSending = status.kind === "saving" && status.isSending;

  return (
    <>
      <EditorTopBar title={title} user={user}>
        <SavePill status={status} onRetry={() => void autosaver.flush()} />
        {doc.isOwner && (
          <Menu
            label="Document actions"
            trigger={<Ellipsis size={16} strokeWidth={1.75} />}
            triggerClassName="press inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink aria-expanded:bg-hover"
          >
            {(close) => (
              <HoldToDelete
                onDelete={() => {
                  close();
                  void remove();
                }}
              />
            )}
          </Menu>
        )}
      </EditorTopBar>
      <div className="sticky top-14 z-20 border-b border-line bg-bg">
        <Toolbar editor={editor} />
        <span
          aria-hidden
          data-state={
            isSending ? "sending" : status.kind === "saved" ? "done" : "idle"
          }
          className="save-line absolute inset-x-0 -bottom-px h-px bg-accent"
        />
      </div>
      <main className="mx-auto w-full max-w-[728px] px-6 pt-12">
        {doc.isOwner ? (
          <DocumentTitle
            id={doc.id}
            title={title}
            onRename={rename}
            onEnter={() => editor?.commands.focus("start")}
          />
        ) : (
          <>
            <h1 className="text-[32px] leading-10 font-[650] tracking-[-0.025em] break-words">
              {title}
            </h1>
            <p className="mt-1 text-meta text-muted">
              Shared by {doc.ownerName} · You can edit
            </p>
          </>
        )}
        <EditorContent editor={editor} className="mt-6" />
      </main>
    </>
  );
}
