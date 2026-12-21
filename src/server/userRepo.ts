import { prisma } from "@/lib/prisma";
import type { UserRepo } from "./session";

export const userRepo: UserRepo = {
  findById: (id) => prisma.user.findUnique({ where: { id } }),
  list: () => prisma.user.findMany({ orderBy: { name: "asc" } }),
};
