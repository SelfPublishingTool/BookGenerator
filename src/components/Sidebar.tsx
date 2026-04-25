import { useState, useEffect, useRef } from 'react';
import {
  BookOpen, Shield, Heart, List, ChevronRight, FileText,
  Paperclip, BookMarked, Library, Plus, Trash2, ChevronUp,
  ChevronDown, GripVertical, Pencil, X, BookText, Check, Sparkles, Loader,
} from 'lucide-react';
import type { Chapter, ChapterType, TOCEntry } from '../types/book';
import { useBookStore } from '../store/bookStore';
import { useSettingsStore } from '../store/settingsStore';
import { generateChapterContent } from '../services/aiService';

// ─── type metadata ──────────────────────────────────────────────────────────

const TYPE_META: Record<ChapterType, { icon: React.ReactNode; label: string; color: string }> = {
  'title-page':   { icon: <BookOpen size={12} />,      label: 'Titolo',        color: 'text-purple-500' },
  'copyright':    { icon: <Shield size={12} />,         label: 'Copyright',     color: 'text-gray-400' },
  'dedication':   { icon: <Heart size={12} />,          label: 'Dedica',        color: 'text-pink-400' },
  'toc':          { icon: <List size={12} />,           label: 'Indice',        color: 'text-blue-500' },
  'intro':        { icon: <ChevronRight size={12} />,   label: 'Intro',         color: 'text-green-500' },
  'chapter':      { icon: <FileText size={12} />,       label: 'Capitolo',      color: 'text-indigo-500' },
  'recipe-page':  { icon: <span style={{fontSize:11}}>🍳</span>, label: 'Ricette ×2', color: 'text-amber-500' },
  'appendix':     { icon: <Paperclip size={12} />,      label: 'Appendice',     color: 'text-orange-400' },
  'glossary':     { icon: <BookMarked size={12} />,     label: 'Glossario',     color: 'text-teal-500' },
  'bibliography': { icon: <Library size={12} />,        label: 'Bibliografia',  color: 'text-cyan-500' },
};

const ADDABLE_TYPES: { type: ChapterType; label: string }[] = [
  { type: 'recipe-page',  label: '🍳  Pagina Ricette (×2)' },
  { type: 'chapter',      label: '📖  Capitolo' },
  { type: 'intro',        label: '✍️  Introduzione' },
  { type: 'appendix',     label: '📑  Appendice' },
  { type: 'glossary',     label: '📚  Glossario' },
  { type: 'bibliography', label: '📝  Bibliografia' },
  { type: 'dedication',   label: '💙  Dedica' },
];

const GENRES = [
  'Cookbook / Ricette', 'Non-fiction', 'Self-help', 'Business',
  'Memoir', 'How-to / Guide', 'Salute & Benessere', 'Tecnologia',
  'Storia', 'Biografia', 'Narrativa', 'Thriller', 'Romanzo',
  'Fantascienza', 'Fantasy', 'Altro',
];

// ─── helpers ─────────────────────────────────────────────────────────────────

function uid() { return Math.random().toString(36).slice(2, 9); }

// ─── Setup mode ──────────────────────────────────────────────────────────────

function SetupPanel({ onCancel }: { onCancel?: () => void }) {
  const { brief, chapters, createBook } = useBookStore();

  const [title, setTitle]   = useState(brief.title);
  const [subtitle, setSub]  = useState(brief.subtitle);
  const [author, setAuthor] = useState(brief.author);
  const [genre, setGenre]   = useState(brief.genre);
  const [desc, setDesc]     = useState(brief.description);
  const [target, setTarget] = useState(brief.targetAudience);

  const [entries, setEntries] = useState<TOCEntry[]>(() => {
    // Pre-fill from existing chapters (skip auto-generated front matter)
    if (chapters.length > 0) {
      return chapters
        .filter(c => !['title-page', 'copyright', 'toc'].includes(c.type))
        .sort((a, b) => a.order - b.order)
        .map(c => ({ id: c.id, type: c.type, title: c.title }));
    }
    // Default structure for a cookbook
    return [
      { id: uid(), type: 'intro',       title: 'Introduzione' },
      { id: uid(), type: 'recipe-page', title: 'Antipasti' },
      { id: uid(), type: 'recipe-page', title: 'Primi Piatti' },
      { id: uid(), type: 'recipe-page', title: 'Secondi Piatti' },
      { id: uid(), type: 'recipe-page', title: 'Dessert' },
    ];
  });

  const [showAddMenu, setShowAddMenu] = useState(false);
  const addBtnRef = useRef<HTMLButtonElement>(null);

  const canCreate = title.trim().length > 0;

  const addEntry = (type: ChapterType) => {
    const label = ADDABLE_TYPES.find(t => t.type === type)?.label.replace(/^[\S\s]{2,3}\s+/, '') ?? 'Capitolo';
    setEntries(e => [...e, { id: uid(), type, title: label }]);
    setShowAddMenu(false);
  };

  const removeEntry = (id: string) =>
    setEntries(e => e.filter(x => x.id !== id));

  const updateEntryTitle = (id: string, val: string) =>
    setEntries(e => e.map(x => x.id === id ? { ...x, title: val } : x));

  const moveUp = (id: string) => setEntries(e => {
    const i = e.findIndex(x => x.id === id);
    if (i <= 0) return e;
    const n = [...e];
    [n[i - 1], n[i]] = [n[i], n[i - 1]];
    return n;
  });

  const moveDown = (id: string) => setEntries(e => {
    const i = e.findIndex(x => x.id === id);
    if (i < 0 || i >= e.length - 1) return e;
    const n = [...e];
    [n[i], n[i + 1]] = [n[i + 1], n[i]];
    return n;
  });

  const handleCreate = () => {
    if (!canCreate) return;
    createBook(
      { title, subtitle, author, genre, description: desc, targetAudience: target, chapterTitles: [] },
      entries
    );
  };

  return (
    <aside className="no-print w-64 border-r border-gray-200 bg-white flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-3 border-b border-gray-100 bg-indigo-600 shrink-0">
        <BookText size={16} className="text-indigo-200" />
        <span className="text-sm font-bold text-white flex-1">
          {chapters.length > 0 ? 'Modifica Brief' : 'Nuovo Libro'}
        </span>
        {onCancel && (
          <button onClick={onCancel} className="text-indigo-200 hover:text-white">
            <X size={15} />
          </button>
        )}
      </div>

      {/* Scrollable form */}
      <div className="flex-1 overflow-y-auto">

        {/* ── Sezione: TITOLO LIBRO ── */}
        <Section label="Titolo Libro">
          <Field label="Titolo *">
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Il titolo del libro"
              className={`input ${!title.trim() ? 'border-red-200 focus:ring-red-400' : ''}`}
            />
          </Field>
          <Field label="Sottotitolo">
            <input value={subtitle} onChange={e => setSub(e.target.value)}
              placeholder="Opzionale" className="input" />
          </Field>
          <Field label="Autore">
            <input value={author} onChange={e => setAuthor(e.target.value)}
              placeholder="Nome Cognome" className="input" />
          </Field>
          <Field label="Genere / Categoria">
            <select value={genre} onChange={e => setGenre(e.target.value)}
              className="input bg-white">
              <option value="">— Seleziona —</option>
              {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
        </Section>

        {/* ── Sezione: BRIEF ── */}
        <Section label="Brief del Libro">
          <Field label="Descrizione / Argomento">
            <textarea
              value={desc}
              onChange={e => setDesc(e.target.value)}
              rows={3}
              placeholder="Di cosa tratta il libro? Qual è il messaggio principale?"
              className="input resize-none"
            />
          </Field>
          <Field label="Pubblico di riferimento">
            <input value={target} onChange={e => setTarget(e.target.value)}
              placeholder="Es: appassionati di cucina" className="input" />
          </Field>
        </Section>

        {/* ── Sezione: INDICE (TOC) ── */}
        <Section label="Indice del Libro (TOC)">
          {/* Locked front-matter */}
          <div className="mb-2 space-y-1">
            {(['title-page', 'copyright', 'toc'] as const).map(t => {
              const m = TYPE_META[t];
              return (
                <div key={t} className="flex items-center gap-2 px-2 py-1 rounded bg-gray-50 opacity-50">
                  <span className={`${m.color} shrink-0`}>{m.icon}</span>
                  <span className="text-[10px] text-gray-400 flex-1">{m.label}</span>
                  <span className="text-[9px] text-gray-300 italic">auto</span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-dashed border-gray-200 my-2" />

          {/* User entries */}
          <div className="space-y-1 mb-2">
            {entries.length === 0 && (
              <p className="text-[10px] text-gray-400 text-center py-2 italic">
                Nessun capitolo. Aggiungi dal pulsante qui sotto.
              </p>
            )}
            {entries.map((entry, idx) => {
              const m = TYPE_META[entry.type];
              return (
                <div key={entry.id} className="flex items-center gap-1 group">
                  {/* Drag handle (decorative) */}
                  <GripVertical size={11} className="text-gray-200 group-hover:text-gray-300 shrink-0" />

                  {/* Type icon */}
                  <span className={`${m.color} shrink-0`}>{m.icon}</span>

                  {/* Title input */}
                  <input
                    value={entry.title}
                    onChange={e => updateEntryTitle(entry.id, e.target.value)}
                    className="flex-1 text-[11px] border border-transparent hover:border-gray-200 focus:border-indigo-400 rounded px-1.5 py-0.5 focus:outline-none bg-transparent focus:bg-white min-w-0"
                  />

                  {/* Controls */}
                  <div className="flex items-center gap-0 opacity-0 group-hover:opacity-100 shrink-0">
                    <button onClick={() => moveUp(entry.id)} disabled={idx === 0}
                      className="p-0.5 text-gray-300 hover:text-gray-600 disabled:opacity-20">
                      <ChevronUp size={11} />
                    </button>
                    <button onClick={() => moveDown(entry.id)} disabled={idx === entries.length - 1}
                      className="p-0.5 text-gray-300 hover:text-gray-600 disabled:opacity-20">
                      <ChevronDown size={11} />
                    </button>
                    <button onClick={() => removeEntry(entry.id)}
                      className="p-0.5 text-gray-300 hover:text-red-400">
                      <Trash2 size={10} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add entry */}
          <div className="relative">
            <button
              ref={addBtnRef}
              onClick={() => setShowAddMenu(v => !v)}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded border border-dashed border-gray-300 text-[11px] text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors"
            >
              <Plus size={11} />
              Aggiungi voce
            </button>
            {showAddMenu && (
              <div className="absolute bottom-full mb-1 left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-20">
                {ADDABLE_TYPES.map(opt => (
                  <button
                    key={opt.type}
                    onClick={() => addEntry(opt.type)}
                    className="w-full text-left px-3 py-2 text-[11px] text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Section>

      </div>

      {/* ── Create button ── */}
      <div className="p-3 border-t border-gray-100 shrink-0 bg-white">
        <button
          onClick={handleCreate}
          disabled={!canCreate}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors shadow-sm"
        >
          <Check size={15} />
          {chapters.length > 0 ? 'Aggiorna Libro' : 'Crea Libro'}
        </button>
        {!canCreate && (
          <p className="text-[10px] text-red-400 text-center mt-1">Inserisci il titolo del libro</p>
        )}
      </div>
    </aside>
  );
}

// ─── Navigate mode ────────────────────────────────────────────────────────────

const AI_WRITABLE = new Set<ChapterType>(['intro', 'chapter', 'appendix', 'glossary', 'bibliography', 'dedication']);

function ChapterItem({ chapter, isActive }: { chapter: Chapter; isActive: boolean }) {
  const { setActiveChapter, removeChapter, updateChapterTitle, moveChapterUp, moveChapterDown, chapters, brief, updateChapterContent } = useBookStore();
  const { anthropicKey } = useSettingsStore();
  const [editing, setEditing] = useState(false);
  const [editVal, setEditVal] = useState(chapter.title);
  const [writingAI, setWritingAI] = useState(false);
  const meta = TYPE_META[chapter.type];
  const idx = chapters.findIndex(c => c.id === chapter.id);
  const isFixed = chapter.type === 'title-page' || chapter.type === 'copyright';

  const handleWriteAI = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!anthropicKey) {
      alert('Claude API key mancante — vai in ⚙️ Impostazioni.');
      return;
    }
    setWritingAI(true);
    try {
      const html = await generateChapterContent(anthropicKey, brief, chapters, chapter.title, chapter.type);
      updateChapterContent(chapter.id, html);
      setActiveChapter(chapter.id);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Errore generazione capitolo');
    } finally {
      setWritingAI(false);
    }
  };

  const commitTitle = () => {
    if (editVal.trim()) updateChapterTitle(chapter.id, editVal.trim());
    else setEditVal(chapter.title);
    setEditing(false);
  };

  return (
    <div
      onClick={() => setActiveChapter(chapter.id)}
      className={`group flex items-start gap-1.5 rounded-lg px-2 py-1.5 cursor-pointer transition-colors ${
        isActive
          ? 'bg-indigo-50 border border-indigo-200'
          : 'hover:bg-gray-50 border border-transparent'
      }`}
    >
      <GripVertical size={11} className="text-gray-200 group-hover:text-gray-300 mt-0.5 shrink-0" />
      <span className={`mt-0.5 shrink-0 ${meta.color}`}>{meta.icon}</span>

      <div className="flex-1 min-w-0">
        {editing ? (
          <input
            autoFocus
            value={editVal}
            onChange={e => setEditVal(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={e => {
              if (e.key === 'Enter') commitTitle();
              if (e.key === 'Escape') { setEditVal(chapter.title); setEditing(false); }
            }}
            onClick={e => e.stopPropagation()}
            className="w-full text-[11px] border-b border-indigo-400 focus:outline-none bg-transparent"
          />
        ) : (
          <span
            className={`text-[11px] block truncate ${isActive ? 'text-indigo-700 font-semibold' : 'text-gray-700'}`}
            onDoubleClick={e => { e.stopPropagation(); setEditing(true); }}
            title="Doppio click per rinominare"
          >
            {chapter.title}
          </span>
        )}
        <span className={`text-[9px] ${meta.color} opacity-60`}>{meta.label}</span>
      </div>

      <div className="flex flex-col gap-0 opacity-0 group-hover:opacity-100 shrink-0">
        {AI_WRITABLE.has(chapter.type) && (
          <button
            onClick={handleWriteAI}
            disabled={writingAI}
            title="Scrivi con Claude AI"
            className="text-indigo-300 hover:text-indigo-500 disabled:opacity-50 transition-colors"
          >
            {writingAI ? <Loader size={10} className="animate-spin" /> : <Sparkles size={10} />}
          </button>
        )}
        {!isFixed && (
          <>
            <button onClick={e => { e.stopPropagation(); moveChapterUp(chapter.id); }}
              disabled={idx === 0} className="text-gray-300 hover:text-gray-600 disabled:opacity-20">
              <ChevronUp size={11} />
            </button>
            <button onClick={e => { e.stopPropagation(); moveChapterDown(chapter.id); }}
              disabled={idx === chapters.length - 1} className="text-gray-300 hover:text-gray-600 disabled:opacity-20">
              <ChevronDown size={11} />
            </button>
            <button
              onClick={e => { e.stopPropagation(); if (confirm(`Eliminare "${chapter.title}"?`)) removeChapter(chapter.id); }}
              className="text-gray-300 hover:text-red-400 transition-colors">
              <Trash2 size={10} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function NavigatePanel() {
  const { chapters, activeChapterId, brief, addChapter, setSidebarMode } = useBookStore();
  const [showAdd, setShowAdd] = useState(false);
  const sorted = [...chapters].sort((a, b) => a.order - b.order);

  return (
    <aside className="no-print w-64 border-r border-gray-200 bg-white flex flex-col overflow-hidden">
      {/* Book info header */}
      <div className="px-3 py-2.5 border-b border-gray-100 bg-gray-50 shrink-0">
        <div className="flex items-start justify-between gap-1">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-gray-800 truncate leading-tight">{brief.title}</p>
            {brief.author && <p className="text-[10px] text-gray-400 truncate">{brief.author}</p>}
          </div>
          <button
            onClick={() => setSidebarMode('setup')}
            title="Modifica Brief"
            className="shrink-0 p-1 rounded text-gray-300 hover:text-indigo-500 hover:bg-indigo-50 transition-colors"
          >
            <Pencil size={12} />
          </button>
        </div>
      </div>

      {/* Chapter list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {sorted.map(chapter => (
          <ChapterItem
            key={chapter.id}
            chapter={chapter}
            isActive={chapter.id === activeChapterId}
          />
        ))}
      </div>

      {/* Add section */}
      <div className="p-2 border-t border-gray-100 shrink-0">
        <div className="relative">
          <button
            onClick={() => setShowAdd(v => !v)}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-gray-300 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 text-xs transition-colors"
          >
            <Plus size={12} />
            Aggiungi sezione
          </button>
          {showAdd && (
            <div className="absolute bottom-full mb-1 left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-10">
              {ADDABLE_TYPES.map(opt => (
                <button
                  key={opt.type}
                  onClick={() => {
                    const title = opt.label.replace(/^[\S\s]{2,3}\s+/, '');
                    addChapter(opt.type, title);
                    setShowAdd(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const { sidebarMode, chapters } = useBookStore();
  const setSidebarMode = useBookStore(s => s.setSidebarMode);

  // Auto-open setup mode when no book exists
  useEffect(() => {
    if (chapters.length === 0) setSidebarMode('setup');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (sidebarMode === 'setup') {
    return (
      <SetupPanel
        onCancel={chapters.length > 0 ? () => setSidebarMode('navigate') : undefined}
      />
    );
  }

  return <NavigatePanel />;
}

// ─── Shared micro-components ──────────────────────────────────────────────────

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-3 py-3 border-b border-gray-100">
      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-2">{label}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] text-gray-500 mb-0.5 font-medium">{label}</label>
      {children}
    </div>
  );
}
