import type { Editor } from '@tiptap/react';
import {
  Bold, Italic, Underline, Strikethrough,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Quote, Undo2, Redo2,
  Heading1, Heading2, Heading3,
} from 'lucide-react';

interface ToolbarProps {
  editor: Editor | null;
}

function Btn({
  onClick, active, disabled, title, children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`p-1.5 rounded transition-colors ${
        active
          ? 'bg-indigo-100 text-indigo-700'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      } disabled:opacity-30 disabled:cursor-not-allowed`}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="w-px h-5 bg-gray-200 mx-0.5" />;
}

export default function EditorToolbar({ editor }: ToolbarProps) {
  if (!editor) return null;

  return (
    <div className="no-print flex items-center flex-wrap gap-0.5 px-3 py-1.5 border-b border-gray-100 bg-white sticky top-0 z-10">
      {/* Headings */}
      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        active={editor.isActive('heading', { level: 1 })}
        title="Titolo H1 (blocco capitolo)"
      >
        <Heading1 size={16} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        active={editor.isActive('heading', { level: 2 })}
        title="Sottotitolo H2 (voce TOC)"
      >
        <Heading2 size={16} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        active={editor.isActive('heading', { level: 3 })}
        title="H3"
      >
        <Heading3 size={16} />
      </Btn>

      <Sep />

      {/* Format */}
      <Btn
        onClick={() => editor.chain().focus().toggleBold().run()}
        active={editor.isActive('bold')}
        title="Grassetto (Cmd+B)"
      >
        <Bold size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleItalic().run()}
        active={editor.isActive('italic')}
        title="Corsivo (Cmd+I)"
      >
        <Italic size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        active={editor.isActive('underline')}
        title="Sottolineato (Cmd+U)"
      >
        <Underline size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleStrike().run()}
        active={editor.isActive('strike')}
        title="Barrato"
      >
        <Strikethrough size={15} />
      </Btn>

      <Sep />

      {/* Alignment */}
      <Btn
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        active={editor.isActive({ textAlign: 'left' })}
        title="Allinea a sinistra"
      >
        <AlignLeft size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        active={editor.isActive({ textAlign: 'center' })}
        title="Centra"
      >
        <AlignCenter size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        active={editor.isActive({ textAlign: 'right' })}
        title="Allinea a destra"
      >
        <AlignRight size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().setTextAlign('justify').run()}
        active={editor.isActive({ textAlign: 'justify' })}
        title="Giustifica"
      >
        <AlignJustify size={15} />
      </Btn>

      <Sep />

      {/* Lists */}
      <Btn
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        active={editor.isActive('bulletList')}
        title="Elenco puntato"
      >
        <List size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        active={editor.isActive('orderedList')}
        title="Elenco numerato"
      >
        <ListOrdered size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        active={editor.isActive('blockquote')}
        title="Citazione"
      >
        <Quote size={15} />
      </Btn>

      <Sep />

      {/* History */}
      <Btn
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="Annulla (Cmd+Z)"
      >
        <Undo2 size={15} />
      </Btn>
      <Btn
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="Ripristina (Cmd+Shift+Z)"
      >
        <Redo2 size={15} />
      </Btn>

      {/* Hint */}
      <span className="ml-auto text-[10px] text-gray-300 hidden lg:block">
        H1 = titolo capitolo · H2 = voce TOC
      </span>
    </div>
  );
}
