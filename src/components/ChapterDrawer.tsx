import React, { useEffect } from 'react';
import {
  Award,
  BookHeart,
  BookOpen,
  Camera,
  Compass,
  GraduationCap,
  Heart,
  HeartHandshake,
  Home,
  LogOut,
  Mail,
  Sparkles,
  Star,
  Target,
  User,
  X,
} from 'lucide-react';
import type { PageId } from '../types.ts';

export const CHAPTERS: Array<{
  id: PageId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home & Dashboard', subtitle: 'Overview & daily pulse', icon: Home },
  { id: 'about', label: 'About Me', subtitle: 'Identity, story & profile', icon: User },
  { id: 'education', label: 'Education & Career', subtitle: 'Studies, skills & projects', icon: GraduationCap },
  { id: 'favourites', label: 'Things I Love', subtitle: 'Scrapbook of favourites', icon: Heart },
  { id: 'goals', label: 'Dreams & Goals', subtitle: 'Goal tracker & vision board', icon: Target },
  { id: 'bucketlist', label: 'My Bucket List', subtitle: 'Adventures & milestones', icon: Compass },
  { id: 'memories', label: 'My Memories', subtitle: 'Polaroid gallery & timeline', icon: Camera },
  { id: 'faith', label: 'Faith & Gratitude', subtitle: 'Verses, prayers & grace', icon: BookHeart },
  { id: 'letters', label: 'Letters to Future Me', subtitle: 'Time-locked envelopes', icon: Mail },
  { id: 'wishes', label: 'My Wishes', subtitle: 'Wishing well & fulfilled', icon: Star },
  { id: 'journal', label: 'Daily Journal', subtitle: 'Private pages & calendar', icon: BookOpen },
  { id: 'achievements', label: 'My Achievements', subtitle: 'Certificates & milestones', icon: Award },
  { id: 'mylove', label: 'My Love', subtitle: 'Quick notes to my forever person', icon: HeartHandshake },
];

export function ChapterDrawer({
  open,
  activePage,
  userName,
  onNavigate,
  onRandomMe,
  onLogout,
  onClose,
}: {
  open: boolean;
  activePage: PageId;
  userName?: string;
  onNavigate: (page: PageId) => void;
  onRandomMe: () => void;
  onLogout: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-espresso/35 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Scrapbook chapters"
    >
      <div
        className="w-full max-w-sm bg-ivory border-l border-sand h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-sand">
          <div>
            <p className="text-xs text-rose-deep font-medium">Scrapbook Index</p>
            <h2 className="font-display text-2xl font-semibold text-espresso">Every Chapter</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chapter menu"
            className="p-2 rounded-lg text-cocoa hover:text-espresso hover:bg-linen transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-1">
          {CHAPTERS.map((chapter) => {
            const Icon = chapter.icon;
            const isActive = activePage === chapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => {
                  onNavigate(chapter.id);
                  onClose();
                }}
                className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blush/70 text-espresso'
                    : 'text-espresso hover:bg-linen'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-rose-deep' : 'text-cocoa'}`} />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{chapter.label}</p>
                  <p className="text-xs text-cocoa truncate">{chapter.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-sand space-y-2.5 bg-linen/40">
          {userName && (
            <p className="text-[11px] text-cocoa text-center">
              Opened diary: <span className="font-medium text-espresso">{userName}</span>
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onRandomMe();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-medium btn-3d-rose cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Randomly discover me ♡</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-sand text-sm font-medium text-cocoa hover:text-espresso btn-3d-cream cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Lock &amp; Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
