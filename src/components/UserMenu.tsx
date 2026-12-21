"use client";

import { LogOut, Search } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { runCommand, useCommand } from "@/lib/commands";
import { discardFailedSaves, flushPendingSaves } from "@/lib/pendingSaves";
import type { SessionUser } from "@/server/session";
import { Avatar } from "./ui/Avatar";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { Menu, MenuItem } from "./ui/Menu";
import { Shortcut } from "./ui/Shortcut";

export function UserMenu({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [isSwitching, setIsSwitching] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const signOut = async () => {
    setIsSwitching(true);
    try {
      await api("/api/session", { method: "DELETE" });
      // Only now: if signing out fails, unsaved text must still be tracked.
      discardFailedSaves();
      router.push("/");
      router.refresh();
    } catch (error) {
      setIsSwitching(false);
      toast.error(`Couldn't switch user. ${(error as Error).message}`);
    }
  };

  const switchUser = async () => {
    setIsSwitching(true);
    // Save first: once the session ends, the save would be refused.
    if (await flushPendingSaves()) return signOut();
    setIsSwitching(false);
    setIsConfirming(true);
  };
  useCommand("switch-user", () => {
    if (!isSwitching) void switchUser();
  });

  return (
    <>
      <Menu
        label={`Account: ${user.name}`}
        trigger={<Avatar name={user.name} />}
        disabled={isSwitching}
        triggerClassName="press inline-flex rounded-full disabled:opacity-50"
      >
        {(close) => (
          <>
            <div className="border-b border-line px-2 pt-1 pb-2">
              <p className="font-medium">{user.name}</p>
              <p className="text-meta text-muted">{user.email}</p>
            </div>
            <MenuItem
              className="mt-1"
              onClick={() => {
                close();
                runCommand("palette");
              }}
            >
              <Search size={16} strokeWidth={1.75} />
              Search
              <span className="ml-auto pl-6 text-muted">
                <Shortcut keys="Mod+K" />
              </span>
            </MenuItem>
            <MenuItem
              onClick={() => {
                close();
                void switchUser();
              }}
            >
              <LogOut size={16} strokeWidth={1.75} />
              Switch user
            </MenuItem>
          </>
        )}
      </Menu>
      <Dialog
        title="Switch user without saving?"
        isOpen={isConfirming}
        onClose={() => setIsConfirming(false)}
      >
        <p className="mt-2 text-muted">
          Your latest changes couldn&apos;t be saved. They will be lost if you
          switch now.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setIsConfirming(false)}>Stay here</Button>
          <Button
            className="text-danger-text"
            onClick={() => {
              setIsConfirming(false);
              void signOut();
            }}
          >
            Switch and lose changes
          </Button>
        </div>
      </Dialog>
    </>
  );
}
