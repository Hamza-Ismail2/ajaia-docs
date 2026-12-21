import { useEditorState, type Editor } from "@tiptap/react";
import { describeLength } from "@/lib/wordCount";

/** Needs the editor from the start: a later one would only count once edited. */
export function WordCount({ editor }: { editor: Editor }) {
  const length = useEditorState({
    editor,
    selector: ({ editor }) => describeLength(editor.getText()),
  });

  return (
    <p className="pointer-events-none fixed bottom-3 left-4 z-10 rounded-md bg-bg px-1 text-meta text-muted tabular-nums">
      {length}
    </p>
  );
}
