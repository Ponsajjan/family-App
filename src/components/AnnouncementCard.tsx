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
  meta = "inline",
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
  /**
   * Where the family / posted / published line goes: "inline" above the title,
   * "beside-close" as a top row that keeps clear of a close button in the
   * panel's top-right corner (the row stays even when empty, so the title
   * never runs under the button), or "none" when the caller shows it itself
   * (see AnnouncementMeta).
   */
  meta?: "inline" | "beside-close" | "none";
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const contact = [a.contactName, a.contactPhone].filter(Boolean).join(" · ");
  const description = <p className="text-sm whitespace-pre-line break-words">{a.content}</p>;

  return (
    <div className="flex flex-col text-text_color">
      {meta === "inline" && <AnnouncementMeta announcement={a} showPostedAt={showPostedAt} className="mb-2" />}
      {meta === "beside-close" && (
        <div className="min-h-[1.375rem] pr-9 mb-3 flex items-center">
          <AnnouncementMeta announcement={a} showPostedAt={showPostedAt} />
        </div>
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

/**
 * One light line: the family (only when more than one family is logged in on
 * this device), when it was posted (if asked for) and when it was published.
 * Renders nothing when there is nothing to say.
 */
export function AnnouncementMeta({
  announcement: a,
  showPostedAt = false,
  className = "",
}: {
  announcement: Announcement;
  showPostedAt?: boolean;
  className?: string;
}) {
  // `accounts` also keeps ones logged out of, marked current: false.
  const accounts = useSelector((state: RootState) => state.terms.accounts);
  const multiFamily = new Set(accounts.filter(acc => acc.current).map(acc => acc.familyId)).size > 1;
  const familyName = multiFamily ? a.familyName : null;
  // Accepted announcements say when they went live.
  const published = a.status === "approved" && a.approvedAt ? a.approvedAt : null;
  const parts: React.ReactNode[] = [
    familyName && <span>{familyName}&apos;s Family</span>,
    showPostedAt && <time dateTime={a.createdAt}>{formatPostedAt(a.createdAt)}</time>,
    published && <time dateTime={published}>{formatPublishedAt(published)}</time>,
  ].filter(Boolean);
  if (!parts.length) return null;

  return (
    <p className={`text-xs opacity-60 flex flex-wrap gap-x-1.5 ${className}`}>
      {parts.map((part, i) => (
        <span key={i} className="flex gap-x-1.5">
          {part}
          {i < parts.length - 1 && <span aria-hidden="true">·</span>}
        </span>
      ))}
    </p>
  );
}
