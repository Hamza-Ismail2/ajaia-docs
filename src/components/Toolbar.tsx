"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold,
  Check,
  ChevronDown,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { Menu, menuItemClass } from "./ui/Menu";
import { Shortcut } from "./ui/Shortcut";
import { Tooltip } from "./ui/Tooltip";

const textStyles = [
  { level: null, label: "Normal", className: "", shortcut: "Mod+Alt+0" },
  { level: 1, label: "Heading 1", className: "text-lg font-semibold", shortcut: "Mod+Alt+1" },
  { level: 2, label: "Heading 2", className: "text-base font-semibold", shortcut: "Mod+Alt+2" },
  { level: 3, label: "Heading 3", className: "font-semibold", shortcut: "Mod+Alt+3" },
] as const;

export function Toolbar({ editor }: { editor: Editor | null }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor && {
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
        level:
          ([1, 2, 3] as const).find((level) =>
            editor.isActive("heading", { level }),
          ) ?? null,
        bulletList: editor.isActive("bulletList"),
        orderedList: editor.isActive("orderedList"),
        canUndo: editor.can().undo(),
        canRedo: editor.can().redo(),
      },
  });

  const run = () => {
    // At once, because TipTap's own focus waits a frame and typing would be lost.
    editor!.view.focus();
    return editor!.chain().focus();
  };
  const isLoading = !editor;
  const current = textStyles.find(({ level }) => level === (state?.level ?? null))!;

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="mx-auto flex h-10 w-full max-w-[728px] items-center gap-0.5 px-4"
    >
      <ToolButton icon={Undo2} label="Undo" shortcut="Mod+Z" disabled={isLoading || !state?.canUndo} onClick={() => run().undo().run()} />
      <ToolButton icon={Redo2} label="Redo" shortcut="Mod+Shift+Z" disabled={isLoading || !state?.canRedo} onClick={() => run().redo().run()} />
      <Divider />
      <Menu
        label={`Text style: ${current.label}`}
        align="start"
        disabled={isLoading}
        trigger={
          <>
            <span className="w-[68px] text-left">{current.label}</span>
            <ChevronDown size={14} strokeWidth={1.75} />
          </>
        }
        triggerClassName="press flex h-7 items-center gap-1 rounded-md px-2 text-muted hover:bg-hover hover:text-ink aria-expanded:bg-hover disabled:opacity-40"
      >
        {(close) =>
          textStyles.map(({ level, label, className, shortcut }) => (
            <button
              key={label}
              type="button"
              role="menuitemradio"
              aria-checked={current.label === label}
              tabIndex={-1}
              onClick={() => {
                close();
                if (level) run().setHeading({ level }).run();
                else run().setParagraph().run();
              }}
              className={`${menuItemClass} min-w-60`}
            >
              <span className={`flex-1 ${className}`}>{label}</span>
              {current.label === label ? (
                <Check size={14} strokeWidth={2} />
              ) : (
                <span className="text-muted">
                  <Shortcut keys={shortcut} />
                </span>
              )}
            </button>
          ))
        }
      </Menu>
      <Divider />
      <ToolButton icon={Bold} label="Bold" shortcut="Mod+B" active={state?.bold} disabled={isLoading} onClick={() => run().toggleBold().run()} />
      <ToolButton icon={Italic} label="Italic" shortcut="Mod+I" active={state?.italic} disabled={isLoading} onClick={() => run().toggleItalic().run()} />
      <ToolButton icon={Underline} label="Underline" shortcut="Mod+U" active={state?.underline} disabled={isLoading} onClick={() => run().toggleUnderline().run()} />
      <Divider />
      <ToolButton icon={List} label="Bulleted list" shortcut="Mod+Shift+8" active={state?.bulletList} disabled={isLoading} onClick={() => run().toggleBulletList().run()} />
      <ToolButton icon={ListOrdered} label="Numbered list" shortcut="Mod+Shift+7" active={state?.orderedList} disabled={isLoading} onClick={() => run().toggleOrderedList().run()} />
    </div>
  );
}

const Divider = () => <span aria-hidden className="mx-1.5 h-4 w-px bg-line" />;

function ToolButton({
  icon: Icon,
  label,
  shortcut,
  active,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  shortcut: string;
  /** Leave undefined for buttons that aren't toggles. */
  active?: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip label={label} shortcut={shortcut}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        disabled={disabled}
        // Keeps the text selection when the button is clicked.
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
        className={`press inline-flex size-7 items-center justify-center rounded-md hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-40 ${
          active ? "bg-hover text-ink" : "text-muted"
        }`}
      >
        <Icon size={16} strokeWidth={active ? 2.25 : 1.75} />
      </button>
    </Tooltip>
  );
}
