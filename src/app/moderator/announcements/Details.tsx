'use client'

import Container from '@/components/Container';
import AnnouncementCard from '@/components/AnnouncementCard';
import AnnouncementForm, { AnnouncementFormState, announcementToForm } from '@/components/AnnouncementForm';
import { Announcement } from '@/utils/announcementUtils';
import { CloseIcon, Edit } from '@/utils/Icons';
import { HoldButton } from '@/components/HoldButton';

export type AnnouncementAction = 'accept' | 'reject' | 'remove' | 'delete';

/**
 * One announcement in the slide panel: its full details and the moderator's
 * actions for its list (accept/reject while waiting, take down while
 * current, delete once ended), or the edit form.
 */
export default function AnnouncementDetails({
  announcement: a,
  isEnded,
  editing,
  setEditing,
  disabled,
  onAction,
  onSave,
  onClose,
}: {
  announcement: Announcement | null;
  isEnded: boolean;
  editing: boolean;
  setEditing: (editing: boolean) => void;
  disabled: boolean;
  onAction: (a: Announcement, action: AnnouncementAction) => void;
  onSave: (a: Announcement, form: AnnouncementFormState) => Promise<Record<string, string> | void>;
  onClose: () => void;
}) {
  return (
    <Container className="text-text_color relative bg-field_color">
      {/* Sticky close button, as on the Verify Members panel */}
      <div className="sticky top-0 z-30 h-0 w-full pointer-events-none">
        <div className="relative w-full h-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="absolute top-4 right-4 border border-border_color rounded-md cursor-pointer z-20 pointer-events-auto bg-field_color"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      {a && (
        <div className={`p-4 ${editing ? 'pt-16' : ''} flex flex-col gap-4`}>
          {/* The form starts below the close button (pt-16); the card instead
              puts its family / published line beside it. */}
          {editing ? (
            <AnnouncementForm
              key={a.id}
              initial={announcementToForm(a)}
              onSubmit={form => onSave(a, form)}
              onCancel={() => setEditing(false)}
              submitLabel="Save changes"
              loadingText="Saving..."
              nameLabel="Posted by"
            />
          ) : (
            <>
              {/* Title, then description, then When / Venue / Contact / Posted by */}
              <AnnouncementCard
                announcement={a}
                headingLevel={2}
                meta="beside-close"
                showPostedAt={!isEnded && a.status !== 'approved'}
                headingAction={!isEnded && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    disabled={disabled}
                    aria-label={`Edit "${a.title}"`}
                    title="Edit"
                    className="shrink-0 border border-border_color rounded-md md:hover:bg-field_hover disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Edit />
                  </button>
                )}
              />

              {/* Hold to confirm, as on Verify Members: the main action is solid
                  (3s), removing is outline (5s). Edit is the pencil by the title. */}
              <div className="flex flex-col mt-8 gap-2">
                {isEnded ? (
                  <HoldButton type="outline" disabled={disabled} buttonText="Delete Record" onClick={() => onAction(a, 'delete')} />
                ) : a.status === 'approved' ? (
                  <HoldButton type="outline" disabled={disabled} buttonText="Take Down" onClick={() => onAction(a, 'remove')} />
                ) : (
                  <>
                    <HoldButton holdDuration={3000} disabled={disabled} buttonText="Accept" onClick={() => onAction(a, 'accept')} />
                    <HoldButton type="outline" disabled={disabled} buttonText="Reject" onClick={() => onAction(a, 'reject')} />
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </Container>
  );
}
