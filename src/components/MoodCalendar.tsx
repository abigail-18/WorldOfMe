import React, { useEffect, useMemo, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client.ts';
import type { DayMood } from '../types.ts';
import {
  ImageUploader,
  ImageWithFallback,
  Modal,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './ScrapbookUI.tsx';

export const MOOD_EMOJIS: Array<{ emoji: string; label: string }> = [
  { emoji: '🎀', label: 'Pretty Day' },
  { emoji: '😊', label: 'Happy' },
  { emoji: '🥰', label: 'Loved' },
  { emoji: '😌', label: 'Peaceful' },
  { emoji: '✨', label: 'Magical' },
  { emoji: '🌸', label: 'Soft' },
  { emoji: '🥹', label: 'Touched' },
  { emoji: '😂', label: 'Laughing' },
  { emoji: '🤩', label: 'Excited' },
  { emoji: '☕', label: 'Cozy' },
  { emoji: '📚', label: 'Studious' },
  { emoji: '🎨', label: 'Creative' },
  { emoji: '🎧', label: 'Music Day' },
  { emoji: '🙏', label: 'Grateful' },
  { emoji: '🤍', label: 'Pure Peace' },
  { emoji: '🥳', label: 'Celebrating' },
  { emoji: '🌞', label: 'Sunny' },
  { emoji: '🌧️', label: 'Rainy' },
  { emoji: '🌙', label: 'Dreamy' },
  { emoji: '😴', label: 'Sleepy' },
  { emoji: '😮‍💨', label: 'Exhausted' },
  { emoji: '🥺', label: 'Sensitive' },
  { emoji: '😢', label: 'Teary' },
  { emoji: '😤', label: 'Frustrated' },
  { emoji: '🤒', label: 'Unwell' },
  { emoji: '🫶', label: 'Heart Full' },
  { emoji: '💌', label: 'Romantic' },
  { emoji: '🌿', label: 'Grounded' },
];

function CoquetteBow({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Flowing ribbon tails */}
      <path
        d="M57 44 C46 58, 35 72, 23 82 C29 79, 36 78, 40 83 C47 71, 53 58, 59 46 Z"
        fill="#E5AEB5"
        stroke="#B0656E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M63 44 C74 58, 85 72, 97 82 C91 79, 84 78, 80 83 C73 71, 67 58, 61 46 Z"
        fill="#E5AEB5"
        stroke="#B0656E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Left bow loop */}
      <path
        d="M55 39 C39 14, 10 14, 12 36 C13 52, 39 50, 55 42 Z"
        fill="#F3D1D5"
        stroke="#B0656E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M50 39 C38 25, 22 26, 22 36 C22 44, 38 43, 50 40"
        stroke="#C47C84"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Right bow loop */}
      <path
        d="M65 39 C81 14, 110 14, 108 36 C107 52, 81 50, 65 42 Z"
        fill="#F3D1D5"
        stroke="#B0656E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M70 39 C82 25, 98 26, 98 36 C98 44, 82 43, 70 40"
        stroke="#C47C84"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Center knot */}
      <rect
        x="52"
        y="32"
        width="16"
        height="16"
        rx="6"
        fill="#DDA0A7"
        stroke="#B0656E"
        strokeWidth="2.2"
      />
    </svg>
  );
}

export function MoodCalendar({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [moods, setMoods] = useState<DayMood[]>([]);
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [activeDate, setActiveDate] = useState<string | null>(null);
  const [selectedEmoji, setSelectedEmoji] = useState('🎀');
  const [selectedLabel, setSelectedLabel] = useState('Pretty Day');
  const [noteInput, setNoteInput] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMoods = async () => {
    try {
      const data = await apiRequest<DayMood[]>('/api/day-moods');
      setMoods(data);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not load mood calendar.', 'error');
    }
  };

  useEffect(() => {
    void loadMoods();
  }, []);

  const moodMap = useMemo(() => {
    const map = new Map<string, DayMood>();
    for (const m of moods) {
      map.set(m.mood_date, m);
    }
    return map;
  }, [moods]);

  const monthLabel = new Date(viewMonth.year, viewMonth.month, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const monthPrefix = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}`;
  const firstWeekday = new Date(viewMonth.year, viewMonth.month, 1).getDay();
  const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
  const todayIso = new Date().toISOString().slice(0, 10);

  const monthStamped = moods.filter((m) => m.mood_date.startsWith(monthPrefix));
  const monthPhotosCount = monthStamped.filter((m) => Boolean(m.photo_url)).length;

  const shiftMonth = (delta: number) => {
    const d = new Date(viewMonth.year, viewMonth.month + delta, 1);
    setViewMonth({ year: d.getFullYear(), month: d.getMonth() });
  };

  const openDayPicker = (iso: string) => {
    const existing = moodMap.get(iso);
    setActiveDate(iso);
    setSelectedEmoji(existing ? existing.emoji : '🎀');
    setSelectedLabel(existing ? existing.label : 'Pretty Day');
    setNoteInput(existing?.note || '');
    setPhotoUrl(existing?.photo_url || '');
  };

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDate) return;
    if (!selectedEmoji.trim() && !photoUrl) {
      onToast('Please choose an emoji or upload a pic of the day.', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiRequest(`/api/day-moods/${activeDate}`, {
        method: 'PUT',
        body: JSON.stringify({
          emoji: selectedEmoji.trim(),
          label: selectedLabel,
          note: noteInput.trim(),
          photo_url: photoUrl,
        }),
      });
      setActiveDate(null);
      if (photoUrl && selectedEmoji.trim()) {
        onToast(`Saved ${selectedEmoji.trim()} & pic on ${activeDate} ♡`);
      } else if (photoUrl) {
        onToast(`Saved pic of the day on ${activeDate} ♡`);
      } else {
        onToast(`Stamped ${selectedEmoji.trim()} on ${activeDate} ♡`);
      }
      void loadMoods();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not save day.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearMood = async () => {
    if (!activeDate) return;
    setSaving(true);
    try {
      await apiRequest(`/api/day-moods/${activeDate}`, { method: 'DELETE' });
      setActiveDate(null);
      onToast('Cleared day entry.');
      void loadMoods();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not clear day.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="mood-calendar-heading" className="relative pt-4">
      <div className="relative bg-ivory border-2 border-rose/30 rounded-3xl p-5 sm:p-8 lg:p-10 card-3d">
        {/* Top-left delicate washi tape */}
        <div
          aria-hidden="true"
          className="washi-tape w-24 h-5 absolute -top-2.5 left-8 -rotate-2 rounded-[2px] pointer-events-none"
        />

        {/* Top-right Pinterest Coquette Ribbon Bow */}
        <CoquetteBow className="w-20 h-16 sm:w-24 sm:h-20 absolute -top-6 -right-3 sm:-top-7 sm:-right-4 rotate-[10deg] drop-shadow-sm pointer-events-none z-10" />

        {/* Calendar Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-6 border-b border-dashed border-sand">
          <div>
            <p className="text-xs font-medium text-rose-deep mb-1">
              Daily Mood Scrapbook
            </p>
            <h2
              id="mood-calendar-heading"
              className="font-display italic text-3xl sm:text-4xl lg:text-5xl font-semibold text-espresso"
            >
              {monthLabel}
            </h2>
            <p className="text-xs sm:text-sm text-cocoa mt-1.5">
              Tap any day to stamp an emoji or upload your pic of the day.
            </p>
          </div>

          <div className="flex items-center gap-2 pr-4 sm:pr-8">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewMonth({ year: now.getFullYear(), month: now.getMonth() });
              }}
              className="px-3.5 py-2 rounded-xl border border-sand text-xs font-medium text-espresso btn-3d-cream cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="p-2.5 rounded-xl border border-sand text-cocoa hover:text-espresso btn-3d-cream cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="p-2.5 rounded-xl border border-sand text-cocoa hover:text-espresso btn-3d-cream cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-2 sm:gap-3 text-center mb-3">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div
              key={day}
              className="font-display italic text-base sm:text-lg text-cocoa font-medium py-1"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Big Day Cells Grid */}
        <div className="grid grid-cols-7 gap-2 sm:gap-3">
          {Array.from({ length: firstWeekday }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="min-h-[68px] sm:min-h-[88px] rounded-2xl bg-linen/30 border border-sand/40"
            />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const mm = String(viewMonth.month + 1).padStart(2, '0');
            const dd = String(dayNum).padStart(2, '0');
            const iso = `${viewMonth.year}-${mm}-${dd}`;
            const stamped = moodMap.get(iso);
            const hasPhoto = Boolean(stamped?.photo_url);
            const hasEmoji = Boolean(stamped?.emoji);
            const isToday = iso === todayIso;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => openDayPicker(iso)}
                title={
                  stamped
                    ? `${stamped.emoji ? `${stamped.emoji} ` : ''}${stamped.label || 'Saved day'}${
                        stamped.note ? ` — ${stamped.note}` : ''
                      }`
                    : `Add mood or pic for ${iso}`
                }
                className={`group relative min-h-[78px] sm:min-h-[100px] rounded-2xl p-1.5 sm:p-2 flex flex-col justify-between text-left overflow-hidden transition-all duration-150 cursor-pointer border ${
                  hasPhoto
                    ? 'bg-white border-rose/55 shadow-[0_4px_0_0_#E6C5C9,0_8px_16px_-6px_rgba(168,94,103,0.22)] hover:-translate-y-0.5 active:translate-y-0.5'
                    : stamped
                      ? 'bg-white border-rose/45 shadow-[0_3px_0_0_#E8CFD2,0_6px_12px_-4px_rgba(168,94,103,0.12)] hover:-translate-y-0.5 active:translate-y-0.5'
                      : isToday
                        ? 'bg-blush/40 border-rose/60 shadow-[0_3px_0_0_#E6C5C9] hover:bg-blush/55 hover:-translate-y-0.5'
                        : 'bg-white/80 border-sand/80 shadow-[0_2px_0_0_#EAE0D7] hover:bg-white hover:border-rose/40 hover:-translate-y-0.5'
                }`}
              >
                {hasPhoto && stamped?.photo_url && (
                  <>
                    <img
                      src={stamped.photo_url}
                      alt={stamped.note || stamped.label || `Pic of the day for ${iso}`}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-b from-espresso/20 via-transparent to-espresso/35 pointer-events-none"
                    />
                  </>
                )}

                <div className="relative z-10 flex items-center justify-between w-full gap-1">
                  <span
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center font-display italic text-base sm:text-lg font-semibold tabular-nums transition-transform duration-150 group-hover:scale-110 shrink-0 ${
                      isToday
                        ? 'bg-rose text-white shadow-[0_2px_0_#A85E67]'
                        : hasPhoto
                          ? 'bg-white/92 text-espresso shadow-sm backdrop-blur-[2px] border border-white/80'
                          : stamped
                            ? 'bg-blush/80 text-rose-deep border border-rose/25'
                            : 'bg-linen/75 text-espresso/85 group-hover:bg-blush/60 group-hover:text-rose-deep'
                    }`}
                  >
                    {dayNum}
                  </span>

                  {hasPhoto && hasEmoji ? (
                    <span
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/92 backdrop-blur-[2px] shadow-sm flex items-center justify-center text-sm sm:text-base leading-none shrink-0"
                      title={stamped?.label || 'Mood'}
                    >
                      {stamped?.emoji}
                    </span>
                  ) : hasPhoto ? (
                    <span className="w-5 h-5 rounded-full bg-white/90 text-rose-deep flex items-center justify-center shadow-sm shrink-0">
                      <Camera className="w-3 h-3" />
                    </span>
                  ) : isToday ? (
                    <span className="text-[10px] font-display italic font-semibold text-rose-deep hidden sm:inline">
                      today ♡
                    </span>
                  ) : null}
                </div>

                {!hasPhoto && (
                  <div className="relative z-10 flex items-center justify-center my-auto py-0.5">
                    {hasEmoji ? (
                      <span className="text-2xl sm:text-3xl leading-none select-none transition-transform duration-150 group-hover:scale-110">
                        {stamped?.emoji}
                      </span>
                    ) : (
                      <Plus className="w-4 h-4 text-sand group-hover:text-rose transition-colors" />
                    )}
                  </div>
                )}

                <div className="relative z-10 w-full overflow-hidden mt-auto">
                  {stamped && (stamped.note || stamped.label) && (
                    <p
                      className={`text-[10px] truncate text-center ${
                        hasPhoto
                          ? 'bg-white/90 backdrop-blur-[2px] text-espresso font-medium px-1.5 py-0.5 rounded-full shadow-xs'
                          : 'text-cocoa'
                      }`}
                    >
                      {stamped.note || stamped.label}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Scrapbook Strip */}
        <div className="mt-6 pt-4 border-t border-dashed border-sand flex flex-wrap items-center justify-between gap-3 text-xs text-cocoa">
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <p>
              <span className="font-medium text-espresso">{monthStamped.length}</span>{' '}
              {monthStamped.length === 1 ? 'day' : 'days'} saved in {monthLabel}
            </p>
            {monthPhotosCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blush/55 text-rose-deep font-medium">
                <Camera className="w-3 h-3" />
                {monthPhotosCount} {monthPhotosCount === 1 ? 'pic' : 'pics'} of the day
              </span>
            )}
          </div>
          {monthStamped.some((m) => m.emoji) && (
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
              <span className="text-cocoa/80 mr-1">Month feelings:</span>
              {monthStamped
                .filter((m) => Boolean(m.emoji))
                .slice(0, 12)
                .map((m) => (
                  <span key={m.mood_date} title={`${m.mood_date}: ${m.label}`} className="text-base">
                    {m.emoji}
                  </span>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Emoji & Pic of the Day Modal */}
      <Modal
        open={Boolean(activeDate)}
        title={activeDate ? `Memories for ${activeDate}` : 'How was your day?'}
        onClose={() => setActiveDate(null)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveMood} className="space-y-5">
          {/* Pic of the day upload + Polaroid preview */}
          <div className="rounded-2xl bg-linen/70 border border-sand/90 p-4 space-y-3">
            <ImageUploader
              label="Pic of the day (upload your own photo)"
              value={photoUrl}
              onChange={setPhotoUrl}
              onError={(msg) => onToast(msg, 'error')}
            />
            {photoUrl && (
              <div className="pt-1 flex justify-center">
                <div className="relative bg-white p-2.5 pb-4 rounded-sm border border-sand/80 polaroid-shadow max-w-[230px] w-full -rotate-1">
                  <div
                    aria-hidden="true"
                    className="washi-tape w-16 h-4 absolute -top-2 left-1/2 -translate-x-1/2 rounded-[2px] pointer-events-none"
                  />
                  <div className="aspect-[4/3] w-full overflow-hidden bg-linen rounded-[2px]">
                    <ImageWithFallback src={photoUrl} alt={`Pic of the day for ${activeDate || ''}`} />
                  </div>
                  <p className="font-display italic text-base text-espresso text-center mt-2 truncate">
                    {noteInput.trim() || `${activeDate} ♡`}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-medium text-cocoa">Choose an emoji for this day</p>
              {selectedEmoji && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEmoji('');
                    setSelectedLabel('');
                  }}
                  className="text-[11px] text-rose-deep hover:underline cursor-pointer"
                >
                  Clear emoji
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 max-h-56 overflow-y-auto p-1">
              {MOOD_EMOJIS.map((item) => {
                const isSelected = selectedEmoji === item.emoji;
                return (
                  <button
                    key={item.emoji + item.label}
                    type="button"
                    onClick={() => {
                      setSelectedEmoji(item.emoji);
                      setSelectedLabel(item.label);
                    }}
                    className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blush/70 border-rose ring-2 ring-rose/30 scale-[1.02]'
                        : 'bg-white border-sand hover:bg-linen/70'
                    }`}
                  >
                    <span className="text-2xl leading-none">{item.emoji}</span>
                    <span className="text-[10px] text-cocoa mt-1.5 truncate w-full text-center">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass} htmlFor="custom-mood-emoji">
                Selected / Custom Emoji
              </label>
              <input
                id="custom-mood-emoji"
                type="text"
                value={selectedEmoji}
                onChange={(e) => setSelectedEmoji(e.target.value)}
                maxLength={8}
                placeholder="🎀"
                className={`${inputClass} text-center text-xl`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="mood-day-note">
                Tiny note for the day (optional)
              </label>
              <input
                id="mood-day-note"
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                maxLength={120}
                placeholder="Iced latte, long walk, felt so peaceful..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {activeDate && moodMap.has(activeDate) ? (
              <button
                type="button"
                onClick={handleClearMood}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-deep hover:bg-blush/50 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Day</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveDate(null)}
                className={secondaryBtnClass}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className={primaryBtnClass}>
                <span>
                  {photoUrl && selectedEmoji
                    ? `Save ${selectedEmoji} & Pic ♡`
                    : photoUrl
                      ? 'Save Pic of the Day ♡'
                      : `Stamp ${selectedEmoji || 'Day'} ♡`}
                </span>
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </section>
  );
}
