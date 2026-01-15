import React from 'react';
import EditorPreview from './components/EditorPreview';
import Inspector from './components/Inspector';
import PageList from './components/PageList';
import { Button } from './ui/shad';
import useExport from './hooks/useExport';
import exampleTemplate from '../../templates/seed/example_recipe_template.json';
import { mapRecipeToPage } from 'editor';
import { EditorProvider } from './state/EditorState';

const sampleRecipe = {
  id: 'sample-recipe-1',
  title: 'Classic Tomato Pasta',
  subtitle: 'A quick weeknight dinner',
  meta: { yield: '2 servings', prepTime: '10 min', cookTime: '15 min', imageAssetId: 'sample-image-1' },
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

const AppInner: React.FC = () => {
  const downloadPdf = useExport();

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <header className="h-14 flex items-center px-4 border-b bg-white">
        <div className="font-semibold">My Book Project</div>
        <div className="ml-auto">
          <Button aria-label="download-pdf" variant="primary" onClick={downloadPdf}>Download PDF</Button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <aside className="w-[280px] border-r bg-white p-3 overflow-auto">
          <h4 className="mt-1 font-medium">Pages</h4>
          <PageList />
        </aside>

        <section className="flex-1 flex items-center justify-center overflow-auto p-6 bg-gray-50">
          <div className="w-full max-w-4xl bg-white shadow-sm rounded-md">
            <EditorPreview />
          </div>
        </section>

        <aside className="w-[320px] border-l bg-white p-4 overflow-auto">
          <Inspector />
        </aside>
      </main>
    </div>
  );
};

export const App: React.FC = () => {
  const template = { ...exampleTemplate, id: exampleTemplate.id || 'tpl-1', createdAt: new Date().toISOString() } as any;
  let page;
  let mapError: Error | null = null;
  try {
    page = mapRecipeToPage(template, sampleRecipe as any, { order: 1, allowFallbackImages: true });
  } catch (err: any) {
    // capture mapping error to render a friendly message instead of crashing the app
    console.error('Failed to map recipe to page', err);
    mapError = err;
    // create a fallback blank page so editor can still mount
    page = { id: 'fallback-page', type: 'blank', templateId: template.id, recipeId: sampleRecipe.id, elements: [], order: 0, createdAt: new Date().toISOString() } as any;
  }

  return (
    <EditorProvider initialPages={[page]} initialTemplate={template}>
      {mapError ? (
        <div style={{ padding: 16 }}>
          <h3>Template / Recipe Error</h3>
          <pre style={{ whiteSpace: 'pre-wrap', color: '#b91c1c' }}>{String(mapError.message || mapError)}</pre>
          <p style={{ color: '#374151' }}>The editor has mounted with a fallback page. Fix the recipe or template to proceed.</p>
          <AppInner />
        </div>
      ) : (
        <AppInner />
      )}
    </EditorProvider>
  );
};

export default App;
