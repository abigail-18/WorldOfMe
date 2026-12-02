import React, { useEffect, useState } from 'react';
import { Lock, Mail, MailOpen, Plus, Trash2 } from 'lucide-react';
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
import type { LetterItem } from '../types.ts';

const PRESETS = [
  { label: 'Future me in one year', offsetYears: 1 },
  { label: 'Future me in five years', offsetYears: 5 },
  { label: 'Future me after graduation', offsetYears: 2 },
  { label: 'Future me on my birthday', offsetYears: 1 },
  { label: 'Custom', offsetYears: 0 },
];

export function LettersPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [letters, setLetters] = useState<LetterItem[]>([]);
  const [writeOpen, setWriteOpen] = useState(false);
  const [reading, setReading] = useState<LetterItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<LetterItem | null>(null);

  const load = async () => {
    try {
      setLetters(await apiRequest<LetterItem[]>('/api/letters'));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load letters.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleOpenLetter = async (letter: LetterItem) => {
    if (letter.is_locked) {
      onToast(`This envelope stays sealed until ${letter.open_date} ♡`, 'error');
      return;
    }
    try {
      const opened = await apiRequest<LetterItem>(`/api/letters/${letter.id}/open`, {
        method: 'POST',
      });
      setReading(opened);
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not open letter.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/letters/${confirmDelete.id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      if (reading?.id === confirmDelete.id) setReading(null);
      onToast('Letter deleted.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  return (
    <div>
      <SectionHeader
        kicker="Sealed in Time"
        title="Letters to Future Me"
        subtitle="Write heartfelt envelopes today and keep them sealed until the date you choose arrives."
        action={
          <button type="button" onClick={() => setWriteOpen(true)} className={primaryBtnClass}>
            <Plus className="w-4 h-4" />
            <span>Write a Letter</span>
          </button>
        }
      />

      {letters.length === 0 ? (
        <EmptyState
          title="No letters sealed yet"
          description="Write a gentle note to the girl you will be one year or five years from now."
          actionLabel="Write First Letter"
          onAction={() => setWriteOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {letters.map((letter) => {
            const sealColors: Record<string, string> = {
              rose: 'bg-rose text-white',
              sage: 'bg-sage text-white',
              gold: 'bg-amber-700/80 text-white',
            };
            const sealClass = sealColors[letter.seal_color] || sealColors.rose;

            return (
              <div
                key={letter.id}
                className="relative bg-ivory border border-sand rounded-2xl p-6 polaroid-shadow flex flex-col justify-between overflow-hidden"
              >
                {/* Decorative envelope flap hairline */}
                <div
                  aria-hidden="true"
                  className="h-2 w-full bg-gradient-to-r from-blush/60 via-linen to-blush/60 absolute top-0 left-0 border-b border-sand/60"
                />

                <div className="pt-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-rose-deep">{letter.preset_type}</p>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(letter)}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label={`Delete ${letter.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="font-display text-2xl font-semibold text-espresso mt-1">
                    {letter.title}
                  </h3>
                  <p className="text-xs text-cocoa mt-1.5 tabular-nums">
                    Open date: {letter.open_date}
                  </p>
                </div>

                {/* Wax Seal & Action */}
                <div className="mt-6 pt-5 border-t border-sand/70 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm ${sealClass}`}
                    >
                      {letter.is_locked ? (
                        <Lock className="w-4 h-4" />
                      ) : letter.opened_at ? (
                        <MailOpen className="w-4 h-4" />
                      ) : (
                        <Mail className="w-4 h-4" />
                      )}
                    </span>
                    <span className="text-xs text-cocoa">
                      {letter.is_locked
                        ? 'Sealed until date'
                        : letter.opened_at
                          ? `Opened ${letter.opened_at}`
                          : 'Ready to open'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenLetter(letter)}
                    disabled={letter.is_locked}
                    className={
                      letter.is_locked
                        ? 'px-3.5 py-2 rounded-lg bg-linen text-cocoa text-xs font-medium cursor-not-allowed'
                        : primaryBtnClass
                    }
                  >
                    {letter.is_locked ? 'Locked' : 'Break Seal & Read'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Read Letter Modal */}
      <Modal
        open={Boolean(reading)}
        title={reading?.title || ''}
        onClose={() => setReading(null)}
        maxWidth="max-w-xl"
      >
        {reading && (
          <div className="bg-white border border-sand rounded-xl p-6 sm:p-8 space-y-4">
            <p className="text-xs text-rose-deep font-medium tabular-nums">
              {reading.preset_type} · Scheduled for {reading.open_date}
            </p>
            <div className="font-display text-xl text-espresso leading-relaxed whitespace-pre-line">
              {reading.content}
            </div>
          </div>
        )}
      </Modal>

      <WriteLetterModal
        open={writeOpen}
        onClose={() => setWriteOpen(false)}
        onSaved={() => {
          setWriteOpen(false);
          void load();
          onToast('Your letter has been sealed safely ♡');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete letter?"
        message={`Permanently delete "${confirmDelete?.title}"?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function WriteLetterModal({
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
  const [presetType, setPresetType] = useState(PRESETS[0].label);
  const [title, setTitle] = useState('');
  const [openDate, setOpenDate] = useState('');
  const [sealColor, setSealColor] = useState('rose');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (!open) return;
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    setPresetType(PRESETS[0].label);
    setTitle('To Me, One Year From Now');
    setOpenDate(d.toISOString().slice(0, 10));
    setSealColor('rose');
    setContent('');
  }, [open]);

  const applyPreset = (label: string, offsetYears: number) => {
    setPresetType(label);
    if (label !== 'Custom') {
      setTitle(label);
    }
    if (offsetYears > 0) {
      const d = new Date();
      d.setFullYear(d.getFullYear() + offsetYears);
      setOpenDate(d.toISOString().slice(0, 10));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/letters', {
        method: 'POST',
        body: JSON.stringify({
          title,
          preset_type: presetType,
          open_date: openDate,
          seal_color: sealColor,
          content,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not seal letter.');
    }
  };

  return (
    <Modal open={open} title="Write a Letter to Future Me" onClose={onClose} maxWidth="max-w-xl">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Occasion Preset</label>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p.label, p.offsetYears)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  presetType === p.label ? 'bg-blush text-espresso' : 'bg-linen text-cocoa hover:text-espresso'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Letter Title *</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
          </div>
          <div>
            <label className={labelClass}>Date to Open *</label>
            <input type="date" value={openDate} onChange={(e) => setOpenDate(e.target.value)} className={inputClass} required />
          </div>
        </div>

        <div>
          <label className={labelClass}>Wax Seal Colour</label>
          <select value={sealColor} onChange={(e) => setSealColor(e.target.value)} className={inputClass}>
            <option value="rose">Dusty Rose Wax</option>
            <option value="sage">Sage Olive Wax</option>
            <option value="gold">Warm Honey Wax</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Your Letter *</label>
          <textarea
            rows={7}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={inputClass}
            placeholder="Dear Future Me..."
            required
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Seal Envelope</button>
        </div>
      </form>
    </Modal>
  );
}
