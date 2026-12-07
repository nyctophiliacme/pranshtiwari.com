"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { CommandMenuDialogProps } from "./command-menu-dialog";

// The dialog's code loads on first open, so it stays out of the first paint.
const CommandMenuDialog = dynamic(() =>
  import("./command-menu-dialog").then((mod) => mod.CommandMenuDialog)
);

type CommandMenuProps = Pick<CommandMenuDialogProps, "links">;

/** The ⌘J / Ctrl+J hint and shortcut. `open` is null until first opened. */
export const CommandMenu = ({ links }: CommandMenuProps) => {
  const [open, setOpen] = useState<boolean | null>(null);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    setIsMac(window.navigator.userAgent.includes("Mac"));

    const down = (e: KeyboardEvent) => {
      if (e.key === "j" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <>
      <p className="fixed bottom-0 left-0 right-0 hidden bg-gradient-to-t from-background to-transparent p-1 pt-6 text-center text-sm text-muted-foreground xl:block print:hidden">
        Press{" "}
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 text-[10px] font-medium text-foreground">
          <span className="text-xs">{isMac ? "⌘" : "Ctrl"}</span>J
        </kbd>{" "}
        to open the command menu
      </p>
      {open !== null && (
        <CommandMenuDialog links={links} open={open} setOpen={setOpen} />
      )}
    </>
  );
};
