import { useEffect, useRef } from "react";

/** Actions that can be started from somewhere other than their own button. */
type Command = "palette" | "share" | "switch-user";

export const runCommand = (name: Command) =>
  window.dispatchEvent(new Event(`command:${name}`));

export function useCommand(name: Command, handler: () => void) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    const listener = () => latest.current();
    window.addEventListener(`command:${name}`, listener);
    return () => window.removeEventListener(`command:${name}`, listener);
  }, [name]);
}
