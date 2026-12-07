import { useCallback, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { cn } from '../../utils/cn';

const THRESHOLD = 72;
const MAX_PULL = 110;

/**
 * Pull-down to refresh for mobile / PWA.
 * Wrap a scrollable region; only activates when scrollTop === 0.
 */
export function PullToRefresh({ children, onRefresh, className, contentClassName }) {
  const scrollRef = useRef(null);
  const startY = useRef(0);
  const pulling = useRef(false);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const runRefresh = useCallback(async () => {
    setRefreshing(true);
    setPull(56);
    try {
      if (onRefresh) await onRefresh();
      else window.location.reload();
    } finally {
      setRefreshing(false);
      setPull(0);
    }
  }, [onRefresh]);

  const onTouchStart = (e) => {
    if (refreshing) return;
    const el = scrollRef.current;
    if (!el || el.scrollTop > 1) return;
    startY.current = e.touches[0].clientY;
    pulling.current = true;
  };

  const onTouchMove = (e) => {
    if (!pulling.current || refreshing) return;
    const el = scrollRef.current;
    if (!el || el.scrollTop > 1) {
      pulling.current = false;
      setPull(0);
      return;
    }
    const dy = e.touches[0].clientY - startY.current;
    if (dy > 8) {
      const resisted = Math.min(dy * 0.42, MAX_PULL);
      setPull(resisted);
    } else if (dy < 0) {
      setPull(0);
    }
  };

  const onTouchEnd = () => {
    if (!pulling.current) return;
    pulling.current = false;
    if (pull >= THRESHOLD && !refreshing) {
      runRefresh();
    } else {
      setPull(0);
    }
  };

  const progress = Math.min(pull / THRESHOLD, 1);
  const showBar = pull > 4 || refreshing;

  return (
    <div
      ref={scrollRef}
      className={cn(
        'relative min-h-0 flex-1 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]',
        className,
      )}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      <div
        className="pointer-events-none sticky top-0 z-20 flex justify-center overflow-hidden transition-[height] duration-150 ease-out"
        style={{ height: showBar ? Math.max(pull, refreshing ? 48 : 0) : 0 }}
        aria-hidden={!showBar}
      >
        <div
          className={cn(
            'mt-2 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm',
            refreshing
              ? 'bg-[var(--color-primary)] text-white'
              : progress >= 1
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-surface text-muted ring-1 ring-token',
          )}
        >
          {refreshing ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              Refreshing…
            </>
          ) : (
            <>
              <RefreshCw
                className="size-3.5 transition-transform"
                style={{ transform: `rotate(${progress * 180}deg)` }}
              />
              {progress >= 1 ? 'Release to refresh' : 'Pull to refresh'}
            </>
          )}
        </div>
      </div>

      <div className={contentClassName}>{children}</div>
    </div>
  );
}

export default PullToRefresh;
