import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy = false, onClose, onConfirm }: ConfirmDialogProps) {
  return (
    <Modal title={title} open={open} onClose={busy ? () => undefined : onClose}>
      <div className="flex items-start gap-3">
        <span className="brand-icon-tile h-10 w-10 shrink-0 bg-brand-100 text-brand-700" aria-hidden="true"><AlertTriangle size={18} /></span>
        <p className="text-sm leading-6 text-slate-600">{message}</p>
      </div>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Deleting...' : confirmLabel}</button>
      </div>
    </Modal>
  );
}
