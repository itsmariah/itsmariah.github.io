import { cloneElement, useId, type ReactElement } from 'react';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  /** O controle (input, select ou textarea): recebe id, aria-invalid e aria-describedby */
  children: ReactElement<Record<string, unknown>>;
  className?: string;
}

/** Rótulo + controle + dica + erro, ligados por id para o leitor de tela */
export function Field({ label, error, hint, optional, children, className = '' }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`form-group admin-field ${className}`}>
      <label htmlFor={id}>
        {label}
        {optional && <span className="admin-optional"> (opcional)</span>}
      </label>
      {cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {hint && <span className="admin-hint" id={hintId}>{hint}</span>}
      {error && <span className="admin-error" id={errorId}>{error}</span>}
    </div>
  );
}
