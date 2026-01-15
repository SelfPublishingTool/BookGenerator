import JSZip from 'jszip';
import { XMLParser } from 'fast-xml-parser';
import type { Recipe, Chapter, Ingredient, DirectionStep, UUID } from './models';

function genId(prefix = ''): UUID {
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

type Paragraph = { text: string; style?: string; isList?: boolean };

async function extractDocumentXml(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const file = zip.file('word/document.xml');
  if (!file) throw new Error('document.xml not found in docx');
  return await file.async('text');
}

function collectParagraphsFromXml(xml: string): Paragraph[] {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
  const obj = parser.parse(xml);
  // navigate w:document -> w:body -> w:p
  const body = obj['w:document']?.['w:body'];
  if (!body) return [];
  const parasRaw = body['w:p'] ? (Array.isArray(body['w:p']) ? body['w:p'] : [body['w:p']]) : [];

  const paragraphs: Paragraph[] = parasRaw.map((p: any) => {
    // style
    const pPr = p['w:pPr'];
    let style: string | undefined = undefined;
    if (pPr && pPr['w:pStyle'] && pPr['w:pStyle']['@_w:val']) style = String(pPr['w:pStyle']['@_w:val']);

    // collect text runs
    let text = '';
    if (p['w:r']) {
      const runs = Array.isArray(p['w:r']) ? p['w:r'] : [p['w:r']];
      for (const r of runs) {
        if (r['w:t']) text += (typeof r['w:t'] === 'string' ? r['w:t'] : (r['w:t']['#text'] || ''));
        else if (r['w:tab']) text += '\t';
      }
    }
    // also handle simple w:t under other structures
    if (!text && p['w:fldSimple'] && p['w:fldSimple']['w:t']) text = p['w:fldSimple']['w:t'];

    text = (text || '').trim();

    const isList = !!(pPr && (pPr['w:numPr'] || p['w:numId']));

    return { text, style, isList } as Paragraph;
  }).filter((p: Paragraph) => p.text && p.text.length > 0);

  return paragraphs;
}

function chunkToRecipesAndChapters(paragraphs: Paragraph[]) {
  const chapters: Chapter[] = [];
  const recipes: Recipe[] = [];

  let currentChapter: Chapter | null = null;
  let currentRecipe: Recipe | null = null;
  let recipeSection: 'body' | 'ingredients' | 'directions' | 'notes' | null = null;

  const flushRecipe = () => {
    if (currentRecipe) {
      // finalize directions ordering
      currentRecipe.directions = (currentRecipe.directions || []).map((d, i) => ({ step: i + 1, text: d.text } as DirectionStep));
      recipes.push(currentRecipe);
      if (currentChapter) currentChapter.pageIds = currentChapter.pageIds || [];
      currentRecipe = null;
      recipeSection = null;
    }
  };

  for (const p of paragraphs) {
    const txt = p.text.trim();
    const up = txt.toUpperCase();

    // Heading 1 -> new chapter
    if (p.style && p.style.toLowerCase().includes('heading1') || up.startsWith('CHAPTER') || p.style === 'Title') {
      flushRecipe();
      currentChapter = {
        id: genId('chap'),
        title: txt || 'Chapter',
        order: chapters.length + 1,
        pageIds: [],
        createdAt: new Date().toISOString(),
      };
      chapters.push(currentChapter);
      continue;
    }

    // Heading 2 or strong title -> recipe title
    if (p.style && p.style.toLowerCase().includes('heading2') || (p.style && p.style.toLowerCase().includes('heading') && !p.style.toLowerCase().includes('heading1'))) {
      // start new recipe
      flushRecipe();
      currentRecipe = {
        id: genId('rec'),
        title: txt || 'Recipe',
        subtitle: undefined,
        meta: {},
        ingredients: [],
        directions: [],
        createdAt: new Date().toISOString(),
      } as Recipe;
      if (currentChapter) {
        currentChapter.pageIds = currentChapter.pageIds || [];
      }
      recipeSection = 'body';
      continue;
    }

    // explicit section markers
    if (/^ingredients?\b/i.test(txt)) {
      recipeSection = 'ingredients';
      continue;
    }
    if (/^directions?\b|^method\b|^instructions\b/i.test(txt)) {
      recipeSection = 'directions';
      continue;
    }
    if (/^notes?\b/i.test(txt)) {
      recipeSection = 'notes';
      continue;
    }

    // list items likely ingredients or direction steps
    if (p.isList || /^[\-\u2022\*\d+\.]/.test(txt)) {
      if (!currentRecipe) {
        // start an untitled recipe if we see list items without title
        currentRecipe = {
          id: genId('rec'),
          title: 'Recipe',
          subtitle: undefined,
          meta: {},
          ingredients: [],
          directions: [],
          createdAt: new Date().toISOString(),
        } as Recipe;
        recipeSection = 'ingredients';
      }
      if (!recipeSection) recipeSection = 'ingredients';
      if (recipeSection === 'ingredients') {
        const ing: Ingredient = { id: genId('ing'), raw: txt, name: txt, metadata: {} } as Ingredient;
        currentRecipe.ingredients.push(ing);
      } else if (recipeSection === 'directions') {
        currentRecipe.directions.push({ step: currentRecipe.directions.length + 1, text: txt } as DirectionStep);
      }
      continue;
    }

    // paragraph in body may be description or notes
    if (currentRecipe) {
      if (!recipeSection || recipeSection === 'body') {
        // append to notes or subtitle
        if (!currentRecipe.subtitle) currentRecipe.subtitle = txt;
        else currentRecipe.notes = (currentRecipe.notes || '') + '\n' + txt;
      } else if (recipeSection === 'ingredients') {
        const ing: Ingredient = { id: genId('ing'), raw: txt, name: txt, metadata: {} } as Ingredient;
        currentRecipe.ingredients.push(ing);
      } else if (recipeSection === 'directions') {
        currentRecipe.directions.push({ step: currentRecipe.directions.length + 1, text: txt } as DirectionStep);
      }
      continue;
    }

    // otherwise ignore or treat as free text; could be chapter subtitle
    if (currentChapter && !currentRecipe) {
      // append to chapter title if short
      if (txt.length < 120 && !currentChapter.title) currentChapter.title = txt;
    }
  }

  // flush final recipe
  flushRecipe();

  // assign recipes to chapters by simple ordering: recipes that appeared after a chapter header belong to it
  // This simplistic approach: iterate through paragraphs again and track which recipe index appears under which chapter.
  let chapIdx = -1;
  let recIdx = -1;
  const paraToRecipe: Array<{ chapter?: number; recipe?: number }> = [];

  for (const p of paragraphs) {
    const txt = p.text.trim();
    if (p.style && p.style.toLowerCase().includes('heading1') || txt.toUpperCase().startsWith('CHAPTER') || p.style === 'Title') {
      chapIdx++;
      recIdx = -1;
      continue;
    }
    if (p.style && p.style.toLowerCase().includes('heading2') || (p.style && p.style.toLowerCase().includes('heading') && !p.style.toLowerCase().includes('heading1'))) {
      recIdx++;
      // ensure chapter exists for chapIdx
      if (chapIdx >= 0 && chapIdx < chapters.length) {
        const chap = chapters[chapIdx];
        chap.pageIds = chap.pageIds || [];
        const recipe = recipes[recIdx >= 0 ? recIdx : 0];
        if (recipe && !chap.pageIds.includes(recipe.id)) chap.pageIds.push(recipe.id);
      }
      continue;
    }
  }

  return { chapters, recipes };
}

export async function parseDocx(buffer: ArrayBuffer): Promise<{ chapters: Chapter[]; recipes: Recipe[] }> {
  const xml = await extractDocumentXml(buffer);
  const paras = collectParagraphsFromXml(xml);
  const res = chunkToRecipesAndChapters(paras);
  return res;
}

export default { parseDocx };
