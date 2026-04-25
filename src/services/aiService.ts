import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import type { BookBrief, Chapter } from '../types/book';
import type { Recipe } from '../types/recipe';

function makeAnthropic(key: string) {
  return new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
}

function makeOpenAI(key: string) {
  return new OpenAI({ apiKey: key, dangerouslyAllowBrowser: true });
}

function bookContext(brief: BookBrief, chapters: Chapter[]): string {
  const chapterList = chapters
    .filter(c => !['title-page', 'copyright', 'toc'].includes(c.type))
    .map((c, i) => `${i + 1}. [${c.type}] ${c.title}`)
    .join('\n');

  return `BRIEF DEL LIBRO:
Titolo: ${brief.title}
Sottotitolo: ${brief.subtitle || '—'}
Autore: ${brief.author}
Genere: ${brief.genre}
Descrizione: ${brief.description}
Pubblico target: ${brief.targetAudience}

STRUTTURA DEL LIBRO (capitoli in ordine):
${chapterList}

REGOLE ASSOLUTE:
- Rimani sempre in scope con il brief e il genere del libro
- Non introdurre argomenti non coerenti con la descrizione
- Mantieni tono e stile coerenti con il pubblico target
- Scrivi SOLO in italiano salvo diversa indicazione`;
}

// ── Genera contenuto capitolo ─────────────────────────────────────────────────

export async function generateChapterContent(
  anthropicKey: string,
  brief: BookBrief,
  chapters: Chapter[],
  chapterTitle: string,
  chapterType: string,
): Promise<string> {
  const client = makeAnthropic(anthropicKey);

  const system = `Sei un ghostwriter professionista specializzato in libri KDP Amazon.
${bookContext(brief, chapters)}

OUTPUT: restituisci SOLO HTML valido per TipTap (usa <h1>, <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em>).
Non aggiungere \`\`\`html o markdown. Solo HTML puro.`;

  const userMsg = chapterType === 'intro'
    ? `Scrivi un'introduzione coinvolgente per il capitolo "${chapterTitle}". Circa 400-600 parole. Inizia con <h1>${chapterTitle}</h1>.`
    : `Scrivi il contenuto completo del capitolo "${chapterTitle}" (tipo: ${chapterType}). Circa 600-900 parole con sottosezioni H2. Inizia con <h1>${chapterTitle}</h1>.`;

  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    system,
    messages: [{ role: 'user', content: userMsg }],
  });

  return (msg.content[0] as { type: string; text: string }).text.trim();
}

// ── Genera dati ricetta ───────────────────────────────────────────────────────

export async function generateRecipeData(
  anthropicKey: string,
  brief: BookBrief,
  chapters: Chapter[],
  recipeName: string,
): Promise<Partial<Recipe>> {
  const client = makeAnthropic(anthropicKey);

  const system = `Sei uno chef e food writer professionista.
${bookContext(brief, chapters)}
OUTPUT: restituisci SOLO un oggetto JSON valido, nessun testo extra, nessun markdown.`;

  const msg = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    system,
    messages: [{
      role: 'user',
      content: `Crea una ricetta completa per "${recipeName}" coerente con il libro.
Restituisci JSON con questa struttura esatta:
{
  "name": "string",
  "description": "string (2 righe max)",
  "servings": "string (es: 4 persone)",
  "prepTime": "string (es: 15 min)",
  "cookTime": "string (es: 30 min)",
  "difficulty": "Facile" | "Medio" | "Difficile",
  "calories": "string (es: 320 kcal)",
  "ingredients": ["string", ...],
  "instructions": ["string", ...],
  "tips": "string (1 consiglio breve)"
}`,
    }],
  });

  const raw = (msg.content[0] as { type: string; text: string }).text.trim();
  const jsonStr = raw.replace(/^```json?\n?/, '').replace(/\n?```$/, '');
  return JSON.parse(jsonStr) as Partial<Recipe>;
}

// ── Genera immagine ricetta (gpt-image-1) ─────────────────────────────────────

export async function generateRecipeImage(
  openaiKey: string,
  recipeName: string,
  recipeDescription: string,
): Promise<string> {
  const client = makeOpenAI(openaiKey);

  const prompt = `Professional food photography of "${recipeName}". ${recipeDescription ? recipeDescription + '.' : ''} Top-down flat lay, natural light, rustic wooden surface, fresh ingredients visible, cookbook style, ultra-realistic, high resolution.`;

  const response = await client.images.generate({
    model: 'gpt-image-1',
    prompt,
    size: '1024x1024',
    quality: 'high',
  });

  const imageData = response.data?.[0];
  if (!imageData) throw new Error('Nessuna immagine nella risposta OpenAI');
  if (imageData.b64_json) return `data:image/png;base64,${imageData.b64_json}`;
  if (imageData.url) return imageData.url;
  throw new Error('Formato immagine non supportato');
}
