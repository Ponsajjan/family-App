import { AnnouncementMegaphone } from "@/utils/Icons";
import { Announcement, formatAnnouncementWhen } from "@/utils/announcementUtils";

/**
 * Accepted announcements as calendar list items (same look as the birthday /
 * remembrance items). Clicking one opens its details.
 */
export default function CalendarAnnouncementList({
  announcements,
  onSelect,
  className = "",
  itemClassName = "",
}: {
  announcements: Announcement[];
  onSelect: (id: number) => void;
  className?: string;
  /** Extra classes for each <li>, e.g. the month list's left timeline border. */
  itemClassName?: string;
}) {
  if (!announcements.length) return null;

  return (
    <ul className={`list-none ${className}`} aria-label="Announcements">
      {announcements.map(a => (
        <li key={a.id} className={itemClassName}>
          <button
            type="button"
            onClick={() => onSelect(a.id)}
            aria-label={`View announcement: ${a.title}`}
            className="w-full text-left flex items-center bg-field_color text-text_color border border-l-4 border-border_color rounded-md min-h-[3.75rem] cursor-pointer"
          >
            <span className="px-3 w-[4.5rem] shrink-0 flex justify-center" aria-hidden="true">
              <AnnouncementMegaphone />
            </span>
            <span className="min-w-0 py-2 pr-3 flex flex-col">
              <span className="font-medium leading-5 break-words">{a.title}</span>
              <span className="text-xs font-light">{formatAnnouncementWhen(a)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
