import { Announcement, announcementTypeLabel, formatAnnouncementWhen } from "@/utils/announcementUtils";

/** One announcement's details. `headingLevel` keeps the heading order right wherever it is shown. */
export default function AnnouncementCard({
  announcement: a,
  headingLevel = 3,
  showHeading = true,
}: {
  announcement: Announcement;
  headingLevel?: 2 | 3;
  showHeading?: boolean;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const contact = [a.contactName, a.contactPhone].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col gap-3 text-text_color">
      <div className="flex flex-col gap-1">
        <span className="w-fit px-2 py-0.5 text-xs rounded-full border border-border_color opacity-80">
          {announcementTypeLabel(a.type)}
        </span>
        {showHeading && <Heading className="text-lg font-semibold break-words">{a.title}</Heading>}
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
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
        <dd className="break-words">{a.postedBy}</dd>
      </dl>

      <p className="text-sm whitespace-pre-line break-words">{a.content}</p>
    </div>
  );
}
