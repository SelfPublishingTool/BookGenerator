// Canonical, versioned data models shared across editor / backend / export / ai

export type Timestamp = string; // ISO 8601

export type UUID = string;

export type Rect = { x: number; y: number; width: number; height: number };

export type Position = Rect;

export type FontRef = {
  id?: string; // optional font registry id
  family: string; // e.g. "Merriweather"
  weight?: number | string; // numeric weight or named ("regular", "bold")
  style?: 'normal' | 'italic' | 'oblique';
}

export type TextStyle = {
  font?: FontRef;
  fontSize?: number; // px
  lineHeight?: number; // px or unitless
  fontWeight?: number | string;
  color?: string; // hex or CSS color
  textAlign?: 'left' | 'center' | 'right' | 'justify';
}

export type AssetRef = {
  id: UUID;
  mimeType?: string;
  width?: number;
  height?: number;
  dpi?: number;
  url?: string;
}

// Template models
export type TemplateType = 'recipe' | 'chapter' | 'cover' | 'generic';

export type Template = {
  id: UUID;
  name: string;
  description?: string;
  type: TemplateType;

  // Canvas measured in px for fixed-layout exports (PDF). Scaling to trim sizes
  // is handled by the export pipeline.
  canvas: {
    width: number;
    height: number;
    bleed?: boolean;
    margins: {
      top: number;
      bottom: number;
      left: number;
      right: number;
      bleed?: number; // in px
    };
  };

  style?: {
    fonts?: {
      title?: FontRef;
      body?: FontRef;
      meta?: FontRef;
    };
    colors?: {
      primary?: string;
      secondary?: string;
      background?: string;
      text?: string;
    };
  };

  sections: TemplateSection[];

  icons?: TemplateIcon[];

  metadata?: Record<string, any>; // extensibility point for SaaS features

  createdAt: Timestamp;
  updatedAt?: Timestamp;
  version?: string; // semantic version of the template contract
}

export type TemplateSectionKey = 'title' | 'image' | 'ingredients' | 'directions' | 'nutrition' | 'meta' | string;

export type TemplateSection = {
  id: UUID;
  key: TemplateSectionKey;
  type: 'text' | 'image' | 'group' | 'slot' | string;

  position: Position;

  constraints?: {
    editable?: boolean;
    autoGrow?: boolean;
    lockAspectRatio?: boolean;
    minHeight?: number;
    minWidth?: number;
  };

  defaultStyle?: Partial<TextStyle>;
  metadata?: Record<string, any>;
}

export type TemplateIcon = {
  id: UUID;
  type: 'yield' | 'prep_time' | 'cook_time' | 'cost' | string;
  position: { x: number; y: number };
  size: number;
  metadata?: Record<string, any>;
}

// Recipe (semantic content) — UI-agnostic
export type RecipeSource = 'manual' | 'doc_import' | 'ai_generated' | string;

export type Recipe = {
  id: UUID;
  title: string;
  subtitle?: string;

  meta?: {
    yield?: string;
    prepTime?: string;
    cookTime?: string;
    cost?: string;
    difficulty?: string;
  };

  ingredients: Ingredient[];

  directions: DirectionStep[];

  nutrition?: NutritionFacts;

  notes?: string;

  source?: RecipeSource;

  tags?: string[];

  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export type Ingredient = {
  id: UUID;
  raw?: string; // original line as parsed
  quantity?: string; // keeps original formatting (e.g., "1 1/2")
  unit?: string; // e.g., "cup"
  name: string; // canonical ingredient name
  metadata?: Record<string, any>;
}

export type DirectionStep = {
  step: number;
  text: string;
  durationSeconds?: number; // optional structured duration
}

export type NutritionFacts = {
  calories?: number;
  protein?: number | string;
  carbs?: number | string;
  fat?: number | string;
  sugar?: number | string;
  sodium?: number | string;
  [k: string]: number | string | undefined;
}

// Page (visual instance) — editor operates on Page
export type PageType = 'recipe' | 'chapter' | 'blank' | string;

export type Page = {
  id: UUID;
  type: PageType;

  templateId: UUID;
  recipeId?: UUID; // optional link to semantic Recipe

  elements: PageElement[]; // serialized instance of sections + overrides

  order: number;
  chapterId?: UUID;

  metadata?: Record<string, any>;

  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export type PageElementBase = {
  id: UUID;
  sectionKey: string; // links to TemplateSection.key
  bounds: Position; // absolute on page canvas
}

export type PageElement =
  | (PageElementBase & { content: { type: 'text'; value: string }; style?: Partial<TextStyle>; overrides?: { position?: Partial<Position> } })
  | (PageElementBase & { content: { type: 'image'; asset: AssetRef }; style?: Record<string, any>; overrides?: { position?: Partial<Position> } })
  | (PageElementBase & { content: { type: 'group'; children: PageElement[] } });

// Chapter
export type Chapter = {
  id: UUID;
  title: string;
  order: number;

  pageIds: UUID[]; // ordered

  startsOnRightPage?: boolean;

  metadata?: Record<string, any>;

  createdAt: Timestamp;
}

export default {};
