import { Camera, Clock, Flame, Users } from 'lucide-react';
import type { Recipe } from '../types/recipe';
import { parseRecipePage } from '../types/recipe';

const DIFF_STARS: Record<string, React.ReactNode> = {
  'Facile':     <><span className="text-amber-400">★★</span><span className="text-gray-200">★</span></>,
  'Medio':      <><span className="text-amber-400">★★★</span></>,
  'Difficile':  <><span className="text-amber-400">★★★</span></>,
};

function RecipeCard({ recipe, index }: { recipe: Partial<Recipe>; index: number }) {
  const hasImage = Boolean(recipe.imageDataUrl);

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: 364 }}>
      {/* ── Image ── */}
      <div className="relative overflow-hidden shrink-0 bg-gray-100" style={{ height: 165 }}>
        {hasImage ? (
          <img
            src={recipe.imageDataUrl}
            alt={recipe.name ?? ''}
            className="w-full h-full object-cover"
            style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' } as React.CSSProperties}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100 border border-dashed border-amber-200">
            <Camera size={22} className="text-amber-300 mb-1" />
            <span className="text-[10px] text-amber-400 font-medium">Foto Ricetta {index + 1}</span>
            <span className="text-[9px] text-amber-300">Carica dal pannello destro</span>
          </div>
        )}

        {/* Category badge */}
        {recipe.difficulty && (
          <span className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-[9px] font-bold px-2 py-0.5 rounded-full text-amber-700 shadow-sm">
            {recipe.difficulty}
          </span>
        )}
      </div>

      {/* ── Title + Stars ── */}
      <div className="flex items-start justify-between pt-2 pb-1 shrink-0">
        <h2 className="font-bold text-gray-900 leading-tight" style={{ fontSize: 13, fontFamily: 'Georgia, serif' }}>
          {recipe.name || `Ricetta ${index + 1}`}
        </h2>
        <span className="text-xs shrink-0 ml-2 leading-none pt-0.5">
          {DIFF_STARS[recipe.difficulty ?? 'Facile']}
        </span>
      </div>

      {/* ── Meta row ── */}
      <div className="flex items-center gap-3 pb-2 border-b border-gray-100 shrink-0" style={{ fontSize: 9 }}>
        {recipe.prepTime && (
          <span className="flex items-center gap-0.5 text-gray-500">
            <Clock size={9} />
            Prep {recipe.prepTime}′
          </span>
        )}
        {recipe.cookTime && (
          <span className="flex items-center gap-0.5 text-gray-500">
            <Flame size={9} />
            {recipe.cookTime}′
          </span>
        )}
        {recipe.servings && (
          <span className="flex items-center gap-0.5 text-gray-500">
            <Users size={9} />
            {recipe.servings} pers.
          </span>
        )}
        {recipe.calories && (
          <span className="text-gray-400">· {recipe.calories} kcal</span>
        )}
      </div>

      {/* ── Ingredients + Instructions ── */}
      <div className="flex gap-3 pt-1.5 flex-1 overflow-hidden">
        {/* Ingredients */}
        <div className="overflow-hidden" style={{ flex: '0 0 44%' }}>
          <p style={{ fontSize: 8 }} className="font-bold text-gray-400 uppercase tracking-widest mb-1">
            Ingredienti
          </p>
          <ul className="space-y-0">
            {(recipe.ingredients ?? []).slice(0, 10).map((ing, i) => (
              <li key={i} className="flex items-start gap-1" style={{ fontSize: 10.5, lineHeight: '1.5' }}>
                <span className="text-amber-400 shrink-0 leading-none mt-0.5">•</span>
                <span className="text-gray-700 leading-tight">{ing}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Vertical divider */}
        <div className="shrink-0 w-px bg-gray-100 self-stretch" />

        {/* Instructions */}
        <div className="flex-1 overflow-hidden">
          <p style={{ fontSize: 8 }} className="font-bold text-gray-400 uppercase tracking-widest mb-1">
            Preparazione
          </p>
          <ol className="space-y-0">
            {(recipe.instructions ?? []).slice(0, 7).map((step, i) => (
              <li key={i} className="flex items-start gap-1" style={{ fontSize: 10, lineHeight: '1.5' }}>
                <span className="text-amber-500 font-bold shrink-0 leading-none mt-0.5">{i + 1}.</span>
                <span className="text-gray-700 leading-tight">{step}</span>
              </li>
            ))}
          </ol>
          {recipe.tips && (
            <p style={{ fontSize: 9 }} className="mt-1 text-gray-400 italic border-l-2 border-amber-200 pl-1.5">
              💡 {recipe.tips}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

interface RecipePageViewProps {
  content: string;
}

export default function RecipePageView({ content }: RecipePageViewProps) {
  const { recipes } = parseRecipePage(content);
  const [r1, r2] = recipes;

  return (
    <div className="w-full flex flex-col" style={{ minHeight: '100%' }}>
      <RecipeCard recipe={r1 ?? {}} index={0} />

      {/* Page divider */}
      <div className="flex items-center gap-2 py-2 shrink-0">
        <div className="flex-1 h-px bg-gray-200" />
        <div className="flex gap-0.5">
          {[0, 1, 2].map(i => (
            <div key={i} className="w-1 h-1 rounded-full bg-amber-200" />
          ))}
        </div>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      <RecipeCard recipe={r2 ?? {}} index={1} />
    </div>
  );
}
