import { useEffect, useRef } from 'react';
import { Page } from '../../editor/src/models';
import { useEditorState } from '../state/EditorState';
import useSnap from './useSnap';

type UseDragProps = {
  containerRef: React.RefObject<HTMLElement | null>;
};

function clientToSvgCoords(clientX: number, clientY: number, svg: SVGSVGElement, viewBoxWidth: number, viewBoxHeight: number) {
  const rect = svg.getBoundingClientRect();
  const x = ((clientX - rect.left) * viewBoxWidth) / rect.width;
  const y = ((clientY - rect.top) * viewBoxHeight) / rect.height;
  return { x, y };
}

function safeClone<T>(val: T | undefined, fallback: T): T {
  const toClone = val === undefined || val === null ? fallback : val;
  return JSON.parse(JSON.stringify(toClone));
}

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

function applyDeltaToElement(el: any, dx: number, dy: number) {
  el.bounds = el.bounds || { x: 0, y: 0, width: 0, height: 0 };
  el.bounds.x = el.bounds.x + dx;
  el.bounds.y = el.bounds.y + dy;
  if (el.content && el.content.type === 'group' && Array.isArray(el.content.children)) {
    for (const child of el.content.children) {
      applyDeltaToElement(child, dx, dy);
    }
  }
}

export function useDrag({ containerRef }: UseDragProps) {
  const { page, template, selectedElementId, setPage, executeCommand } = useEditorState();
  const draggingRef = useRef<{ id: string; startX: number; startY: number; initBounds: any } | null>(null);
  // call hooks at top-level
  const snap = useSnap(6);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const svg = container.querySelector('svg') as SVGSVGElement | null;
    if (!svg) return;

    const onMouseDown = (ev: MouseEvent) => {
      const target = ev.target as Element;
      const elNode = target.closest('[data-element-id]') as Element | null;
      if (!elNode) return;
      const id = elNode.getAttribute('data-element-id') || '';
      if (!id || id !== selectedElementId) return; // only drag if selected

      ev.preventDefault();
      const canvas = (template && (template as any).canvas) ? (template as any).canvas : { width: 612, height: 792 };
      const viewBoxWidth = canvas.width;
      const viewBoxHeight = canvas.height;
      const pt = clientToSvgCoords(ev.clientX, ev.clientY, svg, viewBoxWidth, viewBoxHeight);

      const el = findElementById(page.elements as any[], id);
      if (!el) return;

      const initBounds = safeClone(el.bounds, { x: 0, y: 0, width: 0, height: 0 });
      draggingRef.current = { id, startX: pt.x, startY: pt.y, initBounds };
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };

    

    let guideGroup: SVGGElement | null = null;

    const clearGuides = () => {
      if (guideGroup && guideGroup.parentNode) {
        guideGroup.parentNode.removeChild(guideGroup);
        guideGroup = null;
      }
    };

    const renderGuides = (guides: any[]) => {
      clearGuides();
      guideGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      guideGroup.setAttribute('id', 'snap-guides');
      guides.forEach((g: any) => {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', String(g.x1));
        line.setAttribute('y1', String(g.y1));
        line.setAttribute('x2', String(g.x2));
        line.setAttribute('y2', String(g.y2));
        line.setAttribute('stroke', '#f59e0b');
        line.setAttribute('stroke-width', '1');
        line.setAttribute('stroke-dasharray', '4 2');
        guideGroup!.appendChild(line);
      });
      svg.appendChild(guideGroup);
    };

    const onMouseMove = (ev: MouseEvent) => {
      if (!draggingRef.current) return;
      const canvas = (template && (template as any).canvas) ? (template as any).canvas : { width: 612, height: 792, margins: { left: 0, right: 0, top: 0, bottom: 0 } };
      const viewBoxWidth = canvas.width;
      const viewBoxHeight = canvas.height;
      const pt = clientToSvgCoords(ev.clientX, ev.clientY, svg, viewBoxWidth, viewBoxHeight);
      const dr = draggingRef.current;
      const dx = pt.x - dr.startX;
      const dy = pt.y - dr.startY;

      // compute snapping
      const next: Page = JSON.parse(JSON.stringify(page));
      const target = findElementById(next.elements as any[], dr.id);
      if (!target) return;

      // candidates: other element bounds excluding target
      const candidates: any[] = [];
      function collect(nodes: any[]) {
        for (const n of nodes) {
          if (n.id !== dr.id) {
            const nb = n.bounds || { x: 0, y: 0, width: 0, height: 0 };
            candidates.push({ x: nb.x, y: nb.y, width: nb.width, height: nb.height });
          }
          if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) collect(n.content.children);
        }
      }
      collect(next.elements as any[]);
      const margins = (template && (template as any).canvas && (template as any).canvas.margins) || { left: 0, right: 0, top: 0, bottom: 0 };
      const snapRes = snap(dr.initBounds, candidates, canvas.width, canvas.height, margins, dx, dy);

      // apply snapped delta
      const newX = dr.initBounds.x + snapRes.dx;
      const newY = dr.initBounds.y + snapRes.dy;
      const deltaX = newX - target.bounds.x;
      const deltaY = newY - target.bounds.y;
      applyDeltaToElement(target, deltaX, deltaY);
      setPage(next);

      // render guides
      if (snapRes.guides && snapRes.guides.length) renderGuides(snapRes.guides);
      else clearGuides();
    };

    const onMouseUp = (_ev: MouseEvent) => {
      if (draggingRef.current) {
        // finalize command: create move command from initBounds -> final bounds
        const dr = draggingRef.current;
        const finalPage = page; // page has been updated live during dragging
        const target = findElementById(finalPage.elements as any[], dr.id);
        if (target) {
          const finalBounds = safeClone(target.bounds, { x: 0, y: 0, width: 0, height: 0 });
          const initBounds = dr.initBounds;
          if (executeCommand && (initBounds.x !== finalBounds.x || initBounds.y !== finalBounds.y)) {
            const cmd = {
              execute: (p: Page) => {
                const next = JSON.parse(JSON.stringify(p));
                const t = findElementById(next.elements as any[], dr.id);
                if (t) t.bounds = JSON.parse(JSON.stringify(finalBounds));
                return next;
              },
              undo: (p: Page) => {
                const next = JSON.parse(JSON.stringify(p));
                const t = findElementById(next.elements as any[], dr.id);
                if (t) t.bounds = JSON.parse(JSON.stringify(initBounds));
                return next;
              },
            };
            executeCommand(cmd);
          }
        }
        draggingRef.current = null;
      }
      clearGuides();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    svg.addEventListener('mousedown', onMouseDown);

    return () => {
      svg.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [containerRef, page, template, selectedElementId, setPage]);
}

export default useDrag;
