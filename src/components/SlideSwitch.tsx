/**
 * Slim pill switch with a highlight that slides to the chosen option
 * (the compact version of the Add / Edit switch). Works for two or more options.
 */
export default function SlideSwitch<T extends string>({ value, options, onChange, label, className = '' }: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  /** Accessible name for the group. */
  label: string;
  className?: string;
}) {
  const n = options.length;
  const index = Math.max(0, options.findIndex(o => o.id === value));
  return (
    <div
      role="group"
      aria-label={label}
      className={`relative grid p-0.5 border border-border_active rounded-full select-none w-fit ${className}`}
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
    >
      <span
        className="absolute top-0.5 bottom-0.5 left-0.5 rounded-full bg-accent_color_hover transition-transform duration-300 ease-out"
        style={{ width: `calc((100% - 0.25rem) / ${n})`, transform: `translateX(${index * 100}%)` }}
        aria-hidden="true"
      />
      {options.map(o => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          className={`relative z-10 px-3 sm:px-4 py-1 text-xs font-medium rounded-full whitespace-nowrap transition-colors duration-300 ${value === o.id ? 'text-accent_contrast' : 'text-text_color opacity-70 md:hover:opacity-100'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
