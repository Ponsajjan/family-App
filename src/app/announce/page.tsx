'use client'

import { useState } from 'react';
import Topnav from '@/components/Topnav';
import Container from '@/components/Container';
import MemberPickerPanel from '@/components/MemberPickerPanel';
import AnnouncementForm, { AnnouncementFormState, EMPTY_ANNOUNCEMENT_FORM } from '@/components/AnnouncementForm';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRefreshModeratorStats } from '@/utils/useRefreshModeratorStats';
import { appFetch } from '@/utils/appFetch';
import { saveMyAnnouncementKey } from '@/utils/announcementUtils';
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

            {sent ? (
              <AnnouncementSent familyId={sent.familyId} title={sent.title} onAnother={() => setSent(null)} />
            ) : (
              <section className="flex flex-col gap-4">
                <AnnouncementForm
                  key={formKey}
                  initial={initial}
                  onSubmit={send}
                  submitLabel="Send for review"
                  headingLevel={2}
                  loadingText="Sending..."
                  className="p-4 md:p-6 border border-border_color rounded-lg bg-field_color shadow-md"
                />
              </section>
            )}

            <YourAnnouncements refreshKey={mineRefresh} />
          </div>
        </Container>
      </MemberPickerPanel>
    </div>
  );
}
