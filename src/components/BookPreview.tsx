import { useState, useMemo, useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { useBookStore } from '../store/bookStore';
import {
  getKDPSize, getInsideMarginIn, OUTSIDE_MARGIN_IN,
  TOP_MARGIN_IN, BOTTOM_MARGIN_IN, PX_PER_INCH, WORDS_PER_PAGE,
} from '../data/kdpSizes';
import type { Chapter } from '../types/book';
import RecipePageView from './RecipePageView';
import { renderTOCHtml } from '../utils/tocGenerator';

// ── Page item in the paginated book ──────────────────────────────────────────

interface PageItem {
  pageNum: number;
  chapter: Chapter | null;
  isBlank: boolean;
  pageInChapter: number; // 1-based
  totalPagesInChapter: number;
}

interface Spread {
  left: PageItem | null;  // even page (or null = cover-back side)
  right: PageItem | null; // odd page
}

// Must-start-right chapter types (book convention)
const MUST_RIGHT = new Set([
  'title-page', 'dedication', 'toc', 'intro',
  'chapter', 'appendix', 'glossary', 'bibliography',
]);

function countWords(html: string): number {
  const d = document.createElement('div');
  d.innerHTML = html;
  return (d.textContent || '').trim().split(/\s+/).filter(Boolean).length;
}

function buildPages(chapters: Chapter[], toc: import('../types/book').TOCItem[], kdpSizeId: string): PageItem[] {
  const wpp = WORDS_PER_PAGE[kdpSizeId] ?? 350;
  const sorted = [...chapters].sort((a, b) => a.order - b.order);
  const pages: PageItem[] = [];
  let pageNum = 1;

  for (const chapter of sorted) {
    // Insert blank page if chapter must start on right (odd) but we're on even
    if (MUST_RIGHT.has(chapter.type) && pageNum % 2 === 0) {
      pages.push({ pageNum, chapter: null, isBlank: true, pageInChapter: 0, totalPagesInChapter: 0 });
      pageNum++;
    }

    // Estimate pages for this chapter
    let total = 1;
    if (chapter.type === 'recipe-page') {
      total = 1;
    } else if (chapter.type === 'toc') {
      total = Math.max(1, Math.ceil(toc.length / 18));
    } else if (chapter.type === 'title-page' || chapter.type === 'copyright' || chapter.type === 'dedication') {
      total = 1;
    } else {
      total = Math.max(1, Math.ceil(countWords(chapter.content) / wpp));
    }

    for (let p = 1; p <= total; p++) {
      pages.push({ pageNum, chapter, isBlank: false, pageInChapter: p, totalPagesInChapter: total });
      pageNum++;
    }
  }

  return pages;
}

function buildSpreads(pages: PageItem[]): Spread[] {
  const spreads: Spread[] = [];

  // First spread: blank left cover + page 1 (right)
  if (pages.length > 0) {
    spreads.push({ left: null, right: pages[0] });
  }

  // Rest in pairs: even (left) + odd (right)
  for (let i = 1; i < pages.length; i += 2) {
    spreads.push({ left: pages[i], right: pages[i + 1] ?? null });
  }

  return spreads;
}

// ── Mini page renderer ────────────────────────────────────────────────────────

interface MiniPageProps {
  item: PageItem | null;
  isLeft: boolean;
  scale: number;
  pageW: number;
  pageH: number;
  insidePx: number;
  outsidePx: number;
  topPx: number;
  bottomPx: number;
  toc: import('../types/book').TOCItem[];
}

function MiniPage({ item, isLeft, scale, pageW, pageH, insidePx, outsidePx, topPx, bottomPx, toc }: MiniPageProps) {
  // On left pages the gutter is on the right side; on right pages it's on the left
  const paddingLeft  = isLeft ? outsidePx : insidePx;
  const paddingRight = isLeft ? insidePx  : outsidePx;

  const containerW = Math.round(pageW * scale);
  const containerH = Math.round(pageH * scale);

  const isBlankOrNull = !item || item.isBlank;
  const chapter = item?.chapter ?? null;
  const isContinuation = (item?.pageInChapter ?? 1) > 1;

  function renderContent() {
    if (isBlankOrNull) return null;
    if (!chapter) return null;

    if (isContinuation) {
      return (
        <div style={{ fontFamily: 'Georgia, serif', fontSize: 16, color: '#555', fontStyle: 'italic', paddingTop: 40 }}>
          <em>— {chapter.title} (continua) —</em>
        </div>
      );
    }

    if (chapter.type === 'recipe-page') {
      return <RecipePageView content={chapter.content} />;
    }

    if (chapter.type === 'toc') {
      return (
        <div
          className="prose-content"
          dangerouslySetInnerHTML={{ __html: renderTOCHtml(toc) }}
        />
      );
    }

    if (chapter.type === 'title-page') {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: pageH - topPx - bottomPx,
          textAlign: 'center',
        }}
          dangerouslySetInnerHTML={{ __html: chapter.content }}
        />
      );
    }

    return (
      <div
        className="prose-content"
        dangerouslySetInnerHTML={{ __html: chapter.content }}
      />
    );
  }

  return (
    <div
      style={{ width: containerW, height: containerH, overflow: 'hidden', flexShrink: 0, position: 'relative' }}
      className={`bg-white ${isLeft ? 'shadow-[-4px_0_12px_rgba(0,0,0,0.15)]' : 'shadow-[4px_0_12px_rgba(0,0,0,0.15)]'}`}
    >
      {/* Scaled inner page */}
      <div style={{
        transform: `scale(${scale})`,
        transformOrigin: 'top left',
        width: pageW,
        height: pageH,
        position: 'absolute',
        top: 0,
        left: 0,
        background: 'white',
        paddingTop: topPx,
        paddingBottom: bottomPx,
        paddingLeft,
        paddingRight,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}>
        {renderContent()}

        {/* Running header */}
        {!isBlankOrNull && !isContinuation && chapter?.type !== 'title-page' && (
          <div style={{
            position: 'absolute', top: 16, left: paddingLeft, right: paddingRight,
            fontSize: 9, color: '#aaa', fontFamily: 'Georgia, serif',
            textAlign: isLeft ? 'left' : 'right', borderBottom: '1px solid #eee',
            paddingBottom: 4,
          }}>
            {isLeft ? useBookStore.getState().brief.title : chapter?.title}
          </div>
        )}

        {/* Page number */}
        {!isBlankOrNull && item && (
          <div style={{
            position: 'absolute', bottom: 16, left: 0, right: 0,
            textAlign: isLeft ? 'left' : 'right',
            paddingLeft: paddingLeft + 4, paddingRight: paddingRight + 4,
            fontSize: 10, color: '#999', fontFamily: 'Georgia, serif',
          }}>
            {item.pageNum}
          </div>
        )}
      </div>
    </div>
  );
}

// ── BookPreview modal ─────────────────────────────────────────────────────────

interface BookPreviewProps {
  onClose: () => void;
}

export default function BookPreview({ onClose }: BookPreviewProps) {
  const { chapters, toc, kdpSizeId, brief } = useBookStore();
  const size = getKDPSize(kdpSizeId);

  const pageW   = size.widthIn  * PX_PER_INCH;
  const pageH   = size.heightIn * PX_PER_INCH;
  const insidePx  = getInsideMarginIn(100) * PX_PER_INCH; // approximate
  const outsidePx = OUTSIDE_MARGIN_IN * PX_PER_INCH;
  const topPx     = TOP_MARGIN_IN     * PX_PER_INCH;
  const bottomPx  = BOTTOM_MARGIN_IN  * PX_PER_INCH;

  // Responsive scale: fit two pages + navigation in viewport
  const SCALE = Math.min(
    (window.innerWidth  - 200) / (pageW * 2 + 12),
    (window.innerHeight - 160) / pageH,
    0.52
  );

  const pages   = useMemo(() => buildPages(chapters, toc, kdpSizeId), [chapters, toc, kdpSizeId]);
  const spreads = useMemo(() => buildSpreads(pages), [pages]);

  const [idx, setIdx] = useState(0);
  const spread = spreads[idx] ?? { left: null, right: null };

  const prev = useCallback(() => setIdx(i => Math.max(0, i - 1)), []);
  const next = useCallback(() => setIdx(i => Math.min(spreads.length - 1, i + 1)), [spreads.length]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft')  prev();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'Escape')     onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [prev, next, onClose]);

  const leftNum  = spread.left?.pageNum;
  const rightNum = spread.right?.pageNum;
  const pageLabel = leftNum && rightNum ? `${leftNum}–${rightNum}`
    : leftNum ? String(leftNum)
    : rightNum ? String(rightNum)
    : '—';

  const chapterLabel =
    spread.right?.chapter?.title ??
    spread.left?.chapter?.title ??
    (idx === 0 ? 'Copertina' : '');

  // Detect chapters that DON'T start on a right page (warn user)
  const misaligned = useMemo(() => {
    return pages.filter(p =>
      p.pageInChapter === 1 &&
      p.chapter &&
      ['chapter', 'intro'].includes(p.chapter.type) &&
      p.pageNum % 2 === 0
    ).length;
  }, [pages]);

  if (chapters.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
        <div className="bg-white rounded-xl p-8 text-center">
          <BookOpen size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500">Crea prima un libro per visualizzare l'anteprima.</p>
          <button onClick={onClose} className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm">
            Chiudi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#1a1a2e]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-white/10 shrink-0">
        <BookOpen size={18} className="text-indigo-400" />
        <span className="text-white font-semibold text-sm flex-1 truncate">
          {brief.title || 'Anteprima'} — Flip Book Preview
        </span>

        {misaligned > 0 && (
          <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded px-2 py-0.5">
            ⚠ {misaligned} capitolo{misaligned > 1 ? 'i' : ''} non su pagina destra
          </span>
        )}

        <span className="text-gray-500 text-xs">
          p. {pageLabel} / {pages.length}
        </span>
        <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors ml-2">
          <X size={18} />
        </button>
      </div>

      {/* Spread view */}
      <div className="flex-1 flex items-center justify-center gap-4 px-6">
        {/* Prev */}
        <button
          onClick={prev}
          disabled={idx === 0}
          className="p-2 rounded-full text-gray-500 hover:text-white hover:bg-white/10 disabled:opacity-20 transition-colors shrink-0"
        >
          <ChevronLeft size={28} />
        </button>

        {/* Book spread */}
        <div className="flex items-stretch" style={{ gap: 3 }}>
          {/* Left page */}
          <div className="relative">
            {idx === 0 && (
              /* Cover-back side: show as gray end paper */
              <div
                style={{ width: Math.round(pageW * SCALE), height: Math.round(pageH * SCALE), flexShrink: 0 }}
                className="bg-gray-800 shadow-[-4px_0_12px_rgba(0,0,0,0.4)] flex items-center justify-center"
              >
                <span className="text-gray-600 text-xs rotate-90 tracking-widest uppercase">
                  {brief.title || ''}
                </span>
              </div>
            )}
            {idx !== 0 && (
              <MiniPage
                item={spread.left}
                isLeft={true}
                scale={SCALE}
                pageW={pageW} pageH={pageH}
                insidePx={insidePx} outsidePx={outsidePx}
                topPx={topPx} bottomPx={bottomPx}
                toc={toc}
              />
            )}
          </div>

          {/* Spine */}
          <div
            style={{ width: 6, height: Math.round(pageH * SCALE) }}
            className="bg-gradient-to-r from-gray-600 via-gray-500 to-gray-600 shrink-0 shadow-inner"
          />

          {/* Right page */}
          <MiniPage
            item={spread.right}
            isLeft={false}
            scale={SCALE}
            pageW={pageW} pageH={pageH}
            insidePx={insidePx} outsidePx={outsidePx}
            topPx={topPx} bottomPx={bottomPx}
            toc={toc}
          />
        </div>

        {/* Next */}
        <button
          onClick={next}
          disabled={idx === spreads.length - 1}
          className="p-2 rounded-full text-gray-500 hover:text-white hover:bg-white/10 disabled:opacity-20 transition-colors shrink-0"
        >
          <ChevronRight size={28} />
        </button>
      </div>

      {/* Footer: chapter label + page dots */}
      <div className="shrink-0 pb-4 flex flex-col items-center gap-2">
        <span className="text-xs text-gray-500">{chapterLabel}</span>

        {/* Page dots — show at most 20, always show current */}
        <div className="flex gap-1">
          {spreads.map((_, i) => {
            const MAX_DOTS = 20;
            if (spreads.length > MAX_DOTS) {
              // Show first, last, and around current
              const near = Math.abs(i - idx) <= 2;
              const isEdge = i === 0 || i === spreads.length - 1;
              if (!near && !isEdge) {
                if (i === 3 || i === spreads.length - 2) {
                  return <span key={i} className="text-gray-700 text-xs leading-none self-end">…</span>;
                }
                return null;
              }
            }
            return (
              <button
                key={i}
                onClick={() => setIdx(i)}
                className={`rounded-full transition-all ${
                  i === idx
                    ? 'w-3 h-3 bg-indigo-400'
                    : 'w-1.5 h-1.5 bg-gray-600 hover:bg-gray-400 mt-0.5'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
