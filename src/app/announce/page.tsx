'use client'

import { useState } from 'react';
import useSWR from 'swr';
import Topnav from '@/components/Topnav';
import Container from '@/components/Container';
import Input from '@/components/Input';
import TextArea from '@/components/TextArea';
import DropdownSelect from '@/components/DropdownSelect';
import { DatePicker, TimePicker } from '@/components/DateTimePicker';
import { ButtonSolid } from '@/components/Button';
import AnnouncementCard from '@/components/AnnouncementCard';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { appFetch } from '@/utils/appFetch';
import {
  ANNOUNCEMENT_TYPES, MAX_DAYS_AHEAD, Announcement, addDays, announcementInputSchema, fieldErrors, todayIST,
} from '@/utils/announcementUtils';

const EMPTY_FORM = {
  title: '',
  type: 'gathering',
  content: '',
  venue: '',
  mapLink: '',
  startDate: '',
  startTime: '',
  endDate: '',
  endTime: '',
  postedBy: '',
  contactName: '',
  contactPhone: '',
};

type FormState = typeof EMPTY_FORM;

export default function AnnouncePage() {
  const toast = useToast();
  const { logout } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const { data, isLoading } = useSWR<{ data: Announcement[] }>('/api/announcements', { revalidateOnMount: true });
  const current = data?.data ?? [];

  const today = todayIST();
  const maxDate = addDays(today, MAX_DAYS_AHEAD);

  const set = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.value;
    setForm(prev => {
      const next = { ...prev, [field]: value };
      // Most announcements are one day: fill the end date in to match.
      if (field === 'startDate' && (!prev.endDate || prev.endDate < value)) next.endDate = value;
      return next;
    });
    if (errors[field]) setErrors(prev => { const { [field]: _, ...rest } = prev; return rest; });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const parsed = announcementInputSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      toast?.show('Please fix the highlighted fields', 'error', 4000);
      return;
    }

    setSubmitting(true);
    try {
      const res = await appFetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.status === 401) { logout(); return; }
      const result = await res.json();
      if (!res.ok) {
        if (result.fields) setErrors(result.fields);
        toast?.show(result.error || 'Failed to send announcement', 'error', 5000);
        return;
      }
      toast?.show(result.message, 'success', 5000);
      // Keep the name and contact for the next one.
      setForm(prev => ({ ...EMPTY_FORM, postedBy: prev.postedBy, contactName: prev.contactName, contactPhone: prev.contactPhone }));
      setErrors({});
      setSent(true);
    } catch (err: any) {
      toast?.show(err.message || 'Failed to send announcement', 'error', 5000);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <Topnav />
      <Container className="text-text_color">
        <div className="max-w-4xl mx-auto w-full p-4 md:pt-10 flex flex-col gap-8">
          <div className="flex flex-col gap-2 text-center">
            <h1 className="text-2xl md:text-3xl font-bold">Announce</h1>
            <p className="text-sm opacity-75">
              Share an event or news with the family. A moderator checks it first. Once accepted, it pops up for everyone once a day until its end date.
            </p>
          </div>

          {sent && (
            <div role="status" className="p-3 border border-border_color rounded-lg bg-field_color text-sm flex items-start justify-between gap-3">
              <span>Sent for review. It will start showing once a moderator accepts it.</span>
              <button type="button" className="underline underline-offset-2 shrink-0" onClick={() => setSent(false)}>Dismiss</button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6 p-4 md:p-6 border border-border_color rounded-lg bg-field_color shadow-md">
            <fieldset className="flex flex-col gap-4">
              <legend className="text-lg md:text-xl font-semibold mb-3">What</legend>
              <div>
                <Input label="Heading" value={form.title} onChange={set('title')} maxLength={100} required error={errors.title} placeholder="e.g. Grandma's 80th birthday lunch" />
              </div>
              <label className="w-full flex flex-col">
                <span className="text-sm font-medium">Type</span>
                <DropdownSelect value={form.type} onChange={set('type')}>
                  {ANNOUNCEMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </DropdownSelect>
              </label>
              <div>
                <TextArea label="Description" value={form.content} onChange={set('content')} maxLength={2000} rows={5} required error={errors.content} placeholder="What is happening, who is invited, anything to bring…" />
                <p className="text-xs opacity-60 text-right mt-1">{form.content.length}/2000</p>
              </div>
            </fieldset>

            <fieldset className="flex flex-col gap-4">
              <legend className="text-lg md:text-xl font-semibold mb-3">Where</legend>
              <div>
                <TextArea label="Venue / Address" showOptional value={form.venue} onChange={set('venue')} maxLength={200} rows={3} error={errors.venue} placeholder={"e.g. Community hall\n12 Main Road, Anna Nagar"} />
              </div>
              <div>
                <Input label="Map link" showOptional type="url" inputMode="url" value={form.mapLink} onChange={set('mapLink')} maxLength={500} error={errors.mapLink} placeholder="https://maps.google.com/…" />
              </div>
            </fieldset>

            <fieldset className="flex flex-col gap-4">
              <legend className="text-lg md:text-xl font-semibold mb-1">When</legend>
              <p className="text-xs opacity-60 -mt-2">The popup shows every day until the end date.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><DatePicker label="Start date" value={form.startDate} onChange={set('startDate')} max={maxDate} required error={errors.startDate} /></div>
                <div><TimePicker label="Start time" showOptional value={form.startTime} onChange={set('startTime')} error={errors.startTime} /></div>
                <div><DatePicker label="End date" value={form.endDate} onChange={set('endDate')} min={form.startDate && form.startDate > today ? form.startDate : today} max={maxDate} required error={errors.endDate} /></div>
                <div><TimePicker label="End time" showOptional value={form.endTime} onChange={set('endTime')} error={errors.endTime} /></div>
              </div>
            </fieldset>

            <fieldset className="flex flex-col gap-4">
              <legend className="text-lg md:text-xl font-semibold mb-3">Who</legend>
              <div>
                <Input label="Your name" value={form.postedBy} onChange={set('postedBy')} maxLength={60} required autoComplete="name" error={errors.postedBy} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Input label="Contact person" showOptional value={form.contactName} onChange={set('contactName')} maxLength={60} error={errors.contactName} /></div>
                <div><Input label="Contact phone" showOptional type="tel" inputMode="tel" value={form.contactPhone} onChange={set('contactPhone')} maxLength={20} error={errors.contactPhone} /></div>
              </div>
            </fieldset>

            <ButtonSolid type="submit" buttonText="Send for review" loadingText="Sending..." isLoading={submitting} className="w-full" />
          </form>

          <section aria-labelledby="current-announcements" className="flex flex-col gap-4">
            <h2 id="current-announcements" className="text-xl font-semibold">Current announcements</h2>
            {isLoading && !data ? (
              <p className="text-sm opacity-60">Loading…</p>
            ) : current.length === 0 ? (
              <p className="text-sm opacity-60">Nothing announced right now.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {current.map(a => (
                  <li key={a.id} className="p-4 border border-border_color rounded-lg bg-field_color">
                    <AnnouncementCard announcement={a} />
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
