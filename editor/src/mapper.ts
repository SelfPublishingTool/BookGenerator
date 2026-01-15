import { Template, Recipe, Page, PageElement, PageElementBase, AssetRef } from './models';
import validateTemplateForRecipe, { ValidationError, ValidationResult } from './validator';

function deterministicId(seed: string) {
  // Browser-safe FNV-1a based 32-hex generator (deterministic)
  function fnv1a(str: string) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  const parts = [fnv1a(seed), fnv1a(seed + '#'), fnv1a(seed + '$'), fnv1a(seed + '%')];
  const hex = parts.map((n) => n.toString(16).padStart(8, '0')).join('');
  const s = hex.slice(0, 32);
  return `${s.slice(0,8)}-${s.slice(8,12)}-${s.slice(12,16)}-${s.slice(16,20)}-${s.slice(20,32)}`;
}

function formatIngredients(ingredients: any[]) {
  return ingredients.map((ing) => (ing.raw ? ing.raw : `${ing.quantity ?? ''} ${ing.unit ?? ''} ${ing.name}`.trim())).join('\n');
}

function formatDirections(directions: any[]) {
  return directions.map((d) => `${d.step}. ${d.text}`).join('\n');
}

function formatMeta(meta: any) {
  if (!meta) return '';
  const parts: string[] = [];
  if (meta.yield) parts.push(`Yield: ${meta.yield}`);
  if (meta.prepTime) parts.push(`Prep: ${meta.prepTime}`);
  if (meta.cookTime) parts.push(`Cook: ${meta.cookTime}`);
  if (meta.cost) parts.push(`Cost: ${meta.cost}`);
  return parts.join(' • ');
}

export function mapRecipeToPage(
  template: Template,
  recipe: Recipe,
  opts?: { order?: number; allowFallbackImages?: boolean }
): Page {
  const v = validateTemplateForRecipe(template, recipe) as ValidationResult;
  let imageFallbackNeeded = false;
  if (!v.valid) {
    // if only image-related errors and fallback requested, allow mapping to continue
    const imageErrors = v.errors.filter((e: ValidationError) => e.code === 'MISSING_IMAGE_FOR_SECTION');
    const otherErrors = v.errors.filter((e: ValidationError) => e.code !== 'MISSING_IMAGE_FOR_SECTION');
    if (opts?.allowFallbackImages && otherErrors.length === 0 && imageErrors.length > 0) {
      imageFallbackNeeded = true;
      // continue but attach a warning to the result later via thrown object if caller wants
    } else {
      const err = new Error('Template/Recipe validation failed');
      (err as any).details = v.errors;
      throw err;
    }
  }

  const pageId = deterministicId(`page:${template.id}:${recipe.id}:${opts?.order ?? 0}`);

  const elements: PageElement[] = template.sections.map((sec, secIndex) => {
    const baseId = deterministicId(`elem:${pageId}:${sec.id || sec.key}:${secIndex}`);
    const secBounds = (sec as any).bounds || (sec as any).position || { x: 0, y: 0, width: 120, height: 80 };
    const base: PageElementBase = {
      id: baseId,
      sectionKey: sec.key,
      bounds: secBounds,
    };
    if (sec.type === 'image') {
      const meta: any = recipe.meta || {};
      const assetId = meta.imageAssetId || meta.headerImageId || (meta.image && meta.image.id);
      if (!assetId) {
        if (opts?.allowFallbackImages || imageFallbackNeeded) {
          const placeholderDataUri = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="180"><rect width="100%" height="100%" fill="%23e5e7eb"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23374151" font-size="18">Image</text></svg>';
          const asset: AssetRef = { id: 'placeholder-image', url: placeholderDataUri } as AssetRef;
          return { ...base, content: { type: 'image', asset } } as PageElement;
        }
        return { ...base, content: { type: 'image', asset: { id: '', url: '' } as AssetRef } } as PageElement;
      }
      const asset: AssetRef = { id: assetId } as AssetRef;
      return { ...base, content: { type: 'image', asset } } as PageElement;
    }

    // Ingredients -> emit group with one child per ingredient
    if (sec.key === 'ingredients') {
      const items = recipe.ingredients || [];
      const count = Math.max(1, items.length);
      const childHeight = Math.max(18, Math.floor(secBounds.height / count));
      const children: PageElement[] = items.map((ing, i) => {
        const childId = deterministicId(`elem:${baseId}:ing:${i}`);
        const bounds = {
          x: secBounds.x,
          y: secBounds.y + i * childHeight,
          width: secBounds.width,
          height: childHeight,
        };
        return {
          id: childId,
          sectionKey: sec.key,
          bounds,
          content: { type: 'text', value: ing.raw ? ing.raw : `${ing.quantity ?? ''} ${ing.unit ?? ''} ${ing.name}`.trim() },
        } as PageElement;
      });
      return { ...base, content: { type: 'group', children } } as PageElement;
    }

    // Directions -> emit group with one child per step
    if (sec.key === 'directions') {
      const items = recipe.directions || [];
      const count = Math.max(1, items.length);
      const childHeight = Math.max(18, Math.floor(secBounds.height / count));
      const children: PageElement[] = items.map((step, i) => {
        const childId = deterministicId(`elem:${baseId}:step:${i}`);
        const bounds = {
          x: secBounds.x,
          y: secBounds.y + i * childHeight,
          width: secBounds.width,
          height: childHeight,
        };
        return {
          id: childId,
          sectionKey: sec.key,
          bounds,
          content: { type: 'text', value: `${step.step}. ${step.text}` },
        } as PageElement;
      });
      return { ...base, content: { type: 'group', children } } as PageElement;
    }

    if (sec.type === 'group') {
      const text = `${recipe.title}\n${formatMeta(recipe.meta)}`.trim();
      const childId = deterministicId(`elem:${baseId}:child:0`);
      const child: PageElement = { id: childId, sectionKey: sec.key, bounds: secBounds, content: { type: 'text', value: text } } as PageElement;
      return { ...base, content: { type: 'group', children: [child] } } as PageElement;
    }

    // default text mapping based on well-known keys
    let textValue = '';
    switch (sec.key) {
      case 'title':
        textValue = recipe.title;
        break;
      case 'subtitle':
        textValue = recipe.subtitle || '';
        break;
      case 'meta':
        textValue = formatMeta(recipe.meta || {});
        break;
      case 'nutrition':
        textValue = recipe.nutrition ? Object.entries(recipe.nutrition).map(([k, v]) => `${k}: ${v}`).join('\n') : '';
        break;
      default:
        if (typeof (recipe as any)[sec.key] === 'string') textValue = (recipe as any)[sec.key];
        break;
    }

    return { ...base, content: { type: 'text', value: textValue } } as PageElement;
  }).filter((e): e is PageElement => e !== undefined);

  const page: Page = {
    id: pageId,
    type: template.type === 'recipe' ? 'recipe' : 'blank',
    templateId: template.id,
    recipeId: recipe.id,
    elements,
    order: opts?.order ?? 0,
    chapterId: undefined,
    metadata: {},
    createdAt: new Date().toISOString(),
  };

  return page;
}

export default mapRecipeToPage;
