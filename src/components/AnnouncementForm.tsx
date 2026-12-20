'use client'

import { useEffect, useRef, useState } from 'react';
import Input from '@/components/Input';
import TextArea from '@/components/TextArea';
import { DatePicker, TimePicker } from '@/components/DateTimePicker';
import MemberPickerField, { PickedMember } from '@/components/MemberPickerField';
import { ButtonSolid } from '@/components/Button';
import { useToast } from '@/components/Toast';
import {
  MAX_DAYS_AHEAD, Announcement, addDays, announcementInputSchema, fieldErrors, todayIST,
} from '@/utils/announcementUtils';

export const EMPTY_ANNOUNCEMENT_FORM = {
  title: '',
  content: '',
  venue: '',
  mapLink: '',
  startDate: '',
  startTime: '',
  endDate: '',
  endTime: '',
  // The chosen member: their id is sent, their name is only shown.
  postedById: null as number | null,
  postedBy: '',
  contactName: '',
  contactPhone: '',
};

export type AnnouncementFormState = typeof EMPTY_ANNOUNCEMENT_FORM;

/** An existing announcement as form values (empty strings for missing optional fields). */
export function announcementToForm(a: Announcement): AnnouncementFormState {
  return {
    title: a.title,
    content: a.content,
    venue: a.venue ?? '',
    mapLink: a.mapLink ?? '',
    startDate: a.startDate,
    startTime: a.startTime ?? '',
    endDate: a.endDate,
    endTime: a.endTime ?? '',
    // Older announcements have only a name; the member must be chosen again.
    postedById: a.postedById,
    postedBy: a.postedById ? a.postedBy : '',
    contactName: a.contactName ?? '',
    contactPhone: a.contactPhone ?? '',
  };
}

// The form's steps, in order, and the fields each one holds.
const STEPS: { title: string; fields: (keyof AnnouncementFormState)[] }[] = [
  { title: 'What', fields: ['title', 'content'] },
  { title: 'Where', fields: ['venue', 'mapLink'] },
  { title: 'When', fields: ['startDate', 'startTime', 'endDate', 'endTime'] },
  { title: 'Who', fields: ['postedById', 'contactName', 'contactPhone'] },
];

/** The step holding the first field with an error, or -1 if none. */
const firstStepWithError = (errs: Record<string, string>) =>
  STEPS.findIndex(st => st.fields.some(f => errs[f]));

/**
 * The announcement fields as a step form (What, Where, When, Who), shared by
 * the announce page (new and edit) and the moderator page (edit). Each step
 * is checked before moving on; the last step calls `onSubmit`, which sends
 * the values and returns the server's field errors, if any.
 */
export default function AnnouncementForm({
  initial = EMPTY_ANNOUNCEMENT_FORM,
  onSubmit,
  onCancel,
  submitLabel,
  loadingText,
  nameLabel = 'Posted by',
  className = '',
  headingLevel = 3,
}: {
  initial?: AnnouncementFormState;
  onSubmit: (values: AnnouncementFormState) => Promise<Record<string, string> | void>;
  onCancel?: () => void;
  submitLabel: string;
  loadingText: string;
  nameLabel?: string;
  className?: string;
  /** Level of the step heading, to fit where the form is shown. */
  headingLevel?: 2 | 3;
}) {
  const toast = useToast();
  const [form, setForm] = useState<AnnouncementFormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const today = todayIST();
  const maxDate = addDays(today, MAX_DAYS_AHEAD);

  const set = (field: keyof AnnouncementFormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.value;
    const next = { ...form, [field]: value };
    // Most announcements are one day: fill the end date in to match.
    if (field === 'startDate' && (!form.endDate || form.endDate < value)) next.endDate = value;
    setForm(next);

    // Clear the changed field's error, and any other shown error the change
    // fixed: auto-filling the end date, or moving the start time, can fix the
    // end date or end time. New errors wait until Next or Send.
    const shown = Object.keys(errors);
    if (shown.length) {
      const parsed = announcementInputSchema.safeParse(next);
      const still = parsed.success ? {} : fieldErrors(parsed.error);
      setErrors(Object.fromEntries(
        shown.filter(k => k !== field && still[k]).map(k => [k, still[k]]),
      ));
    }
  };

  const [step, setStep] = useState(0);
  const StepHeading = headingLevel === 2 ? 'h2' : 'h3';
  const isLast = step === STEPS.length - 1;

  // Move focus to the new step's heading, so keyboard and screen-reader users
  // land on it (not on first render, so the page doesn't jump to the form).
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  // Compare with the last step seen rather than using a "first render" flag:
  // React runs effects twice on mount in development, which defeated the flag
  // and scrolled the page down to the form on load.
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    stepHeadingRef.current?.focus();
  }, [step]);

  /** All current errors from the shared rules (end after start, and so on). */
  const checkAll = () => {
    const parsed = announcementInputSchema.safeParse(form);
    return parsed.success ? {} : fieldErrors(parsed.error);
  };

  /**
   * Goes to `target`. Going forward checks each step on the way and stops at
   * the first one with errors; going back never checks.
   */
  const goTo = (target: number) => {
    if (target <= step) { setStep(target); return; }
    const all = checkAll();
    for (let i = step; i < target; i++) {
      const stepErrors = Object.fromEntries(STEPS[i].fields.filter(f => all[f]).map(f => [f, all[f]]));
      if (Object.keys(stepErrors).length) {
        setErrors(stepErrors);
        setStep(i);
        toast?.show('Please fix the highlighted fields', 'error', 4000);
        return;
      }
    }
    setStep(target);
  };

  const pickPoster = (member: PickedMember) => {
    setForm(prev => ({ ...prev, postedById: member.id, postedBy: member.name }));
    if (errors.postedById) setErrors(({ postedById: _, ...rest }) => rest);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    // Enter on an earlier step moves on rather than sending.
    if (!isLast) { goTo(step + 1); return; }

    const all = checkAll();
    if (Object.keys(all).length) {
      setErrors(all);
      setStep(Math.max(0, firstStepWithError(all)));
      toast?.show('Please fix the highlighted fields', 'error', 4000);
      return;
    }

    setSubmitting(true);
    try {
      const fields = await onSubmit(form);
      setErrors(fields ?? {});
      // Show the server's complaint on the step it belongs to.
      const errorStep = firstStepWithError(fields ?? {});
      if (errorStep >= 0) setStep(errorStep);
    } finally {
      setSubmitting(false);
    }
  };

  const secondary = 'flex-1 h-10 md:h-12 rounded-md border border-border_color bg-main_background font-medium disabled:opacity-60';

  // `relative` on the form keeps its sr-only (absolutely positioned) text inside
  // the page's scroll area; without it, that text stretched the whole site and
  // added a second scrollbar.
  return (
    <form onSubmit={handleSubmit} noValidate className={`relative flex flex-col gap-6 ${className}`}>
      {/* Step indicator: earlier steps can be revisited; later ones are checked on the way. */}
      <ol className="flex gap-2" aria-label="Form steps">
        {STEPS.map((st, i) => (
          <li key={st.title} className="flex-1 min-w-0">
            <button
              type="button"
              onClick={() => goTo(i)}
              disabled={submitting}
              aria-current={i === step ? 'step' : undefined}
              className="w-full flex flex-col gap-1.5 text-left text-xs md:text-sm"
            >
              <span className={`h-1 w-full rounded-full ${i <= step ? 'bg-accent_color' : 'bg-border_color'}`} />
              <span className={i === step ? 'font-semibold' : 'opacity-60'}>
                <span className="sr-only">Step {i + 1}: </span>{st.title}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">{STEPS[step].title}</legend>
        <StepHeading ref={stepHeadingRef} tabIndex={-1} className="text-lg md:text-xl font-semibold outline-none">
          {STEPS[step].title}
          <span className="ml-2 text-xs font-normal opacity-60">Step {step + 1} of {STEPS.length}</span>
        </StepHeading>

        {step === 0 && (
          <>
            <div>
              <Input label="Heading" value={form.title} onChange={set('title')} maxLength={100} required error={errors.title} />
            </div>
            <div>
              <TextArea label="Description" value={form.content} onChange={set('content')} maxLength={2000} rows={5} required error={errors.content} />
              <p className="text-xs opacity-60 text-right mt-1">{form.content.length}/2000</p>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <TextArea label="Venue / Address" showOptional value={form.venue} onChange={set('venue')} maxLength={200} rows={3} error={errors.venue} />
            </div>
            <div>
              <Input label="Map link" showOptional type="url" inputMode="url" value={form.mapLink} onChange={set('mapLink')} maxLength={500} error={errors.mapLink} placeholder="https://maps.google.com/…" />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-xs opacity-60 -mt-2">The popup shows every day until the end date.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><DatePicker label="Start date" value={form.startDate} onChange={set('startDate')} max={maxDate} required error={errors.startDate} /></div>
              <div><TimePicker label="Start time" showOptional value={form.startTime} onChange={set('startTime')} error={errors.startTime} /></div>
              <div><DatePicker label="End date" value={form.endDate} onChange={set('endDate')} min={form.startDate && form.startDate > today ? form.startDate : today} max={maxDate} required error={errors.endDate} /></div>
              <div><TimePicker label="End time" showOptional value={form.endTime} onChange={set('endTime')} error={errors.endTime} /></div>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <MemberPickerField
              label={nameLabel}
              value={form.postedById ? { id: form.postedById, name: form.postedBy } : null}
              onChange={pickPoster}
              error={errors.postedById}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Input label="Contact person" showOptional value={form.contactName} onChange={set('contactName')} maxLength={60} error={errors.contactName} /></div>
              <div><Input label="Contact phone" showOptional type="tel" inputMode="tel" value={form.contactPhone} onChange={set('contactPhone')} maxLength={20} error={errors.contactPhone} /></div>
            </div>
          </>
        )}
      </fieldset>

      <div className="flex gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => goTo(step - 1)} disabled={submitting} className={secondary}>
            Back
          </button>
        ) : onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting} className={secondary}>
            Cancel
          </button>
        )}
        {isLast ? (
          <ButtonSolid type="submit" buttonText={submitLabel} loadingText={loadingText} isLoading={submitting} className="flex-1" />
        ) : (
          <ButtonSolid type="submit" buttonText="Next" className="flex-1" />
        )}
      </div>
    </form>
  );
}
