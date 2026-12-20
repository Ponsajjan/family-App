import { Announcement, formatAnnouncementWhen } from "@/utils/announcementUtils";
import { useSelector } from "react-redux";
import { RootState } from "@/store";

/**
 * One announcement's details. `headingLevel` keeps the heading order right
 * wherever it is shown; `descriptionFirst` puts the description above the
 * When / Venue / Posted by details (used by the popup).
 */
export default function AnnouncementCard({
  announcement: a,
  headingLevel = 3,
  showHeading = true,
  descriptionFirst = false,
  onPosterClick,
}: {
  announcement: Announcement;
  headingLevel?: 2 | 3;
  showHeading?: boolean;
  descriptionFirst?: boolean;
  /** Makes "Posted by" a button that opens that member (when the member is known). */
  onPosterClick?: (memberId: number) => void;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  // Name the family only when more than one family is logged in on this device
  // (`accounts` also keeps ones logged out of, marked current: false).
  const accounts = useSelector((state: RootState) => state.terms.accounts);
  const multiFamily = new Set(accounts.filter(acc => acc.current).map(acc => acc.familyId)).size > 1;
  const familyName = multiFamily ? a.familyName : null;
  const contact = [a.contactName, a.contactPhone].filter(Boolean).join(" · ");
  const description = <p className="text-sm whitespace-pre-line break-words">{a.content}</p>;

  return (
    <div className="flex flex-col gap-3 text-text_color">
      {(familyName || showHeading) && (
        <div className="min-w-0 flex flex-col">
          {familyName && <span className="text-xs opacity-60">{familyName}&apos;s Family</span>}
          {showHeading && <Heading className="text-lg font-semibold break-words leading-snug">{a.title}</Heading>}
        </div>
      )}

      {descriptionFirst && description}

      <dl className={`grid ${descriptionFirst ? "border-t border-border_color pt-3 " : ""} grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm`}>
        <dt className="opacity-60">When</dt>
        <dd>{formatAnnouncementWhen(a)}</dd>
        {a.venue && (
          <>
            <dt className="opacity-60">Venue</dt>
            <dd className="break-words flex flex-col gap-0.5">
              <span className="whitespace-pre-line">{a.venue}</span>
              {a.mapLink && (
                <>
                  <a href={a.mapLink} target="_blank" rel="noopener noreferrer nofollow" className="w-fit underline underline-offset-2">
                    Open map
                  </a>
                </>
              )}
            </dd>
          </>
        )}
        {!a.venue && a.mapLink && (
          <>
            <dt className="opacity-60">Map</dt>
            <dd>
              <a href={a.mapLink} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">
                Open map
              </a>
            </dd>
          </>
        )}
        {contact && (
          <>
            <dt className="opacity-60">Contact</dt>
            <dd className="break-words">
              {a.contactName}
              {a.contactName && a.contactPhone && " · "}
              {a.contactPhone && (
                <a href={`tel:${a.contactPhone.replace(/[^\d+]/g, "")}`} className="underline underline-offset-2">
                  {a.contactPhone}
                </a>
              )}
            </dd>
          </>
        )}
        <dt className="opacity-60">Posted by</dt>
        <dd className="break-words">
          {onPosterClick && a.postedById ? (
            <button
              type="button"
              onClick={() => onPosterClick(a.postedById!)}
              className="underline underline-offset-2 text-left"
              aria-label={`${a.postedBy}, view details`}
            >
              {a.postedBy}
            </button>
          ) : a.postedBy}
        </dd>
      </dl>

      {!descriptionFirst && description}
    </div>
  );
}
