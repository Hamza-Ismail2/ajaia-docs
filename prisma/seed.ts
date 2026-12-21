import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const text = (value: string, ...marks: string[]) => ({
  type: "text",
  text: value,
  ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}),
});
const paragraph = (...content: object[]) => ({ type: "paragraph", content });
const heading = (level: number, value: string) => ({
  type: "heading",
  attrs: { level },
  content: [text(value)],
});
const list = (type: "bulletList" | "orderedList", items: string[]) => ({
  type,
  content: items.map((item) => ({
    type: "listItem",
    content: [paragraph(text(item))],
  })),
});

const welcomeContent = {
  type: "doc",
  content: [
    heading(1, "Welcome to Ajaia Docs"),
    paragraph(
      text("This document is owned by Alice and shared with Bob. Text can be "),
      text("bold", "bold"),
      text(", "),
      text("italic", "italic"),
      text(" or "),
      text("underlined", "underline"),
      text("."),
    ),
    heading(2, "What you can do"),
    list("bulletList", [
      "Edit this text; changes save automatically",
      "Share a document with another user by email",
      "Import a .txt or .md file as a new document",
    ]),
    heading(3, "Try it"),
    list("orderedList", [
      "Sign in as Alice and edit this page",
      "Switch to Bob and find it under Shared with me",
      "Switch to Carol, who has no access",
    ]),
  ],
};

async function main() {
  const upsertUser = (name: string, email: string) =>
    prisma.user.upsert({
      where: { email },
      update: { name },
      create: { name, email },
    });

  const alice = await upsertUser("Alice Owner", "alice@ajaia.test");
  const bob = await upsertUser("Bob Reviewer", "bob@ajaia.test");
  await upsertUser("Carol Outsider", "carol@ajaia.test");

  // Empty updates: re-seeding never overwrites edits made since the first run.
  const welcome = await prisma.document.upsert({
    where: { id: "welcome" },
    update: {},
    create: {
      id: "welcome",
      title: "Welcome to Ajaia Docs",
      content: welcomeContent,
      ownerId: alice.id,
    },
  });
  await prisma.documentShare.upsert({
    where: { documentId_userId: { documentId: welcome.id, userId: bob.id } },
    update: {},
    create: { documentId: welcome.id, userId: bob.id },
  });

  console.log("Seeded 3 users and the welcome document.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
