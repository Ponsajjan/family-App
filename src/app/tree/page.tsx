'use client'

import Topnav from "@/components/Topnav";
import FetchFamilyTree, { type TreeFocus } from "./FetchFamilyTree";
import DragScroll from "@/components/DragScroll";
import { getCookie } from 'cookies-next';
import { SwitchMainAccount, Spinner, SearchIcon } from "@/utils/Icons";
import { useState, useEffect, useCallback } from "react";
import { ChoosePopup } from "@/components/ChoosePopup";
import useSWR from 'swr';
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { appFetch } from "@/utils/appFetch";
import Details from "../relatives/Details";
import SlidePanel from "@/components/SlidePanel";
import MemberList from "@/components/MemberList";
import { useToast } from "@/components/Toast";


/**
 * Finds where a member's box is in the tree (walking it in the order it is drawn) and
 * which families above it must be open. Returns null if the member isn't in the tree,
 * e.g. because they aren't verified yet. A person shown in two boxes resolves to the first.
 */
function findTreeNode(data: any[] | null, memberId: number): Omit<TreeFocus, 'nonce'> | null {
  if (!data) return null;

  const walk = (nodes: any[], parentPath: string, depth: number, ancestors: string[]): Omit<TreeFocus, 'nonce'> | null => {
    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index];
      const path = parentPath ? `${parentPath}.${index}` : String(index);
      const genIndex = (node.gen || []).findIndex((person: any) => person.id === memberId);
      if (genIndex !== -1) {
        return { targetKey: `${path}:${genIndex}`, depth, ancestorPaths: new Set(ancestors) };
      }
      if (node.next_gen?.length) {
        const found = walk(node.next_gen, path, depth + 1, [...ancestors, path]);
        if (found) return found;
      }
    }
    return null;
  };

  return walk(data, '', 1, []);
}

export default function FamilyTreePage() {
  const [showChoosePopup, setShowChoosePopup] = useState(false);
  // One side panel for both member details and the "find a member" list. `panelView`
  // is kept while the panel slides closed so its content stays during the animation.
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelView, setPanelView] = useState<'details' | 'list'>('details');
  const [showMember, setShowMember] = useState<number | null>(null);
  // Bumped each time the list is opened so it re-focuses its search box
  const [listOpenCount, setListOpenCount] = useState(0);
  // The member picked from the list: revealed, scrolled to and pulsing in the tree
  const [focus, setFocus] = useState<TreeFocus | null>(null);
  const toast = useToast();
  // const [exporting, setExporting] = useState(false);
  // const [showExportMenu, setShowExportMenu] = useState(false);
  // const treeRef = useRef<HTMLDivElement>(null);
  const { chooseAccountPopup, switchingAccount, currentAuthId } = useSelector((state: RootState) => state.terms);
  const token = getCookie('access'); // session token is httpOnly; 'access' is its readable companion
  const url = '/api/tree';
  const { data: swrResult, error, isLoading, mutate } = useSWR(token ? url : null);

  useEffect(() => {

    // Only check version if data is present on mount (from SWR cache)
    if (swrResult?._version) {
      const checkTreeVersion = async () => {
        const currentVersion = JSON.stringify(swrResult._version);
        try {
          const res = await appFetch(`/api/auth/versionCheck/tree?version=${encodeURIComponent(currentVersion)}`);
          if (res.ok) {
            const result = await res.json();
            if (result.mismatch) {
              console.log(`[VersionCheck] Stale data detected for tree. Updating...`);
              const { clearPWACaches } = await import("@/utils/pwaCache");
              await clearPWACaches();
              await mutate(result.data, false);
            }
          }
        } catch (err) {
          console.error("[Tree] Version check failed:", err);
        }
      };
      checkTreeVersion();
    }
  }, [mutate]);

  const data = swrResult?.treeData || null;

  const openMemberList = () => {
    setPanelView('list');
    setPanelOpen(true);
    setListOpenCount((count) => count + 1);
  };

  // Stable identity so the memoised tree doesn't re-render when the page does
  const openDetails = useCallback((id: number) => {
    setShowMember(id);
    setPanelView('details');
    setPanelOpen(true);
  }, []);

  // Box positions refer to the tree as it was when picked; drop the highlight if the
  // tree data is replaced (version refresh or family switch)
  useEffect(() => {
    setFocus(null);
  }, [data]);

  // Stop highlighting about 10s after a pick (the CSS pulse runs 7 times, ~9.8s).
  // A new pick restarts this timer, so a re-pick gets its full 10s.
  useEffect(() => {
    if (!focus) return;
    const timer = setTimeout(() => setFocus(null), 10000);
    return () => clearTimeout(timer);
  }, [focus]);

  // Picking someone from the list: find their box, then let the tree reveal and scroll to it
  const handleMemberPicked = (name: string, id: number) => {
    const node = findTreeNode(data, id);
    if (!node) {
      // The list only offers verified members, so a miss means they aren't linked into the
      // tree (no parent/partner connection to the main line) or the chart hasn't been rebuilt
      toast?.show(`${name} isn't in the family tree yet. They may not be linked to the family, or the chart needs updating.`, 'error', 8000);
      return;
    }
    // A new object (and nonce) per pick, so picking the same person scrolls and pulses again
    setFocus({ ...node, nonce: Date.now() });
    setPanelOpen(false);
  };

  // const exportTree = async (format: 'png' | 'pdf') => {
  //   if (!treeRef.current) return;
  //   setExporting(true);
  //   setShowExportMenu(false);
  //   try {
  //     const html2canvas = (await import('html2canvas')).default;
  //     const canvas = await html2canvas(treeRef.current, { scale: 2, useCORS: true, logging: false });
  //     if (format === 'png') {
  //       const link = document.createElement('a');
  //       link.download = 'family-tree.png';
  //       link.href = canvas.toDataURL('image/png');
  //       link.click();
  //     } else {
  //       const { jsPDF } = await import('jspdf');
  //       const imgData = canvas.toDataURL('image/png');
  //       const w = canvas.width / 2;
  //       const h = canvas.height / 2;
  //       const pdf = new jsPDF({ orientation: w > h ? 'landscape' : 'portrait', unit: 'px', format: [w, h] });
  //       pdf.addImage(imgData, 'PNG', 0, 0, w, h);
  //       pdf.save('family-tree.pdf');
  //     }
  //   } catch (err) {
  //     console.error('Export failed:', err);
  //   } finally {
  //     setExporting(false);
  //   }
  // };

  if (!token) {
    return (
      <div className="w-full">
        <Topnav />
        <div className="text-center text-text_color m-6">Unauthorized. Please login.</div>
      </div>);
  }

  return (
    <div className="w-full">
      <Topnav>
        <div className="ml-auto flex items-center gap-2">
          {data && (
            <button
              type="button"
              onClick={openMemberList}
              aria-label="Find a member in the tree"
              title="Find a member"
              className="border border-border_color flex items-center justify-between rounded-md px-1 py-1 cursor-pointer bg-main_background text-inherit focus:outline-none md:hover:bg-field_color"
            >
              <SearchIcon />
            </button>
          )}
          {/* {data && (
            <div className="relative">
              <button
                type="button"
                disabled={exporting}
                onClick={() => setShowExportMenu(v => !v)}
                className="border border-border_color flex items-center gap-1 rounded-md px-2 py-1 text-xs cursor-pointer bg-transparent text-text_color hover:bg-field_color disabled:opacity-50"
              >
                {exporting ? 'Exporting…' : 'Export'}
              </button>
              {showExportMenu && (
                <>
                  <div className="fixed inset-0 z-[10]" onClick={() => setShowExportMenu(false)} />
                  <div className="absolute right-0 top-full mt-1 z-[20] bg-field_color border border-border_color rounded-md shadow-md overflow-hidden text-sm">
                    <button onClick={() => exportTree('png')} className="block w-full text-left px-4 py-2 hover:bg-accent_color_hover/75 hover:text-accent_contrast text-text_color whitespace-nowrap">Download PNG</button>
                    <button onClick={() => exportTree('pdf')} className="block w-full text-left px-4 py-2 hover:bg-accent_color_hover/75 hover:text-accent_contrast text-text_color whitespace-nowrap">Download PDF</button>
                  </div>
                </>
              )}
            </div>
          )} */}
          {chooseAccountPopup.length > 1 && <button
            type="button"
            onClick={() => setShowChoosePopup(true)}
            aria-label={switchingAccount ? "Switching account" : "Switch family account"}
            className="border border-border_color bg-main_background flex items-center justify-between rounded-md px-1 py-1 cursor-pointer text-inherit focus:outline-none"
          >
            {switchingAccount ? <Spinner className="w-6 h-6" /> : <SwitchMainAccount />}
          </button>}
        </div>
      </Topnav>

      {isLoading ? (
        <div className="text-center text-text_color p-10 loading-text">Loading family tree...</div>
      ) : error ? (
        <div className="text-center text-text_color p-10">{error.message || "An error occurred"}</div>
      ) : (
        <div className="w-full md:flex">
          <DragScroll>
            {/* <div ref={treeRef}> */}
            <FetchFamilyTree
              data={data}
              focus={focus}
              onMemberClick={openDetails}
            />
            {/* </div> */}
          </DragScroll>

          {/* Side panel: member details, or the list to find a member in the tree */}
          <SlidePanel setShowDetails={setPanelOpen} showDetails={panelOpen} >
            <Details showDetails={panelView === 'details'} showMember={showMember} openDetails={setPanelOpen} />
            {/* Mounted on first use (no member-list request on page load), then kept mounted
                (just hidden) so its search and scroll survive opening details */}
            {listOpenCount > 0 && <div className={panelView === 'list' ? '' : 'hidden'}>
              <MemberList
                key={currentAuthId}
                forType="selectMember"
                gender={null}
                excludeId={null}
                getSelectedValues={{}}
                setSelectedValue={handleMemberPicked}
                openList={setPanelOpen}
                multiselect={false}
                descendant={null}
                focusSearchKey={listOpenCount}
                verifiedOnly
              />
            </div>}
          </SlidePanel>
        </div>
      )}
      {showChoosePopup && (
        <ChoosePopup
          setShowPopup={setShowChoosePopup}
          onSwitchSuccess={() => { setPanelOpen(false); setFocus(null); mutate() }} // Refresh tree data on account switch
        />
      )}
    </div>
  );
}
