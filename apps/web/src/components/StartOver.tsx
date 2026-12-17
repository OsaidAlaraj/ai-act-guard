"use client";

import { useState } from "react";
import type { Flow } from "../lib/flow";
import { Logo } from "./Logo";
import { Modal } from "./Modal";

interface Props {
  flow: Flow;
  /** With a result on screen there is something to keep: the PDF, and asking a person. */
  finished: boolean;
  onStartOver: () => void;
}

/** Warns that the answers will go, and offers what to do with them first. */
export function StartOver({ flow, finished, onStartOver }: Props) {
  const [open, setOpen] = useState(false);

  function askLawyer() {
    setOpen(false);
    // After the dialog has given focus back.
    setTimeout(() => {
      const email = document.querySelector<HTMLInputElement>(".callout input[type=email]");
      const card = email ?? document.querySelector(".callout");
      card?.scrollIntoView({ block: "center" });
      email?.focus({ preventScroll: true });
    }, 50);
  }

  return (
    <>
      <button
        type="button"
        className="quiet"
        onClick={() => (flow.order.length > 0 ? setOpen(true) : onStartOver())}
      >
        Start over
      </button>
      <Modal open={open} title="Start over?" onClose={() => setOpen(false)}>
        <div className="leave">
          <Logo large />
          <p>
            <strong>Your answers will be deleted.</strong>
          </p>
          <div className="leave-go">
            <button
              type="button"
              className={finished ? "quiet" : "primary"}
              onClick={() => {
                setOpen(false);
                onStartOver();
              }}
            >
              Delete and start over
            </button>
            {finished && (
              <button type="button" className="primary" onClick={askLawyer}>
                Send to a lawyer
              </button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
