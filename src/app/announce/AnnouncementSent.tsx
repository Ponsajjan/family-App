'use client'

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { WhatsAppIcon } from '@/utils/Icons';
import { whatsAppLink } from '@/utils/whatsApp';

/**
 * Shown in place of the form once an announcement is sent: just the family's
 * moderators, to call or WhatsApp so they review it sooner. Nothing is shown
 * when no moderator contact is listed.
 */
export default function AnnouncementSent({ familyId, title, onAnother }: { familyId: number | null; title: string; onAnother: () => void }) {
  const { moderatorGroups, loading } = useSelector((state: RootState) => state.terms);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The family it was posted to; with one family there is only one group anyway.
  const group = moderatorGroups.find(g => g.id === familyId) ?? (moderatorGroups.length === 1 ? moderatorGroups[0] : undefined);
  const moderators = group?.moderators ?? [];
  const message = `Hi, I have sent an announcement "${title}" for review in the family app. Could you please take a look?`;

  // Move focus here, so screen-reader and keyboard users land on it
  // (the form they were in has just been replaced).
  const shown = !loading && moderators.length > 0;
  useEffect(() => {
    if (shown) headingRef.current?.focus();
  }, [shown]);

  if (!shown) return null;

  return (
    <div className="p-4 md:p-6 border border-border_color rounded-lg bg-field_color shadow-md flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <h2 ref={headingRef} tabIndex={-1} className="text-lg md:text-xl font-semibold outline-none">
          Successfully sent for moderator review
        </h2>
        <p id="inform-moderator" className="text-sm opacity-75">
          Call or WhatsApp moderator to let them know announcement needs to be reviewed and published.
        </p>
      </div>
      <section aria-labelledby="inform-moderator" className="flex flex-col gap-2 border-t border-border_color pt-4 mt-4">

        <ul className="mb-4">
          {moderators.map((m, i) => (
            <li key={i} className="mb-2 last:mb-0 flex items-end gap-2">
              <Link href={`tel:${m.moderatorContact}`} className="flex-1 min-w-0 flex items-end justify-between" aria-label={`Call ${m.moderatorName}, ${m.moderatorContact}`}>
                <span>{m.moderatorName}</span>
                <span aria-hidden="true" className="border-b border-dashed border-border_color block w-full mx-2 mb-2" />
                <span className="whitespace-nowrap underline underline-offset-2">{m.moderatorContact}</span>
              </Link>
              {whatsAppLink(m.moderatorContact, message) && (
                <a
                  href={whatsAppLink(m.moderatorContact, message)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Message ${m.moderatorName} on WhatsApp`}
                  title="Message on WhatsApp"
                  className="shrink-0 p-1 rounded-md border border-border_color md:hover:bg-field_hover"
                >
                  <WhatsAppIcon className="w-5 h-5" />
                </a>
              )}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onAnother}
          className="ml-auto mr-0 pr-2 text-sm underline underline-offset-2"
        >
          Post another announcement →
        </button>
      </section>
    </div>
  );
}
