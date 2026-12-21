import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { SessionUser } from "@/server/session";
import { CommandPalette } from "./CommandPalette";
import { UserMenu } from "./UserMenu";

export function EditorTopBar({
  title,
  user,
  canShare,
  children,
}: {
  title?: string;
  user: SessionUser;
  canShare?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg px-4">
      <Link
        href="/"
        className="flex shrink-0 items-center gap-1.5 rounded-sm text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} strokeWidth={1.75} />
        Documents
      </Link>
      {title && (
        <>
          <span aria-hidden className="text-faint">
            /
          </span>
          <span className="min-w-0 truncate font-medium">{title}</span>
        </>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {children}
        <UserMenu user={user} />
      </div>
      <CommandPalette user={user} canShare={canShare} />
    </header>
  );
}
