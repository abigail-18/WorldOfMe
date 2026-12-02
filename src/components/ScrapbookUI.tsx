import React, { useEffect, useState } from 'react';
import { Flower2, Image as ImageIcon, Loader2, Trash2, Upload, X } from 'lucide-react';
import { uploadImage } from '../api/client.ts';

export function ImageWithFallback({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  if (!src || errored) {
    return (
      <div className="w-full h-full min-h-[160px] bg-gradient-to-br from-blush/60 via-linen to-sand/70 flex flex-col items-center justify-center p-6 text-center text-cocoa">
        <Flower2 className="w-7 h-7 text-rose/80 mb-2" strokeWidth={1.5} />
        <span className="font-display italic text-lg text-espresso/80 leading-snug">
          {fallbackTitle || alt || 'Saved keepsake'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

export function PolaroidFrame({
  src,
  alt,
  caption,
  meta,
  tape = true,
  tilt = 'none',
  onClick,
  children,
}: {
  src?: string;
  alt: string;
  caption?: string;
  meta?: string;
  tape?: boolean;
  tilt?: 'left' | 'right' | 'none';
  onClick?: () => void;
  children?: React.ReactNode;
}) {
  const tiltClass =
    tilt === 'left'
      ? 'sm:-rotate-1 hover:rotate-0'
      : tilt === 'right'
        ? 'sm:rotate-1 hover:rotate-0'
        : '';

  return (
    <div
      onClick={onClick}
      className={`relative bg-white p-3 pb-5 rounded-sm border border-sand/80 polaroid-shadow transition-transform duration-200 ${tiltClass} ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      {tape && (
        <div
          aria-hidden="true"
          className="washi-tape w-20 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-1 rounded-[2px] pointer-events-none z-10"
        />
      )}
      <div className="aspect-[4/3] w-full overflow-hidden bg-linen rounded-[2px]">
        <ImageWithFallback src={src} alt={alt} fallbackTitle={caption || alt} />
      </div>
      {(caption || meta || children) && (
        <div className="pt-3 px-1">
          {caption && (
            <p className="font-display italic text-xl text-espresso leading-snug">{caption}</p>
          )}
          {meta && <p className="text-xs text-cocoa mt-1 tabular-nums">{meta}</p>}
          {children}
        </div>
      )}
    </div>
  );
}

export function SectionHeader({
  kicker,
  title,
  subtitle,
  action,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b border-sand">
      <div className="max-w-2xl">
        {kicker && <p className="text-xs tracking-wide text-rose-deep font-medium mb-1">{kicker}</p>}
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm sm:text-base text-cocoa mt-1.5 leading-relaxed">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-3">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-ivory border border-sand rounded-2xl p-10 text-center max-w-lg mx-auto my-6">
      <div className="w-12 h-12 rounded-full bg-blush/60 flex items-center justify-center mx-auto mb-4">
        <Flower2 className="w-6 h-6 text-rose-deep" strokeWidth={1.5} />
      </div>
      <h3 className="font-display text-2xl font-semibold text-espresso">{title}</h3>
      <p className="text-sm text-cocoa mt-2 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-5 py-2.5 rounded-lg bg-rose text-white text-sm font-medium hover:bg-rose-deep transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} bg-ivory border border-sand rounded-2xl shadow-xl max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-sand shrink-0">
          <h2 className="font-display text-2xl font-semibold text-espresso">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-lg text-cocoa hover:text-espresso hover:bg-linen transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <p className="text-sm text-cocoa leading-relaxed">{message}</p>
      <div className="flex items-center justify-end gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-sand text-sm font-medium text-espresso hover:bg-linen transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 rounded-lg bg-rose-deep text-white text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function ImageUploader({
  value,
  onChange,
  label = 'Photo (optional)',
  onError,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  onError?: (msg: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      onChange(url);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium text-cocoa mb-1.5">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-sand bg-white text-sm font-medium text-espresso hover:bg-linen transition-colors cursor-pointer">
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin text-rose-deep" />
          ) : (
            <Upload className="w-4 h-4 text-rose-deep" />
          )}
          <span>{uploading ? 'Uploading...' : value ? 'Replace Photo' : 'Upload Photo'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleFile}
            className="hidden"
            disabled={uploading}
          />
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-cocoa hover:text-rose-deep hover:bg-blush/40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove</span>
          </button>
        )}
      </div>
      {value && (
        <div className="mt-3 flex items-center gap-3 p-2 rounded-xl border border-sand bg-white">
          <div className="w-16 h-16 rounded-lg overflow-hidden bg-linen shrink-0">
            <ImageWithFallback src={value} alt="Uploaded preview" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-espresso flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-rose-deep" />
              <span>Photo attached</span>
            </p>
            <p className="text-xs text-cocoa truncate">{value}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-white border border-sand text-sm text-espresso placeholder:text-cocoa/60 focus:outline-none focus:ring-2 focus:ring-rose/40 focus:border-rose';

export const labelClass = 'block text-xs font-medium text-cocoa mb-1.5';

export const primaryBtnClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium btn-3d-rose cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60';

export const secondaryBtnClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-sand text-sm font-medium text-espresso btn-3d-cream cursor-pointer whitespace-nowrap shrink-0';
