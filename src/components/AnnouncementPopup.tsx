'use client'

import { useCallback, useEffect, useState } from 'react';
import { getCookie } from 'cookies-next';
import { useSWRConfig } from 'swr';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import PopupModal from '@/components/PopupModal';
import AnnouncementCard from '@/components/AnnouncementCard';
import CalendarMemberDetail from '@/components/CalendarMemberDetail';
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
  const { mutate } = useSWRConfig();
  // The posting member being viewed in place of the announcement, if any.
  const [memberId, setMemberId] = useState<number | null>(null);

  const check = useCallback(async () => {
    const access = getCookie('access');
    if (!access || access === 'Admin') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    try {
      const res = await fetch('/api/announcements', { cache: 'no-store' });
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return;
      const json = (await res.json()) as { data: Announcement[] };
      const { data } = json;
      // Share the list (Sidenav's Announce dot, the Announce page) without refetching.
      mutate('/api/announcements', json, { revalidate: false });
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
  }, [mutate]);

  // On load, after switching family, and when the app comes back to the
  // foreground (an installed app can stay open across midnight).
  useEffect(() => {
    check();
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [check, currentAuthId]);

  if (!queue.length) return null;

  const position = Math.min(index, queue.length - 1);
  const current = queue[position];

  // "Got it" marks only the announcement on screen as seen for today, then the
  // next one still to acknowledge takes its place (wrapping to the first if it
  // was the last); the popup closes after the last one. The arrows still let
  // people look through them in any order. Closing any other way (the X or a
  // tap outside) only hides the popup: unacknowledged ones come back on the
  // next refresh or app open.
  const acknowledge = () => {
    const shown = readShown();
    shown[String(current.id)] = todayIST();
    writeShown(shown);
    const rest = queue.filter(a => a.id !== current.id);
    setQueue(rest);
    setIndex(position < rest.length ? position : 0);
    setMemberId(null);
  };
  const hide = () => { setQueue([]); setMemberId(null); };
  const go = (step: number) => { setIndex(i => i + step); setMemberId(null); };

  const many = queue.length > 1;

  const arrow = 'px-3 py-1 text-sm rounded-md border border-border_color disabled:opacity-40';

  // The header holds the arrows (or just "Announcement" when there is one);
  // the announcement's own heading sits in the card, under the family name.
  const header = many ? (
    <div className="flex items-center gap-2">
      <button type="button" className={arrow} onClick={() => go(-1)} disabled={position === 0} aria-label="Previous announcement">
        ←
      </button>
      <span className="text-sm opacity-70 tabular-nums" aria-live="polite">{position + 1} of {queue.length}</span>
      <button type="button" className={arrow} onClick={() => go(1)} disabled={position >= queue.length - 1} aria-label="Next announcement">
        →
      </button>
    </div>
  ) : (
    <span className="text-sm font-medium opacity-70">Announcement</span>
  );

  return (
    <PopupModal title={many ? `Announcements, ${position + 1} of ${queue.length}` : 'Announcement'} headerContent={header} onClose={hide}>
      {memberId ? (
        <div className="flex flex-col gap-2 pb-1">
          <button type="button" className="w-fit px-3 py-1 text-sm rounded-md border border-border_color" onClick={() => setMemberId(null)}>
            ← Back to announcement
          </button>
          <CalendarMemberDetail memberId={memberId} />
        </div>
      ) : (
        <div className="flex flex-col gap-4 pb-1">
          <AnnouncementCard announcement={current} headingLevel={2} onPosterClick={setMemberId} />
          <div className="flex border-t border-border_color pt-3">
            <button type="button" className="ml-auto px-4 py-1.5 text-sm rounded-md bg-accent_color text-accent_contrast font-medium" onClick={acknowledge}>
              Got it
            </button>
          </div>
        </div>
      )}
    </PopupModal>
  );
}
