import React, { useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { apiRequest } from '../api/client.ts';
import type { RandomMeFact } from '../types.ts';
import { ImageWithFallback, Modal, primaryBtnClass } from './ScrapbookUI.tsx';

export function RandomMeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [fact, setFact] = useState<RandomMeFact | null>(null);
  const [loading, setLoading] = useState(false);

  const loadRandom = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<RandomMeFact>('/api/random-me');
      setFact(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadRandom();
    }
  }, [open]);

  return (
    <Modal open={open} title="Randomly discover me ♡" onClose={onClose} maxWidth="max-w-md">
      <AnimatePresence mode="wait">
        {fact && (
          <motion.div
            key={fact.title + fact.kind}
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="bg-white border border-sand rounded-xl p-5 polaroid-shadow relative"
          >
            <div
              aria-hidden="true"
              className="washi-tape w-20 h-4 absolute -top-2 left-1/2 -translate-x-1/2 rounded-[2px]"
            />
            {fact.photo_url && (
              <div className="aspect-[4/3] w-full overflow-hidden rounded-lg mb-4 bg-linen">
                <ImageWithFallback src={fact.photo_url} alt={fact.title} />
              </div>
            )}
            <p className="text-xs font-medium text-rose-deep">{fact.kind}</p>
            <h3 className="font-display text-2xl font-semibold text-espresso mt-1">
              {fact.title}
            </h3>
            <p className="text-sm text-cocoa mt-2 leading-relaxed whitespace-pre-line">
              {fact.detail}
            </p>
            {fact.meta && <p className="text-xs text-cocoa/80 mt-3">{fact.meta}</p>}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg border border-sand text-sm font-medium text-espresso hover:bg-linen transition-colors cursor-pointer"
        >
          Close
        </button>
        <button
          type="button"
          onClick={loadRandom}
          disabled={loading}
          className={primaryBtnClass}
        >
          {loading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>Discover another</span>
        </button>
      </div>
    </Modal>
  );
}
