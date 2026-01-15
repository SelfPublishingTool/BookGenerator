import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import type { Page, Template } from '../../editor/src/models';

type PageCommand = { execute: (p: Page) => Page; undo: (p: Page) => Page };

type StackEntry = { cmd: PageCommand; pageId: string; before: Page; after: Page };

type EditorContextValue = {
  pages: Page[];
  page: Page | null; // convenience: current page
  currentPageId: string | null;
  template: Template;
  selectedElementId: string | null;
  zoom: number;
  setSelectedElementId: (id: string | null) => void;
  setZoom: (z: number) => void;
  setPage: (p: Page) => void; // replace the current page
  setTemplate: (t: Template) => void;
  addPage: (p?: Partial<Page>) => Page;
  deletePage: (id: string) => void;
  duplicatePage: (id: string) => Page | null;
  selectPage: (id: string) => void;
  executeCommand?: (cmd: PageCommand) => void;
  commandManager?: { execute: (cmd: PageCommand) => void };
  undo?: () => void;
  redo?: () => void;
  canUndo?: () => boolean;
  canRedo?: () => boolean;
};

const EditorContext = createContext<EditorContextValue | null>(null);

export const useEditorState = (): EditorContextValue => {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error('useEditorState must be used within EditorProvider');
  return ctx;
};

function makeId() {
  return `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const EditorProvider: React.FC<{
  initialPage?: Page;
  initialPages?: Page[];
  initialTemplate: Template;
  children?: React.ReactNode;
}> = ({ initialPage, initialPages, initialTemplate, children }) => {
  const initial = initialPages && initialPages.length ? initialPages : initialPage ? [initialPage] : [];
  const [pages, setPages] = useState<Page[]>(initial as Page[]);
  const [currentPageId, setCurrentPageId] = useState<string | null>(initial.length ? initial[0].id : null);
  const [template, setTemplate] = useState<Template>(initialTemplate);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);

  // Command stack (page-scoped)
  const undoStackRef = useRef<Array<StackEntry>>([]);
  const redoStackRef = useRef<Array<StackEntry>>([]);

  const findPageIndex = useCallback((id: string | null, arr: Page[]) => {
    if (!id) return -1;
    return arr.findIndex((p) => p.id === id);
  }, []);

  const applyCommand = useCallback((cmd: PageCommand) => {
    setPages((prev) => {
      const idx = findPageIndex(currentPageId, prev);
      if (idx === -1) return prev;
      const before = JSON.parse(JSON.stringify(prev[idx]));
      const after = cmd.execute(JSON.parse(JSON.stringify(prev[idx])));
      const next = prev.slice();
      next[idx] = after;
      undoStackRef.current.push({ cmd, pageId: currentPageId as string, before, after });
      // clear redo on new command
      redoStackRef.current = [];
      return next;
    });
  }, [currentPageId, findPageIndex]);

  const undo = useCallback(() => {
    const entry = undoStackRef.current.pop();
    if (!entry) return;
    setPages((prev) => {
      const idx = findPageIndex(entry.pageId, prev);
      if (idx === -1) return prev;
      const next = prev.slice();
      next[idx] = entry.before;
      redoStackRef.current.push(entry);
      return next;
    });
  }, [findPageIndex]);

  const redo = useCallback(() => {
    const entry = redoStackRef.current.pop();
    if (!entry) return;
    setPages((prev) => {
      const idx = findPageIndex(entry.pageId, prev);
      if (idx === -1) return prev;
      const next = prev.slice();
      next[idx] = entry.after;
      undoStackRef.current.push(entry);
      return next;
    });
  }, [findPageIndex]);

  const canUndo = () => undoStackRef.current.length > 0;
  const canRedo = () => redoStackRef.current.length > 0;

  const setPage = (p: Page) => {
    setPages((prev) => prev.map((pg) => (pg.id === p.id ? p : pg)));
  };

  const addPage = (p?: Partial<Page>) => {
    const id = (p && p.id) || makeId();
    const newPage: Page = {
      id,
      type: (p && p.type) || 'normal',
      templateId: p && p.templateId ? p.templateId : template.id || 'tpl',
      recipeId: p && p.recipeId ? p.recipeId : undefined,
      elements: (p && (p.elements as any)) || [],
      order: (p && typeof p.order === 'number' ? p.order : pages.length + 1),
      createdAt: new Date().toISOString(),
    } as Page;
    setPages((prev) => {
      const next = prev.slice();
      next.push(newPage);
      return next;
    });
    setCurrentPageId(id);
    return newPage;
  };

  const deletePage = (id: string) => {
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (currentPageId === id) {
        setCurrentPageId(next.length ? next[Math.max(0, 0)].id : null);
      }
      return next;
    });
  };

  const duplicatePage = (id: string) => {
    let created: Page | null = null;
    setPages((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx === -1) return prev;
      const src = JSON.parse(JSON.stringify(prev[idx]));
      const newId = makeId();
      const copy = { ...src, id: newId, createdAt: new Date().toISOString(), order: prev.length + 1 } as Page;
      const next = prev.slice();
      next.splice(idx + 1, 0, copy);
      created = copy;
      return next;
    });
    if (created) setCurrentPageId(created.id);
    return created;
  };

  const selectPage = (id: string) => {
    setCurrentPageId(id);
    setSelectedElementId(null);
  };

  const currentPage = pages.find((p) => p.id === currentPageId) || null;

  const value: EditorContextValue = {
    pages,
    page: currentPage,
    currentPageId,
    template,
    selectedElementId,
    zoom,
    setSelectedElementId,
    setZoom,
    setPage,
    setTemplate,
    addPage,
    deletePage,
    duplicatePage,
    selectPage,
    executeCommand: applyCommand,
    commandManager: { execute: applyCommand },
    undo,
    redo,
    canUndo,
    canRedo,
  };

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
};

export default EditorProvider;
