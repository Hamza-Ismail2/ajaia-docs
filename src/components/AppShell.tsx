"use client";

import { MotionConfig } from "motion/react";
import NextTopLoader from "nextjs-toploader";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { UnsavedChangesNotice } from "./UnsavedChangesNotice";

/** App-wide behaviour: motion settings, route progress, toasts, save guard. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
    >
      <NextTopLoader
        color="var(--accent)"
        height={2}
        showSpinner={false}
        shadow={false}
      />
      <UnsavedChangesNotice />
      {children}
      <Toaster
        position="bottom-center"
        // Older toasts of another height would show their text around the new one.
        visibleToasts={1}
        style={{ fontFamily: "inherit" }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              "flex w-max max-w-[min(28rem,calc(100vw-2rem))] items-center gap-3 rounded-[18px] bg-ink px-4 py-2 text-ui text-white shadow-pop left-1/2 -translate-x-1/2",
            actionButton: "font-medium underline underline-offset-2",
          },
        }}
      />
    </MotionConfig>
  );
}
