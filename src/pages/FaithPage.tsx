import React, { useEffect, useState } from 'react';
import { BookHeart, Check, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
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
import type { FaithGratitude, FaithLesson, FaithPrayer, FaithVerse } from '../types.ts';

interface FaithPayload {
  verses: FaithVerse[];
  prayers: FaithPrayer[];
  gratitude: FaithGratitude[];
  lessons: FaithLesson[];
}

export function FaithPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [data, setData] = useState<FaithPayload | null>(null);
  const [tab, setTab] = useState<'verses' | 'prayers' | 'gratitude' | 'lessons'>('verses');

  const [verseModal, setVerseModal] = useState<{ open: boolean; item?: FaithVerse }>({ open: false });
  const [prayerModal, setPrayerModal] = useState<{ open: boolean; item?: FaithPrayer }>({ open: false });
  const [gratitudeModal, setGratitudeModal] = useState<{ open: boolean; item?: FaithGratitude }>({ open: false });
  const [lessonModal, setLessonModal] = useState<{ open: boolean; item?: FaithLesson }>({ open: false });

  const [confirmDelete, setConfirmDelete] = useState<{ kind: string; id: number; label: string } | null>(null);

  const load = async () => {
    try {
      setData(await apiRequest<FaithPayload>('/api/faith'));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load faith journal.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/faith/${confirmDelete.kind}/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      onToast('Entry removed.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const togglePrayerAnswered = async (p: FaithPrayer) => {
    try {
      await apiRequest(`/api/faith/prayers/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...p, answered: !p.answered }),
      });
      onToast(!p.answered ? 'Marked as answered prayer ♡' : 'Moved back to active prayers.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  if (!data) return <div className="h-72 bg-linen rounded-2xl animate-pulse" />;

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="Quiet Sanctuary"
        title="My Faith & Gratitude"
        subtitle="Scripture anchors, private prayers held close to God, daily gratitude, and gentle spiritual lessons."
        action={
          <button
            type="button"
            onClick={() => {
              if (tab === 'verses') setVerseModal({ open: true });
              else if (tab === 'prayers') setPrayerModal({ open: true });
              else if (tab === 'gratitude') setGratitudeModal({ open: true });
              else setLessonModal({ open: true });
            }}
            className={primaryBtnClass}
          >
            <Plus className="w-4 h-4" />
            <span>
              {tab === 'verses'
                ? 'Add Verse'
                : tab === 'prayers'
                  ? 'Add Prayer'
                  : tab === 'gratitude'
                    ? 'Add Gratitude'
                    : 'Add Note'}
            </span>
          </button>
        }
      />

      {/* Peaceful Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-linen/60 border border-sand rounded-xl w-fit">
        {[
          { id: 'verses', label: `Bible Verses (${data.verses.length})` },
          { id: 'prayers', label: `Prayer Journal (${data.prayers.length})` },
          { id: 'gratitude', label: `Gratitude (${data.gratitude.length})` },
          { id: 'lessons', label: `Lessons & Goals (${data.lessons.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id ? 'bg-white text-espresso shadow-sm' : 'text-cocoa hover:text-espresso'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'verses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {data.verses.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                title="No verses saved yet"
                description="Store the Bible verses that comfort and steady your heart."
                actionLabel="Add Bible Verse"
                onAction={() => setVerseModal({ open: true })}
              />
            </div>
          ) : (
            data.verses.map((v) => (
              <div key={v.id} className="bg-ivory border border-sand rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-rose-deep">
                      {v.book} {v.chapter}:{v.verse}
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setVerseModal({ open: true, item: v })}
                        className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                        aria-label="Edit verse"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ kind: 'verses', id: v.id, label: `${v.book} ${v.chapter}:${v.verse}` })
                        }
                        className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                        aria-label="Delete verse"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <blockquote className="font-display italic text-2xl text-espresso mt-2 leading-snug">
                    “{v.verse_text}”
                  </blockquote>
                  {v.reflection && (
                    <p className="text-sm text-cocoa mt-3 leading-relaxed">{v.reflection}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'prayers' && (
        <div className="space-y-4">
          <p className="text-xs text-cocoa flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-rose-deep" />
            <span>Your personal prayers are stored privately and require your sign-in.</span>
          </p>
          {data.prayers.length === 0 ? (
            <EmptyState
              title="Prayer journal is quiet"
              description="Write a personal prayer and revisit it over time to see how God answered."
              actionLabel="Write a Prayer"
              onAction={() => setPrayerModal({ open: true })}
            />
          ) : (
            <div className="space-y-4">
              {data.prayers.map((p) => (
                <div key={p.id} className="bg-ivory border border-sand rounded-2xl p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-cocoa tabular-nums">
                        {p.prayer_date} · {p.answered ? 'Answered with grace' : 'Praying'}
                      </p>
                      <h3 className="font-display text-2xl font-semibold text-espresso mt-0.5">
                        {p.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => togglePrayerAnswered(p)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                          p.answered
                            ? 'bg-sage-soft border-sage/40 text-sage'
                            : 'bg-white border-sand text-cocoa hover:text-espresso'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{p.answered ? 'Answered' : 'Mark Answered'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrayerModal({ open: true, item: p })}
                        className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                        aria-label="Edit prayer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ kind: 'prayers', id: p.id, label: p.title })}
                        className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                        aria-label="Delete prayer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-espresso mt-3 leading-relaxed whitespace-pre-line">
                    {p.prayer_text}
                  </p>
                  {p.answered_note && (
                    <p className="text-xs text-sage mt-3 pt-3 border-t border-sand/60">
                      Answered note: {p.answered_note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'gratitude' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.gratitude.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                title="Gratitude pages are waiting"
                description="List three small things you noticed and thanked God for today."
                actionLabel="Add Gratitude Entry"
                onAction={() => setGratitudeModal({ open: true })}
              />
            </div>
          ) : (
            data.gratitude.map((g) => (
              <div key={g.id} className="bg-ivory border border-sand rounded-2xl p-6">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <p className="text-xs font-medium text-rose-deep tabular-nums">{g.entry_date}</p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setGratitudeModal({ open: true, item: g })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                      aria-label="Edit gratitude"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ kind: 'gratitude', id: g.id, label: g.entry_date })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label="Delete gratitude"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-espresso whitespace-pre-line leading-relaxed">{g.items_text}</p>
                {g.reflection && (
                  <p className="font-display italic text-lg text-cocoa mt-3 pt-3 border-t border-sand/60">
                    {g.reflection}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'lessons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.lessons.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                title="Lessons & spiritual goals"
                description="Record lessons learned, spiritual goals, or faith memories you treasure."
                actionLabel="Add Entry"
                onAction={() => setLessonModal({ open: true })}
              />
            </div>
          ) : (
            data.lessons.map((l) => (
              <div key={l.id} className="bg-ivory border border-sand rounded-2xl p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-rose-deep">
                      {l.kind} {l.entry_date && `· ${l.entry_date}`}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-espresso mt-0.5">
                      {l.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setLessonModal({ open: true, item: l })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                      aria-label="Edit entry"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ kind: 'lessons', id: l.id, label: l.title })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {l.content && (
                  <p className="text-sm text-cocoa mt-3 leading-relaxed whitespace-pre-line">{l.content}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Modals */}
      <VerseModal
        open={verseModal.open}
        initial={verseModal.item}
        onClose={() => setVerseModal({ open: false })}
        onSaved={() => {
          setVerseModal({ open: false });
          void load();
          onToast('Bible verse saved.');
        }}
        onError={(m) => onToast(m, 'error')}
      />
      <PrayerModal
        open={prayerModal.open}
        initial={prayerModal.item}
        onClose={() => setPrayerModal({ open: false })}
        onSaved={() => {
          setPrayerModal({ open: false });
          void load();
          onToast('Prayer saved privately.');
        }}
        onError={(m) => onToast(m, 'error')}
      />
      <GratitudeModal
        open={gratitudeModal.open}
        initial={gratitudeModal.item}
        onClose={() => setGratitudeModal({ open: false })}
        onSaved={() => {
          setGratitudeModal({ open: false });
          void load();
          onToast('Gratitude saved.');
        }}
        onError={(m) => onToast(m, 'error')}
      />
      <LessonModal
        open={lessonModal.open}
        initial={lessonModal.item}
        onClose={() => setLessonModal({ open: false })}
        onSaved={() => {
          setLessonModal({ open: false });
          void load();
          onToast('Saved.');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete entry?"
        message={`Remove "${confirmDelete?.label}" from your faith journal?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function VerseModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: FaithVerse;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [book, setBook] = useState('');
  const [chapter, setChapter] = useState('');
  const [verse, setVerse] = useState('');
  const [verseText, setVerseText] = useState('');
  const [reflection, setReflection] = useState('');

  useEffect(() => {
    setBook(initial?.book || '');
    setChapter(initial?.chapter || '');
    setVerse(initial?.verse || '');
    setVerseText(initial?.verse_text || '');
    setReflection(initial?.reflection || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/faith/verses/${initial.id}` : '/api/faith/verses';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({ book, chapter, verse, verse_text: verseText, reflection }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Bible Verse' : 'Add Favourite Bible Verse'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>Book *</label>
            <input type="text" value={book} onChange={(e) => setBook(e.target.value)} className={inputClass} placeholder="Psalm" required />
          </div>
          <div>
            <label className={labelClass}>Chapter *</label>
            <input type="text" value={chapter} onChange={(e) => setChapter(e.target.value)} className={inputClass} placeholder="46" required />
          </div>
          <div>
            <label className={labelClass}>Verse *</label>
            <input type="text" value={verse} onChange={(e) => setVerse(e.target.value)} className={inputClass} placeholder="5" required />
          </div>
        </div>
        <div>
          <label className={labelClass}>Scripture Text *</label>
          <textarea rows={3} value={verseText} onChange={(e) => setVerseText(e.target.value)} className={inputClass} required />
        </div>
        <div>
          <label className={labelClass}>Personal Reflection</label>
          <textarea rows={2} value={reflection} onChange={(e) => setReflection(e.target.value)} className={inputClass} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Verse</button>
        </div>
      </form>
    </Modal>
  );
}

function PrayerModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: FaithPrayer;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [prayerDate, setPrayerDate] = useState('');
  const [prayerText, setPrayerText] = useState('');
  const [answered, setAnswered] = useState(false);
  const [answeredNote, setAnsweredNote] = useState('');

  useEffect(() => {
    setTitle(initial?.title || '');
    setPrayerDate(initial?.prayer_date || new Date().toISOString().slice(0, 10));
    setPrayerText(initial?.prayer_text || '');
    setAnswered(Boolean(initial?.answered));
    setAnsweredNote(initial?.answered_note || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/faith/prayers/${initial.id}` : '/api/faith/prayers';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          title,
          prayer_date: prayerDate,
          prayer_text: prayerText,
          answered,
          answered_note: answeredNote,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Prayer' : 'New Private Prayer'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Prayer Title *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
          </div>
          <div>
            <label className={labelClass}>Date</label>
            <input type="date" value={prayerDate} onChange={(e) => setPrayerDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Prayer *</label>
          <textarea rows={4} value={prayerText} onChange={(e) => setPrayerText(e.target.value)} className={inputClass} required />
        </div>
        <label className="flex items-center gap-2 text-sm text-espresso cursor-pointer">
          <input type="checkbox" checked={answered} onChange={(e) => setAnswered(e.target.checked)} className="accent-rose w-4 h-4" />
          <span>Answered prayer</span>
        </label>
        {answered && (
          <div>
            <label className={labelClass}>How it was answered</label>
            <textarea rows={2} value={answeredNote} onChange={(e) => setAnsweredNote(e.target.value)} className={inputClass} />
          </div>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Prayer</button>
        </div>
      </form>
    </Modal>
  );
}

function GratitudeModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: FaithGratitude;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [entryDate, setEntryDate] = useState('');
  const [itemsText, setItemsText] = useState('');
  const [reflection, setReflection] = useState('');

  useEffect(() => {
    setEntryDate(initial?.entry_date || new Date().toISOString().slice(0, 10));
    setItemsText(initial?.items_text || '');
    setReflection(initial?.reflection || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/faith/gratitude/${initial.id}` : '/api/faith/gratitude';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({ entry_date: entryDate, items_text: itemsText, reflection }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Gratitude Entry' : 'Add Gratitude Entry'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Date</label>
          <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Things I Am Grateful For *</label>
          <textarea rows={4} value={itemsText} onChange={(e) => setItemsText(e.target.value)} className={inputClass} placeholder="1. Morning sunlight..." required />
        </div>
        <div>
          <label className={labelClass}>Short Reflection</label>
          <textarea rows={2} value={reflection} onChange={(e) => setReflection(e.target.value)} className={inputClass} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save</button>
        </div>
      </form>
    </Modal>
  );
}

function LessonModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: FaithLesson;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [kind, setKind] = useState('Lesson');
  const [title, setTitle] = useState('');
  const [entryDate, setEntryDate] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    setKind(initial?.kind || 'Lesson');
    setTitle(initial?.title || '');
    setEntryDate(initial?.entry_date || new Date().toISOString().slice(0, 10));
    setContent(initial?.content || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/faith/lessons/${initial.id}` : '/api/faith/lessons';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({ kind, title, entry_date: entryDate, content }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Faith Note' : 'Add Lesson, Goal, or Faith Memory'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Type</label>
            <select value={kind} onChange={(e) => setKind(e.target.value)} className={inputClass}>
              <option value="Lesson">Lesson Learned</option>
              <option value="Spiritual Goal">Spiritual Goal</option>
              <option value="Faith Memory">Faith Memory</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Date</label>
            <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div>
          <label className={labelClass}>Notes</label>
          <textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} className={inputClass} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
