"use client";

import { useState } from "react";
import { Alert } from "./Alert";
import { Modal } from "./Modal";

/** The server applies the same limit. */
const MAX_FILE_BYTES = 2_000_000;

export interface Material {
  readonly description: string;
  readonly file?: File | undefined;
}

interface Props {
  open: boolean;
  value: Material;
  onClose: () => void;
  onSave: (value: Material) => void;
}

/** What is wrong with a chosen file, or nothing. */
export function fileProblem(file: File): string {
  if (!/\.(pdf|docx)$/i.test(file.name)) return "Choose a .pdf or .docx file.";
  return file.size > MAX_FILE_BYTES ? "That file is larger than 2 MB." : "";
}

const size = (bytes: number) => `${Math.max(1, Math.round(bytes / 1_000))} KB`;

function Form({ value, onSave }: Pick<Props, "value" | "onSave">) {
  const [description, setDescription] = useState(value.description);
  const [file, setFile] = useState(value.file);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);

  function take(chosen: File | undefined) {
    if (!chosen) return;
    const wrong = fileProblem(chosen);
    setProblem(wrong);
    if (!wrong) setFile(chosen);
  }

  return (
    <>
      {file ? (
        <p className="attached">
          <span>
            <strong>{file.name}</strong>
            <small>{size(file.size)}</small>
          </span>
          <button type="button" className="quiet" onClick={() => setFile(undefined)}>
            Remove
          </button>
        </p>
      ) : (
        <label
          className="drop"
          data-over={over || undefined}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            take(event.dataTransfer.files[0]);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 16V4m0 0-5 5m5-5 5 5M4 16v4h16v-4" />
          </svg>
          <strong>Drop a file here, or browse</strong>
          <small>PDF or Word, up to 2 MB</small>
          <input
            type="file"
            className="sr"
            aria-label="Drop a file here, or browse"
            accept=".pdf,.docx"
            onChange={(event) => take(event.target.files?.[0])}
          />
        </label>
      )}
      {problem && <Alert>{problem}</Alert>}
      <label className="write">
        Or say what the tool does, in your own words
        <textarea
          aria-label="Or say what the tool does, in your own words"
          maxLength={2000}
          value={description}
          placeholder="For example: it answers customers’ questions in a chat window on our website."
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>
      <p className="fine">
        An AI model reads this to suggest answers. You still choose every answer yourself. Use
        invented details only.
      </p>
      <div className="actions">
        <button
          type="button"
          className="primary"
          disabled={!file && !description.trim()}
          onClick={() => onSave({ description: description.trim(), file })}
        >
          Use this
        </button>
      </div>
    </>
  );
}

/** A file or a few words, for a tool with no readable public page. */
export function Describe({ open, value, onClose, onSave }: Props) {
  return (
    <Modal open={open} title="Tell us about the tool" onClose={onClose}>
      {/* The dialog mounts it only while open, so it always starts from what is saved. */}
      <Form value={value} onSave={onSave} />
    </Modal>
  );
}
