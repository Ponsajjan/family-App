import Container from "@/components/Container";
import { Birthday2, Deathday, Deathday2 } from "@/utils/Icons";
import { format } from 'date-fns';
import CalendarAnnouncementList from "@/components/CalendarAnnouncementList";
import { Announcement } from "@/utils/announcementUtils";

interface CalendarMonthlyEvent {
  id: string;
  name: string;
  nickname?: string | null;
  date: Date;
  type: 'birthday' | 'deathday';
  hasDate: boolean;
  age: number | string;
}

interface CalendarMonthlyDataProps {
  eventDatesValue: {
    pastEvents: CalendarMonthlyEvent[];
    todayEvents: CalendarMonthlyEvent[];
    tomorrowEvents: CalendarMonthlyEvent[];
    thisWeekEvents: CalendarMonthlyEvent[];
    upcomingEvents: CalendarMonthlyEvent[];
    selectedMonthEvents: CalendarMonthlyEvent[];
    datesList: number[];
  }
  month: number;
  year: number;
  todayISODate?: string;
  currentISODate?: string;
  setSelectedMemberId: (event: "member" | "date", id: string | number) => void;
  /** Accepted announcements running this month. */
  announcements?: Announcement[];
  onAnnouncementClick?: (id: number) => void;
}

export default function CalendarMonthlyData({ eventDatesValue, month, year, todayISODate, currentISODate, setSelectedMemberId, announcements = [], onAnnouncementClick }: CalendarMonthlyDataProps) {
  const {
    pastEvents = [],
    todayEvents = [],
    tomorrowEvents = [],
    thisWeekEvents = [],
    upcomingEvents = [],
    selectedMonthEvents = [],
  } = eventDatesValue;

  // stale cached response
  const isStale = Boolean(todayISODate) && todayISODate !== currentISODate;

  const allMonthEvents = isStale
    ? [...pastEvents, ...todayEvents, ...tomorrowEvents, ...thisWeekEvents, ...upcomingEvents, ...selectedMonthEvents]
      .sort((a, b) => new Date(a.date).getUTCDate() - new Date(b.date).getUTCDate())
    : selectedMonthEvents;

  const sectionTitle = (title: string) => (
    <div className="flex text-text_color items-center bg-main_background md:bg-field_color px-3 py-1 sticky top-12 md:top-3 z-10 cursor-default">
      <span className="pr-2 whitespace-nowrap">{title}</span>
      <span className="border-t border-border_color block w-full" aria-hidden="true"></span>
    </div>
  );

  const announcementList = announcements.length > 0 && onAnnouncementClick && (
    <section aria-label="Announcement" className="w-full">
      {sectionTitle("Announcement")}
      <CalendarAnnouncementList
        announcements={announcements}
        onSelect={onAnnouncementClick}
        className="pl-5 md:pl-4 pb-1"
        itemClassName="border-l border-border_color pt-2 pb-1 pl-4 pr-3"
      />
    </section>
  );

  const renderEventList = (events: CalendarMonthlyEvent[], title: string) => {
    if (!events?.length) return null;

    return (
      <section aria-label={title} className="w-full">
        {sectionTitle(title)}
        <ul className="pl-5 md:pl-4 pb-1 list-none">
          {events.map((item, index) => {
            // Event dates are UTC-midnight ISO strings; rebuild from UTC parts so the
            // shown day/year doesn't shift with the viewer's timezone.
            const utc = new Date(item.date);
            const date = new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
            date.setFullYear(utc.getUTCFullYear());
            const displayDate = new Date(year, month, date.getDate());
            const eventTypeLabel = item.type === 'birthday' ? 'Birthday' : 'Death anniversary';

            return (
              <li key={`${item.id}-${index}`} className="border-l border-border_color pt-2 pb-1 pl-4 pr-3">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedMemberId('member', item.id ?? null)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedMemberId('member', item.id ?? null); } }}
                  aria-label={`View ${item.name} – ${eventTypeLabel}`}
                  className="flex items-center bg-field_color text-text_color border border-l-4 border-border_color rounded-md min-h-[3.75rem] cursor-pointer"
                >
                  {item.hasDate ? (
                    <div className="px-3">
                      <div className={`border-t border-dashed ${title === "Earlier This Month" ? 'opacity-60' : ''} border-text_color w-12`} aria-hidden="true">
                        <div className="flex flex-col border border-text_color rounded-b-sm">
                          <span className="text-[0.5625rem] font-semibold border-b bg-text_color border-text_color text-center text-field_color">
                            {format(displayDate, 'EEE').toUpperCase()}
                          </span>
                          <span className="text-center font-semibold leading-5 py-0.5">{date.getDate()}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="px-3">
                      <div className={`flex justify-center ${title === "Earlier This Month" ? 'opacity-60' : ''} w-12 items-center`}>
                        <Deathday />
                      </div>
                    </div>
                  )}
                  <div className='w-full flex justify-between items-center'>
                    <div>
                      <div className='font-medium capitalize leading-5'>
                        {item.name}
                        {item.nickname && <span className='font-normal normal-case opacity-75'> ({item.nickname})</span>}
                      </div>
                      <div className='text-xs font-light capitalize flex items-end gap-2'>
                        <span className="leading-3">
                          {item.type === 'birthday' ? 'Born At: ' : 'Died At: '}
                          {date.getFullYear() === 1600
                            ? format(date, 'd MMM')
                            : !item.hasDate
                              ? format(date, 'MMM yyyy')
                              : format(date, 'd MMM yyyy')}
                        </span>
                        {item.hasDate && (item.type === 'birthday' ? <Birthday2 aria-hidden="true" /> : <Deathday2 aria-hidden="true" />)}
                      </div>
                    </div>
                    {item.age !== 'n/a' && (
                      <p className="font-light border-l border-dashed border-border_color min-w-10 text-center text-sm px-0.5" aria-label={`Age: ${item.age}`}>
                        {item.age}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  return (
    <Container className='scroll-stable xl:px-2 pb-5'>
      <div className="hidden md:block pt-3 sticky top-0 bg-field_color z-10" aria-hidden="true"></div>
      {announcementList}
      {isStale ? (
        renderEventList(allMonthEvents, `${format(new Date(year, month), 'MMMM yyyy')}`)
      ) : (
        <>
          {renderEventList(todayEvents, "Today")}
          {renderEventList(tomorrowEvents, "Tomorrow")}
          {renderEventList(thisWeekEvents, "Later This Week")}
          {renderEventList(upcomingEvents, "Later This Month")}
          {renderEventList(pastEvents, "Earlier This Month")}
          {renderEventList(selectedMonthEvents, `${format(new Date(year, month), 'MMMM yyyy')}`)}
        </>
      )}
    </Container>
  );
}
