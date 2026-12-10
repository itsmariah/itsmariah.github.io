import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';

type Tone = 'success' | 'error';
type Notify = (message: string, tone?: Tone) => void;

const FeedbackContext = createContext<Notify | null>(null);
const SUCCESS_MS = 4000;

/**
 * Aviso depois de cada operação do painel. Sucesso some sozinho; erro fica até ser fechado.
 * As duas regiões ficam sempre montadas para o leitor de tela anunciar as mensagens.
 */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ id: number; text: string; tone: Tone } | null>(null);
  const nextId = useRef(0);

  const notify = useCallback<Notify>((text, tone = 'success') => {
    setMessage({ id: ++nextId.current, text, tone });
  }, []);

  useEffect(() => {
    if (message?.tone !== 'success') return;
    const timer = setTimeout(() => setMessage(null), SUCCESS_MS);
    return () => clearTimeout(timer);
  }, [message]);

  const render = (tone: Tone) =>
    message?.tone === tone && (
      <div className={`admin-feedback is-${tone}`} key={message.id}>
        {tone === 'success' ? <CircleCheck size={18} aria-hidden="true" /> : <CircleAlert size={18} aria-hidden="true" />}
        <span>{message.text}</span>
        <button type="button" className="admin-feedback-close" onClick={() => setMessage(null)} aria-label="Fechar aviso">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    );

  return (
    <FeedbackContext.Provider value={notify}>
      {children}
      <div className="admin-feedback-region">
        <div role="status" aria-live="polite">{render('success')}</div>
        <div role="alert">{render('error')}</div>
      </div>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const notify = useContext(FeedbackContext);
  if (!notify) throw new Error('useFeedback precisa estar dentro de <FeedbackProvider>');
  return notify;
}
