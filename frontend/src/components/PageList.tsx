import React, { useState } from 'react';
import { useEditorState } from '../state/EditorState';
import { renderSvg, mapRecipeToPage } from 'editor';
import { DropdownMenu, Button } from '../ui';

const PageList: React.FC = () => {
  const { pages, currentPageId, selectPage, addPage, deletePage, duplicatePage, template } = useEditorState();

  const addRecipePage = () => {
    if (!template) return alert('No template available to create a recipe page');
    const recipe: any = {
      id: `recipe-${Date.now().toString(36)}`,
      title: 'New Recipe',
      subtitle: '',
      meta: {},
      ingredients: [],
      directions: [],
      nutrition: {},
      notes: '',
      source: 'generated',
      createdAt: new Date().toISOString(),
    };

    try {
      const mapped = mapRecipeToPage(template as any, recipe as any, { order: pages.length + 1, allowFallbackImages: true });
      addPage(mapped as any);
    } catch (e) {
      console.error('Failed to map recipe to page', e);
      alert('Failed to create recipe page: ' + String((e as any).message || e));
    }
  };

  const addChapterOpener = () => {
    const canvasW = (template && (template as any).canvas && (template as any).canvas.width) || 1000;
    const canvasH = (template && (template as any).canvas && (template as any).canvas.height) || 1400;
    const elId = `chapter-${Date.now().toString(36)}`;
    const bounds = { x: 80, y: canvasH / 3, width: canvasW - 160, height: 200 };
    const el = {
      id: elId,
      sectionKey: 'chapterTitle',
      bounds,
      content: { type: 'text', value: 'Chapter Title' },
      style: { fontSize: 48 },
    } as any;
    addPage({ type: 'chapter', elements: [el] } as any);
  };

  const onAddSelect = (kind: 'blank' | 'recipe' | 'chapter') => {
    if (kind === 'blank') {
      addPage();
    } else if (kind === 'recipe') {
      addRecipePage();
    } else if (kind === 'chapter') {
      addChapterOpener();
    }
  };

  return (
    <div style={{ padding: 6 }}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 8, position: 'relative' }}>
        <DropdownMenu label={<>Add ▾</>}>
          <div onClick={() => onAddSelect('blank')}>Blank page</div>
          <div onClick={() => onAddSelect('recipe')}>Recipe page</div>
          <div onClick={() => onAddSelect('chapter')}>Chapter opener</div>
        </DropdownMenu>
      </div>

      <div className="pages-list">
        {pages.map((p) => (
          <div key={p.id} className={`page-item ${p.id === currentPageId ? 'page-item--active' : ''}`} onClick={() => selectPage(p.id)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div style={{ fontSize: 12 }}>Page {p.order || ''} {p.id === currentPageId ? '(current)' : ''}</div>
              <div>
                <Button size="sm" onClick={(e) => { e.stopPropagation(); duplicatePage(p.id); }}>⎘</Button>
                <Button size="sm" onClick={(e) => { e.stopPropagation(); deletePage(p.id); }} className="ml-2">✕</Button>
              </div>
            </div>
            <div dangerouslySetInnerHTML={{ __html: template ? renderSvg(p as any, template as any, { zoom: 0.18, showGuides: false }) : '' }} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default PageList;
