import { useId } from 'react';
import { Cross, Tick } from '@/utils/Icons';

interface ToggleSwitchProps {
  isActive: boolean;
  onChange?: () => void;
  className?: string;
  label?: string;
}

// Icon inside the knob: cross when off, tick when on, crossfading as the knob
// slides. The icons' hard-coded black fill is overridden with the theme text
// color so they stay visible in dark mode.
const knobIcon = (visible: boolean) =>
  `absolute inset-0 flex items-center justify-center transition-opacity duration-300
   [&_svg]:w-full [&_svg]:h-full [&_path]:fill-text_color ${visible ? 'opacity-100' : 'opacity-0'}`;

function ToggleSwitch({ isActive, onChange, className, label }: ToggleSwitchProps) {
  const inputId = useId();

  return (
    <label
      htmlFor={inputId}
      className={`relative inline-flex items-center cursor-pointer mx-4 ${className}`}
    >
      <input
        id={inputId}
        className="sr-only peer p-4"
        type="checkbox"
        role="switch"
        aria-checked={isActive}
        aria-label={label}
        readOnly={onChange === undefined}
        checked={isActive}
        onChange={onChange}
      />
      <div
        className="peer ring-2 ring-gray-600 rounded-full outline-none duration-300 w-6 h-2 peer-focus:outline-none"
        aria-hidden="true"
      />
      <span
        className={`
          absolute -left-1 top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-main_background
          border-2 border-gray-600 transition-transform duration-500 overflow-hidden
          ${isActive ? 'translate-x-4' : 'translate-x-0'}
        `}
        aria-hidden="true"
      >
        <span className={knobIcon(!isActive)}><Cross /></span>
        <span className={knobIcon(isActive)}><Tick /></span>
      </span>
    </label>
  )
}

export default ToggleSwitch
