import type { Recipe, Chapter, Page, Template } from './models';
import { mapRecipeToPage } from './mapper';

type BuildOptions = {
  recipes: Recipe[];
  chapters?: Chapter[];
  template: Template;
};

export function buildBook(opts: BuildOptions): { pages: Page[]; chapters: Chapter[] } {
  const { recipes, chapters = [], template } = opts;

  // map recipe id -> page
  const pages: Page[] = recipes.map((r, i) => {
    const p = mapRecipeToPage(template, r, { order: i });
    return p;
  });

  // build chapter mapping: original chapters likely reference recipe ids in pageIds
  // create a copy of chapters and replace recipe ids with generated page ids while preserving order
  const recipeIdToPageId = new Map<string, string>();
  for (const p of pages) {
    if (p.recipeId) recipeIdToPageId.set(p.recipeId, p.id);
  }

  const outChapters: Chapter[] = chapters.map((c) => {
    const cp: Chapter = { ...c, pageIds: [] } as Chapter;
    if (Array.isArray(c.pageIds)) {
      for (const rid of c.pageIds) {
        const pid = recipeIdToPageId.get(rid);
        if (pid) cp.pageIds.push(pid);
      }
    }
    return cp;
  });

  // assign chapterId on pages where applicable
  for (const p of pages) {
    let assigned: string | undefined = undefined;
    for (const c of outChapters) {
      if (c.pageIds && c.pageIds.includes(p.id)) {
        assigned = c.id;
        break;
      }
    }
    if (assigned) p.chapterId = assigned;
  }

  return { pages, chapters: outChapters };
}

export default buildBook;
