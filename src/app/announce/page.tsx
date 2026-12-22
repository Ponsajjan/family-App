'use client'

import { useState } from 'react';
import useSWR from 'swr';
import Topnav from '@/components/Topnav';
import Container from '@/components/Container';
import Loading from '@/components/Loading';
import MemberPickerPanel from '@/components/MemberPickerPanel';
import AnnouncementCard from '@/components/AnnouncementCard';
import AnnouncementForm, { AnnouncementFormState, EMPTY_ANNOUNCEMENT_FORM } from '@/components/AnnouncementForm';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRefreshModeratorStats } from '@/utils/useRefreshModeratorStats';
import { appFetch } from '@/utils/appFetch';
import { Announcement, saveMyAnnouncementKey } from '@/utils/announcementUtils';
import YourAnnouncements from './YourAnnouncements';
import AnnouncementSent from './AnnouncementSent';

export default function AnnouncePage() {
  const toast = useToast();
  const { logout } = useAuth();
  const refreshStats = useRefreshModeratorStats();
  // After a send: the confirmation (with the family's moderators) replaces the form.
  const [sent, setSent] = useState<{ familyId: number | null; title: string } | null>(null);
  // Remounting the form (new key) clears it after a successful send.
  const [formKey, setFormKey] = useState(0);
  const [initial, setInitial] = useState<AnnouncementFormState>(EMPTY_ANNOUNCEMENT_FORM);

  // Bumped after a new post so "Your announcements" reloads.
  const [mineRefresh, setMineRefresh] = useState(0);

  // Holds the page (the form included) until the current announcements have
  // loaded, so the layout doesn't jump when they arrive. If the request fails
  // the form shows anyway, with the error in a toast (once: no retries).
  const { data, isLoading, mutate } = useSWR<{ data: Announcement[] }>('/api/announcements', {
    revalidateOnMount: true,
    shouldRetryOnError: false,
    // Replaces the app-wide onError, so it handles "Unauthorized" (log out) too.
    onError: (err: Error) => {
      if (err.message === 'Unauthorized') logout();
      else toast?.show(err.message || 'Failed to load current announcements', 'error', 5000);
    },
  });
  const current = data?.data ?? [];

  const send = async (form: AnnouncementFormState) => {
    try {
      const res = await appFetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.status === 401) { logout(); return; }
      const result = await res.json();
      if (!res.ok) {
        toast?.show(result.error || 'Failed to send announcement', 'error', 5000);
        return result.fields;
      }
      // This device keeps the edit key, which lets it edit the post later.
      if (result.id && result.editKey) saveMyAnnouncementKey(result.id, result.editKey);
      setMineRefresh(n => n + 1);
      // A new pending announcement: update the moderator counts and side-nav dot.
      refreshStats();
      // Keep the name and contact for the next one.
      setInitial({ ...EMPTY_ANNOUNCEMENT_FORM, postedById: form.postedById, postedBy: form.postedBy, contactName: form.contactName, contactPhone: form.contactPhone });
      setFormKey(k => k + 1);
      setSent({ familyId: typeof result.familyId === 'number' ? result.familyId : null, title: form.title.trim() });
    } catch (err: any) {
      toast?.show(err.message || 'Failed to send announcement', 'error', 5000);
    }
  };

  return (
    <div className="w-full">
      <Topnav />
      <MemberPickerPanel>
        <Container className="text-text_color overflow-hidden">
          <div className="relative max-w-4xl mx-auto w-full p-4 md:pt-10 flex flex-col gap-8">
            <div className="flex flex-col text-center">
              <h1 className="text-2xl md:text-3xl font-bold">Announce</h1>
              <p className="text-sm opacity-75">
                Share an event or news with the family.
              </p>
            </div>

            {isLoading ? <Loading /> : <>
              {/* Only when there is something to show. */}
              {current.length > 0 && (
                <section aria-labelledby="current-announcements" className="flex flex-col gap-4">
                  <h2 id="current-announcements" className="text-xl font-semibold">Current announcements</h2>
                  <ul className="flex flex-col gap-4">
                    {current.map(a => (
                      <li key={a.id} className="p-4 border border-border_color rounded-lg bg-field_color">
                        <AnnouncementCard announcement={a} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {sent ? (
                <AnnouncementSent familyId={sent.familyId} title={sent.title} onAnother={() => setSent(null)} />
              ) : (
                // With current announcements listed above, a heading marks where
                // the form starts; its step headings then sit one level below.
                <section aria-labelledby={current.length > 0 ? 'create-announcement' : undefined} className="flex flex-col gap-4">
                  {current.length > 0 && (
                    <h2 id="create-announcement" className="text-xl font-semibold">Create announcement</h2>
                  )}
                  <AnnouncementForm
                    key={formKey}
                    initial={initial}
                    onSubmit={send}
                    submitLabel="Send for review"
                    headingLevel={current.length > 0 ? 3 : 2}
                    loadingText="Sending..."
                    className="p-4 md:p-6 border border-border_color rounded-lg bg-field_color shadow-md"
                  />
                </section>
              )}

              <YourAnnouncements refreshKey={mineRefresh} onChanged={() => mutate()} />
            </>}
          </div>
        </Container>
      </MemberPickerPanel>
    </div>
  );
}
