import { useCallback, useEffect, useId, useRef } from 'react';
import { useModal } from '../hooks/useModal';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmação antes de uma ação que não dá para desfazer (excluir). Esc ou "Cancelar" fecham. */
export function ConfirmDialog({ title, message, confirmLabel, busy = false, onConfirm, onCancel }: ConfirmDialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const messageId = useId();
  // useModal roda de novo se a função mudar: guardamos a mais recente e passamos uma estável
  const cancelRef = useRef(onCancel);
  useEffect(() => { cancelRef.current = onCancel; });
  const busyRef = useRef(busy);
  useEffect(() => { busyRef.current = busy; });
  const close = useCallback(() => { if (!busyRef.current) cancelRef.current(); }, []);
  useModal(ref, close);

  return (
    <div className="admin-dialog-root">
      <div className="admin-dialog-backdrop" onClick={busy ? undefined : onCancel} />
      <div
        className="admin-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        tabIndex={-1}
        ref={ref}
      >
        <h2 id={titleId}>{title}</h2>
        <p id={messageId}>{message}</p>
        <div className="admin-dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
          <button type="button" className="btn admin-btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Excluindo…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
