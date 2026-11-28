'use client'

import Topnav from "@/components/Topnav";
import Container from "@/components/Container";
import SlidePanel from "@/components/SlidePanel";
import Details from "../relatives/Details";
import TimelineFilterPanel, { EMPTY_TIMELINE_FILTERS, countActiveTimelineFilters, type TimelineFilterValues } from "./FilterPanel";
import { getCookie } from 'cookies-next';
import { Birthday, Deathday, Filter } from "@/utils/Icons";
import { useEffect, useMemo, useRef, useState } from "react";
import useSWRInfinite from 'swr/infinite';
import { appFetch } from "@/utils/appFetch";
import { useInfiniteScroll } from "@/utils/useInfiniteScroll";
import type { TimelineEvent, TimelineItem, TimelinePage } from "@/utils/timelineUtils";

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PAGE_SIZE = 40;

type TimelineResponse = TimelinePage & { _version?: unknown };

const itemKey = (item: TimelineItem) => item.kind === 'year' ? item.id : `${item.type}-${item.id}`;

function formatEventDate(event: TimelineEvent): string | null {
  if (!event.month) return null;
  const month = MONTHS[event.month - 1];
  return event.day ? `${event.day} ${month}` : month;
}

function TimelineEventCard({ event, onClick }: { event: TimelineEvent; onClick: () => void }) {
  const isBirth = event.type === 'birth';
  const dateText = formatEventDate(event);
  const label = isBirth ? 'Born' : 'Passed away';

  return (
    <li className="relative ml-5 md:ml-6 border-l-2 border-border_color pl-6 pt-2 pb-1 pr-3">
      {/* Dot on the timeline line */}
      <span
        aria-hidden="true"
        className={`absolute -left-px top-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-text_color ${isBirth ? 'bg-main_background' : 'bg-text_color'}`}
      />
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
        aria-label={`View ${event.name} – ${label}${dateText ? ` ${dateText}` : ''}`}
        className="flex items-center bg-field_color text-text_color border border-l-4 border-border_color rounded-md min-h-[3.75rem] cursor-pointer"
      >
        <div className="w-14 ml-2 mr-3 flex justify-center items-center shrink-0" aria-hidden="true">
          {isBirth ? <Birthday /> : <Deathday />}
        </div>
        <div className="w-full flex justify-between items-center py-2 min-w-0">
          <div className="min-w-0">
            <div className="font-medium capitalize leading-5">
              {event.name}
              {event.nickname && <span className="font-normal normal-case opacity-75"> ({event.nickname})</span>}
            </div>
            <div className="text-xs font-light mt-1">
              {label}
              {dateText && <> · {dateText}</>}
            </div>
          </div>
          {event.ageAtDeath !== null && (
            <p
              className="font-light border-l border-dashed border-border_color min-w-10 text-center text-sm px-0.5 shrink-0"
              aria-label={`Age at death: ${event.ageAtDeath}`}
              title="Age at death"
            >
              {event.ageAtDeath}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

export default function TimelinePage() {
  // One side panel shared by member details and filters, as on the Relatives page
  const [showSidePanel, setShowSidePanel] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showMember, setShowMember] = useState<number | null>(null);
  const [filters, setFilters] = useState<TimelineFilterValues>(EMPTY_TIMELINE_FILTERS);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const token = getCookie('access'); // session token is httpOnly; 'access' is its readable companion

  // One key per page; a filter change gives new keys, so the list restarts from page 1
  const getKey = (pageIndex: number, previousPageData: TimelineResponse | null) => {
    if (!token) return null;
    if (previousPageData && !previousPageData.data.length) return null;
    const query = new URLSearchParams({ type: filters.type, order: filters.order, page: String(pageIndex + 1), limit: String(PAGE_SIZE) });
    if (filters.yearFrom) query.set('yearFrom', filters.yearFrom);
    if (filters.yearTo) query.set('yearTo', filters.yearTo);
    if (filters.family.length > 0) query.set('family', filters.family.join(','));
    return `/api/timeline?${query.toString()}`;
  };

  const {
    data: swrData,
    size,
    setSize,
    isLoading,
    isValidating,
    error,
    mutate,
  } = useSWRInfinite<TimelineResponse>(getKey, { shouldRetryOnError: false });

  // When pages come from the SWR / offline cache, ask the server whether they are stale.
  // On a mismatch every loaded page is re-fetched, so page boundaries stay consistent.
  useEffect(() => {
    if (!swrData?.[0]?._version) return;
    const checkTimelineVersion = async () => {
      const currentVersion = JSON.stringify(swrData[0]._version);
      try {
        const res = await appFetch(`/api/auth/versionCheck/timeline?version=${encodeURIComponent(currentVersion)}`);
        if (res.ok) {
          const result = await res.json();
          if (result.mismatch) {
            const { clearPWACaches } = await import("@/utils/pwaCache");
            await clearPWACaches();
            await mutate();
          }
        }
      } catch (err) {
        console.error("[Timeline] Version check failed:", err);
      }
    };
    checkTimelineVersion();
    // Runs when the page opens and when the filter changes (a new cached list)
  }, [filters, mutate]);

  // The API already returns events in order with year headers in place; just join the pages
  const items = useMemo(() => {
    const seen = new Set<string>();
    return (swrData ?? []).flatMap((p) => p.data).filter((item) => {
      const key = itemKey(item);
      if (seen.has(key)) return false; // guard against overlap if data changed between pages
      seen.add(key);
      return true;
    });
  }, [swrData]);

  const totalCount = swrData?.[swrData.length - 1]?.totalCount ?? 0;

  const hasMore = useMemo(() => {
    if (!swrData) return true;
    return size < Math.ceil(totalCount / PAGE_SIZE);
  }, [swrData, size, totalCount]);

  const loadingList = isLoading || (size > 0 && !error && swrData && typeof swrData[size - 1] === "undefined");

  const loadMore = () => {
    if (hasMore && !isValidating) setSize(size + 1);
  };

  useInfiniteScroll(containerRef, isValidating, hasMore, loadMore);

  const applyFilters = (value: TimelineFilterValues) => {
    setFilters(value);
    containerRef.current?.scrollTo({ top: 0 });
  };

  const openMember = (id: number) => {
    setShowMember(id);
    setShowSidePanel(true);
    setShowDetails(true);
    setShowFilters(false);
  };

  const openFilters = () => {
    setShowSidePanel(true);
    setShowFilters(true);
    setShowDetails(false);
  };

  const activeFilterCount = countActiveTimelineFilters(filters);

  if (!token) {
    return (
      <div className="w-full">
        <Topnav />
        <div className="text-center text-text_color m-6">Unauthorized. Please login.</div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <Topnav>
        <div className="flex items-center gap-2 ml-auto mr-0">
          <button
            onClick={openFilters}
            className={`p-1 border border-border_color rounded-md bg-main_background md:hover:bg-field_color relative ${activeFilterCount > 0 ? 'border-border_active shadow-sm' : ''}`}
            aria-label="Toggle filters"
          >
            <Filter />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-border_active text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </Topnav>

      <div className="w-full md:flex">
        <Container className="scroll-stable xl:px-2 pb-5" ref={containerRef}>
          <div className="hidden md:block pt-3 sticky top-0 bg-main_background z-10" aria-hidden="true"></div>

          {/* Same width as the Relatives list */}
          <div className='max-w-3xl'>
            <div className='max-w-xl mx-auto'>
              <ul className="list-none pb-1">
                {items.map((item) =>
                  item.kind === 'year' ? (
                    <li
                      key={itemKey(item)}
                      className="flex text-text_color items-center px-3 py-1 bg-main_background sticky top-12 md:top-3 z-10 cursor-default"
                    >
                      <span className="pr-2 whitespace-nowrap font-semibold">{item.year}</span>
                      <span className="border-t border-border_color block w-full" aria-hidden="true"></span>
                    </li>
                  ) : (
                    <TimelineEventCard key={itemKey(item)} event={item} onClick={() => openMember(item.id)} />
                  )
                )}
              </ul>

              <div className="min-h-10 px-4 py-2 text-text_color">
                {loadingList && <p className="px-4 loading-text">Loading timeline...</p>}
                {!loadingList && error && (
                  <p className="p-4 text-center">{error.message || "An error occurred"}</p>
                )}
                {!loadingList && !error && items.length === 0 && (
                  <p className="p-6 text-center opacity-75">
                    {activeFilterCount === 0
                      ? 'No events yet. Births and deaths appear here once a verified member has a birth or death year.'
                      : 'No events match the current filters.'}
                  </p>
                )}
                {!loadingList && !error && !hasMore && items.length > 0 && <p>, , ,</p>}
              </div>
            </div>
          </div>
        </Container>

        {/* Side Panel for Details and Filters */}
        <SlidePanel setShowDetails={setShowSidePanel} showDetails={showSidePanel}>
          <Details showDetails={showDetails} showMember={showMember} openDetails={setShowSidePanel} />
          <TimelineFilterPanel
            showFilters={showFilters}
            onClose={() => setShowSidePanel(false)}
            onApply={applyFilters}
            currentFilters={filters}
          />
        </SlidePanel>
      </div>
    </div>
  );
}
