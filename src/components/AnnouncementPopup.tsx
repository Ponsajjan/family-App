'use client'

import { useCallback, useEffect, useState } from 'react';
import { getCookie } from 'cookies-next';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import PopupModal from '@/components/PopupModal';
import AnnouncementCard from '@/components/AnnouncementCard';
import { Announcement, todayIST } from '@/utils/announcementUtils';

// localStorage: announcement id -> the last day ("YYYY-MM-DD", India time) it was
// shown on this device. An announcement pops up again on each new day until it ends.
const STORAGE_KEY = 'announcementsShownOn';

function readShown(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function writeShown(shown: Record<string, string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(shown));
  } catch {
    // Storage full or blocked: the popup just shows again, which is harmless.
  }
}

/**
 * Shows the family's accepted announcements as a popup, once per day per
 * device, every day until each one's end date.
 */
export default function AnnouncementPopup() {
  const { currentAuthId } = useSelector((state: RootState) => state.terms);
  const [queue, setQueue] = useState<Announcement[]>([]);
  const [index, setIndex] = useState(0);

  const check = useCallback(async () => {
    const access = getCookie('access');
    if (!access || access === 'Admin') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    try {
      const res = await fetch('/api/announcements', { cache: 'no-store' });
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return;
      const { data } = (await res.json()) as { data: Announcement[] };
      const today = todayIST();
      const shown = readShown();

      // Forget announcements that are over or gone, so storage doesn't grow.
      const live = new Set(data.map(a => String(a.id)));
      let pruned = false;
      for (const id of Object.keys(shown)) {
        if (!live.has(id)) { delete shown[id]; pruned = true; }
      }
      if (pruned) writeShown(shown);

      const due = data.filter(a => a.endDate >= today && shown[String(a.id)] !== today);
      if (due.length) {
        setQueue(due);
        setIndex(0);
      }
    } catch {
      // Offline or server error: try again on the next check.
    }
  }, []);

  // On load, after switching family, and when the app comes back to the
  // foreground (an installed app can stay open across midnight).
  useEffect(() => {
    check();
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [check, currentAuthId]);

  if (!queue.length) return null;

  const close = () => {
    const shown = readShown();
    const today = todayIST();
    for (const a of queue) shown[String(a.id)] = today;
    writeShown(shown);
    setQueue([]);
  };

  const current = queue[Math.min(index, queue.length - 1)];
  const many = queue.length > 1;

  return (
    <PopupModal title={current.title} onClose={close}>
      <div className="flex flex-col gap-4 pb-1">
        <AnnouncementCard announcement={current} showHeading={false} />
        <div className="flex items-center gap-2 border-t border-border_color pt-3">
          {many && (
            <>
              <button
                type="button"
                className="px-3 py-1.5 text-sm rounded-md border border-border_color disabled:opacity-40"
                onClick={() => setIndex(i => i - 1)}
                disabled={index === 0}
                aria-label="Previous announcement"
              >
                ←
              </button>
              <span className="text-sm opacity-70 tabular-nums" aria-live="polite">{index + 1} of {queue.length}</span>
              <button
                type="button"
                className="px-3 py-1.5 text-sm rounded-md border border-border_color disabled:opacity-40"
                onClick={() => setIndex(i => i + 1)}
                disabled={index >= queue.length - 1}
                aria-label="Next announcement"
              >
                →
              </button>
            </>
          )}
          <button type="button" className="ml-auto px-4 py-1.5 text-sm rounded-md bg-accent_color text-accent_contrast font-medium" onClick={close}>
            Got it
          </button>
        </div>
      </div>
    </PopupModal>
  );
}
