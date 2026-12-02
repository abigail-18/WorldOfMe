import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client.ts';
import {
  ConfirmDialog,
  EmptyState,
  ImageUploader,
  ImageWithFallback,
  Modal,
  SectionHeader,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ScrapbookUI.tsx';
import type { BucketListItem } from '../types.ts';

const BUCKET_CATEGORIES = [
  'Places I want to visit',
  'Things I want to experience',
  'Skills I want to learn',
  'Foods I want to try',
  'Things I want to buy',
  'Personal challenges',
  'Academic milestones',
  'Career milestones',
  'Random wishes',
];

export function BucketListPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [items, setItems] = useState<BucketListItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modal, setModal] = useState<{ open: boolean; item?: BucketListItem }>({ open: false });
  const [confirmDelete, setConfirmDelete] = useState<BucketListItem | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<BucketListItem[]>('/api/bucket-list');
      setItems(res);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load bucket list.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleComplete = async (item: BucketListItem) => {
    const nextDone = !item.completed;
    try {
      await apiRequest(`/api/bucket-list/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...item,
          completed: nextDone,
          completed_date: nextDone ? new Date().toISOString().slice(0, 10) : '',
        }),
      });
      onToast(nextDone ? 'Bucket list dream checked off! ♡' : 'Moved back to pending list.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/bucket-list/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      onToast('Bucket list item deleted.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const totalCount = items.length;
  const completedCount = items.filter((i) => Boolean(i.completed)).length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filtered =
    categoryFilter === 'All' ? items : items.filter((i) => i.category === categoryFilter);
  const pending = filtered.filter((i) => !i.completed);
  const completed = filtered.filter((i) => Boolean(i.completed));

  return (
    <div className="space-y-10">
      <SectionHeader
        kicker="Someday & Soon"
        title="My Bucket List"
        subtitle="Places my feet haven’t walked yet, skills to master, and moments waiting to become memories."
        action={
          <button type="button" onClick={() => setModal({ open: true })} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            <span>Add Bucket List Item</span>
          </button>
        }
      />

      {/* Overall Completion Progress */}
      <div className="bg-ivory border border-sand rounded-2xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <p className="text-xs font-medium text-rose-deep">Overall Progress</p>
            <h2 className="font-display text-2xl font-semibold text-espresso">
              <span className="tabular-nums">{completedCount}</span> of{' '}
              <span className="tabular-nums">{totalCount}</span> dreams lived
            </h2>
          </div>
          <span className="font-display text-3xl font-semibold text-rose-deep tabular-nums">
            {completionPct}%
          </span>
        </div>
        <div className="h-3 w-full bg-linen rounded-full overflow-hidden">
          <div
            className="h-full bg-rose rounded-full transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {['All', ...BUCKET_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              categoryFilter === cat ? 'bg-blush text-espresso' : 'text-cocoa hover:bg-linen'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Pending Items */}
      <section>
        <h2 className="font-display text-2xl font-semibold text-espresso mb-4">
          Still Waiting ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <EmptyState
            title="No pending wishes here"
            description="Add a place you want to visit, food to try, or milestone to chase."
            actionLabel="Add Bucket List Item"
            onAction={() => setModal({ open: true })}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pending.map((item) => (
              <div key={item.id} className="bg-ivory border border-sand rounded-2xl overflow-hidden flex flex-col justify-between">
                {item.photo_url && (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-linen">
                    <ImageWithFallback src={item.photo_url} alt={item.title} />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleComplete(item)}
                        className="flex items-start gap-2.5 text-left cursor-pointer group"
                      >
                        <Circle className="w-5 h-5 text-rose mt-0.5 shrink-0 group-hover:text-rose-deep" />
                        <div>
                          <p className="text-xs text-cocoa">
                            {item.category}
                            {item.target_date && (
                              <>
                                {' '}
                                <span aria-hidden="true">·</span>{' '}
                                <span className="tabular-nums">{item.target_date}</span>
                              </>
                            )}
                          </p>
                          <h3 className="font-display text-2xl font-semibold text-espresso mt-0.5 leading-snug">
                            {item.title}
                          </h3>
                        </div>
                      </button>
                    </div>
                    {item.description && (
                      <p className="text-sm text-cocoa mt-3 leading-relaxed">{item.description}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-sand/70">
                    <button
                      type="button"
                      onClick={() => toggleComplete(item)}
                      className="text-xs font-medium text-rose-deep hover:underline cursor-pointer"
                    >
                      Mark as done
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setModal({ open: true, item })}
                        className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                        aria-label={`Edit ${item.title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(item)}
                        className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                        aria-label={`Delete ${item.title}`}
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

      {/* Completed Items — Special Keepsake Cards */}
      {completed.length > 0 && (
        <section className="pt-4">
          <div className="flex items-center gap-2 mb-5">
            <Sparkles className="w-5 h-5 text-sage" />
            <h2 className="font-display text-3xl font-semibold text-espresso">
              Moments Lived &amp; Checked Off ({completed.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {completed.map((item, idx) => (
              <div
                key={item.id}
                className={`relative bg-white p-3.5 pb-5 border border-sage/40 polaroid-shadow transition-transform duration-200 ${
                  idx % 2 === 0 ? 'sm:-rotate-1 hover:rotate-0' : 'sm:rotate-1 hover:rotate-0'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="washi-tape w-20 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-[2px] z-10"
                />
                {item.photo_url && (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-linen mb-3">
                    <ImageWithFallback src={item.photo_url} alt={item.title} />
                  </div>
                )}
                <div className="flex items-start justify-between gap-2 px-1">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-sage mt-1 shrink-0" />
                    <div>
                      <p className="text-xs text-sage font-medium tabular-nums">
                        Completed {item.completed_date || 'with joy'} · {item.category}
                      </p>
                      <h3 className="font-display italic text-2xl text-espresso mt-0.5 leading-snug">
                        {item.title}
                      </h3>
                    </div>
                  </div>
                </div>
                {item.description && (
                  <p className="text-xs text-cocoa mt-2 px-1 leading-relaxed">{item.description}</p>
                )}
                <div className="flex items-center justify-between mt-4 pt-2 border-t border-sand/60 px-1">
                  <button
                    type="button"
                    onClick={() => toggleComplete(item)}
                    className="text-xs text-cocoa hover:text-espresso cursor-pointer"
                  >
                    Reopen
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, item })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item)}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <BucketModal
        open={modal.open}
        initial={modal.item}
        onClose={() => setModal({ open: false })}
        onSaved={() => {
          setModal({ open: false });
          void load();
          onToast('Bucket list saved ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete bucket list item?"
        message={`Are you sure you want to remove "${confirmDelete?.title}"?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function BucketModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: BucketListItem;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(BUCKET_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [completed, setCompleted] = useState(false);
  const [completedDate, setCompletedDate] = useState('');

  useEffect(() => {
    setTitle(initial?.title || '');
    setCategory(initial?.category || BUCKET_CATEGORIES[0]);
    setDescription(initial?.description || '');
    setTargetDate(initial?.target_date || '');
    setPhotoUrl(initial?.photo_url || '');
    setCompleted(Boolean(initial?.completed));
    setCompletedDate(initial?.completed_date || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/bucket-list/${initial.id}` : '/api/bucket-list';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          title,
          category,
          description,
          target_date: targetDate,
          photo_url: photoUrl,
          completed,
          completed_date: completed ? completedDate || new Date().toISOString().slice(0, 10) : '',
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Bucket List Item' : 'Add to Bucket List'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Dream / Item Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {BUCKET_CATEGORIES.map((c) => (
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
        <ImageUploader label="Reference Photo (optional)" value={photoUrl} onChange={setPhotoUrl} onError={onError} />
        <label className="flex items-center gap-2 text-sm text-espresso cursor-pointer">
          <input
            type="checkbox"
            checked={completed}
            onChange={(e) => setCompleted(e.target.checked)}
            className="accent-rose w-4 h-4"
          />
          <span>I have completed this!</span>
        </label>
        {completed && (
          <div>
            <label className={labelClass}>Completion Date</label>
            <input type="date" value={completedDate} onChange={(e) => setCompletedDate(e.target.value)} className={inputClass} />
          </div>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Item</button>
        </div>
      </form>
    </Modal>
  );
}
