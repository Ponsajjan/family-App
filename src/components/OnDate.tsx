import { Birthday, Deathday } from '@/utils/Icons';
import { format } from 'date-fns';
import CalendarAnnouncementList from '@/components/CalendarAnnouncementList';
import { Announcement } from '@/utils/announcementUtils';

interface CalendarMonthlyEvent {
    id: string;
    name: string;
    date: Date;
    type: 'birthday' | 'deathday';
    hasDate: boolean;
    age: number | string;
}

// Event dates are sent as UTC-midnight ISO strings; rebuild them as local dates
// from the UTC components so the day/month/year never shift with the viewer's timezone.
const toEventDate = (iso: string | Date) => {
    const d = new Date(iso);
    const local = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    local.setFullYear(d.getUTCFullYear());
    return local;
};

function OnDate({ events, onMemberClick, announcements = [], onAnnouncementClick }: {
    events: CalendarMonthlyEvent[],
    onMemberClick?: (id: string) => void,
    /** Accepted announcements running on this date, listed above the members. */
    announcements?: Announcement[],
    onAnnouncementClick?: (id: number) => void,
}) {

    return (
        <>
        {announcements.length > 0 && onAnnouncementClick && (
            <CalendarAnnouncementList
                announcements={announcements}
                onSelect={onAnnouncementClick}
                className={`pt-4 px-4 ${events.length ? '' : 'pb-2'}`}
                itemClassName="mb-2"
            />
        )}
        {events.length > 0 && (
        <ul className={`${announcements.length > 0 && onAnnouncementClick ? '' : 'pt-4'} pb-2 px-4 list-none`} aria-label="Events on this date">
            {events.map((item, index) => {
                const eventTypeLabel = item.type === 'birthday' ? 'Birthday' : 'Death anniversary';
                return (
                    <li
                        key={index}
                        role={onMemberClick ? "button" : undefined}
                        tabIndex={onMemberClick ? 0 : undefined}
                        onClick={() => onMemberClick?.(item.id)}
                        onKeyDown={onMemberClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onMemberClick(item.id); } } : undefined}
                        aria-label={onMemberClick ? `View ${item.name} – ${eventTypeLabel}` : undefined}
                        className={`flex items-center bg-field_color text-text_color border border-l-4 border-border_color rounded-md min-h-[3.75rem] mb-2 ${onMemberClick ? 'cursor-pointer' : ''}`}
                    >
                        <span className="py-2 px-4" aria-hidden="true">
                            {item.type === 'birthday' ? <Birthday /> : <Deathday />}
                        </span>
                        <div className="w-full flex justify-between items-center">
                            <div>
                                <div className="font-medium md:font-semibold">{item.name}</div>
                                <div className="text-xs font-light capitalize">
                                    {item.type === 'birthday' ? 'Born At:' : 'Died At:'}{' '}
                                    {item.hasDate ?
                                        toEventDate(item.date).getFullYear() === 1600
                                            ? format(toEventDate(item.date), 'd MMM')
                                            : format(toEventDate(item.date), 'd MMM yyyy') :
                                        toEventDate(item.date).getFullYear() === 1600
                                            ? format(toEventDate(item.date), '-- MMM')
                                            : format(toEventDate(item.date), '-- MM yyyy')
                                    }
                                </div>
                            </div>
                            {item.age !== 'n/a' && (
                                <p className="font-light border-l border-dashed border-border_color min-w-10 text-center text-sm px-0.5" aria-label={`Age: ${item.age}`}>
                                    {item.age}
                                </p>
                            )}
                        </div>
                    </li>
                );
            })}
        </ul>
        )}
        </>
    );
}

export default OnDate;
