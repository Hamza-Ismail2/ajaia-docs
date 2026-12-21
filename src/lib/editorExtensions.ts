import StarterKit from "@tiptap/starter-kit";

/** Exactly the formats in scope; the schema drops anything else. */
export const editorExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: false,
    code: false,
    codeBlock: false,
    blockquote: false,
    strike: false,
    horizontalRule: false,
    // Would edit the document on first click, so merely opening one would save it.
    trailingNode: false,
  }),
];
