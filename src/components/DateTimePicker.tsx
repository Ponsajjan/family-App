'use client'

import React, { InputHTMLAttributes, useId } from 'react';
import { PickerCalendarIcon, PickerClockIcon } from '@/utils/Icons';

type PickerProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: string;
  showOptional?: boolean;
  error?: string;
  /** Extra classes for the outer label (e.g. width or margin). */
  wrapperClassName?: string;
};

/**
 * Native date/time <input> styled like the app's other fields, with its own
 * icon set in from the right edge (as DropdownSelect does for its arrow).
 * The browser's own picker button is stretched invisibly over the whole field,
 * so a tap anywhere opens the picker; native keyboard entry, screen-reader
 * support and the phone's own picker all keep working.
 */
function PickerField({ kind, label = '', showOptional = false, error = '', wrapperClassName = '', className = '', id: propId, required, ...props }: PickerProps & { kind: 'date' | 'time' }) {
  const generatedId = useId();
  const inputId = propId || generatedId;
  const errorId = error ? `${generatedId}-error` : undefined;

  return (
    <>
      <label className={`w-full block ${wrapperClassName}`} htmlFor={inputId}>
        {label && <span className="text-sm font-medium">{label}</span>}
        {label && showOptional && <span className="font-normal opacity-45 pl-2 text-sm">(Optional)</span>}
        <span className="relative block">
          <input
            id={inputId}
            type={kind}
            required={required}
            aria-required={required}
            aria-invalid={!!error}
            aria-describedby={errorId}
            className={`picker-field w-full p-2 pr-10 text-sm border border-border_color rounded-md bg-field_color text-text_color outline-none focus:border-border_active cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
            {...props}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 opacity-70 text-text_color">
            {kind === 'date' ? <PickerCalendarIcon /> : <PickerClockIcon />}
          </span>
        </span>
      </label>
      {error && <p id={errorId} role="alert" className="text-red-500 text-sm mt-2">{error}</p>}
    </>
  );
}

export const DatePicker = (props: PickerProps) => <PickerField kind="date" {...props} />;
export const TimePicker = (props: PickerProps) => <PickerField kind="time" {...props} />;
