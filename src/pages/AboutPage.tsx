import React, { useEffect, useState } from 'react';
import { Check, Loader2, Pencil, Save } from 'lucide-react';
import { apiRequest } from '../api/client.ts';
import {
  ImageUploader,
  ImageWithFallback,
  SectionHeader,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ScrapbookUI.tsx';
import type { Profile } from '../types.ts';

export function AboutPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<Profile | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<Profile>('/api/profile')
      .then((data) => {
        setProfile(data);
        setForm(data);
      })
      .catch((err) => onToast(err.message, 'error'));
  }, [onToast]);

  const computeLiveAge = (bday: string): number | null => {
    if (!bday) return null;
    const d = new Date(bday);
    if (Number.isNaN(d.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
    return age >= 0 ? age : null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.full_name.trim()) {
      onToast('Full name is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await apiRequest<Profile>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setProfile(updated);
      setForm(updated);
      setEditing(false);
      onToast('Your profile has been saved ♡');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!profile || !form) {
    return <div className="h-72 bg-linen rounded-2xl animate-pulse" />;
  }

  const displayedAge = computeLiveAge(editing ? form.birthday : profile.birthday);

  return (
    <div>
      <SectionHeader
        kicker="Personal Profile"
        title="About Me"
        subtitle="My story, roots, little quirks, and the season of life I am currently living in."
        action={
          !editing ? (
            <button type="button" onClick={() => setEditing(true)} className={primaryBtnClass}>
              <Pencil className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setForm(profile);
                setEditing(false);
              }}
              className={secondaryBtnClass}
            >
              Cancel
            </button>
          )
        }
      />

      {!editing ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Polaroid Card */}
          <div className="lg:col-span-4">
            <div className="relative bg-white p-4 pb-6 border border-sand polaroid-shadow">
              <div
                aria-hidden="true"
                className="washi-tape w-20 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-[2px]"
              />
              <div className="aspect-[3/4] w-full overflow-hidden bg-linen">
                <ImageWithFallback src={profile.photo_url} alt={profile.full_name} />
              </div>
              <div className="mt-4">
                <h2 className="font-display text-2xl font-semibold text-espresso">
                  {profile.full_name}
                </h2>
                <p className="text-xs text-cocoa mt-1">
                  {profile.nickname && `“${profile.nickname}” · `}
                  <span className="tabular-nums">
                    {displayedAge !== null ? `${displayedAge} years old` : 'Age calculated from birthday'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Right Scrapbook Details */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-ivory border border-sand rounded-2xl p-6 sm:p-8">
              <p className="text-xs font-medium text-rose-deep mb-2">Personal Biography</p>
              <p className="text-base text-espresso leading-relaxed whitespace-pre-line">
                {profile.bio}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'Full Name', value: profile.full_name },
                { label: 'Nickname', value: profile.nickname },
                {
                  label: 'Birthday & Age',
                  value: profile.birthday
                    ? `${profile.birthday}${displayedAge !== null ? ` (${displayedAge} years old)` : ''}`
                    : 'Not set',
                },
                { label: 'Hometown', value: profile.hometown },
                { label: 'Current Location', value: profile.current_location },
                { label: 'College', value: profile.college },
                { label: 'Course & Degree', value: profile.course_degree },
                { label: 'Current Semester / Year', value: profile.current_semester },
              ].map((field) => (
                <div key={field.label} className="bg-ivory border border-sand rounded-xl p-4">
                  <p className="text-xs text-cocoa">{field.label}</p>
                  <p className="text-sm font-medium text-espresso mt-1 tabular-nums">
                    {field.value || '—'}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-ivory border border-sand rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-rose-deep">Personality</p>
                <p className="text-sm text-espresso mt-1 leading-relaxed">{profile.personality || '—'}</p>
              </div>
              <div className="pt-4 border-t border-sand/70">
                <p className="text-xs font-medium text-rose-deep">Things That Describe Me</p>
                <p className="text-sm text-espresso mt-1 leading-relaxed">{profile.describing_words || '—'}</p>
              </div>
              <div className="pt-4 border-t border-sand/70">
                <p className="text-xs font-medium text-rose-deep">My Strengths</p>
                <p className="text-sm text-espresso mt-1 leading-relaxed">{profile.strengths || '—'}</p>
              </div>
              <div className="pt-4 border-t border-sand/70">
                <p className="text-xs font-medium text-rose-deep">My Favourite Things</p>
                <p className="text-sm text-espresso mt-1 leading-relaxed">{profile.favourite_things || '—'}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="bg-ivory border border-sand rounded-2xl p-6 sm:p-8 space-y-6">
          <ImageUploader
            label="Profile Photograph"
            value={form.photo_url}
            onChange={(url) => setForm({ ...form, photo_url: url })}
            onError={(msg) => onToast(msg, 'error')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Nickname</label>
              <input
                type="text"
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>
                Birthday {displayedAge !== null && `(Age auto-calculated: ${displayedAge})`}
              </label>
              <input
                type="date"
                value={form.birthday}
                onChange={(e) => setForm({ ...form, birthday: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Hometown</label>
              <input
                type="text"
                value={form.hometown}
                onChange={(e) => setForm({ ...form, hometown: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Current Location</label>
              <input
                type="text"
                value={form.current_location}
                onChange={(e) => setForm({ ...form, current_location: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>College</label>
              <input
                type="text"
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Course &amp; Degree</label>
              <input
                type="text"
                value={form.course_degree}
                onChange={(e) => setForm({ ...form, course_degree: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Current Semester / Year</label>
              <input
                type="text"
                value={form.current_semester}
                onChange={(e) => setForm({ ...form, current_semester: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Personality</label>
              <textarea
                rows={3}
                value={form.personality}
                onChange={(e) => setForm({ ...form, personality: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Things That Describe Me</label>
              <textarea
                rows={3}
                value={form.describing_words}
                onChange={(e) => setForm({ ...form, describing_words: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>My Strengths</label>
              <textarea
                rows={3}
                value={form.strengths}
                onChange={(e) => setForm({ ...form, strengths: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>My Favourite Things</label>
              <textarea
                rows={3}
                value={form.favourite_things}
                onChange={(e) => setForm({ ...form, favourite_things: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Short Personal Biography</label>
            <textarea
              rows={4}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Currently Becoming...</label>
              <textarea
                rows={3}
                value={form.currently_becoming}
                onChange={(e) => setForm({ ...form, currently_becoming: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Daily Quote or Thought</label>
              <textarea
                rows={3}
                value={form.daily_quote}
                onChange={(e) => setForm({ ...form, daily_quote: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setForm(profile);
                setEditing(false);
              }}
              className={secondaryBtnClass}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save About Me</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
