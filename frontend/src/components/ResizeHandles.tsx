import React, { useEffect } from 'react';
import { useEditorState } from '../state/EditorState';
import useResize from '../hooks/useResize';

type Props = { containerRef: React.RefObject<HTMLElement | null> };

export const ResizeHandles: React.FC<Props> = ({ containerRef }) => {
  const { page, selectedElementId, template } = useEditorState();
  const { startResize } = useResize(containerRef);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const svg = container.querySelector('svg') as SVGSVGElement | null;
    if (!svg) return;

    // remove previous handles
    const existing = svg.querySelector('#resize-handles');
    if (existing) existing.remove();

    if (!selectedElementId) return;

    // find element bounds
    function find(nodes: any[]): any | null {
      for (const n of nodes) {
        if (n.id === selectedElementId) return n;
        if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
          const f = find(n.content.children);
          if (f) return f;
        }
      }
      return null;
    }

    const el = find(page.elements as any[]);
    if (!el) return;
    const b = el.bounds || { x: 0, y: 0, width: 120, height: 80 };

    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('id', 'resize-handles');

    const size = 8;
    const handles: { pos: [number, number]; name: 'nw' | 'ne' | 'se' | 'sw' }[] = [
      [[b.x, b.y], 'nw'],
      [[b.x + b.width, b.y], 'ne'],
      [[b.x + b.width, b.y + b.height], 'se'],
      [[b.x, b.y + b.height], 'sw'],
    ];

    handles.forEach((h) => {
      const pos = Array.isArray(h.pos) ? h.pos : [0, 0];
      const px = pos[0] ?? 0;
      const py = pos[1] ?? 0;
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      circle.setAttribute('x', String(px - size / 2));
      circle.setAttribute('y', String(py - size / 2));
      circle.setAttribute('width', String(size));
      circle.setAttribute('height', String(size));
      circle.setAttribute('fill', '#fff');
      circle.setAttribute('stroke', '#111827');
      circle.setAttribute('stroke-width', '1');
      circle.style.cursor = 'nwse-resize';
      circle.setAttribute('data-handle', h.name);
      circle.addEventListener('mousedown', (ev: MouseEvent) => startResize(h.name)(ev));
      g.appendChild(circle);
    });

    svg.appendChild(g);

    return () => {
      const ex = svg.querySelector('#resize-handles');
      if (ex) ex.remove();
    };
  }, [containerRef, page, selectedElementId, startResize, template]);

  return null;
};

export default ResizeHandles;
