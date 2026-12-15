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
  // Where the press began: selecting text and letting go outside must not close the box.
  const pressed = useRef<EventTarget | null>(null);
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
      onPointerDown={(event) => (pressed.current = event.target)}
      onClick={(event) =>
        event.target === dialog.current && pressed.current === dialog.current && onClose()
      }
      // A file dropped beside the drop area must not make the browser leave the app.
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => event.preventDefault()}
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
