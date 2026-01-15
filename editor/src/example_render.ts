import fs from 'fs';
import exampleTemplate from '../../../templates/seed/example_recipe_template.json';
import { Recipe } from './models';
import { mapRecipeToPage } from './mapper';
import { renderToHtml } from './renderer';

function uuidv4() { return '22222222-2222-4fff-8fff-222222222222'; }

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
  const template = { ...exampleTemplate, id: exampleTemplate.id || 'tpl-1', createdAt: new Date().toISOString() } as any;
  const page = mapRecipeToPage(template, sampleRecipe, { order: 1 });
  const html = renderToHtml(page, template, { zoom: 1, showGuides: true });

  const outDir = './editor/demo';
  try { fs.mkdirSync(outDir, { recursive: true }); } catch (e) {}
  const outPath = outDir + '/rendered_page.html';
  fs.writeFileSync(outPath, html, 'utf8');
  console.log('Wrote demo to', outPath);
}

run().catch(err=>{ console.error(err); process.exit(1); });
