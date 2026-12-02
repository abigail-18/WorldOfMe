import React, { useEffect, useState } from 'react';
import { FolderPlus, Heart, Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client.ts';
import {
  ConfirmDialog,
  EmptyState,
  ImageUploader,
  Modal,
  PolaroidFrame,
  SectionHeader,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ScrapbookUI.tsx';
import type { FavouriteCategory, FavouriteItem } from '../types.ts';

export function FavouritesPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [categories, setCategories] = useState<FavouriteCategory[]>([]);
  const [items, setItems] = useState<FavouriteItem[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | 'all'>('all');
  const [loading, setLoading] = useState(true);

  const [itemModal, setItemModal] = useState<{ open: boolean; item?: FavouriteItem }>({ open: false });
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<FavouriteItem | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<{ categories: FavouriteCategory[]; items: FavouriteItem[] }>('/api/favourites');
      setCategories(res.categories);
      setItems(res.items);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not load favourites.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = selectedCat === 'all' ? items : items.filter((i) => i.category_id === selectedCat);

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await apiRequest('/api/favourites/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      setNewCatName('');
      setCatModalOpen(false);
      onToast('Custom category added.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not add category.', 'error');
    }
  };

  const deleteItem = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/favourites/items/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      onToast('Favourite removed.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not delete item.', 'error');
    }
  };

  if (loading) return <div className="h-72 bg-linen rounded-2xl animate-pulse" />;

  return (
    <div>
      <SectionHeader
        kicker="Scrapbook of Joy"
        title="Things I Love"
        subtitle="Comfort foods, songs on repeat, quiet places, and all the tiny things that make life sweet."
        action={
          <>
            <button type="button" onClick={() => setCatModalOpen(true)} className={secondaryBtnClass}>
              <FolderPlus className="w-4 h-4" />
              <span>New Category</span>
            </button>
            <button
              type="button"
              onClick={() => setItemModal({ open: true })}
              className={primaryBtnClass}
            >
              <Plus className="w-4 h-4" />
              <span>Add Favourite</span>
            </button>
          </>
        }
      />

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 mb-8 p-1.5 bg-linen/70 border border-sand rounded-xl">
        <button
          type="button"
          onClick={() => setSelectedCat('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            selectedCat === 'all' ? 'bg-white text-espresso shadow-sm' : 'text-cocoa hover:text-espresso'
          }`}
        >
          All ({items.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCat(cat.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selectedCat === cat.id ? 'bg-white text-espresso shadow-sm' : 'text-cocoa hover:text-espresso'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Nothing pinned here yet"
          description="Add a favourite song, snack, book, or little joy to fill this scrapbook page."
          actionLabel="Add Favourite"
          onAction={() => setItemModal({ open: true })}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((item, idx) => (
            <div key={item.id} className="flex flex-col">
              {item.photo_url ? (
                <PolaroidFrame
                  src={item.photo_url}
                  alt={item.title}
                  caption={item.title}
                  meta={item.category_name}
                  tilt={idx % 2 === 0 ? 'left' : 'right'}
                >
                  {item.description && (
                    <p className="text-xs text-cocoa mt-2 leading-relaxed">{item.description}</p>
                  )}
                  <div className="flex items-center justify-end gap-1 mt-3 pt-2 border-t border-sand/60">
                    <button
                      type="button"
                      onClick={() => setItemModal({ open: true, item })}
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
                </PolaroidFrame>
              ) : (
                <div className="relative bg-ivory border border-sand rounded-xl p-6 polaroid-shadow flex-1 flex flex-col justify-between">
                  <div
                    aria-hidden="true"
                    className="washi-tape w-16 h-4 absolute -top-2 left-6 -rotate-2 rounded-[2px]"
                  />
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-rose-deep">{item.category_name}</p>
                      <Heart className="w-3.5 h-3.5 text-rose" />
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-espresso mt-1.5">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-sm text-cocoa mt-2 leading-relaxed">{item.description}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-end gap-1 mt-4 pt-3 border-t border-sand/60">
                    <button
                      type="button"
                      onClick={() => setItemModal({ open: true, item })}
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
              )}
            </div>
          ))}
        </div>
      )}

      {/* Custom Category Modal */}
      <Modal open={catModalOpen} title="Add Custom Category" onClose={() => setCatModalOpen(false)} maxWidth="max-w-md">
        <form onSubmit={addCategory} className="space-y-4">
          <div>
            <label className={labelClass}>Category Name *</label>
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className={inputClass}
              placeholder="e.g. Comfort movies, Rainy day scents..."
              required
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setCatModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>Create Category</button>
          </div>
        </form>
      </Modal>

      <FavouriteItemModal
        open={itemModal.open}
        categories={categories}
        initial={itemModal.item}
        defaultCategoryId={selectedCat === 'all' ? categories[0]?.id : selectedCat}
        onClose={() => setItemModal({ open: false })}
        onSaved={() => {
          setItemModal({ open: false });
          void load();
          onToast('Saved to Things I Love ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Remove favourite?"
        message={`Remove "${confirmDelete?.title}" from Things I Love?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={deleteItem}
      />
    </div>
  );
}

function FavouriteItemModal({
  open,
  categories,
  initial,
  defaultCategoryId,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  categories: FavouriteCategory[];
  initial?: FavouriteItem;
  defaultCategoryId?: number;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [categoryId, setCategoryId] = useState<number>(defaultCategoryId || 1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  useEffect(() => {
    setCategoryId(initial?.category_id || defaultCategoryId || categories[0]?.id || 1);
    setTitle(initial?.title || '');
    setDescription(initial?.description || '');
    setPhotoUrl(initial?.photo_url || '');
  }, [initial, defaultCategoryId, categories, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/favourites/items/${initial.id}` : '/api/favourites/items';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          category_id: categoryId,
          title,
          description,
          photo_url: photoUrl,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Favourite' : 'Add Something I Love'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Category *</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(Number(e.target.value))}
            className={inputClass}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div>
          <label className={labelClass}>Why I Love It</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </div>
        <ImageUploader value={photoUrl} onChange={setPhotoUrl} onError={onError} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Favourite</button>
        </div>
      </form>
    </Modal>
  );
}
