'use client';
import { useState } from 'react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  reasonLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (reason?: string) => void;
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger, reasonLabel, busy, onCancel, onConfirm }: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const needsReason = !!reasonLabel;
  const invalid = needsReason && reason.trim().length < 3;

  return (
    <Modal
      open={open}
      onClose={() => {
        setReason('');
        onCancel();
      }}
      title={title}
      footer={
        <>
          <button className="btn" onClick={onCancel} disabled={busy}>
            Back
          </button>
          <button
            className={`btn ${danger ? 'btn-error' : 'btn-primary'}`}
            disabled={busy || invalid}
            onClick={() => {
              onConfirm(needsReason ? reason.trim() : undefined);
              setReason('');
            }}
          >
            {busy && <span className="loading loading-spinner loading-xs" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-base-content/70">{message}</p>
      {needsReason && (
        <label className="form-control mt-4 block">
          <span className="mb-1 block text-sm font-medium">{reasonLabel}</span>
          <textarea className="textarea w-full" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      )}
    </Modal>
  );
}
