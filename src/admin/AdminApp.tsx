import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { CalendarCheck, Eye, EyeOff, LogOut, NotebookPen } from 'lucide-react';
import { getSession, isAdmin, onSessionChange, signIn, signOut } from '../learning/adminApi';
import { friendlyMessage } from '../learning/errors';
import { isSupabaseConfigured } from '../learning/supabase';
import { ActivitiesPanel } from './ActivitiesPanel';
import { FeedbackProvider, useFeedback } from './Feedback';
import { RecapsPanel } from './RecapsPanel';

type Access = 'checking' | 'admin' | 'denied' | 'error';

export function AdminApp() {
  return (
    <FeedbackProvider>
      <div className="admin">
        <header className="admin-top">
          <a className="logo" href="/">itsmariah<span>.</span><span className="visually-hidden"> (voltar ao portfólio)</span></a>
          <span className="admin-top-label">Painel da Learning Journey</span>
        </header>
        <main className="admin-main">
          {isSupabaseConfigured ? <AuthGate /> : <SetupNotice />}
        </main>
      </div>
    </FeedbackProvider>
  );
}

function SetupNotice() {
  return (
    <section className="admin-card admin-narrow">
      <h1 className="admin-title">Supabase não configurado</h1>
      <p className="admin-muted">
        Este build foi feito sem <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
        Siga o passo a passo em <code>docs/supabase-setup.md</code> e gere o build de novo.
      </p>
    </section>
  );
}

/** Login → confere se a conta está em `admins` → painel. A proteção de verdade é o RLS do banco. */
function AuthGate() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [access, setAccess] = useState<Access>('checking');

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    getSession()
      .then((s) => { if (active) setSession(s); })
      .catch(() => { if (active) setSession(null); });
    onSessionChange((s) => { if (active) setSession(s); }).then((off) => {
      if (active) unsubscribe = off;
      else off();
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    setAccess('checking');
    isAdmin(userId)
      .then((ok) => { if (active) setAccess(ok ? 'admin' : 'denied'); })
      .catch(() => { if (active) setAccess('error'); });
    return () => { active = false; };
  }, [userId]);

  if (session === undefined || (session && access === 'checking')) {
    return <p className="admin-loading" role="status">Carregando…</p>;
  }
  if (!session) return <LoginForm />;
  if (access !== 'admin') {
    return (
      <section className="admin-card admin-narrow">
        <h1 className="admin-title">{access === 'denied' ? 'Sem acesso' : 'Não foi possível conferir o acesso'}</h1>
        <p className="admin-muted">
          {access === 'denied'
            ? `A conta ${session.user.email ?? ''} entrou, mas não está autorizada a editar a Learning Journey.`
            : 'Verifique a conexão e tente entrar de novo.'}
        </p>
        <SignOutButton />
      </section>
    );
  }
  return <Dashboard email={session.user.email ?? ''} />;
}

function LoginForm() {
  const notify = useFeedback();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }
    setBusy(true);
    setError('');
    setShowPassword(false);
    try {
      await signIn(email.trim(), password);
      notify('Login feito.');
    } catch (err) {
      setError(friendlyMessage(err));
      setBusy(false);
    }
  };

  return (
    <section className="admin-card admin-narrow">
      <h1 className="admin-title">Entrar</h1>
      <p className="admin-muted">Área privada para registrar atividades e escrever as retrospectivas.</p>
      <form className="admin-form" onSubmit={submit} noValidate>
        <div className="form-group">
          <label htmlFor="admin-email">E-mail</label>
          <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="form-group">
          <label htmlFor="admin-password">Senha</label>
          <div className="admin-password">
            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              autoCapitalize="none"
              spellCheck={false}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="admin-password-toggle"
              onClick={() => setShowPassword((show) => !show)}
              aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
              title={showPassword ? 'Ocultar senha' : 'Exibir senha'}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </section>
  );
}

function SignOutButton() {
  const notify = useFeedback();
  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={() => signOut().catch((err) => notify(friendlyMessage(err), 'error'))}
    >
      <LogOut size={16} aria-hidden="true" />
      Sair
    </button>
  );
}

const TABS = [
  { id: 'activities', label: 'Atividades', icon: CalendarCheck },
  { id: 'recaps', label: 'Retrospectivas', icon: NotebookPen },
] as const;

function Dashboard({ email }: { email: string }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('activities');

  return (
    <>
      <div className="admin-bar">
        <div className="admin-tabs" role="tablist" aria-label="Seções do painel">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              className="admin-tab"
              onClick={() => setTab(id)}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <div className="admin-account">
          <span className="admin-muted">{email}</span>
          <SignOutButton />
        </div>
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'activities' ? <ActivitiesPanel /> : <RecapsPanel />}
      </div>
    </>
  );
}
