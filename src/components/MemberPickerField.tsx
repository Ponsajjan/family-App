'use client'

import { useId, useRef, useState } from 'react';
import { PickedMember, useMemberPicker } from '@/components/MemberPickerPanel';

export type { PickedMember };

/**
 * A form field that picks one member of the current family from the member
 * list in the page's slide panel. The page must wrap its Container in a
 * MemberPickerPanel.
 */
export default function MemberPickerField({
  label,
  value,
  onChange,
  error,
  placeholder = 'Choose a member',
}: {
  label: string;
  value: PickedMember | null;
  onChange: (member: PickedMember) => void;
  error?: string;
  placeholder?: string;
}) {
  const picker = useMemberPicker();
  // True while the panel is open for this field (a page can have several forms).
  const [active, setActive] = useState(false);
  const isActive = active && picker.isOpen;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const errorId = useId();

  const open = () => {
    setActive(true);
    picker.open(member => {
      onChange(member);
      setActive(false);
      triggerRef.current?.focus();
    });
  };

  return (
    <div className="w-full">
      <span className="text-sm font-medium">{label}</span>
      <button
        ref={triggerRef}
        type="button"
        onClick={open}
        aria-expanded={isActive}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        aria-label={`${label}: ${value ? value.name : 'not chosen'}. Choose a member`}
        className={`w-full min-h-[2.375rem] p-2 pr-3 flex items-center justify-between gap-2 border border-border_color rounded-md bg-field_color text-sm text-left outline-none focus:border-border_active ${isActive ? 'outline-2 outline-dashed outline-offset-2 outline-border_active' : ''}`}
      >
        <span className={`truncate ${value ? '' : 'opacity-60'}`}>{value ? value.name : placeholder}</span>
        <svg aria-hidden="true" width="10" height="6" viewBox="0 0 10 6" className="shrink-0 fill-none opacity-80">
          <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {error && <p id={errorId} role="alert" className="text-red-500 text-sm mt-2">{error}</p>}
    </div>
  );
}
