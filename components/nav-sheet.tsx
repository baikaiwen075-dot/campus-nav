"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";

export function NavSheet({ title, wide, onClose, children }: {
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-sheet-autofocus]")?.focus({ preventScroll: true });
  }, []);

  function close() {
    dialogRef.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={wide ? "nav-sheet nav-sheet-wide" : "nav-sheet"}
      aria-labelledby={headingId}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <header className="sheet-heading">
        <h2 id={headingId}>{title}</h2>
        <button type="button" className="sheet-close focus-ring" onClick={close} aria-label="关闭">
          <X size={19} aria-hidden="true" />
        </button>
      </header>
      <div className="sheet-body">{children(close)}</div>
    </dialog>
  );
}
