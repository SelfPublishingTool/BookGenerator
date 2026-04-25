export interface Recipe {
  id: string;
  name: string;
  description: string;
  servings: string;
  prepTime: string;
  cookTime: string;
  difficulty: 'Facile' | 'Medio' | 'Difficile';
  imageDataUrl: string;
  ingredients: string[];
  instructions: string[];
  tips: string;
  calories: string;
}

export interface RecipePageData {
  recipes: [Partial<Recipe>, Partial<Recipe>];
}

export function emptyRecipe(name = 'Nome Ricetta'): Recipe {
  return {
    id: Math.random().toString(36).slice(2),
    name,
    description: '',
    servings: '4',
    prepTime: '15',
    cookTime: '30',
    difficulty: 'Facile',
    imageDataUrl: '',
    ingredients: ['Ingrediente 1', 'Ingrediente 2', 'Ingrediente 3'],
    instructions: ['Prepara gli ingredienti.', 'Mescola tutto insieme.', 'Cuoci e servi.'],
    tips: '',
    calories: '',
  };
}

export function defaultRecipePageContent(): string {
  return JSON.stringify({ recipes: [emptyRecipe('Prima Ricetta'), emptyRecipe('Seconda Ricetta')] } as RecipePageData);
}

export function parseRecipePage(content: string): RecipePageData {
  try {
    return JSON.parse(content) as RecipePageData;
  } catch {
    return { recipes: [emptyRecipe(), emptyRecipe()] };
  }
}
