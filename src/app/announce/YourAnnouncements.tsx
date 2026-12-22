'use client'

import { useCallback, useEffect, useState } from 'react';
import AnnouncementCard from '@/components/AnnouncementCard';
import AnnouncementForm, { AnnouncementFormState, announcementToForm } from '@/components/AnnouncementForm';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { appFetch } from '@/utils/appFetch';
import { useRefreshModeratorStats } from '@/utils/useRefreshModeratorStats';
import { Announcement, keepMyAnnouncementKeys, readMyAnnouncementKeys } from '@/utils/announcementUtils';

const btn = 'px-4 py-1.5 rounded-md text-sm font-medium border border-border_color bg-main_background disabled:opacity-60 disabled:cursor-not-allowed';

/**
 * Announcements posted from this device (it holds their edit keys). While one
 * is waiting for a moderator it can be edited or deleted; once accepted it is
 * locked. `refreshKey` changes after a new post.
 */
export default function YourAnnouncements({ refreshKey, onChanged }: { refreshKey: number; onChanged: () => void }) {
  const toast = useToast();
  const { logout } = useAuth();
  const refreshStats = useRefreshModeratorStats();
  const [mine, setMine] = useState<Announcement[] | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    const keys = readMyAnnouncementKeys();
    const items = Object.entries(keys).map(([id, key]) => ({ id: Number(id), key }));
    if (!items.length) { setMine([]); return; }
    try {
      const res = await appFetch('/api/announcements/mine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      if (res.status === 401) { logout(); return; }
      if (!res.ok) return;
      const { data } = (await res.json()) as { data: Announcement[] };
      setMine(data);
      // Ended, rejected or removed ones no longer come back: forget their keys.
      keepMyAnnouncementKeys(data.map(a => a.id));
    } catch {
      // Offline: keep showing what we had.
    }
  }, [logout]);

  useEffect(() => { load(); }, [load, refreshKey]);

  const save = async (a: Announcement, form: AnnouncementFormState) => {
    const editKey = readMyAnnouncementKeys()[String(a.id)];
    try {
      const res = await appFetch(`/api/announcements/${a.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, editKey }),
      });
      if (res.status === 401) { logout(); return; }
      const result = await res.json();
      if (!res.ok) {
        toast?.show(result.error || 'Failed to save announcement', 'error', 5000);
        await onSaveError(res.status);
        return result.fields;
      }
      toast?.show(result.message, 'success', 5000);
      setEditingId(null);
      await load();
      onChanged();
      refreshStats();
    } catch (err: any) {
      toast?.show(err.message || 'Failed to save announcement', 'error', 5000);
    }
  };

  const remove = async (a: Announcement) => {
    if (deletingId !== null || !window.confirm(`Delete "${a.title}"? This can't be undone.`)) return;
    setDeletingId(a.id);
    try {
      const res = await appFetch(`/api/announcements/${a.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ editKey: readMyAnnouncementKeys()[String(a.id)] }),
      });
      if (res.status === 401) { logout(); return; }
      const result = await res.json();
      toast?.show(result.message || result.error || 'Failed to delete announcement', res.ok ? 'success' : 'error', 5000);
      await load();
      if (res.ok) refreshStats();
    } catch (err: any) {
      toast?.show(err.message || 'Failed to delete announcement', 'error', 5000);
    } finally {
      setDeletingId(null);
    }
  };

  // A failed save may mean a moderator acted meanwhile: reload to show the new state.
  const onSaveError = async (status: number) => {
    if (status === 404 || status === 409) { setEditingId(null); await load(); }
  };

  if (!mine?.length) return null;

  return (
    <section aria-labelledby="your-announcements" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="your-announcements" className="text-xl font-semibold">Your announcements</h2>
        <p className="text-sm opacity-60">Posted from this device. You can edit or delete one until a moderator accepts it.</p>
      </div>
      <ul className="flex flex-col gap-4">
        {mine.map(a => (
          <li key={a.id} className="p-4 border border-border_color rounded-lg bg-field_color flex flex-col gap-4">
            {editingId === a.id ? (
              <AnnouncementForm
                initial={announcementToForm(a)}
                onSubmit={form => save(a, form)}
                onCancel={() => setEditingId(null)}
                submitLabel="Save changes"
                loadingText="Saving..."
              />
            ) : (
              <>
                <span className={`w-fit px-2 py-0.5 text-xs rounded-full font-medium ${a.status === 'approved' ? 'bg-accent_color text-accent_contrast' : 'border border-border_color'}`}>
                  {a.status === 'approved' ? 'Showing' : 'Waiting for review'}
                </span>
                <AnnouncementCard announcement={a} showPostedAt />
                {a.status === 'pending' ? (
                  <div className="flex justify-end gap-2 border-t border-border_color pt-3">
                    <button type="button" className={btn} disabled={editingId !== null || deletingId !== null} onClick={() => remove(a)}>
                      {deletingId === a.id ? 'Deleting…' : 'Delete'}
                    </button>
                    <button type="button" className={btn} disabled={editingId !== null || deletingId !== null} onClick={() => setEditingId(a.id)}>
                      Edit
                    </button>
                  </div>
                ) : (
                  <p className="text-xs opacity-60 border-t border-border_color pt-3">Accepted by a moderator, contact moderator for further changes.</p>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
