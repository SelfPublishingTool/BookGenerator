import { useCallback, useRef } from 'react';
import { useEditorState } from '../state/EditorState';
import useSnap from './useSnap';

type ResizeHandle = 'nw' | 'ne' | 'se' | 'sw';

export function useResize(containerRef: React.RefObject<HTMLElement | null>) {
  const { page, template, setPage, selectedElementId, executeCommand } = useEditorState();
  const snap = useSnap(6);
  const resizingRef = useRef<any>(null);

  const startResize = useCallback((handle: ResizeHandle) => (ev: MouseEvent) => {
    const container = containerRef.current;
    if (!container) return;
    const svg = container.querySelector('svg') as SVGSVGElement | null;
    if (!svg) return;
    const id = selectedElementId;
    if (!id) return;

    ev.preventDefault();

    // find element
    const findElementById = (nodes: any[], id: string): any | null => {
      for (const n of nodes) {
        if (n.id === id) return n;
        if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
          const found = findElementById(n.content.children, id);
          if (found) return found;
        }
      }
      return null;
    };

    const target = findElementById(page.elements as any[], id);
    if (!target) return;

    const init = JSON.parse(JSON.stringify(target.bounds));

    const start = { x: ev.clientX, y: ev.clientY };

    const viewBoxWidth = template.canvas.width;
    const viewBoxHeight = template.canvas.height;

    const clientToSvg = (clientX: number, clientY: number) => {
      const rect = svg.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) * viewBoxWidth) / rect.width,
        y: ((clientY - rect.top) * viewBoxHeight) / rect.height,
      };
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

    const onMove = (me: MouseEvent) => {
      const pt = clientToSvg(me.clientX, me.clientY);
      const dxClient = pt.x - clientToSvg(start.x, start.y).x;
      const dyClient = pt.y - clientToSvg(start.x, start.y).y;

      // compute prospective bounds depending on handle
      let pbx = init.x;
      let pby = init.y;
      let pbw = init.width;
      let pbh = init.height;

      if (handle === 'se') {
        pbw = Math.max(4, init.width + dxClient);
        pbh = Math.max(4, init.height + dyClient);
      } else if (handle === 'nw') {
        pbx = init.x + dxClient;
        pby = init.y + dyClient;
        pbw = Math.max(4, init.width - dxClient);
        pbh = Math.max(4, init.height - dyClient);
      } else if (handle === 'ne') {
        pby = init.y + dyClient;
        pbw = Math.max(4, init.width + dxClient);
        pbh = Math.max(4, init.height - dyClient);
      } else if (handle === 'sw') {
        pbx = init.x + dxClient;
        pbw = Math.max(4, init.width - dxClient);
        pbh = Math.max(4, init.height + dyClient);
      }

      // enforce lockAspectRatio if present on template section
      const section = (template.sections || []).find((s: any) => s.key === target.sectionKey);
      const lockAR = section?.constraints?.lockAspectRatio;
      if (lockAR) {
        const ratio = init.width / Math.max(1, init.height);
        // decide which dimension is primary based on handle movement magnitude
        if (Math.abs(dxClient) > Math.abs(dyClient)) {
          pbw = Math.max(4, pbw);
          pbh = Math.max(4, Math.round(pbw / ratio));
        } else {
          pbh = Math.max(4, pbh);
          pbw = Math.max(4, Math.round(pbh * ratio));
        }
        // recompute pbx/pby to keep corner anchored appropriately
        if (handle === 'nw') { pbx = init.x + (init.width - pbw); pby = init.y + (init.height - pbh); }
        if (handle === 'ne') { pby = init.y + (init.height - pbh); }
        if (handle === 'sw') { pbx = init.x + (init.width - pbw); }
      }

      // snapping: call snap with init bounds and proposed delta (pbx-init.x, pby-init.y)
      const candidates: any[] = [];
      const collect = (nodes: any[]) => {
        for (const n of nodes) {
          if (n.id !== target.id) candidates.push({ x: n.bounds.x, y: n.bounds.y, width: n.bounds.width, height: n.bounds.height });
          if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) collect(n.content.children);
        }
      };
      collect(page.elements as any[]);

      const margins = template.canvas.margins || { left: 0, right: 0, top: 0, bottom: 0 };
      const snapRes = snap({ x: pbx, y: pby, width: pbw, height: pbh }, candidates, template.canvas.width, template.canvas.height, margins, pbx - init.x, pby - init.y);

      pbx = init.x + snapRes.dx;
      pby = init.y + snapRes.dy;

      // compute final width/height based on handle anchor
      if (handle === 'nw') {
        pbw = init.x + init.width - pbx;
        pbh = init.y + init.height - pby;
      } else if (handle === 'ne') {
        pbw = pbw; // already set
        pbh = init.y + init.height - pby;
      } else if (handle === 'sw') {
        pbw = init.x + init.width - pbx;
        pbh = pbh;
      } else if (handle === 'se') {
        // pbw/pbh already set
      }

      // apply to cloned page
      const next = JSON.parse(JSON.stringify(page));
      const findAndUpdate = (nodes: any[]): boolean => {
        for (const n of nodes) {
          if (n.id === target.id) {
            n.bounds.x = Math.round(pbx);
            n.bounds.y = Math.round(pby);
            n.bounds.width = Math.max(1, Math.round(pbw));
            n.bounds.height = Math.max(1, Math.round(pbh));
            return true;
          }
          if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
            const ok = findAndUpdate(n.content.children);
            if (ok) return true;
          }
        }
        return false;
      };
      findAndUpdate(next.elements as any[]);
      setPage(next);

      if (snapRes.guides && snapRes.guides.length) renderGuides(snapRes.guides);
      else clearGuides();
    };

    const onUp = () => {
      // finalize resize command
      if (resizingRef.current) {
        const dr = resizingRef.current;
        const finalTarget = findElementById(page.elements as any[], dr.id);
        if (finalTarget) {
          const finalBounds = JSON.parse(JSON.stringify(finalTarget.bounds));
          const initBounds = dr.init;
          if (executeCommand && (initBounds.x !== finalBounds.x || initBounds.y !== finalBounds.y || initBounds.width !== finalBounds.width || initBounds.height !== finalBounds.height)) {
            const cmd = {
              execute: (p: any) => {
                const next = JSON.parse(JSON.stringify(p));
                const t = findElementById(next.elements as any[], dr.id);
                if (t) t.bounds = JSON.parse(JSON.stringify(finalBounds));
                return next;
              },
              undo: (p: any) => {
                const next = JSON.parse(JSON.stringify(p));
                const t = findElementById(next.elements as any[], dr.id);
                if (t) t.bounds = JSON.parse(JSON.stringify(initBounds));
                return next;
              },
            };
            executeCommand(cmd);
          }
        }
      }

      clearGuides();
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      resizingRef.current = null;
    };

    resizingRef.current = { id: target.id, handle, init };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [containerRef, page, template, setPage, selectedElementId, snap]);

  return { startResize };
}

export default useResize;
