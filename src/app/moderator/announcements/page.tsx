'use client'

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import Topnav from '@/components/Topnav';
import Container from '@/components/Container';
import BackLink from '@/components/BackLink';
import AnnouncementCard from '@/components/AnnouncementCard';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { RootState } from '@/store';
import { appFetch } from '@/utils/appFetch';
import { useRefreshModeratorStats } from '@/utils/useRefreshModeratorStats';
import { Announcement } from '@/utils/announcementUtils';

const API_URL = '/api/moderator/announcements';

type Data = { pending: Announcement[]; approved: Announcement[]; isModerator: boolean };

const btn = 'px-4 py-1.5 rounded-md text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed';

export default function ModeratorAnnouncements() {
  const toast = useToast();
  const router = useRouter();
  const { logout } = useAuth();
  const refreshStats = useRefreshModeratorStats();
  const { mainMemberName, chooseAccountPopup, switchingAccount } = useSelector((state: RootState) => state.terms);
  const { data, isLoading, mutate } = useSWR<Data>(API_URL, { revalidateOnMount: true });
  const [busyId, setBusyId] = useState<number | null>(null);

  const isModerator = data?.isModerator ?? false;

  const act = async (a: Announcement, action: 'accept' | 'reject' | 'remove') => {
    if (busyId !== null) return;
    if (action !== 'accept' && !window.confirm(
      action === 'reject' ? `Reject "${a.title}"? It will be deleted.` : `Take down "${a.title}"? It will stop showing to the family.`
    )) return;

    setBusyId(a.id);
    try {
      const res = await appFetch(`/api/moderator/announcements/${a.id}`, { method: action === 'accept' ? 'PATCH' : 'DELETE' });
      if (res.status === 401) { logout(); return; }
      if (res.status === 403) {
        toast?.show('Unauthorized access. Please login.', 'error', 5000);
        router.push('/moderator/login');
        return;
      }
      const result = await res.json();
      if (!res.ok) {
        toast?.show(result.error || 'Failed to update announcement', 'error', 5000);
      } else {
        toast?.show(result.message, 'success', 4000);
      }
      await mutate();
      refreshStats();
    } catch (err: any) {
      toast?.show(err.message || 'Failed to update announcement', 'error', 5000);
    } finally {
      setBusyId(null);
    }
  };

  const disabled = !isModerator || busyId !== null || switchingAccount;

  return (
    <div className="w-full">
      <Topnav />
      <Container className="text-text_color">
        <div className="max-w-4xl mx-auto w-full p-4 md:pt-10 flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <BackLink href="/moderator" label="Moderator" className="mb-2" />
            <h1 className="text-2xl md:text-3xl font-bold">Announcements</h1>
            {chooseAccountPopup.length > 1 && mainMemberName && (
              <p className="text-sm opacity-60">{mainMemberName}&apos;s Family</p>
            )}
          </div>

          {data && !isModerator && (
            <p role="status" className="p-3 border border-border_color rounded-lg bg-field_color text-sm">
              Only a moderator can accept or reject announcements.{' '}
              <Link href="/moderator/login" className="underline underline-offset-2">Switch to moderator</Link>
            </p>
          )}

          <section aria-labelledby="pending-heading" className="flex flex-col gap-4">
            <h2 id="pending-heading" className="text-xl font-semibold">
              Waiting for review {data && <span className="font-normal opacity-60">({data.pending.length})</span>}
            </h2>
            {isLoading && !data ? (
              <p className="text-sm opacity-60">Loading…</p>
            ) : !data?.pending.length ? (
              <p className="text-sm opacity-60">No announcements waiting.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {data.pending.map(a => (
                  <li key={a.id} className="p-4 border border-border_color rounded-lg bg-field_color shadow-md flex flex-col gap-4">
                    <AnnouncementCard announcement={a} />
                    <div className="flex flex-wrap gap-2 justify-end border-t border-border_color pt-3">
                      <button type="button" className={`${btn} border border-border_color bg-main_background`} disabled={disabled} onClick={() => act(a, 'reject')}>
                        Reject
                      </button>
                      <button type="button" className={`${btn} bg-accent_color text-accent_contrast`} disabled={disabled} onClick={() => act(a, 'accept')}>
                        {busyId === a.id ? 'Saving…' : 'Accept'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="approved-heading" className="flex flex-col gap-4">
            <h2 id="approved-heading" className="text-xl font-semibold">
              Showing now {data && <span className="font-normal opacity-60">({data.approved.length})</span>}
            </h2>
            <p className="text-sm opacity-60 -mt-2">These pop up for the family once a day until their end date.</p>
            {data && !data.approved.length && <p className="text-sm opacity-60">None right now.</p>}
            {!!data?.approved.length && (
              <ul className="flex flex-col gap-4">
                {data.approved.map(a => (
                  <li key={a.id} className="p-4 border border-border_color rounded-lg bg-field_color flex flex-col gap-4">
                    <AnnouncementCard announcement={a} />
                    <div className="flex justify-end border-t border-border_color pt-3">
                      <button type="button" className={`${btn} border border-border_color bg-main_background`} disabled={disabled} onClick={() => act(a, 'remove')}>
                        {busyId === a.id ? 'Removing…' : 'Take down'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </Container>
    </div>
  );
}
