import { useCallback } from 'react';

export type GuideLine = { x1: number; y1: number; x2: number; y2: number };

type SnapResult = {
  dx: number;
  dy: number;
  guides: GuideLine[];
};

type Bounds = { x: number; y: number; width: number; height: number };

export function useSnap(threshold = 6) {
  // sources: pageMargins, pageCenter, elementEdges
  const snap = useCallback((bounds: Bounds, candidates: Bounds[], pageWidth: number, pageHeight: number, margins: { left: number; right: number; top: number; bottom: number }, proposedDx: number, proposedDy: number): SnapResult => {
    const res: SnapResult = { dx: proposedDx, dy: proposedDy, guides: [] };

    // compute the prospective bounds after applying proposed delta
    const pb = { x: bounds.x + proposedDx, y: bounds.y + proposedDy, width: bounds.width, height: bounds.height };

    // helper to check snapping on one axis
    function snapValue(value: number, targets: number[]): { snapped: number | null; guide?: GuideLine } {
      for (const t of targets) {
        const diff = t - value;
        if (Math.abs(diff) <= threshold) {
          return { snapped: t, guide: { x1: t, y1: 0, x2: t, y2: pageHeight } };
        }
      }
      return { snapped: null };
    }

    // vertical snapping (x axis) targets: left/right margins, center, other element left/right
    const xTargets: number[] = [];
    xTargets.push(margins.left);
    xTargets.push(pageWidth - margins.right - pb.width); // align to right margin
    xTargets.push(Math.round(pageWidth / 2 - pb.width / 2)); // center
    for (const c of candidates) {
      xTargets.push(c.x); // left
      xTargets.push(c.x + c.width); // right
    }

    // horizontal snapping (y axis) targets: top/bottom margins, center, other element top/bottom
    const yTargets: number[] = [];
    yTargets.push(margins.top);
    yTargets.push(pageHeight - margins.bottom - pb.height);
    yTargets.push(Math.round(pageHeight / 2 - pb.height / 2));
    for (const c of candidates) {
      yTargets.push(c.y);
      yTargets.push(c.y + c.height);
    }

    // try snapping left edge
    const snapLeft = snapValue(pb.x, xTargets);
    if (snapLeft.snapped !== null) {
      const dx = snapLeft.snapped - bounds.x;
      res.dx = dx;
      if (snapLeft.guide) res.guides.push(snapLeft.guide);
    }

    // try snapping top edge
    const snapTop = snapValue(pb.y, yTargets);
    if (snapTop.snapped !== null) {
      const dy = snapTop.snapped - bounds.y;
      res.dy = dy;
      if (snapTop.guide) res.guides.push(snapTop.guide);
    }

    // additionally, snap to element centers if close
    const xCenterTargets = candidates.map((c) => c.x + c.width / 2);
    const snapCenterX = snapValue(pb.x + pb.width / 2, xCenterTargets);
    if (snapCenterX.snapped !== null) {
      const targetLeft = snapCenterX.snapped - pb.width / 2;
      res.dx = targetLeft - bounds.x;
      res.guides.push({ x1: snapCenterX.snapped, y1: 0, x2: snapCenterX.snapped, y2: pageHeight });
    }

    const yCenterTargets = candidates.map((c) => c.y + c.height / 2);
    const snapCenterY = snapValue(pb.y + pb.height / 2, yCenterTargets);
    if (snapCenterY.snapped !== null) {
      const targetTop = snapCenterY.snapped - pb.height / 2;
      res.dy = targetTop - bounds.y;
      res.guides.push({ x1: 0, y1: snapCenterY.snapped, x2: pageWidth, y2: snapCenterY.snapped });
    }

    return res;
  }, [threshold]);

  return snap;
}

export default useSnap;
