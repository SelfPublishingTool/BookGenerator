import { useState } from 'react';
import { X, Plus, Trash2, BookOpen } from 'lucide-react';
import type { BookBrief } from '../types/book';

interface BriefModalProps {
  initial: BookBrief;
  onConfirm: (brief: BookBrief) => void;
  onClose: () => void;
}

const GENRES = [
  'Non-fiction', 'Self-help', 'Business', 'Memoir', 'How-to / Guide',
  'Salute & Benessere', 'Cucina', 'Tecnologia', 'Storia', 'Biografia',
  'Narrativa', 'Thriller', 'Romanzo', 'Fantascienza', 'Fantasy', 'Altro',
];

export default function BriefModal({ initial, onConfirm, onClose }: BriefModalProps) {
  const [form, setForm] = useState<BookBrief>({ ...initial });
  const [newChapter, setNewChapter] = useState('');

  const update = (field: keyof BookBrief, value: string | string[]) =>
    setForm(f => ({ ...f, [field]: value }));

  const addChapterTitle = () => {
    const t = newChapter.trim();
    if (!t) return;
    setForm(f => ({ ...f, chapterTitles: [...f.chapterTitles, t] }));
    setNewChapter('');
  };

  const removeChapterTitle = (i: number) =>
    setForm(f => ({ ...f, chapterTitles: f.chapterTitles.filter((_, j) => j !== i) }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    onConfirm(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b">
          <div className="flex items-center gap-2 text-indigo-600">
            <BookOpen size={22} />
            <h2 className="text-lg font-bold text-gray-900">Nuovo Libro</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Basic info */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Informazioni base</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-500 mb-1">Titolo *</label>
                <input
                  required
                  value={form.title}
                  onChange={e => update('title', e.target.value)}
                  placeholder="Il titolo del tuo libro"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Sottotitolo</label>
                <input
                  value={form.subtitle}
                  onChange={e => update('subtitle', e.target.value)}
                  placeholder="Opzionale"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Autore</label>
                <input
                  value={form.author}
                  onChange={e => update('author', e.target.value)}
                  placeholder="Nome e cognome"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Genere / Categoria</label>
                <select
                  value={form.genre}
                  onChange={e => update('genre', e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                  <option value="">— Seleziona —</option>
                  {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Pubblico di riferimento</label>
                <input
                  value={form.targetAudience}
                  onChange={e => update('targetAudience', e.target.value)}
                  placeholder="Es: professionisti 30-50 anni"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
            </div>
          </section>

          {/* Description */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Brief del libro</h3>
            <label className="block text-xs text-gray-500 mb-1">Descrizione / Argomento principale</label>
            <textarea
              value={form.description}
              onChange={e => update('description', e.target.value)}
              rows={3}
              placeholder="Di cosa tratta il libro? Qual è il messaggio principale?"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
            />
          </section>

          {/* Chapter titles */}
          <section>
            <h3 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">
              Capitoli
              <span className="ml-2 text-xs font-normal text-gray-400 normal-case">({form.chapterTitles.length} aggiunti)</span>
            </h3>
            <p className="text-xs text-gray-400 mb-3">
              Aggiungi i titoli dei capitoli nell'ordine desiderato. L'app creerà automaticamente la struttura con Intro, TOC e ogni capitolo.
            </p>

            {/* Chapter list */}
            {form.chapterTitles.length > 0 && (
              <ul className="mb-3 space-y-1">
                {form.chapterTitles.map((title, i) => (
                  <li key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                    <span className="text-xs text-gray-400 w-5 text-right">{i + 1}.</span>
                    <span className="flex-1 text-sm text-gray-800">{title}</span>
                    <button
                      type="button"
                      onClick={() => removeChapterTitle(i)}
                      className="text-gray-300 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Add chapter */}
            <div className="flex gap-2">
              <input
                value={newChapter}
                onChange={e => setNewChapter(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addChapterTitle())}
                placeholder="Nome capitolo... (Invio per aggiungere)"
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
              <button
                type="button"
                onClick={addChapterTitle}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-colors text-sm"
              >
                <Plus size={15} />
                Aggiungi
              </button>
            </div>
          </section>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 border-t bg-gray-50 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            Annulla
          </button>
          <button
            onClick={handleSubmit}
            disabled={!form.title.trim()}
            className="px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Crea Libro →
          </button>
        </div>
      </div>
    </div>
  );
}
