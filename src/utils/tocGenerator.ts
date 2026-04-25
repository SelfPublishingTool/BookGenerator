import type { Chapter, TOCItem } from '../types/book';
import { parseRecipePage } from '../types/recipe';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim() || 'heading';
}

export function countWords(html: string): number {
  const div = document.createElement('div');
  div.innerHTML = html;
  return (div.textContent || '').trim().split(/\s+/).filter(Boolean).length;
}

export function estimateTotalPages(chapters: Chapter[], wordsPerPage: number): number {
  const total = chapters.reduce((sum, c) => sum + countWords(c.content), 0);
  return Math.max(24, Math.ceil(total / wordsPerPage));
}

export function generateTOC(chapters: Chapter[], wordsPerPage = 350): TOCItem[] {
  const toc: TOCItem[] = [];
  let cumulativeWords = 0;

  const sorted = [...chapters].sort((a, b) => a.order - b.order);

  for (const chapter of sorted) {
    if (chapter.type === 'toc' || !chapter.content) {
      continue;
    }

    // Recipe pages: add each recipe name as a TOC entry
    if (chapter.type === 'recipe-page') {
      const { recipes } = parseRecipePage(chapter.content);
      recipes.forEach((recipe, i) => {
        const name = recipe.name?.trim();
        if (!name) return;
        const id = `${chapter.id}__recipe-${i}`;
        const pageEstimate = Math.ceil(cumulativeWords / wordsPerPage) + 1;
        toc.push({ id, level: 2, text: name, chapterId: chapter.id, pageEstimate });
      });
      cumulativeWords += 150; // approximate words per recipe page
      continue;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(chapter.content, 'text/html');

    doc.body.querySelectorAll('h1, h2').forEach(heading => {
      const level = heading.tagName === 'H1' ? 1 : 2;
      const text = heading.textContent?.trim() ?? '';
      if (!text) return;

      const id = `${chapter.id}__${slugify(text)}`;
      const pageEstimate = Math.ceil(cumulativeWords / wordsPerPage) + 1;

      toc.push({ id, level, text, chapterId: chapter.id, pageEstimate });
    });

    cumulativeWords += countWords(chapter.content);
  }

  return toc;
}

export function renderTOCHtml(toc: TOCItem[]): string {
  if (!toc.length) return '<p><em>Nessun titolo trovato. Aggiungi intestazioni H1 e H2 nei capitoli.</em></p>';

  const lines = toc.map(item => {
    const indent = item.level === 2 ? 'margin-left:1.5em;' : '';
    return `<p style="${indent}font-family:Georgia,serif;margin:0.3em 0;">
      <span>${item.text}</span>
      <span style="float:right;color:#888;">${item.pageEstimate}</span>
    </p>`;
  });

  return `<h1>Indice</h1>${lines.join('')}`;
}
