"use client";

import { Btn } from "../../../brightline/ui";
import { Top } from "../desk-parts";

/** A console page that could not be loaded: say so plainly and offer another try. */
export default function ConsoleError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert">
      <Top
        title="This page did not load"
        lead="Something went wrong on our side. Your work in other pages is safe."
      />
      <Btn kind="main" onClick={reset}>
        Try again
      </Btn>
    </div>
  );
}
