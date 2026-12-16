'use client';
// Demo data store. Keeps the whole platform state in this browser so each
// visitor gets a private sandbox. Production swaps this for Supabase queries
// and the Postgres functions in supabase/migrations.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Phase, Role, Session, State } from './types';
import { DEMO_PERSON, seed } from './seed';

const KEY = 'bh27-demo-state-v3';
const SKEY = 'bh27-demo-session-v1';

type Result = State | { state: State; error?: string };
type Tone = 'ok' | 'warn' | 'bad';
interface Toast { id: number; text: string; tone: Tone }

interface Api {
  ready: boolean;
  state: State;
  session: Session | null;
  act: (fn: (s: State) => Result, ok?: string) => string | undefined;
  signIn: (role: Role, personId?: string) => void;
  signOut: () => void;
  loadPhase: (phase: Phase) => void;
  setNow: (t: number) => void;
  toast: (text: string, tone?: Tone) => void;
}

const Ctx = createContext<Api | null>(null);

export const PERSONAS: Record<Role, Omit<Session, 'role'>> = {
  participant: { personId: DEMO_PERSON, name: 'Aisha Rahman' },
  organizer: { name: 'Organizer (City staff)' },
  judge: { judgeId: 'j1', name: 'Priya Sandhu' },
  mentor: { mentorId: 'm1', name: 'Daniel Okafor' },
  door: { name: 'Door staff, station 2' },
};

function read<T>(k: string): T | null {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage full or blocked: the demo keeps working in memory */
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const stateRef = useRef<State | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const saved = read<State>(KEY);
    const s = saved && saved.version === 3 ? saved : seed('event');
    stateRef.current = s;
    setState(s);
    setSession(read<Session>(SKEY));
  }, []);

  const commit = useCallback((s: State) => {
    stateRef.current = s;
    setState(s);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => write(KEY, s), 250);
  }, []);

  const toast = useCallback((text: string, tone: Tone = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const act = useCallback<Api['act']>((fn, ok) => {
    const cur = stateRef.current;
    if (!cur) return 'Still loading.';
    const out = fn(cur);
    const next = 'version' in out ? out : out.state;
    const error = 'version' in out ? undefined : out.error;
    if (error) {
      toast(error, 'bad');
      return error;
    }
    commit(next);
    if (ok) toast(ok);
    return undefined;
  }, [commit, toast]);

  const signIn = useCallback((role: Role, personId?: string) => {
    const s: Session = { role, ...PERSONAS[role], ...(personId ? { personId } : {}) };
    if (personId && stateRef.current) {
      const p = stateRef.current.people.find((x) => x.id === personId);
      if (p) s.name = `${p.first} ${p.last}`;
    }
    setSession(s);
    write(SKEY, s);
  }, []);

  const signOut = useCallback(() => {
    setSession(null);
    try { localStorage.removeItem(SKEY); } catch { /* ignore */ }
  }, []);

  const loadPhase = useCallback((phase: Phase) => {
    commit(seed(phase));
    toast('Demo data reset for this phase.');
  }, [commit, toast]);

  const setNow = useCallback((t: number) => {
    const cur = stateRef.current;
    if (cur) commit({ ...cur, now: t });
  }, [commit]);

  const api = useMemo<Api | null>(() => (state ? { ready: true, state, session, act, signIn, signOut, loadPhase, setNow, toast } : null), [state, session, act, signIn, signOut, loadPhase, setNow, toast]);

  return (
    <Ctx.Provider value={api}>
      {api ? children : <Booting />}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>{t.text}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

function Booting() {
  return (
    <div className="boot" aria-busy="true">
      <span className="boot-ring" aria-hidden="true" />
      <span>Loading the BramHacks demo</span>
    </div>
  );
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside provider');
  return v;
}

export function useMe() {
  const { state, session } = useStore();
  return session?.personId ? state.people.find((p) => p.id === session.personId) : undefined;
}
