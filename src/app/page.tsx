"use client";

import Topnav from "@/components/Topnav";
import { Announcement, CloseIcon, SkipBack, SkipForward } from "@/utils/Icons";
import { useEffect, useState, useMemo, useCallback } from "react";
import useSWR from 'swr';
import moment from "moment-timezone";
import CalendarMonthlyData from "../components/CalendarMonthlyData";
import Container from "@/components/Container";
import Loading from "@/components/Loading";
import OnDate from "../components/OnDate";
import { format } from 'date-fns';
import { appFetch } from "@/utils/appFetch";
import CalendarMemberDetail from "../components/CalendarMemberDetail";
import { useToast } from "@/components/Toast";
import AnnouncementCard from "@/components/AnnouncementCard";
import { Announcement as AnnouncementData } from "@/utils/announcementUtils";

// Helper function to get current date in IST
const getCurrentIndiaDate = () => {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
};

// Helper function to check if a date is today
const isToday = (date: Date) => {
  const today = getCurrentIndiaDate();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
};

interface CalendarMonthlyEvent {
  id: string;
  name: string;
  nickname?: string | null;
  date: Date;
  type: 'birthday' | 'deathday';
  hasDate: boolean;
  age: number | string;
}

export default function Calendar() {
  const toast = useToast();
  const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const currentIndiaDate = getCurrentIndiaDate();
  const [calendarDate, setCalendarDate] = useState(currentIndiaDate);
  const [loadingInitialToday, setLoadingInitialToday] = useState(true);
  const [showPopup, setShowPopup] = useState(false);

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth(); // 0-indexed

  const currentMonth = currentIndiaDate.getMonth();
  const currentYear = currentIndiaDate.getFullYear();

  const totalMonthDiff = (year - currentYear) * 12 + (month - currentMonth);
  const isFuture = totalMonthDiff >= 2;
  const isPast = totalMonthDiff <= -2;

  const [selectedDate, setSelectedDate] = useState('');
  const [eventForDate, setEventForDate] = useState<CalendarMonthlyEvent[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [showPopupFor, setShowPopupFor] = useState<'member' | 'date' | 'announcement' | null>(null);
  const [announcementsForDate, setAnnouncementsForDate] = useState<AnnouncementData[]>([]);
  const [selectedAnnouncementId, setSelectedAnnouncementId] = useState<number | null>(null);
  const [canGoBackToDate, setCanGoBackToDate] = useState(false);

  // Helper functions for first/last day of the month
  function getFirstDayOfMonth(year: number, month: number) {
    const selectMonth = new Date(year, month, 1);
    const istDay = new Date(selectMonth).getDay();
    return istDay === 0 ? 6 : istDay - 1;
  }

  function getLastDayOfMonth(year: number, month: number) {
    const lastDay = new Date(year, month + 1, 0);
    return new Date(lastDay);
  }

  const firstDayOfMonth = getFirstDayOfMonth(year, month);
  const lastDayOfMonth = getLastDayOfMonth(year, month);
  const emptyCells = 7 - lastDayOfMonth.getDay();

  let emptyCellsCount;

  if (emptyCells < 7) {
    emptyCellsCount = emptyCells;
  } else {
    emptyCellsCount = 0;
  }

  const showEventForDate = (date: number) => {
    if (!dayHasEvents(date)) {
      return;
    }

    // Create date in IST
    const selectedDateIST = new Date(year, month, date);
    setSelectedDate(selectedDateIST.toISOString());

    const {
      pastEvents = [],
      todayEvents = [],
      tomorrowEvents = [],
      thisWeekEvents = [],
      upcomingEvents = [],
      selectedMonthEvents = [],
    } = eventDatesValue;

    // Combine all events from different categories
    const allEvents = [
      ...pastEvents,
      ...todayEvents,
      ...tomorrowEvents,
      ...thisWeekEvents,
      ...upcomingEvents,
      ...selectedMonthEvents
    ];

    // Filter events for the selected date
    const filtered = allEvents.filter((event) => {
      try {
        const eventDate = new Date(event.date);
        return (
          eventDate.getUTCDate() === date &&
          eventDate.getUTCMonth() === month
        );
      } catch (error) {
        return false;
      }
    });
    // Announcements running on this date ("YYYY-MM-DD" strings compare in order).
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
    setAnnouncementsForDate(announcements.filter(a => a.startDate <= iso && a.endDate >= iso));
    // setSelectedMemberId(null)
    setEventForDate(filtered);
    setShowPopup(true);
  };

  // Handlers for previous/next month navigation
  function getPreviousMonth() {
    setShowPopup(false);
    const previousMonth = new Date(calendarDate);
    previousMonth.setMonth(previousMonth.getMonth() - 1);
    setCalendarDate(new Date(previousMonth));
  }

  function getNextMonth() {
    setShowPopup(false);
    const nextMonth = new Date(calendarDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    setCalendarDate(new Date(nextMonth));
  }

  function resetToCurrentMonth() {
    setShowPopup(false);
    setCanGoBackToDate(false);
    setCalendarDate(currentIndiaDate);
  }

  const url = `/api/calendar/${month + 1}/${year}`;
  const { data: calendarData, error, isLoading, mutate } = useSWR(url);

  // Silently fetches fresh data in the background and swaps it in without
  // disturbing the cached data already on screen (no loading state).
  // `notify` is only set for the reconnect-triggered check, so routine
  // checks from month/year navigation stay silent.
  const checkCalendarVersion = useCallback(async (notify: boolean = false) => {
    if (!calendarData?._version) return;
    const currentVersion = JSON.stringify(calendarData._version);

    try {
      const res = await appFetch(`/api/auth/versionCheck/calendar?month=${month + 1}&year=${year}&version=${encodeURIComponent(currentVersion)}`);
      if (res.ok) {
        const result = await res.json();
        if (result.mismatch) {
          const { clearPWACaches } = await import("@/utils/pwaCache");
          await clearPWACaches();
          await mutate(result.data, false);
        }
      }
    } catch (err) {
      console.error("[Calendar] Version check failed:", err);
      if (notify) {
        toast?.show("Sync failed", "error", 2000);
      }
    }
  }, [calendarData, month, year, mutate, toast]);

  useEffect(() => {
    // Only check version if data is present at the moment month/year changes
    // Since PWA is NetworkFirst, freshly fetched data is already the latest.
    checkCalendarVersion();
  }, [month, year, checkCalendarVersion]);

  // When the browser regains connectivity, revalidate in the background
  // while the cached month grid already on screen keeps rendering as-is.
  useEffect(() => {
    const handleOnline = () => checkCalendarVersion(true);
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [checkCalendarVersion]);


  const eventDatesValue = useMemo(() => calendarData?.eventDates || {}, [calendarData]);
  const datesList = useMemo(() => calendarData?.datesList || [], [calendarData]);
  // Accepted announcements this month, and the days they run on.
  const announcements: AnnouncementData[] = useMemo(() => calendarData?.announcements || [], [calendarData]);
  const announcementDays: number[] = useMemo(() => calendarData?.announcementDays || [], [calendarData]);
  const dayHasEvents = (date: number) => datesList.includes(date) || announcementDays.includes(date);
  const selectedAnnouncement = announcements.find(a => a.id === selectedAnnouncementId) || null;
  const currentISODate = format(currentIndiaDate, 'yyyy-MM-dd');

  useEffect(() => {
    if (calendarData && loadingInitialToday) {
      const todayEvents = calendarData.eventDates?.todayEvents || [];
      // Only show popup for today's events if we are looking at the current month/year,
      // and the data was actually generated for today (not a stale cached response).
      if (todayEvents.length > 0 && month === currentMonth && year === currentYear && calendarData.todayISODate === currentISODate) {
        const todayDateObj = getCurrentIndiaDate();
        setSelectedDate(todayDateObj.toISOString());
        setEventForDate(todayEvents);
        setShowPopupFor('date');
        setShowPopup(true);
      }
      setLoadingInitialToday(false);
    }
  }, [calendarData, loadingInitialToday, month, year, currentMonth, currentYear]);

  const HandlePopupData = (event: 'member' | 'date', data: any, fromDatePopup?: boolean) => {
    if (event === 'member') {
      setSelectedMemberId(data);
      if (fromDatePopup) {
        setCanGoBackToDate(true);
      } else {
        setCanGoBackToDate(false);
      }
      setShowPopupFor('member');
      setShowPopup(true);
    }
    if (event === 'date' && dayHasEvents(data)) {
      showEventForDate(data);
      setShowPopupFor('date');
      setCanGoBackToDate(false);
      setShowPopup(true);
    }
    return
  }

  const openAnnouncement = (id: number, fromDatePopup: boolean) => {
    setSelectedAnnouncementId(id);
    setCanGoBackToDate(fromDatePopup);
    setShowPopupFor('announcement');
    setShowPopup(true);
  };

  return (
    <div className="w-full">
      <Topnav>
        {(isFuture || isPast) && (
          <div className="ml-auto mr-0 border border-border_color bg-main_background rounded-md p-1 flex items-center">
            {isFuture ? (
              <button className="cursor-pointer hover:bg-field_color transition-colors" onClick={resetToCurrentMonth} aria-label="Jump to current month">
                <SkipBack aria-hidden="true" />
              </button>
            ) : (
              <button className="cursor-pointer hover:bg-field_color transition-colors" onClick={resetToCurrentMonth} aria-label="Jump to current month">
                <SkipForward aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </Topnav>

      <div className="md:flex">
        <Container className='px-3 xl:pl-6 xl:pr-5 md:border-r md:border-border_color pb-3 w-full scroll-stable'>
          <div className="w-full max-w-3xl mx-auto mt-6">
            <div className="bg-field_color border border-border_color rounded-t-md text-text_color">
              <div className="flex items-center justify-between">
                <button
                  className="font-light py-2 px-3 cursor-pointer rounded-tl-md md:hover:bg-field_hover"
                  onClick={getPreviousMonth}
                  aria-label="Go to previous month"
                >{"<"}</button>
                <div className="flex items-baseline cursor-default" aria-live="polite" aria-atomic="true">
                  <p className="font-medium text-xl pr-2">
                    {moment(calendarDate).tz("Asia/Kolkata").format("MMMM")}
                  </p>
                  <p className="font-medium text-base">
                    {moment(calendarDate).tz("Asia/Kolkata").format("YYYY")}
                  </p>
                </div>

                <button
                  className="font-light py-2 px-3 cursor-pointer rounded-tr-md md:hover:bg-field_hover"
                  onClick={getNextMonth}
                  aria-label="Go to next month"
                >{">"}</button>
              </div>
            </div>
            <div role="grid" aria-label={`${moment(calendarDate).tz("Asia/Kolkata").format("MMMM YYYY")} calendar`} className="grid grid-cols-7 cursor-default text-text_color bg-field_color border-l border-border_color text-sm">
              {daysOfWeek.map((day) => (
                <div key={day} role="columnheader" aria-label={day} className="py-1 md:font-medium text-center border-r border-b border-border_color">{day}</div>
              ))}

              {/* Render Empty Cells Before 1st of Month */}
              {Array.from({ length: firstDayOfMonth }, (_, index) => (
                <div key={index} role="gridcell" aria-hidden="true" className="h-12 border-r border-b border-border_color">
                  <p className="bg-main_background opacity-25 h-full">&nbsp;</p>
                </div>
              ))}

              {/* Render Days of Month with Events */}
              {Array.from({ length: lastDayOfMonth.getDate() }, (_, index) => {
                const date = index + 1;
                const cellDate = new Date(year, month, date);
                const cellIsToday = isToday(cellDate);
                const hasMemberEvent = datesList?.includes(date);
                const hasAnnouncement = announcementDays.includes(date);
                const hasEvent = hasMemberEvent || hasAnnouncement;

                return (
                  <div
                    key={date}
                    role="gridcell"
                    aria-label={`${date} ${moment(calendarDate).tz("Asia/Kolkata").format("MMMM")}${hasMemberEvent ? ', has events' : ''}${hasAnnouncement ? ', has announcements' : ''}${cellIsToday ? ', today' : ''}`}
                    tabIndex={hasEvent ? 0 : undefined}
                    onClick={() => HandlePopupData('date', date)}
                    onKeyDown={hasEvent ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); HandlePopupData('date', date); } } : undefined}
                    style={{ viewTransitionName: `item${date}` }}
                    className={`date-cell ${cellIsToday ? "bg-accent_color text-accent_contrast" : ""
                      } ${hasEvent && 'cursor-pointer'} h-12 border-r flex flex-col justify-center items-center border-b border-border_color relative`}
                  >
                    {/* Birthdays / remembrances: a dot above the number. Announcements: a short bar just below it. */}
                    {hasMemberEvent && !isLoading && <p className={`${cellIsToday ? "text-accent_contrast" : "text-accent_color"} absolute -top-1 leading-none text-xl font-extrabold`} aria-hidden="true">.</p>}
                    {hasAnnouncement && !isLoading && <span className={`${cellIsToday ? "bg-accent_contrast" : "bg-accent_color"} absolute bottom-2.5 h-0.5 w-5 rounded-full`} aria-hidden="true" />}
                    <p className={`absolute p-0.5`}>{date}</p>
                  </div>
                );
              })}

              {/* Render Empty Cells After Last Day of Month */}
              {Array.from({ length: emptyCellsCount }, (_, index) => (
                <div key={index} role="gridcell" aria-hidden="true" className="h-12 border-r border-b border-border_color">
                  <p className="bg-main_background opacity-25 h-full">&nbsp;</p>
                </div>
              ))}
            </div>

            <div onClick={() => { setShowPopup(false); setCanGoBackToDate(false); }} className={`fixed md:hidden ${showPopup ? 'top-0 bg-gray-500/60' : 'bottom-full delay-[600ms] bg-gray-300/5'} inset-0 z-[100] transition-all duration-500 ease-in-out`} aria-hidden="true" />
            <div className={`md:static z-[101] fixed left-0 right-0 top-full bg-field_color overflow-hidden md:mt-8 ${showPopup ? 'z-[100] max-h-[80vh] md:max-h-none rounded-t-lg md:border border-border_color -translate-y-full md:translate-y-0' : 'md:w-0 translate-y-0 invisible md:h-0'} transition-all duration-500 ease-in-out md:transition-none md:duration-0 w-full mx-auto`}>
              <div className={`relative overflow-x-hidden max-h-[80vh] overflow-y-auto md:max-h-none ${showPopup ? 'visible transition-all ease-in-out' : 'invisible'}`}>
                {/* Sticky Close Button Container */}
                <div className="sticky top-0 z-30 h-0 w-full pointer-events-none">
                  <div className="relative w-full h-0">
                    <button
                      onClick={() => { setShowPopup(false); setCanGoBackToDate(false); }}
                      aria-label="Close event details"
                      className="absolute top-4 right-4 border border-border_color rounded-md cursor-pointer pointer-events-auto z-20"
                    >
                      <CloseIcon aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {showPopupFor === 'date' && (() => {
                  const selected = new Date(selectedDate);
                  const selectedIsToday = isToday(selected);

                  return (
                    <div className="border-b sticky top-0 z-20 bg-field_color flex justify-between items-center border-border_color px-4 min-h-[3.2rem] py-1.5">
                      <p className="flex flex-wrap items-end min-h-[1.875rem] pr-10">
                        {selectedIsToday &&
                          <>
                            <Announcement />
                            <span className="px-1">Today - </span>
                          </>
                        }
                        {format(selected, 'd MMM yyyy')}
                        <span className="font-normal text-base pl-2">
                          ({format(selected, 'EEEE')})
                        </span>
                      </p>
                    </div>
                  );
                })()}
                {showPopupFor !== 'date' && canGoBackToDate && (
                  <div className="border-b sticky top-0 z-20 flex justify-between items-center border-border_color px-4 min-h-[3.2rem] py-1.5">
                    <button
                      onClick={() => { setShowPopupFor('date'); setCanGoBackToDate(false); }}
                      className="group text-accent_color font-medium flex items-center gap-1"
                    >
                      <span className="transition-transform duration-200 group-hover:-translate-x-1 group-active:-translate-x-1.5">{"←"}</span>
                      <div className="hover:underline pr-10">Back to Date</div>
                    </button>
                  </div>
                )}
                <div className={`${canGoBackToDate ? '[&_.sticky]:!top-[3.2rem]' : ''}`}>
                  {showPopupFor === 'date' && <OnDate events={eventForDate} onMemberClick={(id) => HandlePopupData('member', id, true)} announcements={announcementsForDate} onAnnouncementClick={(id) => openAnnouncement(id, true)} />}
                  {showPopupFor === 'announcement' && selectedAnnouncement && (
                    <div className="p-4">
                      <AnnouncementCard announcement={selectedAnnouncement} headingLevel={2} meta={canGoBackToDate ? 'inline' : 'beside-close'} />
                    </div>
                  )}
                  {showPopupFor === 'member' && <CalendarMemberDetail memberId={selectedMemberId} />}
                </div>
              </div>
            </div>
          </div>
        </Container>
        <div className="w-full lg:max-w-[36.25rem] mx-auto bg-main_background md:bg-field_color">
          {isLoading ? <Loading /> :
            datesList?.length > 0 || announcements.length > 0
              ? <CalendarMonthlyData eventDatesValue={eventDatesValue} month={month} year={year} todayISODate={calendarData?.todayISODate} currentISODate={currentISODate} setSelectedMemberId={HandlePopupData} announcements={announcements} onAnnouncementClick={(id) => openAnnouncement(id, false)} />
              : <p className="text-center pt-4 text-text_color">{error?.message ? error?.message : 'No events in this month...'}</p>}
        </div>
      </div>
    </div>
  )
}