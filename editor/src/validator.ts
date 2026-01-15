import { Template, Recipe } from './models';

export type ValidationError = {
  message: string;
  code?: string; // machine-readable code
  sectionId?: string; // template section id related to the error
  suggestion?: string; // short remediation hint
};

export type ValidationResult = { valid: true } | { valid: false; errors: ValidationError[] };

const REQUIRED_RECIPE_KEYS = ['title', 'ingredients', 'directions'];

function hasSectionKey(template: Template, key: string) {
  return template.sections.some((s) => s.key === key);
}

export function validateTemplateForRecipe(template: Template, recipe: Recipe): ValidationResult {
  const errors: ValidationError[] = [];

  // Core checks: when template expects common recipe parts, ensure recipe has them
  if (hasSectionKey(template, 'title') && (!recipe.title || recipe.title.trim() === '')) {
    errors.push({
      message: 'Template requires a title but recipe.title is empty',
      code: 'MISSING_TITLE',
      suggestion: 'Provide a non-empty `recipe.title`',
    });
  }

  if (hasSectionKey(template, 'ingredients') && (!Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0)) {
    errors.push({
      message: 'Template requires ingredients but recipe.ingredients is empty',
      code: 'MISSING_INGREDIENTS',
      suggestion: 'Add at least one ingredient to `recipe.ingredients`',
    });
  }

  if (hasSectionKey(template, 'directions') && (!Array.isArray(recipe.directions) || recipe.directions.length === 0)) {
    errors.push({
      message: 'Template requires directions but recipe.directions is empty',
      code: 'MISSING_DIRECTIONS',
      suggestion: 'Add step objects to `recipe.directions`',
    });
  }

  // Image sections require a reference in recipe.meta (strict)
  const imageSections = template.sections.filter((s) => s.type === 'image' || s.key === 'image');
  for (const s of imageSections) {
    const hasImage = Boolean(
      recipe.meta && (recipe.meta.imageAssetId || recipe.meta.image || recipe.meta.headerImageId)
    );
    if (!hasImage) {
      errors.push({
        message: `Template has image section '${s.id}' but recipe has no image reference in recipe.meta`,
        code: 'MISSING_IMAGE_FOR_SECTION',
        sectionId: s.id,
        suggestion: 'Add `recipe.meta.imageAssetId` or `recipe.meta.headerImageId` referring to an uploaded asset',
      });
    }
  }

  // If nutrition slot present, ensure nutrition object at least exists (warn => treat as error to be strict)
  if (hasSectionKey(template, 'nutrition') && !recipe.nutrition) {
    errors.push({
      message: 'Template includes nutrition section but recipe.nutrition is missing',
      code: 'MISSING_NUTRITION',
      suggestion: 'Provide a `recipe.nutrition` object or remove the nutrition section from the template',
    });
  }

  // Additional strictness: ensure required keys present in template map to recipe fields
  for (const key of REQUIRED_RECIPE_KEYS) {
    if (hasSectionKey(template, key)) {
      // checks above covered these; placeholder for future expansion
    }
  }

  return errors.length === 0 ? { valid: true } : { valid: false, errors };
}

export default validateTemplateForRecipe;
