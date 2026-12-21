"use client";

import { useSyncExternalStore } from "react";

/** Browser only. */
export const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

const useIsMac = () =>
  useSyncExternalStore(
    () => () => {},
    isMac,
    () => false,
  );

const macKeys: Record<string, string> = { Mod: "⌘", Shift: "⇧", Alt: "⌥" };

/** Shows keys like "Mod+Shift+8" the way the user's system writes them. */
export function Shortcut({ keys }: { keys: string }) {
  const hasMacKeys = useIsMac();
  const parts = keys.split("+");
  return (
    <kbd className="font-mono text-[11px]">
      {hasMacKeys
        ? parts.map((key) => macKeys[key] ?? key).join("")
        : parts.map((key) => (key === "Mod" ? "Ctrl" : key)).join("+")}
    </kbd>
  );
}
