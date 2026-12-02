import React, { useEffect, useState } from 'react';
import { Calendar, LayoutGrid, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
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
import type { MemoryItem } from '../types.ts';

const MEMORY_CATEGORIES = [
  'Childhood',
  'Family',
  'Friends',
  'College',
  'Church',
  'Special occasions',
  'Travel',
  'Everyday moments',
];

export function MemoriesPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [category, setCategory] = useState('All');
  const [viewMode, setViewMode] = useState<'polaroid' | 'timeline'>('polaroid');
  const [modal, setModal] = useState<{ open: boolean; item?: MemoryItem }>({ open: false });
  const [lightbox, setLightbox] = useState<MemoryItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MemoryItem | null>(null);

  const load = async () => {
    try {
      setMemories(await apiRequest<MemoryItem[]>('/api/memories'));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load memories.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/memories/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      if (lightbox?.id === confirmDelete.id) setLightbox(null);
      onToast('Memory removed.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const filtered =
    category === 'All' ? memories : memories.filter((m) => m.category === category);

  return (
    <div>
      <SectionHeader
        kicker="Personal Photo Archive"
        title="My Memories"
        subtitle="Little snapshots of places, people, and ordinary afternoons I never want to forget."
        action={
          <button type="button" onClick={() => setModal({ open: true })} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            <span>Add Memory</span>
          </button>
        }
      />

      {/* Filter & View Mode */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...MEMORY_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                category === cat ? 'bg-blush text-espresso' : 'text-cocoa hover:bg-linen'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 bg-linen border border-sand rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('polaroid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              viewMode === 'polaroid' ? 'bg-white text-espresso shadow-sm' : 'text-cocoa'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Polaroids</span>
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
          title="No memories saved here yet"
          description="Upload a photo and write a few lines about what made the moment special."
          actionLabel="Add First Memory"
          onAction={() => setModal({ open: true })}
        />
      ) : viewMode === 'polaroid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((mem, idx) => (
            <PolaroidFrame
              key={mem.id}
              src={mem.photo_url}
              alt={mem.title}
              caption={mem.title}
              meta={[mem.category, mem.location, mem.memory_date].filter(Boolean).join(' · ')}
              tilt={idx % 2 === 0 ? 'left' : 'right'}
              onClick={() => setLightbox(mem)}
            >
              {mem.description && (
                <p className="text-xs text-cocoa mt-2 line-clamp-2 leading-relaxed">
                  {mem.description}
                </p>
              )}
              <div
                className="flex items-center justify-end gap-1 mt-3 pt-2 border-t border-sand/60"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setModal({ open: true, item: mem })}
                  className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                  aria-label={`Edit ${mem.title}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(mem)}
                  className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                  aria-label={`Delete ${mem.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </PolaroidFrame>
          ))}
        </div>
      ) : (
        <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-sand">
          {filtered.map((mem) => (
            <div
              key={mem.id}
              className="relative bg-ivory border border-sand rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center"
            >
              <span
                aria-hidden="true"
                className="w-3 h-3 rounded-full bg-rose border-2 border-ivory absolute -left-[22px] top-8"
              />
              {mem.photo_url && (
                <button
                  type="button"
                  onClick={() => setLightbox(mem)}
                  className="md:col-span-4 aspect-[4/3] rounded-xl overflow-hidden bg-linen cursor-pointer"
                >
                  <ImageWithFallback src={mem.photo_url} alt={mem.title} />
                </button>
              )}
              <div className={mem.photo_url ? 'md:col-span-8' : 'md:col-span-12'}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-rose-deep font-medium tabular-nums">
                      {mem.memory_date || 'Undated'} · {mem.category}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-espresso mt-0.5">
                      {mem.title}
                    </h3>
                    {mem.location && (
                      <p className="text-xs text-cocoa flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{mem.location}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, item: mem })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                      aria-label={`Edit ${mem.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(mem)}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label={`Delete ${mem.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {mem.description && (
                  <p className="text-sm text-cocoa mt-3 leading-relaxed">{mem.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      <Modal
        open={Boolean(lightbox)}
        title={lightbox?.title || ''}
        onClose={() => setLightbox(null)}
        maxWidth="max-w-2xl"
      >
        {lightbox && (
          <div className="space-y-4">
            {lightbox.photo_url && (
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-linen">
                <ImageWithFallback src={lightbox.photo_url} alt={lightbox.title} />
              </div>
            )}
            <p className="text-xs text-rose-deep font-medium tabular-nums">
              {[lightbox.category, lightbox.location, lightbox.memory_date].filter(Boolean).join(' · ')}
            </p>
            <p className="text-sm text-espresso leading-relaxed whitespace-pre-line">
              {lightbox.description}
            </p>
          </div>
        )}
      </Modal>

      <MemoryModal
        open={modal.open}
        initial={modal.item}
        onClose={() => setModal({ open: false })}
        onSaved={() => {
          setModal({ open: false });
          void load();
          onToast('Memory preserved ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete memory?"
        message={`Remove "${confirmDelete?.title}" from your memory archive?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function MemoryModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: MemoryItem;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(MEMORY_CATEGORIES[7]);
  const [description, setDescription] = useState('');
  const [memoryDate, setMemoryDate] = useState('');
  const [location, setLocation] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  useEffect(() => {
    setTitle(initial?.title || '');
    setCategory(initial?.category || MEMORY_CATEGORIES[7]);
    setDescription(initial?.description || '');
    setMemoryDate(initial?.memory_date || new Date().toISOString().slice(0, 10));
    setLocation(initial?.location || '');
    setPhotoUrl(initial?.photo_url || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/memories/${initial.id}` : '/api/memories';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          title,
          category,
          description,
          memory_date: memoryDate,
          location,
          photo_url: photoUrl,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Memory' : 'Save a Memory'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Memory Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {MEMORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Date</label>
            <input type="date" value={memoryDate} onChange={(e) => setMemoryDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Location</label>
          <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} placeholder="Where did this happen?" />
        </div>
        <div>
          <label className={labelClass}>Story / Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </div>
        <ImageUploader label="Photograph" value={photoUrl} onChange={setPhotoUrl} onError={onError} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Memory</button>
        </div>
      </form>
    </Modal>
  );
}
