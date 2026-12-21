import type { Metadata } from "next";
import { UnsavedChangesNotice } from "@/components/UnsavedChangesNotice";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ajaia Docs",
  description: "A lightweight collaborative document editor",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-gray-100 text-gray-900">
        <UnsavedChangesNotice />
        {children}
      </body>
    </html>
  );
}
