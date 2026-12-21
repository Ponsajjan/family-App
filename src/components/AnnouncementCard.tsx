import { Announcement, formatAnnouncementWhen, formatPostedAt, formatPublishedAt } from "@/utils/announcementUtils";
import { useSelector } from "react-redux";
import { RootState } from "@/store";

/**
 * One announcement's details. `headingLevel` keeps the heading order right
 * wherever it is shown. The description sits under the title, above the
 * When / Venue / Contact / Posted by details.
 */
export default function AnnouncementCard({
  announcement: a,
  headingLevel = 3,
  showHeading = true,
  onPosterClick,
  headingAction,
  showPostedAt = false,
}: {
  announcement: Announcement;
  headingLevel?: 2 | 3;
  showHeading?: boolean;
  /** Makes "Posted by" a button that opens that member (when the member is known). */
  onPosterClick?: (memberId: number) => void;
  /** Shown beside the heading, e.g. an edit button. */
  headingAction?: React.ReactNode;
  /** A light "Posted <date, time>" line at the top. */
  showPostedAt?: boolean;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  // Name the family only when more than one family is logged in on this device
  // (`accounts` also keeps ones logged out of, marked current: false).
  const accounts = useSelector((state: RootState) => state.terms.accounts);
  const multiFamily = new Set(accounts.filter(acc => acc.current).map(acc => acc.familyId)).size > 1;
  const familyName = multiFamily ? a.familyName : null;
  const contact = [a.contactName, a.contactPhone].filter(Boolean).join(" · ");
  const description = <p className="text-sm whitespace-pre-line break-words">{a.content}</p>;
  // Accepted announcements say when they went live.
  const published = a.status === "approved" && a.approvedAt ? a.approvedAt : null;
  const meta: React.ReactNode[] = [
    familyName && <span>{familyName}&apos;s Family</span>,
    showPostedAt && <time dateTime={a.createdAt}>{formatPostedAt(a.createdAt)}</time>,
    published && <time dateTime={published}>{formatPublishedAt(published)}</time>,
  ].filter(Boolean);

  return (
    <div className="flex flex-col text-text_color">
      {/* One light line: the family (when several are logged in), when it was
          posted (if asked for) and when it was published. */}
      {meta.length > 0 && (
        <p className="text-xs opacity-60 mb-2 flex flex-wrap gap-x-1.5">
          {meta.map((part, i) => (
            <span key={i} className="flex gap-x-1.5">
              {i > 0 && <span aria-hidden="true">·</span>}
              {part}
            </span>
          ))}
        </p>
      )}
      {showHeading && (
        <div className="min-w-0 flex items-start justify-between gap-2">
          <Heading className="min-w-0 text-lg font-semibold break-words leading-snug">{a.title}</Heading>
          {headingAction}
        </div>
      )}

      {description}

      <dl className="grid border-t border-border_color pt-3 mt-4 grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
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

    </div>
  );
}
