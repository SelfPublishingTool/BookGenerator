import { useRef, useState } from 'react';
import { Camera, ChevronDown, ChevronUp, Sparkles, Image, Loader } from 'lucide-react';
import type { Recipe, RecipePageData } from '../types/recipe';
import { parseRecipePage } from '../types/recipe';
import { useBookStore } from '../store/bookStore';
import { useSettingsStore } from '../store/settingsStore';
import { generateRecipeData, generateRecipeImage } from '../services/aiService';

interface RecipeEditorProps {
  chapterId: string;
}

function ImageUploader({
  dataUrl,
  onChange,
}: {
  dataUrl: string;
  onChange: (url: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => onChange(ev.target?.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      onClick={() => ref.current?.click()}
      className="relative cursor-pointer rounded-lg overflow-hidden border-2 border-dashed border-gray-200 hover:border-amber-400 transition-colors group"
      style={{ height: 100 }}
    >
      {dataUrl ? (
        <>
          <img src={dataUrl} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Camera size={18} className="text-white" />
            <span className="text-white text-xs ml-1">Cambia foto</span>
          </div>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-amber-50 hover:bg-amber-100 transition-colors">
          <Camera size={20} className="text-amber-400 mb-1" />
          <span className="text-xs text-amber-500 font-medium">Carica foto</span>
          <span className="text-[10px] text-amber-400">JPG, PNG (alta qualità)</span>
        </div>
      )}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={handleFile} />
    </div>
  );
}

function RecipeForm({
  recipe,
  index,
  onUpdate,
}: {
  recipe: Partial<Recipe>;
  index: 0 | 1;
  onUpdate: (index: 0 | 1, field: keyof Recipe, value: string | string[]) => void;
}) {
  const [open, setOpen] = useState(index === 0);
  const [loadingText, setLoadingText] = useState(false);
  const [loadingImg, setLoadingImg] = useState(false);
  const [aiError, setAiError] = useState('');
  const label = `Ricetta ${index + 1}`;

  const { brief, chapters } = useBookStore();
  const { anthropicKey, openaiKey } = useSettingsStore();

  const field = (f: keyof Recipe, val: string | string[]) => onUpdate(index, f, val);
  const lines = (arr: string[] | undefined) => (arr ?? []).join('\n');
  const fromLines = (s: string) => s.split('\n').map(l => l.trim()).filter(Boolean);

  const handleGenerateText = async () => {
    if (!anthropicKey) { setAiError('Claude API key mancante — vai in Impostazioni.'); return; }
    const name = recipe.name?.trim() || 'Ricetta';
    setLoadingText(true);
    setAiError('');
    try {
      const data = await generateRecipeData(anthropicKey, brief, chapters, name);
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined) onUpdate(index, k as keyof Recipe, v as string | string[]);
      });
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'Errore generazione testo');
    } finally {
      setLoadingText(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!openaiKey) { setAiError('OpenAI API key mancante — vai in Impostazioni.'); return; }
    const name = recipe.name?.trim() || 'Ricetta';
    setLoadingImg(true);
    setAiError('');
    try {
      const url = await generateRecipeImage(openaiKey, name, recipe.description ?? '');
      onUpdate(index, 'imageDataUrl', url);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'Errore generazione immagine');
    } finally {
      setLoadingImg(false);
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      {/* Accordion header */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <span className="text-xs font-bold text-gray-700">{label}: {recipe.name || '—'}</span>
        {open ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
      </button>

      {open && (
        <div className="p-3 space-y-3">

          {/* AI buttons */}
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleGenerateText}
              disabled={loadingText}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-[11px] font-semibold transition-colors disabled:opacity-50"
            >
              {loadingText ? <Loader size={11} className="animate-spin" /> : <Sparkles size={11} />}
              {loadingText ? 'Generando...' : 'Genera ricetta AI'}
            </button>
            <button
              type="button"
              onClick={handleGenerateImage}
              disabled={loadingImg}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-600 text-[11px] font-semibold transition-colors disabled:opacity-50"
            >
              {loadingImg ? <Loader size={11} className="animate-spin" /> : <Image size={11} />}
              {loadingImg ? 'Generando...' : 'Genera foto AI'}
            </button>
          </div>
          {aiError && (
            <p className="text-[10px] text-red-500 bg-red-50 rounded px-2 py-1">{aiError}</p>
          )}

          {/* Image */}
          <ImageUploader
            dataUrl={recipe.imageDataUrl ?? ''}
            onChange={v => field('imageDataUrl', v)}
          />

          {/* Name */}
          <div>
            <label className="block text-[10px] text-gray-500 mb-1 font-medium">Nome ricetta</label>
            <input
              value={recipe.name ?? ''}
              onChange={e => field('name', e.target.value)}
              className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
              placeholder="Es: Risotto ai Funghi"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[10px] text-gray-500 mb-1 font-medium">Descrizione breve</label>
            <textarea
              value={recipe.description ?? ''}
              onChange={e => field('description', e.target.value)}
              rows={2}
              className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
              placeholder="Breve descrizione del piatto..."
            />
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-gray-500 mb-1 font-medium">Porzioni</label>
              <input
                value={recipe.servings ?? ''}
                onChange={e => field('servings', e.target.value)}
                className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
                placeholder="4"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-500 mb-1 font-medium">Calorie</label>
              <input
                value={recipe.calories ?? ''}
                onChange={e => field('calories', e.target.value)}
                className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
                placeholder="320"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-500 mb-1 font-medium">Prep (minuti)</label>
              <input
                value={recipe.prepTime ?? ''}
                onChange={e => field('prepTime', e.target.value)}
                className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
                placeholder="15"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-500 mb-1 font-medium">Cottura (minuti)</label>
              <input
                value={recipe.cookTime ?? ''}
                onChange={e => field('cookTime', e.target.value)}
                className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
                placeholder="30"
              />
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-[10px] text-gray-500 mb-1 font-medium">Difficoltà</label>
            <select
              value={recipe.difficulty ?? 'Facile'}
              onChange={e => field('difficulty', e.target.value)}
              className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="Facile">★★☆ Facile</option>
              <option value="Medio">★★★ Medio</option>
              <option value="Difficile">★★★ Difficile</option>
            </select>
          </div>

          {/* Ingredients */}
          <div>
            <label className="block text-[10px] text-gray-500 mb-1 font-medium">
              Ingredienti <span className="text-gray-400 font-normal">(uno per riga)</span>
            </label>
            <textarea
              value={lines(recipe.ingredients)}
              onChange={e => field('ingredients', fromLines(e.target.value))}
              rows={5}
              className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none font-mono"
              placeholder={"200g farina\n3 uova\n100ml latte\n50g burro"}
            />
          </div>

          {/* Instructions */}
          <div>
            <label className="block text-[10px] text-gray-500 mb-1 font-medium">
              Istruzioni <span className="text-gray-400 font-normal">(un passo per riga)</span>
            </label>
            <textarea
              value={lines(recipe.instructions)}
              onChange={e => field('instructions', fromLines(e.target.value))}
              rows={5}
              className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none font-mono"
              placeholder={"Preriscalda il forno a 180°C.\nMescola gli ingredienti secchi.\nAggiungi le uova e mescola."}
            />
          </div>

          {/* Tips */}
          <div>
            <label className="block text-[10px] text-gray-500 mb-1 font-medium">Consiglio dello chef (opzionale)</label>
            <input
              value={recipe.tips ?? ''}
              onChange={e => field('tips', e.target.value)}
              className="w-full text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
              placeholder="Aggiungi un pizzico di noce moscata..."
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function RecipeEditor({ chapterId }: RecipeEditorProps) {
  const { chapters, updateChapterContent } = useBookStore();
  const chapter = chapters.find(c => c.id === chapterId);

  if (!chapter) return null;

  const data = parseRecipePage(chapter.content);

  const handleUpdate = (index: 0 | 1, field: keyof Recipe, value: string | string[]) => {
    const recipes: RecipePageData['recipes'] = [
      { ...data.recipes[0] },
      { ...data.recipes[1] },
    ];
    recipes[index] = { ...recipes[index], [field]: value };
    updateChapterContent(chapterId, JSON.stringify({ recipes }));
  };

  return (
    <aside className="no-print w-72 border-l border-gray-200 bg-white flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-100 bg-amber-50">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-lg">🍳</span>
          <span className="text-sm font-semibold text-gray-800">Editor Ricette</span>
        </div>
        <p className="text-[10px] text-amber-600">2 ricette per pagina · Preview in tempo reale</p>
      </div>

      {/* Forms */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <RecipeForm
          recipe={data.recipes[0] ?? {}}
          index={0}
          onUpdate={handleUpdate}
        />
        <RecipeForm
          recipe={data.recipes[1] ?? {}}
          index={1}
          onUpdate={handleUpdate}
        />
      </div>

      {/* KDP hint */}
      <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
        <p className="text-[9px] text-gray-400 leading-relaxed">
          📸 Immagini consigliate: <strong>minimo 300 DPI</strong>, rapporto 3:1 (larghezza × altezza). JPG o PNG.
        </p>
      </div>
    </aside>
  );
}

