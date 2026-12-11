import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { getDuolingoSyncStatus, type DuolingoSyncStatus } from '../learning/adminApi';

const when = (iso: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

/** Linha discreta com o resultado da última busca no Duolingo (o endereço não é oficial e pode parar) */
export function DuolingoStatus() {
  const [status, setStatus] = useState<DuolingoSyncStatus | null>(null);

  useEffect(() => {
    let active = true;
    getDuolingoSyncStatus().then((s) => { if (active) setStatus(s); }).catch(() => {});
    return () => { active = false; };
  }, []);

  if (!status) return null;
  return (
    <p className={`admin-sync ${status.ok ? 'is-ok' : 'is-error'}`}>
      {status.ok ? <CircleCheck size={15} aria-hidden="true" /> : <CircleAlert size={15} aria-hidden="true" />}
      {status.ok
        ? `Duolingo: última busca em ${when(status.ran_at)} deu certo.`
        : `Duolingo: a última busca (${when(status.ran_at)}) falhou: ${status.message ?? 'erro desconhecido'}. O site continua mostrando a última foto boa.`}
    </p>
  );
}
