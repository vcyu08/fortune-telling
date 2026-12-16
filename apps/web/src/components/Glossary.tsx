/**
 * Glossary pop-ups (PLAN.md §5): hovering, focusing or tapping a term shows its
 * Chinese, pinyin and English names and a short description.
 *
 * Motion: the pop-up grows out of the term that opened it and shrinks back
 * toward it on close. Mouse hover waits briefly so sweeping across the chart
 * doesn't flash pop-ups; once one is open, moving to another term switches
 * instantly ("warm" state, like macOS tooltips). Focus and taps are instant.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Term } from '@zwds/core';
import type { TermKind } from '../lib/labels';

const HOVER_DELAY_MS = 350;
const WARM_WINDOW_MS = 500;
const CLOSE_MS = 140;

interface OpenTerm {
  term: Term;
  kind: TermKind;
  anchor: DOMRect;
  pinned: boolean;
  /** Identifies the trigger, so a second tap on it closes the pop-up. */
  triggerKey: string;
}

type Intent = 'hover' | 'focus';

interface GlossaryApi {
  popoverId: string;
  openKey: string | null;
  show(key: string, term: Term, kind: TermKind, el: HTMLElement, intent: Intent): void;
  hide(key: string): void;
  toggle(key: string, term: Term, kind: TermKind, el: HTMLElement): void;
}

const GlossaryContext = createContext<GlossaryApi | null>(null);

export function GlossaryProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<OpenTerm | null>(null);
  const [closing, setClosing] = useState<OpenTerm | null>(null);
  const popoverId = useId();
  const openRef = useRef<OpenTerm | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const lastVisible = useRef(0);

  const commit = useCallback((next: OpenTerm | null) => {
    window.clearTimeout(hoverTimer.current);
    const cur = openRef.current;
    if (cur) lastVisible.current = performance.now();
    if (!next && cur) {
      // Keep the old pop-up on screen briefly so it can shrink away.
      setClosing(cur);
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(() => setClosing(null), CLOSE_MS);
    } else if (next) {
      setClosing(null);
    }
    openRef.current = next;
    setOpen(next);
  }, []);

  const show = useCallback<GlossaryApi['show']>(
    (key, term, kind, el, intent) => {
      const cur = openRef.current;
      if (cur?.pinned) return;
      const make = (): OpenTerm => ({
        term,
        kind,
        triggerKey: key,
        pinned: false,
        anchor: el.getBoundingClientRect(),
      });
      const warm = cur !== null || performance.now() - lastVisible.current < WARM_WINDOW_MS;
      window.clearTimeout(hoverTimer.current);
      if (intent === 'focus' || warm) commit(make());
      else hoverTimer.current = window.setTimeout(() => commit(make()), HOVER_DELAY_MS);
    },
    [commit],
  );

  const hide = useCallback<GlossaryApi['hide']>(
    (key) => {
      window.clearTimeout(hoverTimer.current);
      const cur = openRef.current;
      if (cur && cur.triggerKey === key && !cur.pinned) commit(null);
    },
    [commit],
  );

  const toggle = useCallback<GlossaryApi['toggle']>(
    (key, term, kind, el) => {
      const cur = openRef.current;
      commit(
        cur?.triggerKey === key && cur.pinned
          ? null
          : { term, kind, triggerKey: key, pinned: true, anchor: el.getBoundingClientRect() },
      );
    },
    [commit],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && commit(null);
    const onPointer = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.('[data-term-trigger], .glossary-popover')) commit(null);
    };
    const onScroll = () => commit(null);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open, commit]);

  useEffect(
    () => () => {
      window.clearTimeout(hoverTimer.current);
      window.clearTimeout(closeTimer.current);
    },
    [],
  );

  const api = useMemo(
    () => ({ popoverId, openKey: open?.triggerKey ?? null, show, hide, toggle }),
    [popoverId, open?.triggerKey, show, hide, toggle],
  );

  return (
    <GlossaryContext.Provider value={api}>
      {children}
      {closing && !open && <GlossaryPopover key="closing" {...closing} closing />}
      {open && <GlossaryPopover key={open.triggerKey} id={popoverId} {...open} />}
    </GlossaryContext.Provider>
  );
}

function GlossaryPopover({
  id,
  term,
  kind,
  anchor,
  closing = false,
}: OpenTerm & { id?: string; closing?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<{
    left: number;
    top: number;
    origin: string;
  } | null>(null);

  // Position before the first paint, so the pop-up never appears in the wrong place.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const margin = 8;
    const gap = 6;
    const left = Math.min(Math.max(margin, anchor.left), window.innerWidth - width - margin);
    const fitsBelow = anchor.bottom + gap + height <= window.innerHeight - margin;
    const top = fitsBelow ? anchor.bottom + gap : Math.max(margin, anchor.top - gap - height);
    // Grow from the point nearest the trigger.
    const originX = Math.min(Math.max(anchor.left + anchor.width / 2 - left, 12), width - 12);
    setPlacement({ left, top, origin: `${originX}px ${fitsBelow ? 0 : height}px` });
  }, [anchor]);

  return (
    <div
      ref={ref}
      id={id}
      role={closing ? undefined : 'tooltip'}
      aria-hidden={closing || undefined}
      data-closing={closing || undefined}
      className="glossary-popover"
      style={
        placement
          ? { left: placement.left, top: placement.top, transformOrigin: placement.origin }
          : { left: anchor.left, top: anchor.bottom + 6, visibility: 'hidden' }
      }
    >
      <div className="glossary-head">
        <span className="glossary-zh" lang="zh-Hant">
          {term.zhHant}
        </span>
        <span className="glossary-pinyin" lang="zh-Latn-pinyin">
          {term.pinyin}
        </span>
      </div>
      <div className="glossary-en">
        {term.en} <span className="glossary-kind">· {kind}</span>
      </div>
      {term.gloss && <p className="glossary-gloss">{term.gloss}</p>}
    </div>
  );
}

function isFocusVisible(el: HTMLElement): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return true;
  }
}

/** Props that make an element a glossary trigger. */
export function useTermTrigger(key: string, term: Term, kind: TermKind) {
  const g = useContext(GlossaryContext);
  if (!g) throw new Error('useTermTrigger must be used inside <GlossaryProvider>');
  const isOpen = g.openKey === key;
  return {
    'data-term-trigger': '',
    'aria-describedby': isOpen ? g.popoverId : undefined,
    'aria-expanded': isOpen,
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) =>
      g.show(key, term, kind, e.currentTarget, 'hover'),
    onMouseLeave: () => g.hide(key),
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      // Only keyboard focus opens the pop-up; a mouse click focuses too, and is handled by onClick.
      if (isFocusVisible(e.currentTarget)) g.show(key, term, kind, e.currentTarget, 'focus');
    },
    onBlur: () => g.hide(key),
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      g.toggle(key, term, kind, e.currentTarget);
    },
  };
}
