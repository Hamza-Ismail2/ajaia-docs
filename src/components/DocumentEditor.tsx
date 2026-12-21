"use client";

import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { useEffect, useState } from "react";
import { createAutosaver, type SaveStatus } from "@/lib/autosave";
import { editorExtensions } from "@/lib/editorExtensions";
import { registerSource } from "@/lib/pendingSaves";
import { saveContent, saveOnUnload } from "@/lib/saveContent";
import type { DocContent } from "@/lib/validation";
import type { DocumentView } from "@/server/documents";
import { DocumentTitle } from "./DocumentTitle";
import { SaveIndicator } from "./SaveIndicator";
import { Toolbar } from "./Toolbar";

const editorProps = {
  attributes: { "aria-label": "Document content", class: "doc-content" },
};

export function DocumentEditor({ doc }: { doc: DocumentView }) {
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

  // Unmounting covers route changes: the cleanup flushes the pending save.
  useEffect(() => registerSource(autosaver), [autosaver]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      const unsaved = autosaver.unsaved();
      if (!unsaved) return;
      if (autosaver.hasFailed() || !saveOnUnload(doc.id, unsaved.value)) {
        // Can't finish in the background, so save now and ask the user to wait.
        event.preventDefault();
        void autosaver.flush();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [autosaver, doc.id]);

  return (
    <main className="mx-auto w-full max-w-[800px] px-4 py-6">
      <div className="flex items-start justify-between gap-6">
        <DocumentTitle doc={doc} />
        <SaveIndicator status={status} onRetry={() => void autosaver.flush()} />
      </div>
      <Toolbar editor={editor} />
      <div className="mt-4 rounded-sm border border-gray-200 bg-white shadow-sm">
        <EditorContent editor={editor} />
      </div>
    </main>
  );
}
