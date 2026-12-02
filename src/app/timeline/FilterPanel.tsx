import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { CloseIcon, Info, ResetData } from '@/utils/Icons';
import { ButtonSolid } from '@/components/Button';
import RadioButton from '@/components/RadioButton';
import Input from '@/components/Input';
import Checkbox from '@/components/CheckBox';
import type { TimelineFilter, TimelineOrder } from '@/utils/timelineUtils';

const EVENT_TYPES: { value: TimelineFilter; label: string }[] = [
  { value: 'all', label: 'All events' },
  { value: 'birth', label: 'Births' },
  { value: 'death', label: 'Remembrances' },
];

const ORDERS: { value: TimelineOrder; label: string }[] = [
  { value: 'desc', label: 'Newest year first' },
  { value: 'asc', label: 'Oldest year first' },
];

const MIN_YEAR = 1600;

/** Filter values as the page holds them (years kept as typed text) */
export interface TimelineFilterValues {
  type: TimelineFilter;
  order: TimelineOrder;
  yearFrom: string;
  yearTo: string;
  /** Selected family ids; empty means all logged-in families (the default) */
  family: number[];
}

export const EMPTY_TIMELINE_FILTERS: TimelineFilterValues = { type: 'all', order: 'desc', yearFrom: '', yearTo: '', family: [] };

/** Number of filter groups in use, for the badge on the filter button */
export function countActiveTimelineFilters(f: TimelineFilterValues): number {
  return (f.type !== 'all' ? 1 : 0) + (f.order !== 'desc' ? 1 : 0) + (f.yearFrom || f.yearTo ? 1 : 0) + (f.family.length > 0 ? 1 : 0);
}

const sameFilters = (a: TimelineFilterValues, b: TimelineFilterValues) =>
  a.type === b.type && a.order === b.order && a.yearFrom === b.yearFrom && a.yearTo === b.yearTo &&
  a.family.length === b.family.length && a.family.every((id) => b.family.includes(id));

function validateYears(f: TimelineFilterValues): string {
  const maxYear = new Date().getFullYear();
  for (const value of [f.yearFrom, f.yearTo]) {
    if (!value) continue;
    const year = Number(value);
    if (!/^\d{4}$/.test(value) || year < MIN_YEAR || year > maxYear) {
      return `Enter years between ${MIN_YEAR} and ${maxYear}.`;
    }
  }
  if (f.yearFrom && f.yearTo && Number(f.yearFrom) > Number(f.yearTo)) {
    return 'The "from" year must not be after the "to" year.';
  }
  return '';
}

interface TimelineFilterPanelProps {
  showFilters: boolean;
  /** Whether the side panel itself is open; unapplied edits are discarded each time it opens */
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: TimelineFilterValues) => void;
  currentFilters: TimelineFilterValues;
}

/** Side-panel filter for the timeline, laid out like the Relatives filter panel. */
export default function TimelineFilterPanel({ showFilters, isOpen, onClose, onApply, currentFilters }: TimelineFilterPanelProps) {
  // Edits stay local until "Apply Filters", like the Relatives panel
  const [draft, setDraft] = useState<TimelineFilterValues>(currentFilters);
  const [yearError, setYearError] = useState('');

  // Families aggregated in this session (multi login); the filter only shows with 2+,
  // exactly like the Relatives filter panel
  const { accounts } = useSelector((state: RootState) => state.terms);
  const families = useMemo(
    () => accounts.filter(acc => acc.current).map(acc => ({ id: acc.familyId, name: acc.mainMemberRef || 'Family' })),
    [accounts]
  );
  const showFamilyFilter = families.length > 1;

  // An empty list means "all families". Unticking one for the first time seeds the
  // list with every other family; at least one family always stays selected.
  const toggleFamily = (familyId: number) => {
    setDraft((prev) => {
      const selected = prev.family.length > 0 ? prev.family : families.map(f => f.id);
      let next = selected.includes(familyId) ? selected.filter(id => id !== familyId) : [...selected, familyId];
      if (next.length === 0) return prev;
      if (next.length === families.length) next = [];
      return { ...prev, family: next };
    });
  };

  // Each time the panel opens on the filters, start from the applied filters, so choices
  // made but not applied before closing are discarded (closing leaves `showFilters` on,
  // so `isOpen` is what changes on reopen). Resetting on open keeps the content steady
  // while the panel slides shut.
  useEffect(() => {
    if (showFilters && isOpen) {
      setDraft(currentFilters);
      setYearError('');
    }
  }, [showFilters, isOpen, currentFilters]);

  if (!showFilters) return null;

  const changed = !sameFilters(draft, currentFilters);
  const hasAnyFilter = countActiveTimelineFilters(draft) > 0;

  const handleYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setDraft((prev) => ({ ...prev, [name]: value.slice(0, 4) }));
    setYearError('');
  };

  const handleApply = () => {
    const error = validateYears(draft);
    if (error) {
      setYearError(error);
      return;
    }
    onApply(draft);
    onClose();
  };

  return (
    <>
      <div className="p-4 z-20 sticky top-0 flex justify-between items-center bg-main_background border-b border-border_color">
        <div className="flex gap-2 items-center">
          <h2 className="text-xl font-semibold underline decoration-border_active underline-offset-4">Add Filters</h2>
          {hasAnyFilter && (
            <button
              onClick={() => { setDraft(EMPTY_TIMELINE_FILTERS); setYearError(''); }}
              title="Reset Filters"
              aria-label="Reset all filters"
              className="md:hover:bg-field_color rounded-md"
            >
              <ResetData aria-hidden="true" />
            </button>
          )}
        </div>
        <button onClick={onClose} aria-label="Close filter panel" className="absolute top-4 right-3 hover:bg-field_color border border-border_color rounded-md cursor-pointer z-20">
          <CloseIcon aria-hidden="true" />
        </button>
      </div>

      <div className="px-4 pb-4 pt-2 text-text_color">
        <fieldset className="mb-4">
          <legend className="text-sm font-medium mb-3">Event type</legend>
          <div className="flex flex-col gap-3 items-start">
            {EVENT_TYPES.map((t) => (
              <RadioButton
                key={t.value}
                name="timeline-event-type"
                label={t.label}
                value={t.value}
                checked={draft.type === t.value}
                onChange={() => setDraft((prev) => ({ ...prev, type: t.value }))}
              />
            ))}
          </div>
        </fieldset>

        <hr className="border-t border-border_color block mb-4" />

        <fieldset className="mb-4">
          <legend className="text-sm font-medium mb-3">Year order</legend>
          <div className="flex flex-col gap-3 items-start">
            {ORDERS.map((o) => (
              <RadioButton
                key={o.value}
                name="timeline-year-order"
                label={o.label}
                value={o.value}
                checked={draft.order === o.value}
                onChange={() => setDraft((prev) => ({ ...prev, order: o.value }))}
              />
            ))}
          </div>
        </fieldset>

        <hr className="border-t border-border_color block mb-4" />

        <div className="mb-2">
          <p id="year-range-label" className="text-sm font-medium mb-2 block">Year Range</p>
          <div role="group" aria-labelledby="year-range-label" className="flex gap-2 items-center w-full">
            <Input
              type="number"
              placeholder="From"
              name="yearFrom"
              aria-label="From year"
              value={draft.yearFrom}
              onChange={handleYearChange}
              min={String(MIN_YEAR)}
              max={new Date().getFullYear()}
              label=""
            />
            <span className="opacity-50" aria-hidden="true">-</span>
            <Input
              type="number"
              placeholder="To"
              name="yearTo"
              aria-label="To year"
              value={draft.yearTo}
              onChange={handleYearChange}
              min={String(MIN_YEAR)}
              max={new Date().getFullYear()}
              label=""
            />
          </div>
          {yearError && <p role="alert" className="text-red-500 text-sm mt-2">{yearError}</p>}
          <p className="text-xs opacity-60 mt-2">Leave either side empty for an open range.</p>
        </div>

        {showFamilyFilter && (
          <>
            <hr className="border-t border-border_color block mt-6 mb-4" />
            <div className="mb-6">
              <p id="timeline-family-filter-label" className="text-sm font-medium mb-2 block">Families</p>
              <div role="group" aria-labelledby="timeline-family-filter-label" className="flex flex-col gap-2">
                {families.map((family) => {
                  const selected = draft.family.length > 0 ? draft.family : families.map(f => f.id);
                  return (
                    <Checkbox
                      key={family.id}
                      label={family.name}
                      checked={selected.includes(family.id)}
                      onChange={() => toggleFamily(family.id)}
                    />
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Same note style as the Relatives filter panel */}
        <div className="text-xs text-text_color/60 mt-6 flex items-center gap-1" role="note">
          <span aria-hidden="true" className="shrink-0"><Info /></span>
          <span>The timeline only lists verified members with a Birth / Death year included.</span>
        </div>
      </div>

      <div className="p-4 sticky bottom-0 z-20 bg-main_background border-t border-border_color">
        <ButtonSolid
          onClick={changed ? handleApply : onClose}
          buttonText={changed ? "Apply Filters" : "Cancel"}
          className="w-full"
        />
      </div>
    </>
  );
}
