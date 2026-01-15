import React, { useEffect, useRef } from 'react';
import { renderSvg } from 'editor';
import useDrag from '../hooks/useDrag';
import ResizeHandles from './ResizeHandles';
import { useEditorState } from '../state/EditorState';
import useExport from '../hooks/useExport';
import { Button } from '../ui';

export const EditorPreview: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { pages, page, template, zoom, selectedElementId, setSelectedElementId, setZoom, commandManager, setPage } = useEditorState();
  if (!page) {
    return <div style={{ padding: 12 }}>No page selected. Add a page to begin editing.</div>;
  }
  // enable drag behavior for selected element
  useDrag({ containerRef });

  useEffect(() => {
    if (!containerRef.current) return;
    const svg = renderSvg(page, template, { zoom, showGuides: true });
    // ensure container is positioned so overlays can be absolutely positioned inside
    if (containerRef.current.style.position === '') containerRef.current.style.position = 'relative';
    containerRef.current.innerHTML = svg;

    // attach selection handlers only to top-level page elements (avoid nested page-element ids)
    const els = Array.from(containerRef.current.querySelectorAll('.page-root > [data-element-id]')) as Element[];
    const onElemClick = (ev: Event) => {
      ev.stopPropagation();
      const target = ev.currentTarget as Element;
      const id = target.getAttribute('data-element-id');
      if (!id) return;
      setSelectedElementId(id);
    };

    els.forEach((el) => el.addEventListener('click', onElemClick));

    // double-click on text elements to enter edit mode
    const textEls = Array.from(containerRef.current.querySelectorAll('.page-root .page-element-text')) as Element[];
    const activeOverlay: { node?: HTMLTextAreaElement } = {};

    function findElementById(nodes: any[], id: string): any | null {
      for (const n of nodes) {
        if (n.id === id) return n;
        if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
          const found = findElementById(n.content.children, id);
          if (found) return found;
        }
      }
      return null;
    }

    const onTextDbl = (ev: MouseEvent) => {
      ev.stopPropagation();
      const target = ev.currentTarget as Element;
      const id = target.getAttribute('data-element-id');
      if (!id) return;
      // ensure element is text in our page model
      const el = findElementById(page.elements as any[], id);
      if (!el || !el.content || el.content.type !== 'text') return;

      // prevent multiple overlays
      if (activeOverlay.node) return;

      const containerRect = containerRef.current!.getBoundingClientRect();
      const elemRect = (target as Element).getBoundingClientRect();

      const ta = document.createElement('textarea');
      ta.value = el.content.value || '';
      ta.setAttribute('data-editing-id', id);
      ta.style.position = 'absolute';
      ta.style.left = `${elemRect.left - containerRect.left}px`;
      ta.style.top = `${elemRect.top - containerRect.top}px`;
      ta.style.width = `${elemRect.width}px`;
      ta.style.height = `${elemRect.height}px`;
      ta.style.resize = 'none';
      ta.style.padding = '6px';
      ta.style.fontFamily = 'Inter, sans-serif';
      ta.style.fontSize = '14px';
      ta.style.boxSizing = 'border-box';
      ta.style.zIndex = '999';
      ta.style.background = 'white';
      ta.style.border = '1px solid rgba(0,0,0,0.2)';

      const finish = (commit: boolean) => {
        const value = ta.value;
        const oldValue = el.content.value || '';
        if (commit && commandManager && value !== oldValue) {
          const cmd = {
            execute: (p: any) => {
              const next = JSON.parse(JSON.stringify(p));
              const t = findElementById(next.elements, id);
              if (t && t.content && t.content.type === 'text') t.content.value = value;
              return next;
            },
            undo: (p: any) => {
              const next = JSON.parse(JSON.stringify(p));
              const t = findElementById(next.elements, id);
              if (t && t.content && t.content.type === 'text') t.content.value = oldValue;
              return next;
            },
          };
          commandManager.execute(cmd);
        }
        // remove overlay
        if (ta.parentNode) ta.parentNode.removeChild(ta);
        activeOverlay.node = undefined;
      };

      ta.addEventListener('keydown', (ke: KeyboardEvent) => {
        if (ke.key === 'Enter') {
          ke.preventDefault();
          finish(true);
        } else if (ke.key === 'Escape') {
          ke.preventDefault();
          finish(false);
        }
      });

      ta.addEventListener('blur', () => finish(true));

      containerRef.current!.appendChild(ta);
      ta.focus();
      // position caret at end
      ta.selectionStart = ta.value.length;
      ta.selectionEnd = ta.value.length;
      activeOverlay.node = ta;
    };

    textEls.forEach((t) => t.addEventListener('dblclick', onTextDbl as EventListener));

    const root = containerRef.current.querySelector('svg');
    const onRootClick = () => setSelectedElementId(null);
    if (root) root.addEventListener('click', onRootClick);

    return () => {
      els.forEach((el) => el.removeEventListener('click', onElemClick));
      textEls.forEach((t) => t.removeEventListener('dblclick', onTextDbl as EventListener));
      if (root) root.removeEventListener('click', onRootClick);
      // cleanup any lingering overlay
      if (containerRef.current && containerRef.current.querySelector('textarea[data-editing-id]')) {
        const ta = containerRef.current.querySelector('textarea[data-editing-id]') as HTMLTextAreaElement | null;
        if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
      }
    };
  }, [page, template, zoom, setSelectedElementId]);

  // update selected class when selectedElementId changes
  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.querySelectorAll('.page-element.selected').forEach((s) => s.classList.remove('selected'));
    if (selectedElementId) {
      const el = containerRef.current.querySelector(`[data-element-id=\"${selectedElementId}\"]`);
      if (el) el.classList.add('selected');
    }
  }, [selectedElementId]);

  // keyboard nudging: arrow keys move selected element; Shift = 10px
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (!selectedElementId) return;
      if (!commandManager) return;
      // disable nudging while inline text editing is active
      if (containerRef.current && containerRef.current.querySelector('textarea[data-editing-id]')) return;

      const step = ev.shiftKey ? 10 : 1;
      let dx = 0;
      let dy = 0;
      if (ev.key === 'ArrowLeft') dx = -step;
      else if (ev.key === 'ArrowRight') dx = step;
      else if (ev.key === 'ArrowUp') dy = -step;
      else if (ev.key === 'ArrowDown') dy = step;
      else return;

      ev.preventDefault();

      // apply move command
      const id = selectedElementId;

      const applyDeltaToNode = (node: any, ddx: number, ddy: number) => {
        node.bounds = node.bounds || { x: 0, y: 0, width: 0, height: 0 };
        node.bounds.x = node.bounds.x + ddx;
        node.bounds.y = node.bounds.y + ddy;
        if (node.content && node.content.type === 'group' && Array.isArray(node.content.children)) {
          for (const c of node.content.children) applyDeltaToNode(c, ddx, ddy);
        }
      };

      const cmd = {
        execute: (p: any) => {
          const next = JSON.parse(JSON.stringify(p));
          const findAndApply = (nodes: any[]): boolean => {
            for (const n of nodes) {
              if (n.id === id) {
                applyDeltaToNode(n, dx, dy);
                return true;
              }
              if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
                const ok = findAndApply(n.content.children);
                if (ok) return true;
              }
            }
            return false;
          };
          findAndApply(next.elements);
          return next;
        },
        undo: (p: any) => {
          const next = JSON.parse(JSON.stringify(p));
          const findAndApply = (nodes: any[]): boolean => {
            for (const n of nodes) {
              if (n.id === id) {
                applyDeltaToNode(n, -dx, -dy);
                return true;
              }
              if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
                const ok = findAndApply(n.content.children);
                if (ok) return true;
              }
            }
            return false;
          };
          findAndApply(next.elements);
          return next;
        },
      };

      commandManager.execute(cmd);
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedElementId, commandManager, page]);

  const downloadPdf = useExport();

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <div>
          <Button onClick={() => setZoom(Math.max(0.25, zoom - 0.25))} size="sm">Zoom -</Button>
          <Button onClick={() => setZoom(Math.min(4, zoom + 0.25))} size="sm" style={{ marginLeft: 8 }}>Zoom +</Button>
          <span style={{ marginLeft: 12 }}>Zoom: {zoom.toFixed(2)}</span>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          {/* Canvas toolbar should not include export; only zoom controls remain here. */}
        </div>
      </div>
      <div ref={containerRef} />

      <ResizeHandles containerRef={containerRef} />
    </div>
  );
};

export default EditorPreview;
