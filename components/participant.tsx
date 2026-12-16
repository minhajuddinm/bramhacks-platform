'use client';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { useStore } from '@/lib/store';
import type { Person, Team } from '@/lib/types';

export function useMine(): { me?: Person; team?: Team } {
  const { state, session } = useStore();
  const me = session?.personId ? state.people.find((p) => p.id === session.personId) : undefined;
  const team = me?.teamId ? state.teams.find((t) => t.id === me.teamId) : undefined;
  return { me, team };
}

export function NeedsConfirmed({ me, what }: { me?: Person; what: string }) {
  return (
    <div className="card stack" style={{ maxWidth: 620 }}>
      <div className="row"><Lock aria-hidden="true" /><h2 style={{ fontSize: 22 }}>Opens once you confirm your place</h2></div>
      <p className="muted">{what} is for confirmed participants. {me ? `Your status is ${me.status}.` : ''} Your home page shows what to do next.</p>
      <div><Link href="/me" className="btn btn-primary">Go to my home page</Link></div>
    </div>
  );
}
