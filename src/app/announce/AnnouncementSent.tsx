'use client'

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { WhatsAppIcon } from '@/utils/Icons';
import { whatsAppLink } from '@/utils/whatsApp';

/**
 * Shown in place of the form once an announcement is sent: it confirms that
 * it is waiting for moderator review, and lists that family's moderators so
 * the poster can ask one to review it sooner.
 */
export default function AnnouncementSent({ familyId, title, onAnother }: { familyId: number | null; title: string; onAnother: () => void }) {
  const { moderatorGroups, loading } = useSelector((state: RootState) => state.terms);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus here, so screen-reader and keyboard users hear the result
  // (the form they were in has just been replaced).
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // The family it was posted to; with one family there is only one group anyway.
  const group = moderatorGroups.find(g => g.id === familyId) ?? (moderatorGroups.length === 1 ? moderatorGroups[0] : undefined);
  const moderators = group?.moderators ?? [];
  const message = `Hi, I have sent an announcement "${title}" for review in the family app. Could you please take a look?`;

  return (
    <div className="p-4 md:p-6 border border-border_color rounded-lg bg-field_color shadow-md flex flex-col gap-5">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="shrink-0 flex items-center justify-center h-9 w-9 rounded-full bg-accent_color text-accent_contrast">
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <div className="flex flex-col gap-1">
          <h2 ref={headingRef} tabIndex={-1} className="text-lg md:text-xl font-semibold outline-none">
            Successfully sent for moderator review
          </h2>
          <p className="text-sm opacity-75">
            It will start showing to the family once a moderator accepts it. Until then you can still edit or delete it below.
          </p>
        </div>
      </div>

      <section aria-labelledby="inform-moderator" className="flex flex-col gap-2 border-t border-border_color pt-4">
        <h3 id="inform-moderator" className="font-semibold">Inform a moderator for quick action</h3>
        {loading ? (
          <p className="text-sm opacity-60">Loading…</p>
        ) : moderators.length === 0 ? (
          <p className="text-sm opacity-70">
            No moderator contact is listed. A moderator will see it on their Moderator page.
          </p>
        ) : (
          <>
            <p className="text-sm opacity-70">
              Call or WhatsApp {moderators.length > 1 ? 'one of them' : 'them'} to let them know it is waiting
              {moderatorGroups.length > 1 && group ? ` for ${group.mainMemberName} Family` : ''}.
            </p>
            <ul className="text-sm">
              {moderators.map((m, i) => (
                <li key={i} className="mb-2 flex items-end gap-2">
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
          </>
        )}
      </section>

      <button
        type="button"
        onClick={onAnother}
        className="w-full h-10 md:h-12 rounded-md border border-border_color bg-main_background font-medium"
      >
        Post another announcement
      </button>
    </div>
  );
}
