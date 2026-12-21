import { useEditorState, type Editor } from "@tiptap/react";
import { describeLength } from "@/lib/wordCount";

export function WordCount({ editor }: { editor: Editor | null }) {
  const length = useEditorState({
    editor,
    selector: ({ editor }) => describeLength(editor?.getText() ?? ""),
  });

  return (
    <p className="pointer-events-none fixed bottom-3 left-4 z-10 rounded-md bg-bg px-1 text-meta text-muted tabular-nums">
      {length}
    </p>
  );
}
