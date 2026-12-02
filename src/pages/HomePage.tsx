import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Compass,
  Heart,
  Loader2,
  Pencil,
  Sparkles,
  Star,
  Target,
  User,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client.ts';
import { CHAPTERS } from '../components/ChapterDrawer.tsx';
import { MoodCalendar } from '../components/MoodCalendar.tsx';
import {
  ImageWithFallback,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ScrapbookUI.tsx';
import type { DashboardData, PageId, Profile } from '../types.ts';

const BECOMING_OPTIONS = [
  'Learning to move gently without rushing my seasons—keeping a soft, grateful heart.',
  'Becoming braver with my dreams, kinder to my pace, and more present every morning.',
  'Growing into a thoughtful creator who builds warm, meaningful things with joy.',
];

const QUOTE_OPTIONS = [
  'Romanticize the ordinary days; they are the ones you will miss the most.',
  'Little by little, a little becomes a lot.',
  'Protect your peace, celebrate small wins, and stay gentle with yourself.',
];

function MiniBowAccent() {
  return (
    <svg
      viewBox="0 0 40 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="w-7 h-5 shrink-0"
    >
      <path
        d="M19 15 C15 20, 11 24, 7 27 C10 26, 13 26, 14 27 C17 23, 19 19, 20 16 Z"
        fill="#E5AEB5"
        stroke="#B0656E"
        strokeWidth="1.4"
      />
      <path
        d="M21 15 C25 20, 29 24, 33 27 C30 26, 27 26, 26 27 C23 23, 21 19, 20 16 Z"
        fill="#E5AEB5"
        stroke="#B0656E"
        strokeWidth="1.4"
      />
      <path
        d="M18 13 C12 4, 3 4, 4 12 C4 18, 13 17, 18 14 Z"
        fill="#F5D6DA"
        stroke="#B0656E"
        strokeWidth="1.4"
      />
      <path
        d="M22 13 C28 4, 37 4, 36 12 C36 18, 27 17, 22 14 Z"
        fill="#F5D6DA"
        stroke="#B0656E"
        strokeWidth="1.4"
      />
      <rect x="17.5" y="10.5" width="5" height="5" rx="2.2" fill="#DDA0A7" stroke="#B0656E" strokeWidth="1.3" />
    </svg>
  );
}

export function HomePage({
  onNavigate,
  onRandomMe,
  onToast,
}: {
  onNavigate: (page: PageId) => void;
  onRandomMe: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const [editingBecoming, setEditingBecoming] = useState(false);
  const [becomingDraft, setBecomingDraft] = useState('');
  const [savingBecoming, setSavingBecoming] = useState(false);

  const [editingQuote, setEditingQuote] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<Profile>('/api/profile'),
      apiRequest<DashboardData>('/api/dashboard'),
    ])
      .then(([prof, dash]) => {
        if (!active) return;
        setProfile(prof);
        setDashboard(dash);
        setBecomingDraft(prof.currently_becoming || '');
        setQuoteDraft(prof.daily_quote || '');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveBecoming = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!becomingDraft.trim()) {
      onToast('Please write a reflection before saving.', 'error');
      return;
    }
    setSavingBecoming(true);
    try {
      const updated = await apiRequest<Profile>('/api/profile/reflections', {
        method: 'PATCH',
        body: JSON.stringify({ currently_becoming: becomingDraft.trim() }),
      });
      setProfile(updated);
      setEditingBecoming(false);
      onToast('Saved your Currently Becoming note ♡');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not save reflection.', 'error');
    } finally {
      setSavingBecoming(false);
    }
  };

  const saveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteDraft.trim()) {
      onToast('Please write your thought for today before saving.', 'error');
      return;
    }
    setSavingQuote(true);
    try {
      const updated = await apiRequest<Profile>('/api/profile/reflections', {
        method: 'PATCH',
        body: JSON.stringify({ daily_quote: quoteDraft.trim() }),
      });
      setProfile(updated);
      setEditingQuote(false);
      onToast('Saved your Thought for Today ♡');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not save quote.', 'error');
    } finally {
      setSavingQuote(false);
    }
  };

  if (loading || !profile || !dashboard) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-80 bg-linen rounded-2xl border border-sand" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-28 bg-linen rounded-xl" />
          <div className="h-28 bg-linen rounded-xl" />
          <div className="h-28 bg-linen rounded-xl" />
          <div className="h-28 bg-linen rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-14">
      {/* Hero Scrapbook Spread */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center py-2">
          <p className="text-xs font-medium tracking-wide text-rose-deep mb-3">
            Welcome to my little corner of the internet.
          </p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-espresso leading-[1.08] tracking-wide">
            WORLD OF ME
          </h1>
          <p className="font-display italic text-xl sm:text-2xl text-cocoa mt-4 leading-snug max-w-xl">
            “A collection of my stories, little joys, big dreams and everything in between.”
          </p>
          <p className="text-sm sm:text-base text-cocoa mt-5 leading-relaxed max-w-2xl">
            {profile.bio}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onRandomMe} className={primaryBtnClass}>
              <Sparkles className="w-4 h-4" />
              <span>Randomly discover me ♡</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className={secondaryBtnClass}
            >
              <span>Open Today’s Journal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="px-3 py-2 text-sm font-medium text-cocoa hover:text-espresso underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Edit Profile
            </button>
          </div>
        </div>

        {/* Right: Hero Polaroid Portrait */}
        <div className="lg:col-span-5 flex items-center justify-center">
          <div className="relative bg-white p-4 pb-8 rounded-lg border border-sand polaroid-shadow rotate-[1.25deg] hover:rotate-0 transition-transform duration-200 w-full max-w-sm">
            <div
              aria-hidden="true"
              className="washi-tape w-24 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-2 rounded-[2px]"
            />
            <div className="aspect-[3/4] w-full overflow-hidden bg-linen rounded-sm">
              <ImageWithFallback
                src={profile.photo_url}
                alt={profile.full_name || 'Personal portrait'}
                fallbackTitle={profile.nickname || profile.full_name}
              />
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-2 px-1">
              <p className="font-display italic text-2xl text-espresso">
                {profile.full_name}
              </p>
              <span className="text-xs text-cocoa tabular-nums whitespace-nowrap">
                {profile.current_location}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Big Pinterest Mood Calendar in front of everything below */}
      <MoodCalendar onToast={onToast} />

      {/* Currently Becoming & Daily Thought (directly editable!) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Currently Becoming Card */}
        <div className="relative bg-ivory border border-sand rounded-2xl p-6 sm:p-7 card-3d flex flex-col justify-between">
          <div
            aria-hidden="true"
            className="washi-tape w-16 h-4 absolute -top-2 left-6 -rotate-2 rounded-[2px]"
          />

          {!editingBecoming ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-xs font-medium text-rose-deep">Currently becoming...</p>
                  <button
                    type="button"
                    onClick={() => {
                      setBecomingDraft(profile.currently_becoming || '');
                      setEditingBecoming(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sand bg-white text-xs font-medium text-cocoa hover:text-espresso hover:bg-blush/40 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3 text-rose-deep" />
                    <span>Edit</span>
                  </button>
                </div>
                <p className="font-display text-2xl text-espresso leading-relaxed">
                  {profile.currently_becoming}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-sand/70 flex items-center justify-between text-xs text-cocoa">
                <span>{profile.current_semester}</span>
                <button
                  type="button"
                  onClick={() => {
                    setBecomingDraft(profile.currently_becoming || '');
                    setEditingBecoming(true);
                  }}
                  className="text-rose-deep hover:underline cursor-pointer"
                >
                  Change my words
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={saveBecoming} className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-rose-deep">Edit “Currently becoming...”</p>
                <button
                  type="button"
                  onClick={() => setEditingBecoming(false)}
                  aria-label="Cancel editing"
                  className="p-1 rounded-lg text-cocoa hover:text-espresso cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={3}
                value={becomingDraft}
                onChange={(e) => setBecomingDraft(e.target.value)}
                className={inputClass}
                placeholder="Write who you are becoming in this season..."
                required
              />
              <div>
                <p className="text-[11px] text-cocoa mb-1.5">Or pick a gentle prompt:</p>
                <div className="flex flex-wrap gap-1.5">
                  {BECOMING_OPTIONS.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setBecomingDraft(opt)}
                      className="px-2.5 py-1 rounded-lg bg-blush/60 hover:bg-blush text-[11px] text-espresso transition-colors cursor-pointer text-left"
                    >
                      Idea {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingBecoming(false)}
                  className={secondaryBtnClass}
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingBecoming} className={primaryBtnClass}>
                  {savingBecoming ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Thought for Today Card */}
        <div className="relative bg-blush/35 border border-sand rounded-2xl p-6 sm:p-7 card-3d flex flex-col justify-between">
          <div
            aria-hidden="true"
            className="washi-tape w-16 h-4 absolute -top-2 right-8 rotate-2 rounded-[2px]"
          />

          {!editingQuote ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-xs font-medium text-cocoa">Thought for today</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteDraft(profile.daily_quote || '');
                      setEditingQuote(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sand bg-white text-xs font-medium text-cocoa hover:text-espresso hover:bg-blush/40 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3 text-rose-deep" />
                    <span>Edit</span>
                  </button>
                </div>
                <blockquote className="font-display italic text-2xl sm:text-3xl text-espresso leading-snug">
                  “{profile.daily_quote}”
                </blockquote>
              </div>
              <div className="mt-5 pt-4 border-t border-sand/70 flex items-center justify-between text-xs text-cocoa">
                <span>{profile.nickname ? `Notes by ${profile.nickname}` : 'Personal note'}</span>
                <Heart className="w-4 h-4 text-rose" />
              </div>
            </>
          ) : (
            <form onSubmit={saveQuote} className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-rose-deep">Edit “Thought for today”</p>
                <button
                  type="button"
                  onClick={() => setEditingQuote(false)}
                  aria-label="Cancel editing quote"
                  className="p-1 rounded-lg text-cocoa hover:text-espresso cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={3}
                value={quoteDraft}
                onChange={(e) => setQuoteDraft(e.target.value)}
                className={inputClass}
                placeholder="Write your own quote, affirmation, or sweet thought..."
                required
              />
              <div>
                <p className="text-[11px] text-cocoa mb-1.5">Or pick a quick quote:</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUOTE_OPTIONS.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setQuoteDraft(opt)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-blush/50 border border-sand text-[11px] text-espresso transition-colors cursor-pointer"
                    >
                      Quote {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingQuote(false)}
                  className={secondaryBtnClass}
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingQuote} className={primaryBtnClass}>
                  {savingQuote ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Live Life Dashboard */}
      <section aria-labelledby="life-dashboard-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
          <div>
            <p className="text-xs font-medium text-rose-deep">At a glance</p>
            <h2 id="life-dashboard-heading" className="font-display text-3xl font-semibold text-espresso">
              My Life Dashboard
            </h2>
          </div>
          <p className="text-xs text-cocoa">
            Live numbers from your saved memories, goals, wishes, and bucket list
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="group relative bg-gradient-to-b from-ivory to-blush/35 border border-rose/25 rounded-3xl p-4 text-left card-3d-jumpy cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-cocoa">Current Age</p>
              <span className="w-7 h-7 rounded-xl icon-medallion-3d flex items-center justify-center group-hover:rotate-6 transition-transform">
                <User className="w-3.5 h-3.5 text-rose-deep" />
              </span>
            </div>
            <p className="font-display italic text-3xl sm:text-4xl font-semibold text-espresso tabular-nums">
              {dashboard.age ?? '—'}
            </p>
            <p className="text-[11px] text-cocoa/90 mt-1.5 truncate">
              {dashboard.currentSemester || 'Growing gently'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="group relative bg-gradient-to-b from-ivory to-blush/35 border border-rose/25 rounded-3xl p-4 text-left card-3d-jumpy cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-cocoa">Goals</p>
              <span className="w-7 h-7 rounded-xl icon-medallion-3d flex items-center justify-center group-hover:rotate-6 transition-transform">
                <Target className="w-3.5 h-3.5 text-rose-deep" />
              </span>
            </div>
            <p className="font-display italic text-3xl sm:text-4xl font-semibold text-espresso tabular-nums">
              {dashboard.goalsCompleted}
              <span className="text-lg text-cocoa font-normal">/{dashboard.goalsTotal}</span>
            </p>
            <p className="text-[11px] font-medium text-rose-deep mt-1.5">View goals ♡</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('bucketlist')}
            className="group relative bg-gradient-to-b from-ivory to-blush/35 border border-rose/25 rounded-3xl p-4 text-left card-3d-jumpy cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-cocoa">Bucket List</p>
              <span className="w-7 h-7 rounded-xl icon-medallion-3d flex items-center justify-center group-hover:rotate-6 transition-transform">
                <Compass className="w-3.5 h-3.5 text-rose-deep" />
              </span>
            </div>
            <p className="font-display italic text-3xl sm:text-4xl font-semibold text-espresso tabular-nums">
              {dashboard.bucketPercent}%
            </p>
            <p className="text-[11px] text-cocoa/90 mt-1.5 tabular-nums">
              {dashboard.bucketCompleted} of {dashboard.bucketTotal} done
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('memories')}
            className="group relative bg-gradient-to-b from-ivory to-blush/35 border border-rose/25 rounded-3xl p-4 text-left card-3d-jumpy cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-cocoa">Memories</p>
              <span className="w-7 h-7 rounded-xl icon-medallion-3d flex items-center justify-center group-hover:rotate-6 transition-transform">
                <Camera className="w-3.5 h-3.5 text-rose-deep" />
              </span>
            </div>
            <p className="font-display italic text-3xl sm:text-4xl font-semibold text-espresso tabular-nums">
              {dashboard.memoriesTotal}
            </p>
            <p className="text-[11px] font-medium text-rose-deep mt-1.5">Open album ♡</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('achievements')}
            className="group relative bg-gradient-to-b from-ivory to-blush/35 border border-rose/25 rounded-3xl p-4 text-left card-3d-jumpy cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-cocoa">Wins</p>
              <span className="w-7 h-7 rounded-xl icon-medallion-3d flex items-center justify-center group-hover:rotate-6 transition-transform">
                <Award className="w-3.5 h-3.5 text-rose-deep" />
              </span>
            </div>
            <p className="font-display italic text-3xl sm:text-4xl font-semibold text-espresso tabular-nums">
              {dashboard.achievementsTotal}
            </p>
            <p className="text-[11px] font-medium text-rose-deep mt-1.5">See archive ♡</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wishes')}
            className="group relative bg-gradient-to-b from-ivory to-blush/35 border border-rose/25 rounded-3xl p-4 text-left card-3d-jumpy cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-cocoa">Wishes</p>
              <span className="w-7 h-7 rounded-xl icon-medallion-3d flex items-center justify-center group-hover:rotate-6 transition-transform">
                <Star className="w-3.5 h-3.5 text-rose-deep" />
              </span>
            </div>
            <p className="font-display italic text-3xl sm:text-4xl font-semibold text-espresso tabular-nums">
              {dashboard.wishesFulfilled}
              <span className="text-lg text-cocoa font-normal">/{dashboard.wishesTotal}</span>
            </p>
            <p className="text-[11px] font-medium text-rose-deep mt-1.5">Wishing well ♡</p>
          </button>
        </div>

        {/* Cute Recent Journal & Upcoming Countdowns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          <div className="relative bg-gradient-to-b from-ivory to-blush/25 border border-rose/25 rounded-3xl p-6 sm:p-7 card-3d">
            <div
              aria-hidden="true"
              className="washi-tape w-20 h-4 absolute -top-2 left-8 -rotate-2 rounded-[2px]"
            />
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-dashed border-sand">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-2xl icon-medallion-3d border border-rose/20 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4 text-rose-deep" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-rose-deep">Private diary</p>
                  <h3 className="font-display italic text-2xl font-semibold text-espresso leading-none">
                    Recent Journal Pages
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('journal')}
                className="px-3 py-1.5 rounded-xl border border-sand text-xs font-medium text-rose-deep btn-3d-cream cursor-pointer"
              >
                Open journal
              </button>
            </div>

            {dashboard.recentJournal.length === 0 ? (
              <p className="text-sm text-cocoa">No journal entries saved yet.</p>
            ) : (
              <div className="space-y-2.5">
                {dashboard.recentJournal.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onNavigate('journal')}
                    className="w-full p-3.5 rounded-2xl bg-white/95 border border-rose/20 shadow-[0_3px_0_0_#EAD3D6] hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-xl font-semibold text-espresso truncate leading-snug">
                        {entry.title}
                      </p>
                      <p className="text-xs text-rose-deep mt-0.5">{entry.mood}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-blush/60 text-[11px] font-medium text-espresso tabular-nums shrink-0">
                      {entry.entry_date}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative bg-gradient-to-b from-ivory to-blush/25 border border-rose/25 rounded-3xl p-6 sm:p-7 card-3d">
            <div
              aria-hidden="true"
              className="washi-tape w-20 h-4 absolute -top-2 right-8 rotate-2 rounded-[2px]"
            />
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-dashed border-sand">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-2xl icon-medallion-3d border border-rose/20 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4 text-rose-deep" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-rose-deep">Little reminders</p>
                  <h3 className="font-display italic text-2xl font-semibold text-espresso leading-none">
                    Upcoming Dates &amp; Countdowns
                  </h3>
                </div>
              </div>
              <MiniBowAccent />
            </div>

            {dashboard.countdowns.length === 0 ? (
              <p className="text-sm text-cocoa">
                Add target dates to your goals, bucket list, or future letters to see countdowns here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {dashboard.countdowns.map((item) => (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="p-3.5 rounded-2xl bg-white/95 border border-rose/20 shadow-[0_3px_0_0_#EAD3D6] flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-xl font-semibold text-espresso truncate leading-snug">
                        {item.title}
                      </p>
                      <p className="text-xs text-cocoa mt-0.5">
                        {item.kind} <span aria-hidden="true">·</span>{' '}
                        <span className="tabular-nums">{item.date}</span>
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-blush/75 border border-rose/25 text-xs font-medium text-rose-deep tabular-nums shrink-0">
                      {item.daysLeft === 0 ? 'Today ♡' : `${item.daysLeft}d left ♡`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Cute 3D Pinteresty Chapters of My World */}
      <section aria-labelledby="chapters-heading">
        <div className="flex items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-xs font-medium text-rose-deep">Explore my scrapbook</p>
            <h2 id="chapters-heading" className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
              Chapters of My World
            </h2>
          </div>
          <MiniBowAccent />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {CHAPTERS.filter((c) => c.id !== 'home').map((chapter, idx) => {
            const Icon = chapter.icon;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onNavigate(chapter.id)}
                className="group relative chapter-card-3d border border-rose/25 rounded-3xl p-5 sm:p-6 text-left cursor-pointer flex items-center justify-between gap-4"
              >
                {/* Delicate top washi tape strip */}
                <span
                  aria-hidden="true"
                  className={`washi-tape w-12 h-3 absolute -top-1.5 right-7 rounded-[2px] pointer-events-none ${
                    idx % 2 === 0 ? '-rotate-2' : 'rotate-2'
                  }`}
                />

                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-2xl icon-medallion-3d border border-rose/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-150">
                    <Icon className="w-5 h-5 text-rose-deep" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl font-semibold text-espresso leading-tight truncate">
                      {chapter.label}
                    </h3>
                    <p className="text-xs text-cocoa mt-1 truncate">{chapter.subtitle}</p>
                  </div>
                </div>

                <div className="w-8 h-8 rounded-full bg-blush/60 border border-rose/20 flex items-center justify-center shrink-0 group-hover:bg-rose group-hover:text-white text-rose-deep transition-colors">
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
