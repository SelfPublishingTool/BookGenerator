import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BookBrief, Chapter, ChapterType, TOCEntry, TOCItem } from '../types/book';
import { generateTOC, estimateTotalPages } from '../utils/tocGenerator';
import { WORDS_PER_PAGE } from '../data/kdpSizes';
import { defaultRecipePageContent } from '../types/recipe';

function uid(): string {
  return Math.random().toString(36).slice(2, 11);
}

function makeChapter(type: ChapterType, title: string, order: number, content = ''): Chapter {
  return { id: uid(), type, title, content, order };
}

export function buildCopyrightContent(author: string, year = new Date().getFullYear()): string {
  const name = author || 'the Author';
  return `<p style="margin-bottom:1em">© Copyright ${year} by ${name} - All rights reserved.</p>
<p style="margin-bottom:1em">The following book is provided below with the aim of delivering information that is as precise and dependable as possible. However, purchasing this book implies an acknowledgment that both the publisher and the author are not experts in the discussed topics, and any recommendations or suggestions contained herein are solely for entertainment purposes. It is advised that professionals be consulted as needed before acting on any endorsed actions.</p>
<p style="margin-bottom:1em">This statement is considered fair and valid by both the American Bar Association and the Committee of Publishers Association, and it holds legal binding throughout the United States.</p>
<p style="margin-bottom:1em">Moreover, any transmission, duplication, or reproduction of this work, including specific information, will be deemed an illegal act, regardless of whether it is done electronically or in print. This includes creating secondary or tertiary copies of the work or recorded copies, which are only allowed with the express written consent from the Publisher. All additional rights are reserved.</p>
<p style="margin-bottom:1em">The information in the following pages is generally considered to be a truthful and accurate account of facts. As such, any negligence, use, or misuse of the information by the reader will result in actions falling solely under their responsibility. There are no scenarios in which the publisher or the original author can be held liable for any difficulties or damages that may occur after undertaking the information described herein.</p>
<p>Additionally, the information in the following pages is intended solely for informational purposes and should be considered as such. As fitting its nature, it is presented without assurance regarding its prolonged validity or interim quality. Mention of trademarks is done without written consent and should not be construed as an endorsement from the trademark holder.</p>`;
}

function chapterDefaultContent(type: ChapterType, title: string, brief: BookBrief): string {
  switch (type) {
    case 'recipe-page':
      return defaultRecipePageContent();
    case 'intro':
      return `<h1>${title}</h1>${brief.description ? `<p>${brief.description}</p>` : '<p>Scrivi l\'introduzione qui.</p>'}${brief.targetAudience ? `<p>Questo libro è rivolto a: ${brief.targetAudience}.</p>` : ''}`;
    case 'dedication':
      return `<p style="text-align:center"><em>A chi ha creduto in me.</em></p>`;
    case 'appendix':
      return `<h1>${title}</h1><p>Contenuto appendice.</p>`;
    case 'glossary':
      return `<h1>${title}</h1><p><strong>Termine</strong> — Definizione.</p>`;
    case 'bibliography':
      return `<h1>${title}</h1><p>Autore, <em>Titolo</em>, Editore, Anno.</p>`;
    default:
      return `<h1>${title}</h1><p>Inizia a scrivere qui il contenuto. Usa <strong>H1</strong> per il titolo principale e <strong>H2</strong> per i sottotitoli — appariranno automaticamente nell'indice.</p>`;
  }
}

const DEFAULT_BRIEF: BookBrief = {
  title: '',
  subtitle: '',
  author: '',
  genre: '',
  description: '',
  targetAudience: '',
  chapterTitles: [],
};

interface BookStore {
  brief: BookBrief;
  kdpSizeId: string;
  chapters: Chapter[];
  activeChapterId: string | null;
  toc: TOCItem[];
  totalPages: number;
  totalWords: number;
  sidebarMode: 'setup' | 'navigate';

  setBrief: (partial: Partial<BookBrief>) => void;
  setKdpSize: (id: string) => void;
  setSidebarMode: (mode: 'setup' | 'navigate') => void;
  setActiveChapter: (id: string | null) => void;
  addChapter: (type?: ChapterType, title?: string) => void;
  removeChapter: (id: string) => void;
  updateChapterContent: (id: string, content: string) => void;
  updateChapterTitle: (id: string, title: string) => void;
  moveChapterUp: (id: string) => void;
  moveChapterDown: (id: string) => void;
  createBook: (brief: BookBrief, tocEntries: TOCEntry[]) => void;
  refreshTOC: () => void;
}

export const useBookStore = create<BookStore>()(
  persist(
    (set, get) => ({
      brief: DEFAULT_BRIEF,
      kdpSizeId: '6x9',
      chapters: [],
      activeChapterId: null,
      toc: [],
      totalPages: 0,
      totalWords: 0,
      sidebarMode: 'setup',

      setBrief: (partial) =>
        set(state => ({ brief: { ...state.brief, ...partial } })),

      setKdpSize: (id) => set({ kdpSizeId: id }),

      setSidebarMode: (mode) => set({ sidebarMode: mode }),

      setActiveChapter: (id) => set({ activeChapterId: id }),

      addChapter: (type = 'chapter', title = 'Nuovo Capitolo') => {
        const { chapters, brief } = get();
        const content = chapterDefaultContent(type, title, brief);
        const chapter = makeChapter(type, title, chapters.length, content);
        set(state => ({
          chapters: [...state.chapters, chapter],
          activeChapterId: chapter.id,
        }));
        get().refreshTOC();
      },

      removeChapter: (id) => {
        const { chapters, activeChapterId } = get();
        const remaining = chapters
          .filter(c => c.id !== id)
          .map((c, i) => ({ ...c, order: i }));
        const newActive = activeChapterId === id
          ? (remaining.find(c => c.type !== 'toc')?.id ?? null)
          : activeChapterId;
        set({ chapters: remaining, activeChapterId: newActive });
        get().refreshTOC();
      },

      updateChapterContent: (id, content) => {
        set(state => ({
          chapters: state.chapters.map(c => c.id === id ? { ...c, content } : c),
        }));
        get().refreshTOC();
      },

      updateChapterTitle: (id, title) =>
        set(state => ({
          chapters: state.chapters.map(c => c.id === id ? { ...c, title } : c),
        })),

      moveChapterUp: (id) => {
        const { chapters } = get();
        const idx = chapters.findIndex(c => c.id === id);
        if (idx <= 0) return;
        const next = [...chapters];
        [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
        set({ chapters: next.map((c, i) => ({ ...c, order: i })) });
        get().refreshTOC();
      },

      moveChapterDown: (id) => {
        const { chapters } = get();
        const idx = chapters.findIndex(c => c.id === id);
        if (idx < 0 || idx >= chapters.length - 1) return;
        const next = [...chapters];
        [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
        set({ chapters: next.map((c, i) => ({ ...c, order: i })) });
        get().refreshTOC();
      },

      createBook: (brief, tocEntries) => {
        const chaps: Chapter[] = [];
        let order = 0;

        chaps.push(makeChapter('title-page', 'Pagina del Titolo', order++,
          `<h1 style="text-align:center">${brief.title}</h1>` +
          (brief.subtitle ? `<p style="text-align:center"><em>${brief.subtitle}</em></p>` : '') +
          (brief.author ? `<p style="text-align:center">${brief.author}</p>` : '')
        ));

        chaps.push(makeChapter('copyright', 'Copyright', order++,
          buildCopyrightContent(brief.author)
        ));

        chaps.push(makeChapter('toc', 'Indice', order++, ''));

        for (const entry of tocEntries) {
          chaps.push(makeChapter(
            entry.type,
            entry.title,
            order++,
            chapterDefaultContent(entry.type, entry.title, brief)
          ));
        }

        const firstContent = chaps.find(
          c => c.type === 'intro' || c.type === 'chapter' || c.type === 'recipe-page'
        );

        set({
          brief,
          chapters: chaps,
          activeChapterId: firstContent?.id ?? chaps[0]?.id ?? null,
          sidebarMode: 'navigate',
        });
        get().refreshTOC();
      },

      refreshTOC: () => {
        const { chapters, kdpSizeId } = get();
        const wpp = WORDS_PER_PAGE[kdpSizeId] ?? 350;
        const sorted = [...chapters].sort((a, b) => a.order - b.order);
        const toc = generateTOC(sorted, wpp);
        const totalPages = estimateTotalPages(sorted, wpp);
        const totalWords = sorted.reduce((s, c) => {
          const div = document.createElement('div');
          div.innerHTML = c.content;
          return s + (div.textContent || '').trim().split(/\s+/).filter(Boolean).length;
        }, 0);
        set({ toc, totalPages, totalWords });
      },
    }),
    { name: 'kdp-book-store-v2' }
  )
);
