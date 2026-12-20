'use client'

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import Topnav from '@/components/Topnav';
import Container from '@/components/Container';
import MemberPickerPanel from '@/components/MemberPickerPanel';
import BackLink from '@/components/BackLink';
import { ChoosePopup } from '@/components/ChoosePopup';
import AnnouncementCard from '@/components/AnnouncementCard';
import AnnouncementForm, { AnnouncementFormState, announcementToForm } from '@/components/AnnouncementForm';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { RootState } from '@/store';
import { appFetch } from '@/utils/appFetch';
import { useRefreshModeratorStats } from '@/utils/useRefreshModeratorStats';
import { Announcement } from '@/utils/announcementUtils';

const API_URL = '/api/moderator/announcements';

type Data = {
  pending: Announcement[];
  approved: Announcement[];
  ended: Announcement[];
  /** The device's other logged-in families and how many announcements wait in each. */
  otherFamilies?: { name: string; pending: number }[];
  isModerator: boolean;
};

const btn = 'px-4 py-1.5 rounded-md text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed';

export default function ModeratorAnnouncements() {
  const toast = useToast();
  const router = useRouter();
  const { logout } = useAuth();
  const refreshStats = useRefreshModeratorStats();
  const { mainMemberName, chooseAccountPopup, switchingAccount } = useSelector((state: RootState) => state.terms);
  const { data, isLoading, mutate } = useSWR<Data>(API_URL, { revalidateOnMount: true });
  const [busyId, setBusyId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showChoosePopup, setShowChoosePopup] = useState(false);

  const isModerator = data?.isModerator ?? false;

  const act = async (a: Announcement, action: 'accept' | 'reject' | 'remove' | 'delete') => {
    if (busyId !== null) return;
    if (action !== 'accept' && !window.confirm(
      action === 'reject' ? `Reject "${a.title}"? It will be deleted.`
        : action === 'delete' ? `Delete the record of "${a.title}"? This can't be undone.`
          : `Take down "${a.title}"? It will stop showing to the family.`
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

  const save = async (a: Announcement, form: AnnouncementFormState) => {
    try {
      const res = await appFetch(`/api/moderator/announcements/${a.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.status === 401) { logout(); return; }
      if (res.status === 403) {
        toast?.show('Unauthorized access. Please login.', 'error', 5000);
        router.push('/moderator/login');
        return;
      }
      const result = await res.json();
      if (!res.ok) {
        toast?.show(result.error || 'Failed to update announcement', 'error', 5000);
        if (res.status === 404) { setEditingId(null); await mutate(); }
        return result.fields;
      }
      toast?.show(result.message, 'success', 4000);
      setEditingId(null);
      await mutate();
    } catch (err: any) {
      toast?.show(err.message || 'Failed to update announcement', 'error', 5000);
    }
  };

  const disabled = !isModerator || busyId !== null || switchingAccount;

  const editButton = (a: Announcement) => (
    <button type="button" className={`${btn} border border-border_color bg-main_background mr-auto`} disabled={disabled} onClick={() => setEditingId(a.id)}>
      Edit
    </button>
  );

  const editForm = (a: Announcement) => (
    <AnnouncementForm
      initial={announcementToForm(a)}
      onSubmit={form => save(a, form)}
      onCancel={() => setEditingId(null)}
      submitLabel="Save changes"
      loadingText="Saving..."
      nameLabel="Posted by"
    />
  );

  return (
    <div className="w-full">
      <Topnav />
      <MemberPickerPanel>
        <Container className="text-text_color">
          <div className="max-w-4xl mx-auto w-full p-4 md:pt-10 flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <BackLink href="/moderator" label="Moderator" className="mb-2" />
              <h1 className="text-2xl md:text-3xl font-bold">Announcements</h1>
            </div>

            {/* Moderating is per family: say which family this is, and how to
                get to announcements waiting in the device's other families. */}
            {chooseAccountPopup.length > 1 && (
              <div className="p-3 border border-border_color rounded-lg bg-field_color text-sm flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <p>
                    Showing <span className="font-semibold">{mainMemberName || 'this'}&apos;s Family</span> only.
                    To review another family&apos;s announcements, switch to that family.
                  </p>
                  {!!data?.otherFamilies?.length && (
                    <ul className="opacity-70">
                      {data.otherFamilies.map((f, i) => (
                        <li key={`${f.name}-${i}`}>
                          {f.name}&apos;s Family: {f.pending === 0 ? 'nothing' : f.pending} waiting for review
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowChoosePopup(true)}
                  disabled={switchingAccount}
                  className={`${btn} shrink-0 border border-border_color bg-main_background`}
                >
                  {switchingAccount ? 'Switching…' : 'Switch family'}
                </button>
              </div>
            )}

            {data && !isModerator && (
              <p role="status" className="p-3 border border-border_color rounded-lg bg-field_color text-sm">
                Only a moderator can accept, reject, edit or delete announcements.{' '}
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
                      {editingId === a.id ? editForm(a) : <>
                      <AnnouncementCard announcement={a} />
                      <div className="flex flex-wrap gap-2 justify-end border-t border-border_color pt-3">
                        {editButton(a)}
                        <button type="button" className={`${btn} border border-border_color bg-main_background`} disabled={disabled} onClick={() => act(a, 'reject')}>
                          Reject
                        </button>
                        <button type="button" className={`${btn} bg-accent_color text-accent_contrast`} disabled={disabled} onClick={() => act(a, 'accept')}>
                          {busyId === a.id ? 'Saving…' : 'Accept'}
                        </button>
                      </div>
                      </>}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="approved-heading" className="flex flex-col gap-4">
              <h2 id="approved-heading" className="text-xl font-semibold">
                Current announcements {data && <span className="font-normal opacity-60">({data.approved.length})</span>}
              </h2>
              <p className="text-sm opacity-60 -mt-2">These pop up for the family once a day until their end date.</p>
              {data && !data.approved.length && <p className="text-sm opacity-60">None right now.</p>}
              {!!data?.approved.length && (
                <ul className="flex flex-col gap-4">
                  {data.approved.map(a => (
                    <li key={a.id} className="p-4 border border-border_color rounded-lg bg-field_color flex flex-col gap-4">
                      {editingId === a.id ? editForm(a) : <>
                      <AnnouncementCard announcement={a} />
                      <div className="flex flex-wrap gap-2 justify-end border-t border-border_color pt-3">
                        {editButton(a)}
                        <button type="button" className={`${btn} border border-border_color bg-main_background`} disabled={disabled} onClick={() => act(a, 'remove')}>
                          {busyId === a.id ? 'Removing…' : 'Take down'}
                        </button>
                      </div>
                      </>}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="ended-heading" className="flex flex-col gap-4">
              <h2 id="ended-heading" className="text-xl font-semibold">
                Ended {data && <span className="font-normal opacity-60">({data.ended.length})</span>}
              </h2>
              <p className="text-sm opacity-60 -mt-2">Past announcements, kept as a record until you delete them.</p>
              {data && !data.ended.length && <p className="text-sm opacity-60">None.</p>}
              {!!data?.ended.length && (
                <ul className="flex flex-col gap-4">
                  {data.ended.map(a => (
                    <li key={a.id} className="p-4 border border-border_color rounded-lg bg-field_color flex flex-col gap-4 opacity-90">
                      <span className="w-fit px-2 py-0.5 text-xs rounded-full border border-border_color">
                        {a.status === 'approved' ? 'Was shown' : 'Ended before review'}
                      </span>
                      <AnnouncementCard announcement={a} />
                      <div className="flex justify-end border-t border-border_color pt-3">
                        <button type="button" className={`${btn} border border-border_color bg-main_background`} disabled={disabled} onClick={() => act(a, 'delete')}>
                          {busyId === a.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </Container>
      </MemberPickerPanel>
      {showChoosePopup && (
        <ChoosePopup
          setShowPopup={setShowChoosePopup}
          showWarning
          onSwitchSuccess={() => { setEditingId(null); mutate(); refreshStats(); }}
        />
      )}
    </div>
  );
}
