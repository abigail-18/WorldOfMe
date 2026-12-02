import React, { useEffect, useState } from 'react';
import { Award, Calendar, LayoutGrid, Pencil, Plus, Trash2 } from 'lucide-react';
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
import type { AchievementItem } from '../types.ts';

const ACHIEVEMENT_CATS = ['Academic', 'Personal', 'Professional', 'Spiritual'];

export function AchievementsPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [items, setItems] = useState<AchievementItem[]>([]);
  const [catFilter, setCatFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'cards' | 'timeline'>('cards');
  const [modal, setModal] = useState<{ open: boolean; item?: AchievementItem }>({ open: false });
  const [confirmDelete, setConfirmDelete] = useState<AchievementItem | null>(null);

  const load = async () => {
    try {
      setItems(await apiRequest<AchievementItem[]>('/api/achievements'));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load achievements.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/achievements/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      onToast('Achievement deleted.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const filtered = catFilter === 'All' ? items : items.filter((a) => a.category === catFilter);

  return (
    <div>
      <SectionHeader
        kicker="Moments of Pride"
        title="My Achievements"
        subtitle="Certificates, milestones, and quiet victories earned through patience and hard work."
        action={
          <button type="button" onClick={() => setModal({ open: true })} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            <span>Add Achievement</span>
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...ACHIEVEMENT_CATS].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                catFilter === cat ? 'bg-blush text-espresso' : 'text-cocoa hover:bg-linen'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 bg-linen border border-sand rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              viewMode === 'cards' ? 'bg-white text-espresso shadow-sm' : 'text-cocoa'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Cards</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              viewMode === 'timeline' ? 'bg-white text-espresso shadow-sm' : 'text-cocoa'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Timeline</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No achievements recorded here yet"
          description="Celebrate your hard work—add awards, certificates, or personal breakthroughs."
          actionLabel="Add Achievement"
          onAction={() => setModal({ open: true })}
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((a) => (
            <div key={a.id} className="bg-ivory border border-sand rounded-2xl overflow-hidden flex flex-col justify-between">
              {a.certificate_url && (
                <div className="aspect-[4/3] w-full overflow-hidden bg-linen">
                  <ImageWithFallback src={a.certificate_url} alt={a.title} />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-rose-deep tabular-nums">
                      {a.category} {a.achievement_date && `· ${a.achievement_date}`}
                    </p>
                    <Award className="w-4 h-4 text-rose shrink-0" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-espresso mt-1">
                    {a.title}
                  </h3>
                  {a.description && (
                    <p className="text-sm text-cocoa mt-2.5 leading-relaxed">{a.description}</p>
                  )}
                </div>
                <div className="flex items-center justify-end gap-1 mt-4 pt-3 border-t border-sand/60">
                  <button
                    type="button"
                    onClick={() => setModal({ open: true, item: a })}
                    className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                    aria-label={`Edit ${a.title}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(a)}
                    className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                    aria-label={`Delete ${a.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-sand">
          {filtered.map((a) => (
            <div key={a.id} className="relative bg-ivory border border-sand rounded-2xl p-5 flex flex-col sm:flex-row gap-5 items-start">
              <span
                aria-hidden="true"
                className="w-3 h-3 rounded-full bg-rose border-2 border-ivory absolute -left-[22px] top-6"
              />
              {a.certificate_url && (
                <div className="w-full sm:w-44 aspect-[4/3] rounded-xl overflow-hidden bg-linen shrink-0">
                  <ImageWithFallback src={a.certificate_url} alt={a.title} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-rose-deep tabular-nums">
                      {a.achievement_date || 'Undated'} · {a.category}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-espresso mt-0.5">
                      {a.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, item: a })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                      aria-label={`Edit ${a.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(a)}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label={`Delete ${a.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {a.description && (
                  <p className="text-sm text-cocoa mt-2.5 leading-relaxed">{a.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <AchievementModal
        open={modal.open}
        initial={modal.item}
        onClose={() => setModal({ open: false })}
        onSaved={() => {
          setModal({ open: false });
          void load();
          onToast('Achievement saved ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete achievement?"
        message={`Remove "${confirmDelete?.title}" from your achievements archive?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function AchievementModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: AchievementItem;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(ACHIEVEMENT_CATS[0]);
  const [achievementDate, setAchievementDate] = useState('');
  const [description, setDescription] = useState('');
  const [certificateUrl, setCertificateUrl] = useState('');

  useEffect(() => {
    setTitle(initial?.title || '');
    setCategory(initial?.category || ACHIEVEMENT_CATS[0]);
    setAchievementDate(initial?.achievement_date || new Date().toISOString().slice(0, 10));
    setDescription(initial?.description || '');
    setCertificateUrl(initial?.certificate_url || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/achievements/${initial.id}` : '/api/achievements';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          title,
          category,
          achievement_date: achievementDate,
          description,
          certificate_url: certificateUrl,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Achievement' : 'Add Achievement'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Achievement Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {ACHIEVEMENT_CATS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Date</label>
            <input type="date" value={achievementDate} onChange={(e) => setAchievementDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </div>
        <ImageUploader label="Certificate or Photo (optional)" value={certificateUrl} onChange={setCertificateUrl} onError={onError} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Achievement</button>
        </div>
      </form>
    </Modal>
  );
}
