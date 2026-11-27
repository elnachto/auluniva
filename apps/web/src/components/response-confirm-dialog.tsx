'use client';

import { useEffect, useId, useRef } from 'react';
import { PillButton } from './apertura';

export function ResponseConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) {
      dialog.current?.close();
      return;
    }
    const target = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.current?.showModal();
    cancel.current?.focus();
    return () => {
      dialog.current?.close();
      target?.focus();
    };
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className="workspace-dialog"
      aria-labelledby={id}
      aria-describedby={id + '-help'}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!busy) onCancel();
      }}
    >
      <h2 id={id}>{title}</h2>
      <p id={id + '-help'}>{description}</p>
      <div className="unit-form-actions">
        <button
          ref={cancel}
          type="button"
          className="institution-refresh"
          disabled={busy}
          onClick={onCancel}
        >
          {cancelLabel}
        </button>
        <PillButton disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </PillButton>
      </div>
    </dialog>
  );
}
