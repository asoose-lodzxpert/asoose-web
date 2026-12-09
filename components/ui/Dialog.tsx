"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** "center" for confirmations and forms; "sheet" slides in from the right. */
  variant?: "center" | "sheet";
  labelledBy?: string;
  className?: string;
}

/**
 * Native <dialog> in modal mode: focus trapping, Esc to close and inert page
 * content come from the browser. Clicking the backdrop closes it too.
 */
export function Dialog({
  open,
  onClose,
  children,
  variant = "center",
  labelledBy,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cn(
        "bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm",
        variant === "center" &&
          "dialog-pop m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl",
        variant === "sheet" &&
          "dialog-sheet my-0 ml-auto mr-0 h-dvh max-h-dvh w-full max-w-md rounded-none sm:rounded-l-3xl",
        className,
      )}
    >
      {open && children}
    </dialog>
  );
}
