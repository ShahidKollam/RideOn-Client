import { useEffect, useState } from 'react';
import { ImageIcon, ZoomIn, ZoomOut, X, Maximize2, AlertTriangle, RotateCcw, RotateCw } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { cn } from '../../utils/cn';

/**
 * Mobile-first driving licence viewer for Admin (Users drawer + Booking detail).
 * Shows number, status, front/back cards, empty states, lightbox with zoom + rotate.
 */
export function LicenseDocuments({
  licenseNumber,
  status,
  frontUrl,
  backUrl,
  className,
  compact = false,
}) {
  const [lightbox, setLightbox] = useState(null); // { url, label }

  const number = licenseNumber || null;
  const hasFront = Boolean(frontUrl);
  const hasBack = Boolean(backUrl);
  const hasAny = hasFront || hasBack;

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Driving licence
          </p>
          <p className="mt-0.5 break-all text-sm font-semibold text-primary-token">
            {number || '—'}
          </p>
        </div>
        {status && <StatusBadge status={status} />}
      </div>

      {!hasAny ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border-2 border-red-400/80 bg-red-50 px-3 py-3.5 dark:border-red-500/50 dark:bg-red-950/40"
        >
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600 ring-1 ring-red-200 dark:bg-red-900/50 dark:text-red-300 dark:ring-red-800">
            <AlertTriangle className="size-4" strokeWidth={2.25} />
          </span>
          <div>
            <p className="text-sm font-bold text-red-700 dark:text-red-300">
              Licence photos not uploaded
            </p>
            <p className="mt-0.5 text-xs leading-5 text-red-600/90 dark:text-red-400/90">
              Rider has not submitted front and back images yet. Verify identity carefully before
              handover.
            </p>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            'grid gap-2.5',
            compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2',
          )}
        >
          <LicenseThumb
            label="Front"
            url={frontUrl}
            onOpen={() => frontUrl && setLightbox({ url: frontUrl, label: 'Front of licence' })}
          />
          <LicenseThumb
            label="Back"
            url={backUrl}
            onOpen={() => backUrl && setLightbox({ url: backUrl, label: 'Back of licence' })}
          />
        </div>
      )}

      {lightbox?.url && (
        <LicenseLightbox
          url={lightbox.url}
          label={lightbox.label}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}

function LicenseThumb({ label, url, onOpen }) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <div className="flex min-h-[7.5rem] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-red-300 bg-red-50/80 px-2 py-4 text-center dark:border-red-500/40 dark:bg-red-950/30">
        <ImageIcon className="size-6 text-red-400" strokeWidth={1.5} />
        <p className="text-xs font-semibold text-red-700 dark:text-red-300">{label}</p>
        <p className="text-[11px] font-medium text-red-600/90 dark:text-red-400">Not uploaded</p>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'group relative block w-full overflow-hidden rounded-xl border border-token bg-surface text-left',
        'shadow-sm transition active:scale-[0.99]',
        'hover:border-[var(--color-primary)]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/35',
      )}
    >
      <img
        src={url}
        alt={label}
        className="h-32 w-full object-cover sm:h-36"
        loading="lazy"
        onError={() => setFailed(true)}
      />
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/75 via-black/40 to-transparent px-2.5 py-2">
        <span className="text-xs font-semibold text-white">{label}</span>
        <span className="flex size-7 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-sm">
          <Maximize2 className="size-3.5" strokeWidth={2.25} />
        </span>
      </div>
    </button>
  );
}

function LicenseLightbox({ url, label, onClose }) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0); // degrees: 0, 90, 180, 270
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setScale((s) => Math.min(3, Number((s + 0.25).toFixed(2))));
      if (e.key === '-') setScale((s) => Math.max(1, Number((s - 0.25).toFixed(2))));
      if (e.key === 'r' || e.key === 'R') setRotation((r) => (r + 90) % 360);
      if (e.key === 'l' || e.key === 'L') setRotation((r) => (r + 270) % 360);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const zoomIn = () => setScale((s) => Math.min(3, Number((s + 0.25).toFixed(2))));
  const zoomOut = () => setScale((s) => Math.max(1, Number((s - 0.25).toFixed(2))));
  const resetView = () => {
    setScale(1);
    setRotation(0);
  };
  const rotateLeft = () => setRotation((r) => (r + 270) % 360);
  const rotateRight = () => setRotation((r) => (r + 90) % 360);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/90"
      role="dialog"
      aria-modal="true"
      aria-label={label || 'Licence photo'}
      onClick={onClose}
    >
      <div
        className="flex shrink-0 items-center justify-between gap-2 px-3 py-3 safe-top"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="min-w-0 truncate text-sm font-semibold text-white">{label || 'Licence'}</p>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={rotateLeft}
            className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
            aria-label="Rotate left"
            title="Rotate left"
          >
            <RotateCcw className="size-5" />
          </button>
          <button
            type="button"
            onClick={rotateRight}
            className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
            aria-label="Rotate right"
            title="Rotate right"
          >
            <RotateCw className="size-5" />
          </button>
          <span className="mx-0.5 hidden h-6 w-px bg-white/20 sm:block" aria-hidden />
          <button
            type="button"
            onClick={zoomOut}
            className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
            aria-label="Zoom out"
          >
            <ZoomOut className="size-5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="min-w-[3rem] rounded-xl bg-white/10 px-2 py-2 text-xs font-bold text-white hover:bg-white/20"
            aria-label="Reset zoom and rotation"
            title="Reset view"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            onClick={zoomIn}
            className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
            aria-label="Zoom in"
          >
            <ZoomIn className="size-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-1 flex size-10 items-center justify-center rounded-xl bg-white text-slate-900 shadow"
            aria-label="Close"
          >
            <X className="size-5" strokeWidth={2.25} />
          </button>
        </div>
      </div>

      <div
        className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-3"
        onClick={onClose}
      >
        {failed ? (
          <div
            className="rounded-2xl bg-white/10 px-6 py-8 text-center text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <ImageIcon className="mx-auto size-10 opacity-70" />
            <p className="mt-3 text-sm font-semibold">Unable to load image</p>
            <p className="mt-1 text-xs text-white/70">The link may be broken or expired.</p>
          </div>
        ) : (
          <img
            src={url}
            alt={label || 'Licence'}
            className="max-h-none max-w-none origin-center rounded-lg shadow-2xl transition-transform duration-200"
            style={{
              transform: `rotate(${rotation}deg) scale(${scale})`,
              maxWidth: scale === 1 && rotation % 180 === 0 ? '100%' : 'none',
              maxHeight: scale === 1 ? 'calc(100vh - 6rem)' : 'none',
            }}
            onClick={(e) => e.stopPropagation()}
            onError={() => setFailed(true)}
            draggable={false}
          />
        )}
      </div>

      <p className="shrink-0 px-4 pb-4 text-center text-[11px] text-white/55">
        Rotate · Zoom · Esc or tap outside to close
      </p>
    </div>
  );
}

export default LicenseDocuments;
