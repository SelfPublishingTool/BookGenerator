import fs from 'fs';
import path from 'path';
import pdfExporter from './pdfExporter';
import exampleTemplate from '../../../templates/seed/example_recipe_template.json';
import exampleRecipe from '../../editor/src/example_data_sample.json';

async function run() {
  // NOTE: this example expects a sample recipe JSON and optional asset bytes; adjust as needed
  const pages = [];
  const template = { ...exampleTemplate, id: exampleTemplate.id || 'tpl-1', createdAt: new Date().toISOString() } as any;

  // naive: assume exampleRecipe is a single recipe
  const recipe = exampleRecipe as any;
  // build page using editor mapper indirectly by creating a dummy page or requiring mapRecipeToPage here
  // For this example we skip mapping and show how to call exporter with an already-built page

  // placeholder: load an image asset if present
  const assets: any = {};
  try {
    const imgPath = path.resolve(__dirname, '../../editor/sample_asset.png');
    if (fs.existsSync(imgPath)) {
      const bytes = fs.readFileSync(imgPath);
      assets['sample'] = { bytes: new Uint8Array(bytes), mimeType: 'image/png', width: 1200, height: 1800 };
    }
  } catch (e) {}

  const out = await pdfExporter.exportPagesToPdf(pages, template, assets, { kdpSpecId: '6x9', dpi: 300 });
  fs.writeFileSync('out.pdf', Buffer.from(out));
  console.log('wrote out.pdf');
}

run().catch(console.error);
