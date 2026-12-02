import React, { useEffect, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Sparkles, Star, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client.ts';
import {
  ConfirmDialog,
  EmptyState,
  ImageUploader,
  ImageWithFallback,
  Modal,
  PolaroidFrame,
  SectionHeader,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ScrapbookUI.tsx';
import type { WishItem } from '../types.ts';

const WISH_CATEGORIES = ['Personal', 'Creative', 'Home', 'Travel', 'Studies', 'Love & Family'];

export function WishesPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [wishes, setWishes] = useState<WishItem[]>([]);
  const [modal, setModal] = useState<{ open: boolean; item?: WishItem }>({ open: false });
  const [confirmDelete, setConfirmDelete] = useState<WishItem | null>(null);

  const load = async () => {
    try {
      setWishes(await apiRequest<WishItem[]>('/api/wishes'));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load wishes.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleFulfilled = async (w: WishItem) => {
    const nextFulfilled = !w.fulfilled;
    try {
      await apiRequest(`/api/wishes/${w.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...w,
          fulfilled: nextFulfilled,
          fulfilled_date: nextFulfilled ? new Date().toISOString().slice(0, 10) : '',
        }),
      });
      onToast(nextFulfilled ? 'Wish came true! Moved to your keepsake memories ♡' : 'Moved back to Wishing Well.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/wishes/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      onToast('Wish deleted.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const pending = wishes.filter((w) => !w.fulfilled);
  const fulfilled = wishes.filter((w) => Boolean(w.fulfilled));

  return (
    <div className="space-y-12">
      <SectionHeader
        kicker="Soft Hopes"
        title="My Wishes"
        subtitle="Quiet hopes, sweet little wants, and the joyful archive of wishes that came true."
        action={
          <button type="button" onClick={() => setModal({ open: true })} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            <span>Make a Wish</span>
          </button>
        }
      />

      {/* Wishing Well */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-4 h-4 text-rose-deep" />
          <h2 className="font-display text-2xl font-semibold text-espresso">
            In My Wishing Well ({pending.length})
          </h2>
        </div>

        {pending.length === 0 ? (
          <EmptyState
            title="Your wishing well is open"
            description="Write down a wish—big or tiny—and add a picture to remember what your heart hoped for."
            actionLabel="Make a Wish"
            onAction={() => setModal({ open: true })}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pending.map((w) => (
              <div key={w.id} className="bg-ivory border border-sand rounded-2xl overflow-hidden flex flex-col justify-between">
                {w.photo_url && (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-linen">
                    <ImageWithFallback src={w.photo_url} alt={w.title} />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-cocoa">
                      {w.category}
                      {w.target_date && (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span>{' '}
                          <span className="tabular-nums">{w.target_date}</span>
                        </>
                      )}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-espresso mt-1">
                      {w.title}
                    </h3>
                    {w.description && (
                      <p className="text-sm text-cocoa mt-2 leading-relaxed">{w.description}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-sand/60">
                    <button
                      type="button"
                      onClick={() => toggleFulfilled(w)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-deep hover:underline cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Fulfilled</span>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setModal({ open: true, item: w })}
                        className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                        aria-label={`Edit ${w.title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(w)}
                        className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                        aria-label={`Delete ${w.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Fulfilled Wishes — Memories-style Scrapbook Archive */}
      {fulfilled.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-5">
            <Sparkles className="w-5 h-5 text-sage" />
            <h2 className="font-display text-3xl font-semibold text-espresso">
              Wishes That Came True ({fulfilled.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {fulfilled.map((w, idx) => (
              <PolaroidFrame
                key={w.id}
                src={w.photo_url}
                alt={w.title}
                caption={w.title}
                meta={`Came true ${w.fulfilled_date || 'with love'} · ${w.category}`}
                tilt={idx % 2 === 0 ? 'left' : 'right'}
              >
                {w.description && (
                  <p className="text-xs text-cocoa mt-2 leading-relaxed">{w.description}</p>
                )}
                <div className="flex items-center justify-between mt-3 pt-2 border-t border-sand/60">
                  <button
                    type="button"
                    onClick={() => toggleFulfilled(w)}
                    className="text-xs text-cocoa hover:text-espresso cursor-pointer"
                  >
                    Move back
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, item: w })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                      aria-label={`Edit ${w.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(w)}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label={`Delete ${w.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </PolaroidFrame>
            ))}
          </div>
        </section>
      )}

      <WishModal
        open={modal.open}
        initial={modal.item}
        onClose={() => setModal({ open: false })}
        onSaved={() => {
          setModal({ open: false });
          void load();
          onToast('Wish saved ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete wish?"
        message={`Remove "${confirmDelete?.title}" from your wishes?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function WishModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: WishItem;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(WISH_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [fulfilled, setFulfilled] = useState(false);
  const [fulfilledDate, setFulfilledDate] = useState('');

  useEffect(() => {
    setTitle(initial?.title || '');
    setCategory(initial?.category || WISH_CATEGORIES[0]);
    setDescription(initial?.description || '');
    setTargetDate(initial?.target_date || '');
    setPhotoUrl(initial?.photo_url || '');
    setFulfilled(Boolean(initial?.fulfilled));
    setFulfilledDate(initial?.fulfilled_date || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/wishes/${initial.id}` : '/api/wishes';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          title,
          category,
          description,
          target_date: targetDate,
          photo_url: photoUrl,
          fulfilled,
          fulfilled_date: fulfilled ? fulfilledDate || new Date().toISOString().slice(0, 10) : '',
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Wish' : 'Make a Wish'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Your Wish *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {WISH_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Target Date</label>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </div>
        <ImageUploader value={photoUrl} onChange={setPhotoUrl} onError={onError} />
        <label className="flex items-center gap-2 text-sm text-espresso cursor-pointer">
          <input type="checkbox" checked={fulfilled} onChange={(e) => setFulfilled(e.target.checked)} className="accent-rose w-4 h-4" />
          <span>This wish came true!</span>
        </label>
        {fulfilled && (
          <div>
            <label className={labelClass}>Date It Came True</label>
            <input type="date" value={fulfilledDate} onChange={(e) => setFulfilledDate(e.target.value)} className={inputClass} />
          </div>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Wish</button>
        </div>
      </form>
    </Modal>
  );
}
