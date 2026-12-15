"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  open: boolean;
  title: string;
  /** "drawer" slides in from the side; otherwise it opens in the middle. */
  kind?: "drawer" | "popup";
  onClose: () => void;
  children: ReactNode;
}

/** The platform's modal dialog: it traps focus, closes on Escape and gives focus back. */
export function Modal({ open, title, kind = "popup", onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className={kind}
      aria-label={title}
      onClose={onClose}
      // A click on the dimmed page outside the box closes it.
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="dialog-box">
        <div className="dialog-head">
          <h2>{title}</h2>
          <button type="button" className="icon" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        {/* Only while open, so a closed dialog holds no second copy of the page's content. */}
        {open && children}
      </div>
    </dialog>
  );
}
