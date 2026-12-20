import { useEffect, useId, useState } from 'react';
import ReactDom from 'react-dom';
import { CloseIcon } from '@/utils/Icons';

interface PopupModalProps {
  title: string;
  /** Shown in the header in place of the title text; `title` then names the dialog for screen readers. */
  headerContent?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}

export default function PopupModal({ title, headerContent, onClose, children }: PopupModalProps) {
  const [portalNode, setPortalNode] = useState<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    setPortalNode(document.getElementById('portal') as HTMLElement);
  }, []);

  if (!portalNode) return null;

  return ReactDom.createPortal(
    <div className='fixed z-[110] inset-0 overflow-hidden' role="dialog" aria-modal="true" {...(headerContent ? { 'aria-label': title } : { 'aria-labelledby': titleId })}>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="xl:pl-40 xl:mt-12 bg-gray-500/60 absolute max-w-[162.5rem] mx-auto inset-0 backdrop-blur-sm"
        aria-hidden="true"
      />
      {/* Centred card */}
      <div className="xl:pl-40 w-full h-full max-w-[162.5rem] px-2 mx-auto relative z-20 pointer-events-none">
        <div className="w-full h-full static flex flex-col justify-center items-center transition-all duration-500 ease-in-out">
          <div className="w-full max-h-[80vh] md:max-h-[70%] text-text_color overflow-hidden cursor-default md:max-w-[28.125rem] mx-auto bg-field_color rounded-lg text-left shadow-xl p-4 md:px-6 md:py-4 pointer-events-auto flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-center mb-4 border-b border-border_color pb-1">
              {headerContent ?? <h2 id={titleId} className="text-xl font-semibold">{title}</h2>}
              <button
                onClick={onClose}
                aria-label="Close dialog"
                className="border border-border_color hover:bg-field_color rounded-md m-2 cursor-pointer"
              >
                <CloseIcon aria-hidden="true" />
              </button>
            </div>
            {/* Content: the one scroll area. -mr-3/pr-3 pushes the scrollbar into the card's side
                padding, so content keeps a gap from it but still lines up with the header. */}
            <div className="min-h-0 flex-1 overflow-y-auto -mr-3 pr-3">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>,
    portalNode
  );
}
