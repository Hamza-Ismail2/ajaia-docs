"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { discardFailedSaves, flushPendingSaves } from "@/lib/pendingSaves";
import type { SessionUser } from "@/server/session";
import { Avatar } from "./ui/Avatar";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";
import { Menu, MenuItem } from "./ui/Menu";

export function UserMenu({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);

  const signOut = async () => {
    try {
      await api("/api/session", { method: "DELETE" });
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(`Couldn't switch user. ${(error as Error).message}`);
    }
  };

  const switchUser = async () => {
    // Save first: once the session ends, the save would be refused.
    if (await flushPendingSaves()) await signOut();
    else setIsConfirming(true);
  };

  return (
    <>
      <Menu
        label={`Account: ${user.name}`}
        trigger={<Avatar name={user.name} />}
        triggerClassName="press inline-flex rounded-full"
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
              discardFailedSaves();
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
