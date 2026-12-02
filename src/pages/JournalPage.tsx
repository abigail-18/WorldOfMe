import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api/client.ts';
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  SectionHeader,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ScrapbookUI.tsx';
import { MOOD_EMOJIS } from '../components/MoodCalendar.tsx';
import type { JournalEntry } from '../types.ts';

const MOODS = MOOD_EMOJIS.map((m) => `${m.emoji} ${m.label}`);

export function JournalPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const [modal, setModal] = useState<{ open: boolean; item?: JournalEntry; presetDate?: string }>({
    open: false,
  });
  const [confirmDelete, setConfirmDelete] = useState<JournalEntry | null>(null);

  const load = async () => {
    try {
      setEntries(await apiRequest<JournalEntry[]>('/api/journal'));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load journal.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const entryDatesSet = useMemo(() => new Set(entries.map((e) => e.entry_date)), [entries]);

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (selectedDate && entry.entry_date !== selectedDate) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${entry.title} ${entry.content} ${entry.highlights} ${entry.grateful_for} ${entry.mood}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [entries, selectedDate, search]);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/journal/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      onToast('Journal page deleted.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  // Calendar grid computation
  const monthLabel = new Date(calMonth.year, calMonth.month, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const firstWeekday = new Date(calMonth.year, calMonth.month, 1).getDay();
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();

  const shiftMonth = (delta: number) => {
    const d = new Date(calMonth.year, calMonth.month + delta, 1);
    setCalMonth({ year: d.getFullYear(), month: d.getMonth() });
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="Private Pages"
        title="Daily Journal"
        subtitle="Unfiltered thoughts, small highlights, and quiet gratitude kept privately in your personal vault."
        action={
          <button
            type="button"
            onClick={() => setModal({ open: true, presetDate: selectedDate || new Date().toISOString().slice(0, 10) })}
            className={primaryBtnClass}
          >
            <Plus className="w-4 h-4" />
            <span>Write Entry</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Interactive Calendar + Search */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-ivory border border-sand rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-semibold text-espresso">{monthLabel}</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-cocoa mb-2">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <div key={d} className="py-1 font-medium">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const mm = String(calMonth.month + 1).padStart(2, '0');
                const dd = String(day).padStart(2, '0');
                const iso = `${calMonth.year}-${mm}-${dd}`;
                const hasEntry = entryDatesSet.has(iso);
                const isSelected = selectedDate === iso;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDate(isSelected ? '' : iso)}
                    className={`h-9 rounded-lg text-xs tabular-nums transition-colors cursor-pointer relative flex items-center justify-center ${
                      isSelected
                        ? 'bg-rose text-white font-semibold'
                        : hasEntry
                          ? 'bg-blush/70 text-espresso font-medium hover:bg-blush'
                          : 'text-cocoa hover:bg-linen'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {selectedDate && (
              <div className="mt-4 pt-3 border-t border-sand flex items-center justify-between text-xs">
                <span className="text-cocoa tabular-nums">Filtered: {selectedDate}</span>
                <button
                  type="button"
                  onClick={() => setSelectedDate('')}
                  className="text-rose-deep hover:underline cursor-pointer"
                >
                  Show all dates
                </button>
              </div>
            )}
          </div>

          <div className="bg-ivory border border-sand rounded-2xl p-4">
            <label htmlFor="journal-search" className={labelClass}>
              Search Past Pages
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-cocoa absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="journal-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, mood, or words..."
                className={`${inputClass} pl-9 pr-8`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cocoa hover:text-espresso cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-xs text-cocoa mt-3 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-rose-deep" />
              <span>Private entries visible only when signed in.</span>
            </p>
          </div>
        </aside>

        {/* Right: Journal Entries */}
        <div className="lg:col-span-8 space-y-5">
          {filtered.length === 0 ? (
            <EmptyState
              title={selectedDate ? `No page written on ${selectedDate}` : 'No matching journal entries'}
              description="Take five quiet minutes to capture how today felt."
              actionLabel="Write Entry"
              onAction={() =>
                setModal({ open: true, presetDate: selectedDate || new Date().toISOString().slice(0, 10) })
              }
            />
          ) : (
            filtered.map((entry) => (
              <article key={entry.id} className="bg-ivory border border-sand rounded-2xl p-6 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-rose-deep tabular-nums">
                      {entry.entry_date} · Mood: {entry.mood}
                    </p>
                    <h3 className="font-display text-3xl font-semibold text-espresso mt-1">
                      {entry.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, item: entry })}
                      className="p-2 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                      aria-label={`Edit ${entry.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(entry)}
                      className="p-2 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label={`Delete ${entry.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-espresso mt-4 leading-relaxed whitespace-pre-line">
                  {entry.content}
                </p>

                {(entry.highlights || entry.grateful_for) && (
                  <div className="mt-5 pt-4 border-t border-sand/70 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {entry.highlights && (
                      <div>
                        <p className="font-medium text-rose-deep mb-1">Daily Highlights</p>
                        <p className="text-cocoa leading-relaxed">{entry.highlights}</p>
                      </div>
                    )}
                    {entry.grateful_for && (
                      <div>
                        <p className="font-medium text-rose-deep mb-1">Grateful For</p>
                        <p className="text-cocoa leading-relaxed">{entry.grateful_for}</p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </div>

      <JournalModal
        open={modal.open}
        initial={modal.item}
        presetDate={modal.presetDate}
        onClose={() => setModal({ open: false })}
        onSaved={() => {
          setModal({ open: false });
          void load();
          onToast('Journal page saved privately ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete journal entry?"
        message={`Are you sure you want to delete "${confirmDelete?.title}"?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function JournalModal({
  open,
  initial,
  presetDate,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: JournalEntry;
  presetDate?: string;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [entryDate, setEntryDate] = useState('');
  const [title, setTitle] = useState('');
  const [mood, setMood] = useState(MOODS[0]);
  const [content, setContent] = useState('');
  const [highlights, setHighlights] = useState('');
  const [gratefulFor, setGratefulFor] = useState('');

  useEffect(() => {
    setEntryDate(initial?.entry_date || presetDate || new Date().toISOString().slice(0, 10));
    setTitle(initial?.title || '');
    setMood(initial?.mood || MOODS[0]);
    setContent(initial?.content || '');
    setHighlights(initial?.highlights || '');
    setGratefulFor(initial?.grateful_for || '');
  }, [initial, presetDate, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/journal/${initial.id}` : '/api/journal';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          entry_date: entryDate,
          title,
          mood,
          content,
          highlights,
          grateful_for: gratefulFor,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Journal Entry' : 'New Daily Journal Entry'} onClose={onClose} maxWidth="max-w-xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Date *</label>
            <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className={inputClass} required />
          </div>
          <div>
            <label className={labelClass}>Mood</label>
            <select value={mood} onChange={(e) => setMood(e.target.value)} className={inputClass}>
              {!MOODS.includes(mood) && mood && <option value={mood}>{mood}</option>}
              {MOODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelClass}>Entry Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div>
          <label className={labelClass}>Dear Diary... *</label>
          <textarea rows={6} value={content} onChange={(e) => setContent(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Daily Highlights</label>
            <textarea rows={2} value={highlights} onChange={(e) => setHighlights(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Things I’m Grateful For</label>
            <textarea rows={2} value={gratefulFor} onChange={(e) => setGratefulFor(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Journal Page</button>
        </div>
      </form>
    </Modal>
  );
}
