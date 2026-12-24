import {ReactNode, useEffect, useRef, useState} from 'react';
import {Loader2, RefreshCw} from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
  children: ReactNode;
}

const TRIGGER_THRESHOLD = 62;
const MAX_PULL_DISTANCE = 92;

function hasScrolledVerticalAncestor(target: EventTarget | null): boolean {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 2 &&
      node.scrollTop > 2
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function getScrollTop(): number {
  return Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0, document.body.scrollTop || 0);
}

export function PullToRefresh({onRefresh, disabled = false, children}: PullToRefreshProps) {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const refreshingRef = useRef(false);
  const disabledRef = useRef(disabled);
  const onRefreshRef = useRef(onRefresh);
  const pullDistanceRef = useRef(0);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    refreshingRef.current = refreshing;
  }, [refreshing]);

  useEffect(() => {
    pullDistanceRef.current = pullDistance;
  }, [pullDistance]);

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (disabledRef.current || refreshingRef.current) return;
      if (e.touches.length !== 1) return;
      if (getScrollTop() > 2) return;
      if (hasScrolledVerticalAncestor(e.target)) return;

      startYRef.current = e.touches[0].clientY;
      startXRef.current = e.touches[0].clientX;
      pullingRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (disabledRef.current || refreshingRef.current) return;
      if (startYRef.current === null || startXRef.current === null) return;
      if (e.touches.length !== 1) return;

      if (getScrollTop() > 2) {
        startYRef.current = null;
        startXRef.current = null;
        pullingRef.current = false;
        if (pullDistanceRef.current > 0) setPullDistance(0);
        return;
      }

      const dy = e.touches[0].clientY - startYRef.current;
      const dx = e.touches[0].clientX - startXRef.current;

      if (!pullingRef.current) {
        if (dy < 12) return;
        // Ignore horizontal swipes on category tabs / carousels
        if (Math.abs(dx) > dy * 0.8) {
          startYRef.current = null;
          startXRef.current = null;
          return;
        }
        pullingRef.current = true;
      }

      if (dy <= 0) {
        pullingRef.current = false;
        setPullDistance(0);
        return;
      }

      // Smooth elastic resistance feel
      const damped = Math.min(MAX_PULL_DISTANCE, dy * 0.48);
      setPullDistance(damped);
    };

    const finishPull = async () => {
      const wasPulling = pullingRef.current;
      const dist = pullDistanceRef.current;
      startYRef.current = null;
      startXRef.current = null;
      pullingRef.current = false;

      if (!wasPulling) return;

      if (dist >= TRIGGER_THRESHOLD && !refreshingRef.current) {
        setRefreshing(true);
        setPullDistance(TRIGGER_THRESHOLD);
        const started = Date.now();
        try {
          await onRefreshRef.current();
        } catch {
          // errors handled by caller
        } finally {
          const elapsed = Date.now() - started;
          const remaining = Math.max(0, 650 - elapsed);
          if (remaining > 0) {
            await new Promise((r) => window.setTimeout(r, remaining));
          }
          setRefreshing(false);
          setPullDistance(0);
        }
      } else {
        setPullDistance(0);
      }
    };

    window.addEventListener('touchstart', onTouchStart, {passive: true});
    window.addEventListener('touchmove', onTouchMove, {passive: true});
    window.addEventListener('touchend', finishPull, {passive: true});
    window.addEventListener('touchcancel', finishPull, {passive: true});

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', finishPull);
      window.removeEventListener('touchcancel', finishPull);
    };
  }, []);

  const visible = refreshing || pullDistance > 6;
  const progress = Math.min(1, pullDistance / TRIGGER_THRESHOLD);
  const ready = progress >= 1;
  const translateY = refreshing ? 14 : Math.round(pullDistance * 0.72) - 42;

  return (
    <div className="relative flex-1 flex flex-col min-w-0">
      <div
        aria-live="polite"
        aria-hidden={!visible}
        style={{
          transform: `translate(-50%, ${translateY}px)`,
          opacity: visible ? Math.min(1, refreshing ? 1 : progress * 1.15) : 0,
        }}
        className={`fixed left-1/2 top-[calc(0.5rem+max(env(safe-area-inset-top,0px),var(--native-inset-top,0px)))] z-[70] pointer-events-none inline-flex items-center gap-2 px-3.5 py-2 rounded-full border shadow-lg transition-[opacity,transform] ${
          refreshing || pullDistance === 0 ? 'duration-200 ease-out' : 'duration-0'
        } ${
          ready || refreshing
            ? 'border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--mint)]'
            : 'border-[var(--line)] bg-[var(--panel-solid)] text-[var(--muted)]'
        }`}
      >
        {refreshing ? (
          <Loader2 className="w-4 h-4 animate-spin text-[var(--mint)] shrink-0" />
        ) : (
          <RefreshCw
            className={`w-4 h-4 shrink-0 ${ready ? 'text-[var(--mint)]' : 'text-[var(--muted)]'}`}
            style={{transform: `rotate(${Math.round(progress * 270)}deg)`}}
          />
        )}
        <span className="text-[12px] font-bold whitespace-nowrap">
          {refreshing
            ? 'Memuat ulang...'
            : ready
              ? 'Lepaskan untuk refresh'
              : 'Tarik untuk refresh'}
        </span>
      </div>

      {children}
    </div>
  );
}
