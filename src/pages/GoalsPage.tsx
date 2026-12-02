import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Image as ImageIcon, Pencil, Plus, Trash2 } from 'lucide-react';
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
import type { GoalItem, VisionBoardItem } from '../types.ts';

const GOAL_CATEGORIES = [
  'Academic',
  'Career',
  'Personal',
  'Financial',
  'Learning',
  'Spiritual',
  'Travel',
];

export function GoalsPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [visionBoard, setVisionBoard] = useState<VisionBoardItem[]>([]);
  const [tab, setTab] = useState<'goals' | 'vision'>('goals');
  const [catFilter, setCatFilter] = useState('All');

  const [goalModal, setGoalModal] = useState<{ open: boolean; item?: GoalItem }>({ open: false });
  const [visionModal, setVisionModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'goal' | 'vision'; id: number; title: string } | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<{ goals: GoalItem[]; visionBoard: VisionBoardItem[] }>('/api/goals');
      setGoals(res.goals);
      setVisionBoard(res.visionBoard);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load goals.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleGoalComplete = async (goal: GoalItem) => {
    try {
      const nextCompleted = !goal.completed;
      await apiRequest(`/api/goals/${goal.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...goal,
          completed: nextCompleted,
          progress: nextCompleted ? 100 : Math.min(goal.progress, 90),
        }),
      });
      onToast(nextCompleted ? 'Goal completed! So proud of you ♡' : 'Moved back to active goals.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not update goal.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      const url =
        confirmDelete.kind === 'goal'
          ? `/api/goals/${confirmDelete.id}`
          : `/api/vision-board/${confirmDelete.id}`;
      await apiRequest(url, { method: 'DELETE' });
      setConfirmDelete(null);
      onToast('Removed.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const visibleGoals =
    catFilter === 'All' ? goals : goals.filter((g) => g.category === catFilter);
  const pendingGoals = visibleGoals.filter((g) => !g.completed);
  const completedGoals = visibleGoals.filter((g) => Boolean(g.completed));

  return (
    <div>
      <SectionHeader
        kicker="Intentional Living"
        title="My Dreams & Goals"
        subtitle="Setting thoughtful milestones, tracking steady progress, and pinning visual dreams to my board."
        action={
          tab === 'goals' ? (
            <button type="button" onClick={() => setGoalModal({ open: true })} className={primaryBtnClass}>
              <Plus className="w-4 h-4" />
              <span>Add Goal</span>
            </button>
          ) : (
            <button type="button" onClick={() => setVisionModal(true)} className={primaryBtnClass}>
              <ImageIcon className="w-4 h-4" />
              <span>Pin to Vision Board</span>
            </button>
          )
        }
      />

      {/* Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="inline-flex p-1 bg-linen border border-sand rounded-xl">
          <button
            type="button"
            onClick={() => setTab('goals')}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              tab === 'goals' ? 'bg-white text-espresso shadow-sm' : 'text-cocoa hover:text-espresso'
            }`}
          >
            Goal Tracker ({goals.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('vision')}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              tab === 'vision' ? 'bg-white text-espresso shadow-sm' : 'text-cocoa hover:text-espresso'
            }`}
          >
            Vision Board ({visionBoard.length})
          </button>
        </div>

        {tab === 'goals' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', ...GOAL_CATEGORIES].map((cat) => (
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
        )}
      </div>

      {tab === 'goals' ? (
        <div className="space-y-10">
          {/* Pending Goals */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-espresso mb-4">
              In Progress ({pendingGoals.length})
            </h2>
            {pendingGoals.length === 0 ? (
              <EmptyState
                title="No active goals in this view"
                description="Write down a dream you want to nurture next."
                actionLabel="Add a Goal"
                onAction={() => setGoalModal({ open: true })}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {pendingGoals.map((goal) => (
                  <div key={goal.id} className="bg-ivory border border-sand rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => toggleGoalComplete(goal)}
                          className="flex items-start gap-3 text-left cursor-pointer group"
                        >
                          <Circle className="w-5 h-5 text-rose mt-0.5 shrink-0 group-hover:text-rose-deep" />
                          <div>
                            <p className="text-xs text-cocoa">
                              {goal.category} <span aria-hidden="true">·</span> {goal.priority} Priority
                              {goal.target_date && (
                                <>
                                  {' '}
                                  <span aria-hidden="true">·</span>{' '}
                                  <span className="tabular-nums">Due {goal.target_date}</span>
                                </>
                              )}
                            </p>
                            <h3 className="font-display text-2xl font-semibold text-espresso mt-0.5">
                              {goal.title}
                            </h3>
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setGoalModal({ open: true, item: goal })}
                            className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                            aria-label={`Edit ${goal.title}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'goal', id: goal.id, title: goal.title })}
                            className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                            aria-label={`Delete ${goal.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {goal.notes && (
                        <p className="text-sm text-cocoa mt-3 leading-relaxed pl-8">{goal.notes}</p>
                      )}
                    </div>

                    <div className="mt-5 pl-8">
                      <div className="flex items-center justify-between text-xs text-cocoa mb-1.5">
                        <span>Progress</span>
                        <span className="tabular-nums font-medium text-espresso">{goal.progress}%</span>
                      </div>
                      <div className="h-2 w-full bg-linen rounded-full overflow-hidden">
                        <div
                          className="h-full bg-rose rounded-full transition-all duration-300"
                          style={{ width: `${goal.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Completed Goals */}
          {completedGoals.length > 0 && (
            <section>
              <h2 className="font-display text-2xl font-semibold text-espresso mb-4">
                Completed Goals ({completedGoals.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {completedGoals.map((goal) => (
                  <div key={goal.id} className="bg-sage-soft/50 border border-sage/30 rounded-2xl p-5 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleGoalComplete(goal)}
                      className="flex items-start gap-3 text-left cursor-pointer"
                    >
                      <CheckCircle2 className="w-5 h-5 text-sage mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-sage font-medium">
                          {goal.category} · Completed{' '}
                          <span className="tabular-nums">{goal.completed_date}</span>
                        </p>
                        <h3 className="font-display text-xl font-semibold text-espresso mt-0.5">
                          {goal.title}
                        </h3>
                        {goal.notes && <p className="text-xs text-cocoa mt-1">{goal.notes}</p>}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ kind: 'goal', id: goal.id, title: goal.title })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep cursor-pointer"
                      aria-label={`Delete ${goal.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Vision Board */
        <div>
          {visionBoard.length === 0 ? (
            <EmptyState
              title="Your vision board is waiting"
              description="Pin inspiring photographs, quotes, and dreams you are calling into your life."
              actionLabel="Pin First Vision"
              onAction={() => setVisionModal(true)}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {visionBoard.map((item, idx) => (
                <PolaroidFrame
                  key={item.id}
                  src={item.image_url}
                  alt={item.title}
                  caption={item.title}
                  meta={item.category}
                  tilt={idx % 2 === 0 ? 'left' : 'right'}
                >
                  {item.quote_or_note && (
                    <p className="text-xs text-cocoa mt-2 leading-relaxed">{item.quote_or_note}</p>
                  )}
                  <div className="flex justify-end mt-3">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ kind: 'vision', id: item.id, title: item.title })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label={`Remove ${item.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </PolaroidFrame>
              ))}
            </div>
          )}
        </div>
      )}

      <GoalModal
        open={goalModal.open}
        initial={goalModal.item}
        onClose={() => setGoalModal({ open: false })}
        onSaved={() => {
          setGoalModal({ open: false });
          void load();
          onToast('Goal saved ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <VisionModal
        open={visionModal}
        onClose={() => setVisionModal(false)}
        onSaved={() => {
          setVisionModal(false);
          void load();
          onToast('Pinned to your Vision Board ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete item?"
        message={`Are you sure you want to remove "${confirmDelete?.title}"?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function GoalModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: GoalItem;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Personal');
  const [targetDate, setTargetDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [progress, setProgress] = useState(0);
  const [notes, setNotes] = useState('');
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    setTitle(initial?.title || '');
    setCategory(initial?.category || 'Personal');
    setTargetDate(initial?.target_date || '');
    setPriority(initial?.priority || 'Medium');
    setProgress(initial?.progress ?? 0);
    setNotes(initial?.notes || '');
    setCompleted(Boolean(initial?.completed));
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/goals/${initial.id}` : '/api/goals';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          title,
          category,
          target_date: targetDate,
          priority,
          progress: completed ? 100 : progress,
          completed,
          notes,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Goal' : 'Add a New Goal'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Goal Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {GOAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Target Date</label>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Progress ({completed ? 100 : progress}%)</label>
            <input
              type="range"
              min={0}
              max={100}
              value={completed ? 100 : progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-rose mt-2.5"
              disabled={completed}
            />
          </div>
        </div>
        <div>
          <label className={labelClass}>Notes</label>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
        </div>
        <label className="flex items-center gap-2 text-sm text-espresso cursor-pointer">
          <input
            type="checkbox"
            checked={completed}
            onChange={(e) => setCompleted(e.target.checked)}
            className="accent-rose w-4 h-4"
          />
          <span>Mark as completed</span>
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Goal</button>
        </div>
      </form>
    </Modal>
  );
}

function VisionModal({
  open,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Dream');
  const [quoteOrNote, setQuoteOrNote] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    setTitle('');
    setCategory('Dream');
    setQuoteOrNote('');
    setImageUrl('');
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/vision-board', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          quote_or_note: quoteOrNote,
          image_url: imageUrl,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title="Pin to Vision Board" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Dream / Vision Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div>
          <label className={labelClass}>Theme</label>
          <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass} placeholder="Travel, Career, Peace..." />
        </div>
        <div>
          <label className={labelClass}>Quote or Affirmation</label>
          <textarea rows={3} value={quoteOrNote} onChange={(e) => setQuoteOrNote(e.target.value)} className={inputClass} />
        </div>
        <ImageUploader value={imageUrl} onChange={setImageUrl} onError={onError} />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Pin Vision</button>
        </div>
      </form>
    </Modal>
  );
}
