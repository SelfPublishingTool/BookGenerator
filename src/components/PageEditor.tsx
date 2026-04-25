import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import { BookOpen } from 'lucide-react';

import EditorToolbar from './EditorToolbar';
import RecipePageView from './RecipePageView';
import { useBookStore } from '../store/bookStore';
import { getKDPSize, getInsideMarginIn, OUTSIDE_MARGIN_IN, TOP_MARGIN_IN, BOTTOM_MARGIN_IN, PX_PER_INCH } from '../data/kdpSizes';
import { renderTOCHtml } from '../utils/tocGenerator';

const SCALE = 1;

const WORDS_PER_PAGE_MAP: Record<string, number> = {
  '5x8': 280, '5.06x7.81': 270, '5.25x8': 285, '5.5x8.5': 320,
  '6x9': 350, '6.14x9.21': 360, '6.69x9.61': 400, '7x10': 430,
  '7.44x9.69': 450, '7.5x9.25': 440, '8x10': 500, '8.25x6': 380,
  '8.25x8.25': 420, '8.5x8.5': 430, '8.5x11': 600, '8.27x11.69': 590,
};

export default function PageEditor() {
  const { chapters, activeChapterId, kdpSizeId, toc, updateChapterContent } = useBookStore();
  const activeChapter = chapters.find(c => c.id === activeChapterId);
  const size = getKDPSize(kdpSizeId);
  const prevIdRef = useRef<string | null>(null);

  const isRecipePage = activeChapter?.type === 'recipe-page';
  const isTOC = activeChapter?.type === 'toc';

  const pageW = size.widthIn  * PX_PER_INCH * SCALE;
  const pageH = size.heightIn * PX_PER_INCH * SCALE;

  const totalWords = chapters.reduce((s, c) => {
    const d = document.createElement('div');
    d.innerHTML = c.content;
    return s + (d.textContent || '').split(/\s+/).filter(Boolean).length;
  }, 0);
  const wpp = WORDS_PER_PAGE_MAP[kdpSizeId] ?? 350;
  const pageCount = Math.max(24, Math.ceil(totalWords / wpp));

  const insidePx  = getInsideMarginIn(pageCount) * PX_PER_INCH * SCALE;
  const outsidePx = OUTSIDE_MARGIN_IN * PX_PER_INCH * SCALE;
  const topPx     = TOP_MARGIN_IN     * PX_PER_INCH * SCALE;
  const bottomPx  = BOTTOM_MARGIN_IN  * PX_PER_INCH * SCALE;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({ placeholder: 'Inizia a scrivere il tuo capitolo...' }),
    ],
    content: activeChapter?.content ?? '',
    onUpdate: ({ editor: e }) => {
      if (activeChapterId && !isTOC && !isRecipePage) {
        updateChapterContent(activeChapterId, e.getHTML());
      }
    },
  });

  // Sync editor when switching chapters
  useEffect(() => {
    if (!editor || !activeChapterId) return;
    if (activeChapterId === prevIdRef.current) return;
    prevIdRef.current = activeChapterId;

    const chapter = chapters.find(c => c.id === activeChapterId);
    if (!chapter) return;

    if (chapter.type === 'toc') {
      editor.commands.setContent(renderTOCHtml(toc), false);
      editor.setEditable(false);
    } else if (chapter.type === 'recipe-page') {
      editor.commands.setContent('', false);
      editor.setEditable(false);
    } else {
      editor.commands.setContent(chapter.content || '', false);
      editor.setEditable(true);
    }
  }, [activeChapterId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-render TOC when it changes
  useEffect(() => {
    if (!editor || activeChapter?.type !== 'toc') return;
    editor.commands.setContent(renderTOCHtml(toc), false);
  }, [toc]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!activeChapterId || chapters.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-100">
        <div className="text-center">
          <BookOpen size={48} className="text-gray-200 mx-auto mb-4" />
          <p className="text-gray-400 text-sm">Nessun libro aperto.</p>
          <p className="text-gray-300 text-xs mt-1">Clicca <strong>Nuovo Libro</strong> per iniziare.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-200">
      {/* Toolbar — not shown for recipe or TOC pages */}
      {!isTOC && !isRecipePage && <EditorToolbar editor={editor} />}

      {/* Notice bars */}
      {isTOC && (
        <div className="no-print flex items-center gap-2 px-4 py-2 bg-blue-50 border-b border-blue-100 text-xs text-blue-600">
          <span>📋</span>
          <span>L'indice si aggiorna automaticamente da H1/H2. Non modificabile direttamente.</span>
        </div>
      )}
      {isRecipePage && (
        <div className="no-print flex items-center gap-2 px-4 py-2 bg-amber-50 border-b border-amber-100 text-xs text-amber-700">
          <span>🍳</span>
          <span>Pagina ricette — usa il pannello a destra per modificare contenuti e caricare le foto.</span>
        </div>
      )}

      {/* Canvas */}
      <div className="flex-1 overflow-auto p-8 flex justify-center">
        <div
          className="print-page bg-white shadow-xl relative"
          style={{
            width:         pageW,
            minHeight:     pageH,
            paddingTop:    topPx,
            paddingBottom: bottomPx,
            paddingLeft:   insidePx,
            paddingRight:  outsidePx,
          }}
        >
          {/* Margin guides */}
          <div
            className="no-print absolute inset-0 pointer-events-none"
            style={{
              boxShadow: `inset ${insidePx}px ${topPx}px ${outsidePx}px ${bottomPx}px rgba(99,102,241,0.04)`,
              border: '1px dashed rgba(99,102,241,0.12)',
            }}
          />

          {/* Page size badge */}
          <div className="no-print absolute top-2 right-2 text-[9px] text-gray-300 font-mono">
            {size.widthIn}" × {size.heightIn}"
          </div>

          {/* Content: recipe view OR tiptap editor */}
          {isRecipePage ? (
            <RecipePageView content={activeChapter?.content ?? ''} />
          ) : activeChapter?.type === 'title-page' ? (
            <div className="title-page-mode" style={{ minHeight: pageH - topPx - bottomPx }}>
              <EditorContent editor={editor} />
            </div>
          ) : (
            <EditorContent editor={editor} />
          )}

          {/* Page footer */}
          <div
            className="no-print absolute bottom-2 left-0 right-0 flex justify-center"
            style={{ paddingLeft: insidePx, paddingRight: outsidePx }}
          >
            <span className="text-[9px] text-gray-300">— pagina —</span>
          </div>
        </div>
      </div>
    </div>
  );
}
