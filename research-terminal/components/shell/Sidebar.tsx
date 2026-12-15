'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '../../utils/supabase/client';
import { isAdmin } from '../../lib/auth';
import Image from 'next/image';
import Navigation from './Navigation';
import type { Pillar } from '../../lib/navigation';

/** Sidebar rail: brand, four primary pillars, and the existing side tools. */
export default function Sidebar({
  active,
  onSelectPillar,
  onOpenNotes,
  onOpenSettings,
  onOpenFeedback,
}: {
  active: Pillar;
  onSelectPillar: (pillar: Pillar) => void;
  onOpenNotes: () => void;
  onOpenSettings: () => void;
  onOpenFeedback: () => void;
}) {
  const router = useRouter();
  const [desk, setDesk] = useState(false);
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((_event, session) => {
      setDesk(isAdmin(session?.user ?? null));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <aside className="side-nav">
      <div className="side-brand" aria-label="Jarvis">
        <Image src="/jarvis-logo-128.png" alt="" width={128} height={128} priority />
      </div>
      <Navigation active={active} onSelect={onSelectPillar} />
      <div className="side-tools">
        {desk && (
          <button type="button" title="Quant Desk" aria-label="Quant Desk" data-label="QUANT DESK" onClick={() => router.push('/quant-desk')}>
            <span aria-hidden="true">∑</span>
            <span className="nav-label">QUANT DESK</span>
          </button>
        )}
        <button type="button" aria-label="Notes" data-label="NOTES" title="Notes" onClick={onOpenNotes}>
          <span aria-hidden="true">✎</span>
          <span className="nav-label">NOTES</span>
        </button>
        <button type="button" aria-label="Settings" data-label="SETTINGS" title="Settings" onClick={onOpenSettings}>
          <span aria-hidden="true">⚙</span>
          <span className="nav-label">SETTINGS</span>
        </button>
      </div>
      <button
        className="sidebar-feedback"
        type="button"
        aria-label="Send feedback"
        data-label="FEEDBACK"
        title="Send feedback"
        onClick={onOpenFeedback}
      >
        <span aria-hidden="true">?</span>
        <span className="nav-label">FEEDBACK</span>
      </button>
    </aside>
  );
}
