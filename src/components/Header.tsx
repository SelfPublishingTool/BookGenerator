import { BookOpen, Printer, Eye, Settings } from 'lucide-react';
import { KDP_SIZES } from '../data/kdpSizes';
import { useBookStore } from '../store/bookStore';

interface HeaderProps {
  onPreview: () => void;
  onSettings: () => void;
}

export default function Header({ onPreview, onSettings }: HeaderProps) {
  const { brief, kdpSizeId, setKdpSize, totalPages, totalWords, chapters } = useBookStore();
  const hasBook = chapters.length > 0;

  return (
    <header className="no-print flex items-center gap-3 px-4 border-b border-gray-200 bg-white shadow-sm shrink-0" style={{ height: 52 }}>
      {/* Logo */}
      <div className="flex items-center gap-2 text-indigo-600 font-bold text-base shrink-0">
        <BookOpen size={20} />
        <span className="hidden sm:inline text-sm">KDP Book Creator</span>
      </div>

      <div className="h-5 w-px bg-gray-200 shrink-0" />

      {/* Book title */}
      <div className="flex-1 min-w-0">
        {hasBook ? (
          <>
            <span className="text-sm font-semibold text-gray-800 truncate block leading-tight">
              {brief.title}
            </span>
            {brief.author && (
              <span className="text-[10px] text-gray-400">{brief.author}</span>
            )}
          </>
        ) : (
          <span className="text-sm text-gray-400">Nessun libro aperto — compila il form a sinistra</span>
        )}
      </div>

      {/* Stats */}
      {hasBook && (
        <div className="hidden md:flex items-center gap-4 text-xs text-gray-400 shrink-0">
          <span>{totalWords.toLocaleString('it')} parole</span>
          <span>~{totalPages} pagine</span>
        </div>
      )}

      <div className="h-5 w-px bg-gray-200 shrink-0" />

      {/* KDP Size picker */}
      <div className="flex items-center gap-1.5 shrink-0">
        <label className="text-xs text-gray-500 hidden lg:inline">Formato KDP</label>
        <select
          value={kdpSizeId}
          onChange={e => setKdpSize(e.target.value)}
          className="text-xs border border-gray-200 rounded px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer"
        >
          {KDP_SIZES.map(s => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>

      {/* Preview */}
      {hasBook && (
        <button
          onClick={onPreview}
          className="no-print flex items-center gap-1.5 text-xs px-3 py-1.5 rounded bg-slate-700 text-white hover:bg-slate-800 transition-colors shrink-0"
        >
          <Eye size={14} />
          <span>Anteprima</span>
        </button>
      )}

      {/* Settings */}
      <button
        onClick={onSettings}
        title="Impostazioni AI"
        className="no-print p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors shrink-0"
      >
        <Settings size={16} />
      </button>

      {/* Export */}
      <button
        onClick={() => window.print()}
        className="no-print flex items-center gap-1.5 text-xs px-3 py-1.5 rounded bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shrink-0"
      >
        <Printer size={14} />
        <span>Esporta PDF</span>
      </button>
    </header>
  );
}
