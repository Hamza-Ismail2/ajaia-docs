"use client";

import { useSyncExternalStore } from "react";

const useIsMac = () =>
  useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  );

const macKeys: Record<string, string> = { Mod: "⌘", Shift: "⇧", Alt: "⌥" };

/** Shows keys like "Mod+Shift+8" the way the user's system writes them. */
export function Shortcut({ keys }: { keys: string }) {
  const isMac = useIsMac();
  const parts = keys.split("+");
  return (
    <kbd className="font-mono text-[11px] opacity-70">
      {isMac
        ? parts.map((key) => macKeys[key] ?? key).join("")
        : parts.map((key) => (key === "Mod" ? "Ctrl" : key)).join("+")}
    </kbd>
  );
}
