"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A modal on the native dialog element, which handles focus and Escape. */
export function Dialog({
  title,
  isOpen,
  onClose,
  children,
}: {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Selecting text can end outside the dialog; that shouldn't close it.
  const startedOutside = useRef(false);

  useEffect(() => {
    if (isOpen) dialog.current?.showModal();
    else dialog.current?.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      onPointerDown={(event) => {
        startedOutside.current = event.target === dialog.current;
      }}
      onClick={(event) => {
        if (startedOutside.current && event.target === dialog.current) onClose();
      }}
      className="app-dialog m-auto w-[440px] max-w-[calc(100vw-32px)] overflow-visible rounded-lg bg-bg p-0 text-ink shadow-pop"
    >
      <div className="p-5">
        <h2 className="text-base font-semibold tracking-[-0.01em]">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
