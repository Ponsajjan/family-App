'use client';

import { Cross, Female, FilterSelect, Male, SearchIcon, Tick } from '@/utils/Icons';
import { useEffect, useRef, useState } from 'react';
import Checkbox from '@/components/CheckBox';
import Input from '@/components/Input';
import { ButtonSolid } from './Button';
import { useToast } from '@/components/Toast';
import { useDebounce } from '@/utils/debounce';
import Container from './Container';
import { useAuth } from '@/contexts/AuthContext';
import { appFetch } from "@/utils/appFetch";
import HighlightText from '@/components/HighlightText';

interface EachMember {
  id: number;
  name: string;
}
interface Member {
  id: number;
  name: string;
  nickname?: string | null;
  gender: 'Male' | 'Female' | 'Letter';
  verified: boolean;
  father: EachMember | null;
  mother: EachMember | null;
  children: EachMember[];
  partner?: { name: string } | null;
  birthYear?: number;
  parentNames?: string;
}

enum ForType {
  SelectMember = 'selectMember',
  SelectPartner = 'selectPartner',
  SelectChildren = 'selectChildren',
  EditRelationship = 'editRelationship',
  EditMember = 'editMember'
}

function getFiltersFor(forType: 'selectMember' | 'selectChildren' | 'selectPartner' | 'editMember' | 'editRelationship', gender: string | null): string[] {
  switch (forType) {
    case ForType.SelectMember:
      return ['All Members'];
    case ForType.SelectPartner:
      return [gender === 'Male' ? 'Female' : 'Male', 'Partner Unassigned'];
    case ForType.SelectChildren:
      return ['Descendant', 'Parents Unassigned'];
    case ForType.EditRelationship:
      return ['Partner Assigned', 'Children Assigned'];
    case ForType.EditMember:
      return ['All Members']
    default:
      return ['All'];
  }
}

interface MemberListProps {
  forType: 'selectMember' | 'selectChildren' | 'selectPartner' | 'editRelationship' | 'editMember';
  gender?: 'Male' | 'Female' | null;
  excludeId?: number[] | null;
  setSelectedValue: (item: string, id: number, select: string, verified: boolean, gender?: 'Male' | 'Female', nickname?: string | null) => void;
  openList: any;
  getSelectedValues: any;
  multiselect: boolean;
  descendant: boolean | null;
  // Change this value to put the cursor back in the search box and select whatever is
  // already typed there. Lets a parent that keeps the list mounted across openings
  // (e.g. the relationship page switching between Person 1 and Person 2) make the next
  // keystroke replace the previous query instead of appending to it.
  focusSearchKey?: string | number;
  /** Only list verified members (used by the family tree, which only shows verified people) */
  verifiedOnly?: boolean;
}

export default function MemberList({
  forType = 'selectMember',
  gender = null,
  excludeId = null,
  descendant = null,
  setSelectedValue,
  openList,
  getSelectedValues,
  multiselect,
  focusSearchKey,
  verifiedOnly = false,
}: MemberListProps) {
  const toast = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<string[]>(getFiltersFor(forType, gender || null));
  const [searchInput, setSearchInput] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const prevFocusSearchKeyRef = useRef(focusSearchKey);
  const [hasMore, setHasMore] = useState(true);
  const [mainMemberID, setMainMemberID] = useState(-1);
  const requestIdRef = useRef(0);
  const versionRef = useRef<number | null>(null);
  const { logout } = useAuth();
  const [params, setParams] = useState({
    page: 1,
    limit: 25,
    search: '',
    type: forType,
    gender: gender,
    excludeId: excludeId,
    descendant: descendant,
    showCousin: false
  });

  const handleSetSearchFilter = useDebounce((value: string) => {
    setParams((prevParams) => ({
      ...prevParams,
      search: value,
      page: 1,
    }));
    setHasMore(true);
  }, 900);

  const handleShowCousin = () => {
    setMembers([])
    setParams((prevParams) => ({
      ...prevParams,
      showCousin: !prevParams.showCousin,
      page: 1,
    }));
    setHasMore(true);
  }

  const handleMemberSearch = (input: string) => {
    setSearchInput(input);
    handleSetSearchFilter(input);
  };

  useEffect(() => {
    if (focusSearchKey === undefined || prevFocusSearchKeyRef.current === focusSearchKey) return;
    prevFocusSearchKeyRef.current = focusSearchKey;
    // Nothing to replace — leave focus alone rather than popping up a keyboard.
    if (!searchInput) return;
    // The slide panel keeps the list mounted but `visibility: hidden` while it animates
    // in, and a hidden input cannot take focus, so wait the transition out first.
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    }, 350);
    return () => clearTimeout(timer);
  }, [focusSearchKey]);

  // const keyMap: { [key in ForType]: string } = {
  //   [ForType.SelectMember]: 'name',
  //   [ForType.SelectPartner]: 'partner',
  //   [ForType.SelectChildren]: 'children',
  //   [ForType.EditRelationship]: 'edit',
  //   [ForType.EditMember]: 'name',
  // };

  // const selectedValues = getSelectedValues[keyMap[forType]] || [];

  const selectedValues = getSelectedValues['children'] || [];



  useEffect(() => {
    // 1. Sync props to state and reset list if structural props changed
    // We compare props against the current params state
    const isStructuralChange =
      params.type !== forType ||
      params.gender !== gender ||
      params.descendant !== descendant ||
      JSON.stringify(params.excludeId) !== JSON.stringify(excludeId);

    if (isStructuralChange) {
      setParams((prev) => ({
        ...prev,
        type: forType,
        gender: gender,
        descendant: descendant,
        excludeId: excludeId,
        page: 1,
        search: '',
        showCousin: false,
      }));
      setSearchInput('');
      setMembers([]);
      setHasMore(true);
      setAppliedFilters(getFiltersFor(forType, gender));
      // Return early; the setParams call will trigger this effect again with synced values
      return;
    }

    // 2. Data fetching and scroll handling
    let isFetching = false;

    async function fetchMembers() {
      if (isFetching || hasMore === false) return;

      // Guards against an older, slower response overwriting a newer search's
      // results when two fetches end up in flight at the same time.
      const requestId = ++requestIdRef.current;

      try {
        setLoadingList(true);
        isFetching = true;
        setError(null);

        const excludeIdSet = [...new Set(params.excludeId || [])];
        const response = await appFetch(
          `/api?search=${encodeURIComponent(params.search)}&page=${params.page}&limit=${params.limit}&for=${params.type}&gender=${params.gender}&excludeId=${excludeIdSet}&descendant=${params.descendant}&showCousin=${params.showCousin}${verifiedOnly ? '&verifiedOnly=true' : ''}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json'
            },
            cache: 'no-store',
          }
        );

        // Handle 401 Unauthorized
        if (response.status === 401) {
          logout();
          return;
        }

        if (!response.ok) {
          throw new Error('Network response was not ok');
        }

        const { data, totalCount, mainMemberId, _version } = await response.json();

        if (requestId !== requestIdRef.current) return; // a newer request has since superseded this one

        versionRef.current = _version;
        setMainMemberID(mainMemberId);
        if (params.page === 1) {
          setMembers(data);
        } else {
          setMembers((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            return [...prev, ...data.filter((m: { id: number }) => !seen.has(m.id))];
          });
        }
        const totalPages = Math.ceil(totalCount / params.limit);
        setHasMore(params.page < totalPages);
      } catch (error: any) {
        if (requestId === requestIdRef.current) {
          setError(error.message || 'Failed to fetch members. Please try again later.');
          toast?.show(error.message || 'Failed to fetch members', 'error', 5000);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoadingList(false);
        }
        isFetching = false;
      }
    }

    fetchMembers();

    const handleScroll = () => {
      if (
        listContainerRef.current &&
        listContainerRef.current.scrollTop + listContainerRef.current.clientHeight >=
        listContainerRef.current.scrollHeight - 4 &&
        hasMore &&
        !isFetching
      ) {
        setParams((prevParams) => ({
          ...prevParams,
          page: prevParams.page + 1,
        }));
      }
    };

    const container = listContainerRef.current;
    container?.addEventListener('scroll', handleScroll);

    return () => {
      container?.removeEventListener('scroll', handleScroll);
    };
  }, [params, hasMore, toast, descendant, JSON.stringify(excludeId), gender, forType, logout]);
  // Do not add letterId in dependency for list to work properly

  useEffect(() => {
    // Only check version if data is present (from a prior fetch), so a stale
    // service-worker cache doesn't hide newly added/edited members.
    if (members.length === 0 || versionRef.current === null) return;

    const checkMemberListVersion = async () => {
      const currentVersion = String(versionRef.current);

      try {
        const excludeIdSet = [...new Set(params.excludeId || [])];
        const res = await appFetch(
          `/api/auth/versionCheck/memberList?search=${encodeURIComponent(params.search)}&limit=${params.limit}&for=${params.type}&gender=${params.gender}&excludeId=${excludeIdSet}&descendant=${params.descendant}&showCousin=${params.showCousin}${verifiedOnly ? '&verifiedOnly=true' : ''}&version=${encodeURIComponent(currentVersion)}`
        );
        if (res.ok) {
          const result = await res.json();
          if (result.mismatch) {
            console.log('[VersionCheck] Stale data detected for member list. Updating...');
            const { clearPWACaches } = await import('@/utils/pwaCache');
            await clearPWACaches();

            // Force a fresh refetch from page 1
            setMembers([]);
            setHasMore(true);
            setParams((prev) => ({ ...prev, page: 1 }));
          }
        }
      } catch (err) {
        console.error('[MemberList] Version check failed:', err);
      }
    };

    checkMemberListVersion();
  }, [params.search, params.type, params.gender, params.descendant, params.showCousin, JSON.stringify(params.excludeId)]);

  const handleSelectedValue = (item: string, id: number, select: string, verified: boolean, gender?: 'Male' | 'Female', nickname?: string | null) => {
    setSelectedValue(item, id, select, verified, gender, nickname);
  };

  const renderNoMembersMessage = () => {
    if (members.length === 0 && searchInput.length > 0) {
      return <p className="text-center pt-10 pb-4 px-2">No member found for &#39;{params.search}&#39;</p>;
    }
    switch (forType) {
      case ForType.SelectMember:
      case ForType.EditMember:
        return <p className="text-center pt-10 pb-4 px-2">No Member Available</p>;
      case ForType.SelectChildren:
        return <p className="text-center pt-10 pb-4 px-2">No family descendant with parents unassigned</p>;
      case ForType.SelectPartner:
        return params.showCousin ? (
          <p className="text-center pt-10 pb-4 px-2 loading-text">No family members with partner unassigned</p>
        ) : (
          <p className="text-center pt-10 pb-4 px-2 loading-text">No member with partner unassigned</p>
        );
      case ForType.EditRelationship:
        return <p className="text-center pt-10 pb-4 px-2">No member with partner/children assigned</p>;
      default:
        return null;
    }
  };

  return (
    <Container className="relative">
      <div className="border-b border-border_color bg-main_background z-10 relative">
        <div className="w-full p-3 border-b border-border_color">
          <div className="relative flex gap-2">
            <Input
              placeholder={
                forType === ForType.SelectPartner
                  ? 'Select partner'
                  : forType === ForType.SelectChildren
                    ? 'Select Children'
                    : 'Select Member'
              }
              aria-label={
                forType === ForType.SelectPartner
                  ? 'Search and select partner'
                  : forType === ForType.SelectChildren
                    ? 'Search and select children'
                    : 'Search and select member'
              }
              className="pl-9"
              value={searchInput}
              onChange={(e) => handleMemberSearch(e.target.value)}
              type="text"
              ref={searchInputRef}
            />
            <span className="absolute left-2 top-1/2 transform -translate-y-1/2" aria-hidden="true">
              <SearchIcon />
            </span>
            {loadingList && params.page === 1 && members.length > 0 && (
              <span className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center justify-center" role="status" aria-label="Searching">
                <span className="block w-4 h-4 border-2 border-accent_color border-t-transparent rounded-full animate-spin" />
              </span>
            )}
          </div>
        </div>
        <ul className="py-2 px-3 flex gap-2 flex-nowrap overflow-x-auto scroll-stable">
          {/* A verified-only list replaces its type filter (e.g. "All Members") with this one */}
          {(verifiedOnly ? ['Verified Members'] : appliedFilters)?.map((item, index) => (
            <li key={index} className="py-1 pl-1 pr-4 text-xs border border-border_color bg-field_color rounded-full flex gap-1 items-center justify-between h-fit lg:h-auto">
              <FilterSelect />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <div
        ref={listContainerRef}
        className={`${forType === ForType.SelectChildren && 'pb-14'} h-[60vh] md:h-[calc(100vh-9.625rem)] overflow-y-auto scroll-stable`}
      >
        {forType === ForType.SelectPartner && descendant === true && (
          <div className="py-2 px-4 flex justify-end items-center gap-2 bg-main_background text-sm border-b border-border_color">
            <p id="show-cousins-label">Show Cousins List</p>
            <label className="relative inline-flex items-center cursor-pointer p-1" aria-labelledby="show-cousins-label">
              <span className="absolute left-[0.25rem] z-10" aria-hidden="true">
                <Cross />
              </span>
              <input
                className="sr-only peer"
                type="checkbox"
                role="switch"
                aria-checked={params.showCousin}
                aria-labelledby="show-cousins-label"
                checked={params.showCousin}
                onChange={handleShowCousin}
              />
              <span className="absolute right-[0.25rem] z-10" aria-hidden="true">
                <Tick />
              </span>
              <div className={`
              peer ring-1 bg-black ring-gray-600 rounded-full outline-none duration-300 after:duration-500 
              w-[1.96875rem] h-[0.875rem] peer-focus:outline-none after:content-[''] after:rounded-full after:absolute
              after:outline-none after:h-4 after:w-4 after:bg-main_background after:top-1/2 
              after:-translate-y-1/2 after:flex after:justify-center after:items-center 
              after:border-2 after:border-gray-600 
              ${params.showCousin ? 'after:translate-x-[1rem]' : 'after:translate-x-0'} 
            `} />
            </label>
          </div>
        )}
        {members.length > 0 ?
          <>
            {members.map((member) =>
              member.gender === 'Letter' ? (
                <div key={member.id} className="flex text-text_color items-center px-3 bg-main_background sticky top-0 z-10">
                  <span className="font-medium md:font-semibold pr-1">{member.name}</span>
                  <span className="border-t border-border_color block w-full"></span>
                </div>
              ) : (
                <div key={member.id} className="pl-4">
                  <div className="border-l border-border_color py-1 pl-4 pr-3">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectedValue(member.name, member.id, forType, member.verified, member.gender as 'Male' | 'Female', member.nickname)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectedValue(member.name, member.id, forType, member.verified, member.gender as 'Male' | 'Female', member.nickname); } }}
                      aria-label={`Select ${member.name}`}
                      className="cursor-pointer px-3 py-2 flex items-center border border-l-4 border-border_color bg-field_color rounded text-text_color"
                    >
                      {multiselect && (
                        <div className="pr-3 border-r border-border_color mr-2">
                          <Checkbox checked={selectedValues.some((value: EachMember) => value.id === member.id)} readOnly />
                        </div>
                      )}
                      <div>
                        <div className="flex gap-2">
                          <div aria-label={member.gender} role="img">
                            {member.gender === 'Male' && <Male aria-hidden="true" />}
                            {member.gender === 'Female' && <Female aria-hidden="true" />}
                          </div>
                          <div className="font-medium">
                            <HighlightText text={member.name} search={params.search} />
                            {member.nickname && <span className="font-normal opacity-75"> (<HighlightText text={member.nickname} search={params.search} />)</span>}
                          </div>
                        </div>
                        <div className="flex text-xs md:text-sm opacity-65 flex-wrap">
                          {member.id == mainMemberID ?
                            <span className='font-medium'>Main Member</span>
                            : (member.father || member.mother ? (
                              <>
                                <span className="pr-1 font-medium">Parents: </span>
                                {member.father && <span className="pr-1">{member.father.name}{member.mother ? ',' : ''}</span>}
                                {member.mother && <span>{member.mother.name}</span>}
                              </>
                            ) : (member.partner) ? (
                              <div>
                                <span className="pr-1 font-medium">Partner: </span>
                                <span>{member.partner.name}</span>
                              </div>
                            ) : (
                              'No family relationship assigned yet'
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}
            <div className="min-h-10 px-4 py-2">
              {loadingList && <p className="py-2 px-4 text-text_color">Loading...</p>}
              {!loadingList && !hasMore && <p className="text-text_color">, , ,</p>}
            </div>
          </>
          : loadingList ? <p className="py-4 text-center text-text_color loading-text">Loading....</p>
            : error ? <div className="p-6 text-center">{error}</div>
              : <div>{renderNoMembersMessage()}</div>}
      </div>

      {multiselect && <ButtonSolid buttonText={selectedValues.length <= 0 ? 'Close' : 'Submit'} onClick={() => openList((prev: any) => !prev)} className={`w-full absolute bottom-0 left-0 right-0 z-10 rounded-none mx-auto`} />}
    </Container>
  );
}