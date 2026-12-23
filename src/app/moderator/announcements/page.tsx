'use client'

import { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import useSWRInfinite from 'swr/infinite';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import Topnav from '@/components/Topnav';
import Container from '@/components/Container';
import SlidePanel from '@/components/SlidePanel';
import MemberPickerPanel from '@/components/MemberPickerPanel';
import { AnnouncementFormState } from '@/components/AnnouncementForm';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { RootState } from '@/store';
import { appFetch } from '@/utils/appFetch';
import { useRefreshModeratorStats } from '@/utils/useRefreshModeratorStats';
import { Announcement, formatPublishedAt } from '@/utils/announcementUtils';
import { Filter } from '@/utils/Icons';
import { useInfiniteScroll } from '@/utils/useInfiniteScroll';
import AnnouncementDetails, { AnnouncementAction } from './Details';

const API_URL = '/api/moderator/announcements';

// Pending and Current come together (both stay short); Ended, which keeps
// growing, is loaded a page at a time and only once that list is opened.
type Data = {
  pending: Announcement[];
  approved: Announcement[];
  isModerator: boolean;
};
type EndedPage = { ended: Announcement[]; hasMore: boolean; isModerator: boolean };

// The lists in the top bar's filter, as on Verify Members.
const FILTERS = [
  { value: 'pending', label: 'Pending', empty: 'No announcements waiting for review' },
  { value: 'current', label: 'Current', empty: 'No announcements showing right now' },
  { value: 'ended', label: 'Ended', empty: 'No ended announcements' },
] as const;
type FilterValue = (typeof FILTERS)[number]['value'];


export default function VerifyAnnouncements() {
  const toast = useToast();
  const router = useRouter();
  const { logout } = useAuth();
  const refreshStats = useRefreshModeratorStats();
  const { mainMemberName, chooseAccountPopup, switchingAccount } = useSelector((state: RootState) => state.terms);
  const { data, isLoading, mutate } = useSWR<Data>(API_URL, { revalidateOnMount: true });

  const [filter, setFilter] = useState<FilterValue>('pending');
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Open on Current instead when nothing is waiting but something is showing.
  // Only once, on the first load, so it never overrides the moderator's choice.
  const startListPicked = useRef(false);
  useEffect(() => {
    if (!data || startListPicked.current) return;
    startListPicked.current = true;
    if (data.pending.length === 0 && data.approved.length > 0) setFilter(f => (f === 'pending' ? 'current' : f));
  }, [data]);

  // Ended pages: the key is null until the Ended list is opened, so nothing
  // is fetched before then.
  const {
    data: endedPages,
    isLoading: endedLoading,
    isValidating: endedValidating,
    size: endedSize,
    setSize: setEndedSize,
    mutate: mutateEnded,
  } = useSWRInfinite<EndedPage>(
    (index, previous) => {
      if (filter !== 'ended') return null;
      if (previous && !previous.hasMore) return null;
      return `${API_URL}?list=ended&page=${index + 1}`;
    },
    { revalidateFirstPage: false },
  );
  const ended = endedPages?.flatMap(p => p.ended) ?? [];
  const endedHasMore = endedPages ? endedPages[endedPages.length - 1]?.hasMore ?? false : false;
  const endedFetchingMore = endedValidating && !!endedPages && endedSize > endedPages.length;
  const loadMoreEnded = () => { if (endedHasMore && !endedValidating) setEndedSize(endedSize + 1); };
  useInfiniteScroll(containerRef, endedValidating, filter === 'ended' && endedHasMore, loadMoreEnded);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const isModerator = (filter === 'ended' ? endedPages?.[0]?.isModerator : undefined) ?? data?.isModerator ?? false;
  const filterInfo = FILTERS.find(f => f.value === filter)!;
  const items = filter === 'pending' ? data?.pending ?? [] : filter === 'current' ? data?.approved ?? [] : ended;
  const listLoaded = filter === 'ended' ? !!endedPages : !!data;
  const listLoading = filter === 'ended' ? endedLoading : isLoading && !data;

  // The selected announcement, looked up fresh from the latest data, so the
  // panel shows it after accepting (it moves from Pending to Current).
  const selected = selectedId === null ? null
    : [...(data?.pending ?? []), ...(data?.approved ?? []), ...ended].find(a => a.id === selectedId) ?? null;
  const selectedIsEnded = !!selected && ended.some(a => a.id === selected.id);

  // Rejected, taken down or deleted: nothing left to show.
  useEffect(() => {
    if (listLoaded && selectedId !== null && !selected) {
      setShowDetails(false);
      setEditing(false);
    }
  }, [listLoaded, selectedId, selected]);

  // Refreshes whichever lists an action could have changed.
  const refreshLists = () => Promise.all([mutate(), filter === 'ended' ? mutateEnded() : undefined]);

  const open = (a: Announcement) => {
    setSelectedId(a.id);
    setEditing(false);
    setShowDetails(true);
  };

  const closeDetails = () => {
    setShowDetails(false);
    setEditing(false);
  };

  const changeFilter = (value: FilterValue) => {
    setDropdownOpen(false);
    if (value === filter) return;
    setFilter(value);
    closeDetails();
  };

  const handleForbidden = () => {
    toast?.show('Unauthorized access. Please login.', 'error', 5000);
    router.push('/moderator/login');
  };

  const act = async (a: Announcement, action: AnnouncementAction) => {
    // No confirm dialog: the panel's hold-to-confirm buttons do that job.
    if (busy) return;
    // Not a moderator: send them to log in as one (as on Verify Members).
    if (!isModerator) { handleForbidden(); return; }

    setBusy(true);
    try {
      const res = await appFetch(`/api/moderator/announcements/${a.id}`, { method: action === 'accept' ? 'PATCH' : 'DELETE' });
      if (res.status === 401) { logout(); return; }
      if (res.status === 403) { handleForbidden(); return; }
      const result = await res.json();
      if (!res.ok) {
        toast?.show(result.error || 'Failed to update announcement', 'error', 5000);
      } else {
        toast?.show(result.message, 'success', 4000);
      }
      await refreshLists();
      refreshStats();
    } catch (err: any) {
      toast?.show(err.message || 'Failed to update announcement', 'error', 5000);
    } finally {
      setBusy(false);
    }
  };

  const save = async (a: Announcement, form: AnnouncementFormState) => {
    try {
      const res = await appFetch(`/api/moderator/announcements/${a.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.status === 401) { logout(); return; }
      if (res.status === 403) { handleForbidden(); return; }
      const result = await res.json();
      if (!res.ok) {
        toast?.show(result.error || 'Failed to update announcement', 'error', 5000);
        if (res.status === 404) { setEditing(false); await refreshLists(); }
        return result.fields;
      }
      toast?.show(result.message, 'success', 4000);
      setEditing(false);
      await refreshLists();
    } catch (err: any) {
      toast?.show(err.message || 'Failed to update announcement', 'error', 5000);
    }
  };

  // Non-moderators can still press the buttons: they are sent to the
  // moderator login with a toast instead (see act / openEditor).
  const disabled = busy || switchingAccount;
  const openEditor = (editing: boolean) => {
    if (editing && !isModerator) { handleForbidden(); return; }
    setEditing(editing);
  };

  return (
    <div className="w-full">
      <Topnav>
        {/* Which list to show, as on Verify Members */}
        <div className="relative ml-auto mr-0">
          <button
            type="button"
            onClick={() => setDropdownOpen(o => !o)}
            onBlur={() => setTimeout(() => setDropdownOpen(false), 200)}
            aria-haspopup="true"
            aria-expanded={dropdownOpen}
            aria-label={`Show: ${filterInfo.label} announcements`}
            className="py-1 px-1 sm:px-2 border border-border_color rounded-md bg-main_background flex justify-between items-center gap-2 w-auto sm:min-w-36"
          >
            <span className="hidden sm:block">{filterInfo.label}</span>
            <span><Filter /></span>
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-44 bg-field_color border border-border_color shadow-md rounded-md overflow-hidden z-30">
              {FILTERS.map(f => (
                <button
                  key={f.value}
                  type="button"
                  className={`w-full text-left p-2 md:hover:bg-field_hover flex justify-between gap-2 ${f.value === filter ? 'font-semibold' : ''}`}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => changeFilter(f.value)}
                  aria-current={f.value === filter ? 'true' : undefined}
                >
                  <span>{f.label}</span>
                  {/* Counts for Pending and Current only: Ended isn't loaded up front. */}
                  {data && f.value !== 'ended' && (
                    <span className="opacity-60 font-normal tabular-nums">
                      {(f.value === 'pending' ? data.pending : data.approved).length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </Topnav>

      <MemberPickerPanel>
        <Container className="scroll-stable text-text_color" ref={containerRef}>
          <div className="max-w-3xl">
            <div className="max-w-xl mx-auto">
              {/* Sticky list label with the back link, as on Verify Members */}
              <div className="bg-main_background sticky top-12 md:top-0 z-20 pt-4 px-2">
                <div className="relative flex">
                  <span className="absolute top-1/2 -translate-y-1/2 border-b border-border_color block w-full" />
                  <div className="border border-border_color rounded-md flex justify-start items-center shadow-sm bg-field_color z-10">
                    <Link href="/moderator" className="px-1" aria-label="Back to Moderator">
                      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="1.25rem" height="1.25rem" viewBox="-8.5 0 32 32">
                        <path d="M15.281 7.188v17.594l-15.281-8.781z" />
                      </svg>
                    </Link>
                    <h1 className="border-l border-border_color px-2 my-1 flex flex-wrap gap-x-1 text-base font-normal">
                      <span>{filterInfo.label}</span>
                      {chooseAccountPopup.length > 1 && mainMemberName && <span className="hidden sm:block">{`${mainMemberName}'s Family`}</span>}
                      <span>Announcements</span>
                    </h1>
                  </div>
                </div>
              </div>

              {/* Cards: heading only; the details open in the slide panel. */}
              <ul className="border-l border-border_color ml-4 mt-[0.3125rem]">
                {items.map(a => (
                  <li key={a.id} className="pl-4">
                    <div className="md:pt-2 pr-3 py-1">
                      <button
                        type="button"
                        onClick={() => open(a)}
                        aria-current={showDetails && selectedId === a.id ? 'true' : undefined}
                        className={`w-full text-left cursor-pointer px-3 py-2 border border-l-4 bg-field_color rounded font-medium break-words ${showDetails && selectedId === a.id ? 'border-border_active' : 'border-border_color'}`}
                      >
                        <span className="block">{a.title}</span>
                        {/* Pending: who posted it. Current and Ended: when it was published
                            (ended ones that were never accepted show no date). */}
                        {filter === 'pending' ? (
                          <span className="block text-xs md:text-sm font-normal opacity-65">
                            <span className="font-medium">Posted by:</span> {a.postedBy}
                          </span>
                        ) : a.approvedAt && (
                          <span className="block text-xs md:text-sm font-normal opacity-65">
                            <time dateTime={a.approvedAt}>{formatPublishedAt(a.approvedAt)}</time>
                          </span>
                        )}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="min-h-10 px-4 py-2">
                {(listLoading || endedFetchingMore) && <p className="px-4">Loading...</p>}
                {listLoaded && !listLoading && items.length === 0 && <p className="p-4">{filterInfo.empty}</p>}
                {/* In case the page is too short to scroll, or for keyboard users */}
                {filter === 'ended' && endedHasMore && !endedValidating && (
                  <button type="button" onClick={loadMoreEnded} className="px-4 py-1 text-sm underline underline-offset-2">
                    Load more
                  </button>
                )}
                {listLoaded && items.length > 0 && !(filter === 'ended' && endedHasMore) && <p>, , ,</p>}
              </div>
            </div>
          </div>
        </Container>

        <SlidePanel showDetails={showDetails} setShowDetails={open => { if (!open) closeDetails(); }}>
          <AnnouncementDetails
            announcement={selected}
            isEnded={selectedIsEnded}
            editing={editing}
            setEditing={openEditor}
            disabled={disabled}
            onAction={act}
            onSave={save}
            onClose={closeDetails}
          />
        </SlidePanel>
      </MemberPickerPanel>
    </div>
  );
}
