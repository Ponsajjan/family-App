import { forwardRef } from "react";

type DropdownSelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  /** Extra classes for the outer wrapper (e.g. width or margin). */
  wrapperClassName?: string;
};

/**
 * Native <select> with its own arrow set in from the right edge.
 * The browser's arrow can't be positioned, so it is hidden and drawn here instead.
 * Keeps native behaviour: keyboard, screen readers and the phone's own picker.
 */
const DropdownSelect = forwardRef<HTMLSelectElement, DropdownSelectProps>(({ className = '', wrapperClassName = '', children, ...props }, ref) => (
  <span className={`relative block ${wrapperClassName}`}>
    <select
      ref={ref}
      {...props}
      className={`w-full p-2 pr-10 text-sm border border-border_color rounded-md bg-field_color outline-none focus:border-border_active appearance-none cursor-pointer disabled:opacity-40 disabled:cursor-default ${className}`}
    >
      {children}
    </select>
    <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-70">
      <path d="M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z" />
    </svg>
  </span>
));

DropdownSelect.displayName = 'DropdownSelect';

export default DropdownSelect;
