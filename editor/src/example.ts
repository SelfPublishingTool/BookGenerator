import exampleTemplate from '../../../templates/seed/example_recipe_template.json';
import { Recipe } from './models';
import { validateTemplateForRecipe } from './validator';
import { mapRecipeToPage } from './mapper';

function uuidv4() {
  return '11111111-1111-4fff-8fff-111111111111';
}

const sampleRecipe: Recipe = {
  id: uuidv4(),
  title: 'Classic Tomato Pasta',
  subtitle: 'A quick weeknight dinner',
  meta: { yield: '2 servings', prepTime: '10 min', cookTime: '15 min' },
  ingredients: [
    { id: 'ing-1', raw: '200g spaghetti', name: 'spaghetti', quantity: '200', unit: 'g' },
    { id: 'ing-2', raw: '2 tbsp olive oil', name: 'olive oil', quantity: '2', unit: 'tbsp' }
  ],
  directions: [
    { step: 1, text: 'Boil salted water.' },
    { step: 2, text: 'Cook pasta until al dente.' }
  ],
  nutrition: { calories: 450 },
  notes: 'Serve hot with grated cheese.',
  source: 'manual',
  createdAt: new Date().toISOString()
};

async function run() {
  // exampleTemplate is JSON; ensure it has an id and createdAt
  const template = { ...exampleTemplate, id: exampleTemplate.id || 'tpl-1', createdAt: new Date().toISOString() };

  const v = validateTemplateForRecipe(template as any, sampleRecipe);
  if (!v.valid) {
    console.error('Validation failed:', v.errors);
    process.exit(1);
  }

  const page = mapRecipeToPage(template as any, sampleRecipe);
  // basic checks: ensure ingredients and directions are groups with children
  const ingredientsSection = (template.sections || []).find((s: any) => s.key === 'ingredients');
  const directionsSection = (template.sections || []).find((s: any) => s.key === 'directions');

  const ingredientsElem = page.elements.find((e) => e.sectionKey === 'ingredients');
  const directionsElem = page.elements.find((e) => e.sectionKey === 'directions');

  if (ingredientsSection && (!ingredientsElem || (ingredientsElem as any).content.type !== 'group')) {
    console.error('Ingredients not emitted as group', { ingredientsElem });
    process.exit(1);
  }

  if (directionsSection && (!directionsElem || (directionsElem as any).content.type !== 'group')) {
    console.error('Directions not emitted as group', { directionsElem });
    process.exit(1);
  }

  console.log('Mapping succeeded. Structured Page preview:');
  console.log(JSON.stringify(page, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
