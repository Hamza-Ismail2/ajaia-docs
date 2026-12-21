"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { Ellipsis } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, isNotFound, isSignedOut } from "@/lib/api";
import { createAutosaver, type SaveStatus } from "@/lib/autosave";
import { editorExtensions } from "@/lib/editorExtensions";
import { registerSource } from "@/lib/pendingSaves";
import { saveContent, saveOnUnload } from "@/lib/saveContent";
import { useRename } from "@/lib/useRename";
import type { DocContent } from "@/lib/validation";
import type { DocumentView } from "@/server/documents";
import type { SessionUser } from "@/server/session";
import { CopyLinkButton } from "./CopyLinkButton";
import { DocumentTitle, type DocumentTitleHandle } from "./DocumentTitle";
import { EditorTopBar } from "./EditorTopBar";
import { SavePill } from "./SavePill";
import { ShareDialog } from "./ShareDialog";
import { Toolbar } from "./Toolbar";
import { HoldToDelete } from "./ui/HoldToDelete";
import { Menu } from "./ui/Menu";
import { WordCount } from "./WordCount";

const extensions = [
  ...editorExtensions,
  Placeholder.configure({ placeholder: "Start writing…" }),
];
const editorProps = {
  attributes: { "aria-label": "Document content", class: "doc-content" },
};

export function DocumentEditor({
  doc,
  user,
  people,
}: {
  doc: DocumentView;
  user: SessionUser;
  people: SessionUser[];
}) {
  const router = useRouter();
  const { title, rename, isUnsaved } = useRename(doc.id, doc.title);
  const titleRef = useRef<DocumentTitleHandle>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [status, setStatus] = useState<SaveStatus>({ kind: "saved" });
  const [mustSignIn, setMustSignIn] = useState(false);
  const [autosaver] = useState(() =>
    createAutosaver<DocContent>({
      save: (content) =>
        saveContent(doc.id, content).catch((error) => {
          setMustSignIn(isSignedOut(error));
          throw error;
        }),
      isPermanent: isNotFound,
      onStatus: (next) => {
        setStatus(next);
        // A toast, because this can also happen just after leaving the page.
        if (next.kind === "rejected") {
          toast.error(
            `Your last changes to ${doc.title} weren't saved. It was deleted, or you no longer have access.`,
            { duration: 10_000 },
          );
        }
      },
    }),
  );

  const editor = useEditor({
    extensions,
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

  const isRejected = status.kind === "rejected";
  useEffect(() => {
    if (isRejected) editor?.setEditable(false, false);
  }, [editor, isRejected]);

  // Ctrl/⌘+S saves now and confirms it, instead of opening the browser's dialog.
  useEffect(() => {
    const onKeyDown = async (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "s" || event.shiftKey || event.altKey) return;
      if (!event.metaKey && !event.ctrlKey) return;
      event.preventDefault();
      const results = await Promise.all([
        titleRef.current?.save() ?? true,
        autosaver.flush(),
      ]);
      if (results.every(Boolean) && !autosaver.unsaved()) {
        setStatus((current) =>
          current.kind === "rejected" ? current : { kind: "saved" },
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [autosaver]);

  const remove = async () => {
    setIsDeleting(true);
    // Text can't be saved once the document is gone.
    const unsaved = autosaver.unsaved();
    autosaver.discard();
    editor?.setEditable(false, false);
    try {
      await api(`/api/documents/${doc.id}`, { method: "DELETE" });
      toast(`Deleted ${title}`);
      router.push("/");
      router.refresh();
    } catch (error) {
      setIsDeleting(false);
      editor?.setEditable(true, false);
      if (unsaved) autosaver.change(unsaved.value);
      toast.error(`Couldn't delete. ${(error as Error).message}`);
    }
  };

  const isSending = status.kind === "saving" && status.isSending;

  return (
    <>
      <EditorTopBar title={title} user={user}>
        <SavePill
          status={status}
          mustSignIn={mustSignIn}
          onRetry={() => void autosaver.flush()}
        />
        <CopyLinkButton />
        {doc.shares && (
          <ShareDialog
            documentId={doc.id}
            owner={user}
            people={people}
            initialShares={doc.shares}
          />
        )}
        {doc.isOwner && (
          <Menu
            label="Document actions"
            disabled={isDeleting}
            trigger={<Ellipsis size={16} strokeWidth={1.75} />}
            triggerClassName="press inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink disabled:opacity-40 aria-expanded:bg-hover"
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
        <Toolbar editor={isRejected || isDeleting ? null : editor} />
        <span
          aria-hidden
          data-state={
            isSending ? "sending" : status.kind === "saved" ? "done" : "idle"
          }
          className="save-line absolute inset-x-0 -bottom-px h-px bg-accent"
        />
      </div>
      <main className="mx-auto w-full max-w-[728px] px-6 pt-12">
        {isRejected && (
          <p className="mb-6 text-danger-text">
            This document was deleted, or you no longer have access. You can
            still copy your text from here.
          </p>
        )}
        {doc.isOwner ? (
          <DocumentTitle
            ref={titleRef}
            id={doc.id}
            title={title}
            onRename={rename}
            isUnsaved={isUnsaved}
            onEnter={() => {
              // Not TipTap's focus command: it waits a frame, and letters
              // typed in that moment would be lost.
              editor?.commands.setTextSelection(0);
              editor?.view.focus();
            }}
          />
        ) : (
          <>
            <h1 className="text-[32px] leading-10 font-[650] tracking-[-0.025em] break-words">
              {title}
            </h1>
            <p className="mt-1 text-meta text-muted">
              Shared by {doc.ownerName}
              {!isRejected && " · You can edit"}
            </p>
          </>
        )}
        <EditorContent editor={editor} className="mt-6" />
      </main>
      {editor && <WordCount editor={editor} />}
    </>
  );
}
