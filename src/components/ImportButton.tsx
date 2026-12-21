"use client";

import { useRouter } from "nextjs-toploader/app";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { checkImportFile, IMPORT_EXTENSIONS } from "@/lib/importRules";
import { markUnseen } from "@/lib/newDocument";
import { uploadImport } from "@/lib/uploadImport";
import { Button } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";

/** Lets the user choose a file and imports it. Render `input` for it to work. */
export function useImport() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const importFile = async (file: File) => {
    if (isImporting) return;
    const check = checkImportFile(file);
    if (!check.ok) {
      toast.error(`Couldn't import ${file.name}. ${check.message}`);
      return;
    }

    setIsImporting(true);
    const id = toast(<ImportProgress name={file.name} sent={0} />, {
      duration: Infinity,
    });
    try {
      const document = await uploadImport(file, (sent) =>
        toast(<ImportProgress name={file.name} sent={sent} />, {
          id,
          duration: Infinity,
        }),
      );
      markUnseen(document.id);
      const open = () => router.push(`/documents/${document.id}`);
      // Someone who has moved on to another page is offered the document
      // instead of being pulled away.
      const hasMovedOn = !isMounted.current;
      toast(`Imported ${file.name}`, {
        id,
        duration: 4000,
        action: hasMovedOn ? { label: "Open", onClick: open } : undefined,
      });
      if (!hasMovedOn) open();
    } catch (error) {
      toast.error(`Couldn't import ${file.name}. ${(error as Error).message}`, {
        id,
        duration: 6000,
      });
    } finally {
      setIsImporting(false);
    }
  };

  return {
    isImporting,
    choose: () => input.current?.click(),
    input: (
      <input
        ref={input}
        type="file"
        hidden
        aria-label="File to import"
        accept={IMPORT_EXTENSIONS.join(",")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // Lets the same file be chosen again.
          if (file) void importFile(file);
        }}
      />
    ),
  };
}

export function ImportButton({ asText = false }: { asText?: boolean }) {
  const { isImporting, choose, input } = useImport();

  return (
    <>
      {input}
      {asText ? (
        <button
          type="button"
          disabled={isImporting}
          onClick={choose}
          className="rounded-sm font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink disabled:opacity-50"
        >
          import a .txt or .md file
        </button>
      ) : (
        <Tooltip label="Import a file" shortcut="I">
          <Button
            disabled={isImporting}
            onClick={choose}
            aria-describedby="import-hint"
            aria-keyshortcuts="i"
            className="w-24"
          >
            {isImporting ? "Importing…" : "Import"}
          </Button>
        </Tooltip>
      )}
    </>
  );
}

/** Toast content: the real share uploaded, then a wait of unknown length. */
function ImportProgress({ name, sent }: { name: string; sent: number }) {
  const isConverting = sent === 1;
  const percent = Math.round(sent * 100);
  return (
    <div className="w-64">
      <div className="flex justify-between gap-3">
        <span className="truncate">
          {isConverting ? "Converting…" : `Uploading ${name}`}
        </span>
        {!isConverting && (
          <span aria-hidden className="tabular-nums">
            {percent}%
          </span>
        )}
      </div>
      <div
        role="progressbar"
        aria-label={`Importing ${name}`}
        aria-valuenow={isConverting ? undefined : percent}
        className="mt-1.5 mb-0.5 h-0.5 overflow-hidden rounded-full bg-white/20"
      >
        <div
          data-converting={isConverting}
          style={{ transform: isConverting ? undefined : `scaleX(${sent})` }}
          className="import-bar h-full bg-white"
        />
      </div>
    </div>
  );
}
