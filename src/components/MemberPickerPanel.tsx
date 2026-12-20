'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import SlidePanel from '@/components/SlidePanel';
import MemberList from '@/components/MemberList';

export interface PickedMember {
  id: number;
  name: string;
}

type OnPick = (member: PickedMember) => void;

const MemberPickerContext = createContext<{
  open: (onPick: OnPick) => void;
  isOpen: boolean;
} | null>(null);

/**
 * The page row that holds the page's Container and, beside it, the member
 * list in a SlidePanel: the same layout as the relatives and relationship
 * pages (a side column on wider screens, a bottom sheet on phones). Any
 * MemberPickerField inside opens it.
 *
 *   <Topnav />
 *   <MemberPickerPanel>
 *     <Container>…</Container>
 *   </MemberPickerPanel>
 */
export default function MemberPickerPanel({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  // The list mounts on first open (so the page doesn't fetch it unasked) and
  // then stays mounted, keeping its scroll and search like other pages.
  const [mounted, setMounted] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const onPickRef = useRef<OnPick | null>(null);

  const open = useCallback((onPick: OnPick) => {
    onPickRef.current = onPick;
    setMounted(true);
    setIsOpen(true);
    setFocusKey(k => k + 1); // puts the cursor in the list's search box
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  return (
    <MemberPickerContext.Provider value={{ open, isOpen }}>
      <div className="w-full md:flex">
        {children}
        <SlidePanel showDetails={isOpen} setShowDetails={setIsOpen}>
          {mounted && (
            <MemberList
              forType="selectMember"
              setSelectedValue={(name, id) => {
                onPickRef.current?.({ id, name });
                setIsOpen(false);
              }}
              openList={setIsOpen}
              getSelectedValues={{}}
              multiselect={false}
              descendant={null}
              focusSearchKey={focusKey}
            />
          )}
        </SlidePanel>
      </div>
    </MemberPickerContext.Provider>
  );
}

export function useMemberPicker() {
  const ctx = useContext(MemberPickerContext);
  if (!ctx) throw new Error('MemberPickerField must be inside a MemberPickerPanel');
  return ctx;
}
