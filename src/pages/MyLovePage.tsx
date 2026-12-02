import React, { useEffect, useState } from 'react';
import { Heart, Loader2, Lock, Pencil, Pin, Send, Trash2 } from 'lucide-react';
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
import type { LoveNote } from '../types.ts';

const VIBES = ['Sweet', 'Missing You', 'Grateful', 'Little Promise', 'Late Night', 'Just Because'];

export function MyLovePage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [notes, setNotes] = useState<LoveNote[]>([]);
  const [vibeFilter, setVibeFilter] = useState('All');

  // Inline quick-note composer state
  const [recipient, setRecipient] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [vibe, setVibe] = useState('Sweet');
  const [photoUrl, setPhotoUrl] = useState('');
  const [savingQuick, setSavingQuick] = useState(false);

  const [editModal, setEditModal] = useState<{ open: boolean; item?: LoveNote }>({ open: false });
  const [confirmDelete, setConfirmDelete] = useState<LoveNote | null>(null);

  const load = async () => {
    try {
      setNotes(await apiRequest<LoveNote[]>('/api/love-notes'));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load love notes.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      onToast('Write a little note before pinning it ♡', 'error');
      return;
    }
    setSavingQuick(true);
    try {
      await apiRequest('/api/love-notes', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          recipient: recipient.trim(),
          message: message.trim(),
          vibe,
          note_date: new Date().toISOString().slice(0, 10),
          photo_url: photoUrl,
          is_pinned: false,
        }),
      });
      setTitle('');
      setMessage('');
      setPhotoUrl('');
      onToast('Your love note is pinned ♡');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not save note.', 'error');
    } finally {
      setSavingQuick(false);
    }
  };

  const togglePin = async (note: LoveNote) => {
    try {
      await apiRequest(`/api/love-notes/${note.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...note, is_pinned: !note.is_pinned }),
      });
      onToast(!note.is_pinned ? 'Pinned to the top ♡' : 'Unpinned note.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not update note.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/love-notes/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      onToast('Love note removed.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const filtered = vibeFilter === 'All' ? notes : notes.filter((n) => n.vibe === vibeFilter);

  return (
    <div className="space-y-10">
      <SectionHeader
        kicker="Heart & Keepsakes"
        title="My Love"
        subtitle="A quiet corner for quick notes, little confessions, and sweet thoughts written to the love of my life."
      />

      {/* Quick-Write Scrapbook Composer */}
      <form
        onSubmit={handleQuickSave}
        className="relative bg-ivory border border-sand rounded-2xl p-6 sm:p-8 polaroid-shadow space-y-4"
      >
        <div
          aria-hidden="true"
          className="washi-tape w-24 h-5 absolute -top-2.5 left-8 -rotate-1 rounded-[2px]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-rose-deep">Quick Note</p>
            <h2 className="font-display text-2xl font-semibold text-espresso">
              Write anything on your heart
            </h2>
          </div>
          <span className="text-xs text-cocoa flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-rose-deep" />
            <span>Saved privately</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelClass} htmlFor="love-recipient">
              To (optional)
            </label>
            <input
              id="love-recipient"
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className={inputClass}
              placeholder="My love, Always you..."
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="love-title">
              Note Title (optional)
            </label>
            <input
              id="love-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
              placeholder="Midnight thought, Little reminder..."
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="love-vibe">
              Mood / Vibe
            </label>
            <select
              id="love-vibe"
              value={vibe}
              onChange={(e) => setVibe(e.target.value)}
              className={inputClass}
            >
              {VIBES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="love-message">
            Your Note *
          </label>
          <textarea
            id="love-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={inputClass}
            placeholder="Write a quick note, a memory you replayed today, something you adore about them, or anything at all..."
            required
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
          <div className="flex-1">
            <ImageUploader
              label="Attach a little photo (optional)"
              value={photoUrl}
              onChange={setPhotoUrl}
              onError={(m) => onToast(m, 'error')}
            />
          </div>
          <button type="submit" disabled={savingQuick} className={primaryBtnClass}>
            {savingQuick ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Save Love Note ♡</span>
          </button>
        </div>
      </form>

      {/* Filter Tabs */}
      {notes.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...VIBES].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVibeFilter(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                vibeFilter === v ? 'bg-blush text-espresso' : 'text-cocoa hover:bg-linen'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      )}

      {/* Saved Love Notes Scrapbook Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No notes in this mood yet"
          description="Use the quick note card above to write anything to the love of your life."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((note, idx) => (
            <article
              key={note.id}
              className={`relative bg-white border border-sand rounded-xl p-6 polaroid-shadow flex flex-col justify-between transition-transform duration-200 ${
                idx % 2 === 0 ? 'sm:-rotate-[0.6deg] hover:rotate-0' : 'sm:rotate-[0.6deg] hover:rotate-0'
              }`}
            >
              <div
                aria-hidden="true"
                className="washi-tape w-16 h-4 absolute -top-2 left-1/2 -translate-x-1/2 rounded-[2px]"
              />

              <div>
                {note.photo_url && (
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-linen mb-4">
                    <ImageWithFallback src={note.photo_url} alt={note.title || 'Love note photo'} />
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-rose-deep tabular-nums">
                    {note.vibe}
                    {note.note_date && ` · ${note.note_date}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => togglePin(note)}
                    aria-label={note.is_pinned ? 'Unpin note' : 'Pin note to top'}
                    className={`p-1 rounded-md transition-colors cursor-pointer ${
                      note.is_pinned ? 'text-rose-deep' : 'text-cocoa/60 hover:text-rose-deep'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                </div>

                {note.recipient && (
                  <p className="text-xs text-cocoa mt-1.5">To: {note.recipient}</p>
                )}

                {note.title && (
                  <h3 className="font-display text-2xl font-semibold text-espresso mt-1">
                    {note.title}
                  </h3>
                )}

                <p className="font-display italic text-xl text-espresso mt-3 leading-relaxed whitespace-pre-line">
                  “{note.message}”
                </p>
              </div>

              <div className="flex items-center justify-between mt-5 pt-3 border-t border-sand/60">
                <Heart className="w-3.5 h-3.5 text-rose" />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditModal({ open: true, item: note })}
                    className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                    aria-label="Edit love note"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(note)}
                    className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                    aria-label="Delete love note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <EditLoveNoteModal
        open={editModal.open}
        initial={editModal.item}
        onClose={() => setEditModal({ open: false })}
        onSaved={() => {
          setEditModal({ open: false });
          void load();
          onToast('Love note updated ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete love note?"
        message="Are you sure you want to remove this note from My Love?"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function EditLoveNoteModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: LoveNote;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [recipient, setRecipient] = useState('');
  const [vibe, setVibe] = useState('Sweet');
  const [noteDate, setNoteDate] = useState('');
  const [message, setMessage] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  useEffect(() => {
    setTitle(initial?.title || '');
    setRecipient(initial?.recipient || '');
    setVibe(initial?.vibe || 'Sweet');
    setNoteDate(initial?.note_date || new Date().toISOString().slice(0, 10));
    setMessage(initial?.message || '');
    setPhotoUrl(initial?.photo_url || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initial) return;
    try {
      await apiRequest(`/api/love-notes/${initial.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title,
          recipient,
          vibe,
          note_date: noteDate,
          message,
          photo_url: photoUrl,
          is_pinned: Boolean(initial.is_pinned),
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title="Edit Love Note" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>To (optional)</label>
            <input type="text" value={recipient} onChange={(e) => setRecipient(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Title (optional)</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Mood / Vibe</label>
            <select value={vibe} onChange={(e) => setVibe(e.target.value)} className={inputClass}>
              {VIBES.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Date</label>
            <input type="date" value={noteDate} onChange={(e) => setNoteDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Your Note *</label>
          <textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className={inputClass} required />
        </div>
        <ImageUploader value={photoUrl} onChange={setPhotoUrl} onError={onError} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Changes</button>
        </div>
      </form>
    </Modal>
  );
}
