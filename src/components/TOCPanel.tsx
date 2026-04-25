import { List, FileText, ChevronRight } from 'lucide-react';
import { useBookStore } from '../store/bookStore';
import { getKDPSize, getInsideMarginIn, OUTSIDE_MARGIN_IN, WORDS_PER_PAGE } from '../data/kdpSizes';
import RecipeEditor from './RecipeEditor';

export default function TOCPanel() {
  const { activeChapterId, chapters } = useBookStore();
  const activeChapter = chapters.find(c => c.id === activeChapterId);

  // Swap entire right panel for recipe chapters
  if (activeChapter?.type === 'recipe-page') {
    return <RecipeEditor chapterId={activeChapterId!} />;
  }

  return <TOCPanelInner />;
}

function TOCPanelInner() {
  const { toc, totalPages, totalWords, chapters, kdpSizeId, setActiveChapter } = useBookStore();
  const size = getKDPSize(kdpSizeId);
  const pageCount = Math.max(24, totalPages);
  const insideMargin = getInsideMarginIn(pageCount);
  const wpp = WORDS_PER_PAGE[kdpSizeId] ?? 350;

  const scrollToHeading = (chapterId: string, text: string) => {
    setActiveChapter(chapterId);
    setTimeout(() => {
      const editorEl = document.querySelector('.ProseMirror');
      if (!editorEl) return;
      const headings = editorEl.querySelectorAll('h1, h2');
      for (const h of Array.from(headings)) {
        if (h.textContent?.trim() === text) {
          h.scrollIntoView({ behavior: 'smooth', block: 'start' });
          break;
        }
      }
    }, 120);
  };

  const chapterCount = chapters.filter(c => c.type === 'chapter').length;
  const wordCount = totalWords;

  return (
    <aside className="no-print w-72 border-l border-gray-200 bg-white flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2 text-gray-700 mb-1">
          <List size={16} className="text-indigo-500" />
          <span className="text-sm font-semibold">Indice (TOC)</span>
        </div>
        <p className="text-[10px] text-gray-400">
          Auto-generato da H1 e H2 — aggiornato in tempo reale
        </p>
      </div>

      {/* TOC items */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        {toc.length === 0 ? (
          <div className="text-center py-8">
            <FileText size={28} className="text-gray-200 mx-auto mb-2" />
            <p className="text-xs text-gray-400">Nessuna intestazione trovata.</p>
            <p className="text-[10px] text-gray-300 mt-1">Usa H1 per capitoli, H2 per paragrafi.</p>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {toc.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => scrollToHeading(item.chapterId, item.text)}
                  className={`w-full text-left flex items-start gap-1 rounded px-2 py-1.5 hover:bg-indigo-50 transition-colors group ${
                    item.level === 1 ? '' : 'ml-4'
                  }`}
                >
                  <ChevronRight
                    size={11}
                    className={`mt-0.5 shrink-0 transition-colors ${
                      item.level === 1 ? 'text-indigo-400 group-hover:text-indigo-600' : 'text-gray-300 group-hover:text-gray-500'
                    }`}
                  />
                  <span
                    className={`flex-1 text-xs leading-snug ${
                      item.level === 1
                        ? 'text-gray-800 font-semibold group-hover:text-indigo-700'
                        : 'text-gray-500 group-hover:text-gray-700'
                    }`}
                  >
                    {item.text}
                  </span>
                  <span className="text-[10px] text-gray-300 shrink-0 ml-1 tabular-nums">
                    {item.pageEstimate}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Stats */}
      <div className="border-t border-gray-100 px-4 py-3 space-y-3">
        {/* Book stats */}
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Parole" value={wordCount.toLocaleString('it')} />
          <Stat label="Pagine ~" value={pageCount.toLocaleString('it')} />
          <Stat label="Capitoli" value={chapterCount} />
          <Stat label="Voci TOC" value={toc.length} />
        </div>

        {/* KDP specs */}
        <div className="bg-indigo-50 rounded-lg p-3 space-y-1.5">
          <p className="text-[10px] font-semibold text-indigo-700 uppercase tracking-wide">Specifiche KDP</p>
          <SpecRow label="Formato" value={`${size.widthIn}" × ${size.heightIn}"`} />
          <SpecRow label="Margine interno" value={`${insideMargin}" (${Math.round(insideMargin * 25.4)}mm)`} />
          <SpecRow label="Margine esterno" value={`${OUTSIDE_MARGIN_IN}" (${Math.round(OUTSIDE_MARGIN_IN * 25.4)}mm)`} />
          <SpecRow label="Margine T/B" value={`0.5" (13mm)`} />
          <SpecRow label="Parole/pagina" value={wpp} />
        </div>

        {/* Margin warning */}
        {pageCount > 700 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 text-[10px] text-amber-700">
            ⚠ Margine interno aumentato a {insideMargin}" per {pageCount} pagine stimato (KDP req.).
          </div>
        )}
      </div>
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-gray-50 rounded-lg px-2 py-1.5 text-center">
      <p className="text-base font-bold text-gray-800">{value}</p>
      <p className="text-[9px] text-gray-400 uppercase tracking-wide">{label}</p>
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between text-[10px]">
      <span className="text-indigo-500">{label}</span>
      <span className="text-indigo-800 font-medium">{value}</span>
    </div>
  );
}
