"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import type { ReactNode } from "react";

const headingLevels = [1, 2, 3] as const;

export function Toolbar({ editor }: { editor: Editor | null }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor && {
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
        heading: headingLevels.find((level) =>
          editor.isActive("heading", { level }),
        ),
        bulletList: editor.isActive("bulletList"),
        orderedList: editor.isActive("orderedList"),
        canUndo: editor.can().undo(),
        canRedo: editor.can().redo(),
      },
  });

  const run = () => editor!.chain().focus();
  const disabled = !editor;

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-2 z-10 mt-4 flex flex-wrap items-center gap-1 rounded-lg border border-gray-200 bg-white p-1 shadow-sm"
    >
      <ToolbarButton label="Bold" active={state?.bold} disabled={disabled} onClick={() => run().toggleBold().run()}>
        <span className="font-bold">B</span>
      </ToolbarButton>
      <ToolbarButton label="Italic" active={state?.italic} disabled={disabled} onClick={() => run().toggleItalic().run()}>
        <span className="italic">I</span>
      </ToolbarButton>
      <ToolbarButton label="Underline" active={state?.underline} disabled={disabled} onClick={() => run().toggleUnderline().run()}>
        <span className="underline">U</span>
      </ToolbarButton>
      <Divider />
      {headingLevels.map((level) => (
        <ToolbarButton
          key={level}
          label={`Heading ${level}`}
          active={state?.heading === level}
          disabled={disabled}
          onClick={() => run().toggleHeading({ level }).run()}
        >
          H{level}
        </ToolbarButton>
      ))}
      <Divider />
      <ToolbarButton label="Bulleted list" active={state?.bulletList} disabled={disabled} onClick={() => run().toggleBulletList().run()}>
        • List
      </ToolbarButton>
      <ToolbarButton label="Numbered list" active={state?.orderedList} disabled={disabled} onClick={() => run().toggleOrderedList().run()}>
        1. List
      </ToolbarButton>
      <Divider />
      <ToolbarButton label="Undo" disabled={!state?.canUndo} onClick={() => run().undo().run()}>
        Undo
      </ToolbarButton>
      <ToolbarButton label="Redo" disabled={!state?.canRedo} onClick={() => run().redo().run()}>
        Redo
      </ToolbarButton>
    </div>
  );
}

const Divider = () => (
  <span aria-hidden className="mx-1 h-5 w-px bg-gray-200" />
);

function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  /** Leave undefined for buttons that aren't toggles. */
  active?: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keeps the text selection when the button is clicked.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`min-w-8 rounded px-2 py-1 text-sm disabled:opacity-40 ${
        active ? "bg-blue-100 text-blue-800" : "enabled:hover:bg-gray-100"
      }`}
    >
      {children}
    </button>
  );
}
