import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export type EditorPage = {
  elements: {
    id?: string;
    bounds: { x: number; y: number; width: number; height: number };
    content?: any;
    style?: { fontSize?: number };
  }[];
};

export type Template = {
  canvas: { width: number; height: number };
};

import { getSpec, KdpSpec } from './kdpSpecs';

export type AssetBytes = { bytes: Uint8Array; mimeType?: string; width?: number; height?: number };

export type ExportOptions = {
  // choose a predefined KDP spec or provide explicit trim overrides
  kdpSpecId?: string; // e.g. '6x9'
  dpi?: number; // default 300
  fonts?: { [name: string]: Uint8Array }; // raw font bytes to embed
  defaultFontName?: string;
  // explicit overrides if not using a spec
  trimWidthInches?: number;
  trimHeightInches?: number;
  bleedInches?: number;
};

function inchesToPoints(inches: number) { return inches * 72; }

// Convert editor px coordinates to PDF points using template canvas -> trim mapping
function getScale(template: Template, trimWidthPts: number, trimHeightPts: number) {
  const sx = trimWidthPts / template.canvas.width;
  const sy = trimHeightPts / template.canvas.height;
  // choose uniform scale to preserve layout ratio (we expect template aspect to match trim)
  const s = Math.min(sx, sy);
  return s;
}

export async function exportPagesToPdf(pages: EditorPage[], template: Template, assets: { [key: string]: AssetBytes }, opts: ExportOptions) {
  const dpi = opts.dpi || 300;

  // ensure we have a usable canvas size; if template.canvas is missing, infer from page element bounds or fall back
  let effectiveTemplate: Template | undefined = template;
  if (!effectiveTemplate || !effectiveTemplate.canvas) {
    // try to infer from pages: find max right and bottom extents
    let maxW = 0;
    let maxH = 0;
    for (const p of pages || []) {
      for (const el of p.elements || []) {
        try {
          const rx = (el.bounds?.x || 0) + (el.bounds?.width || 0);
          const by = (el.bounds?.y || 0) + (el.bounds?.height || 0);
          if (rx > maxW) maxW = rx;
          if (by > maxH) maxH = by;
        } catch (e) {
          // ignore
        }
      }
    }
    if (maxW === 0) maxW = 1000;
    if (maxH === 0) maxH = 1500;
    effectiveTemplate = { canvas: { width: maxW, height: maxH } } as Template;
    console.warn('pdfExporter: template.canvas missing — using inferred canvas', effectiveTemplate.canvas);
  }

  // resolve KDP spec or explicit overrides
  let spec: KdpSpec | undefined = undefined;
  if (opts.kdpSpecId) spec = getSpec(opts.kdpSpecId);
  const trimWidthInches = opts.trimWidthInches ?? spec?.trimWidthInches;
  const trimHeightInches = opts.trimHeightInches ?? spec?.trimHeightInches;
  const bleedInches = opts.bleedInches ?? spec?.bleedInches ?? 0;
  if (!trimWidthInches || !trimHeightInches) throw new Error('trim size must be provided via kdpSpecId or explicit trimWidthInches/trimHeightInches');

  const trimW = inchesToPoints(trimWidthInches);
  const trimH = inchesToPoints(trimHeightInches);
  const bleedPts = inchesToPoints(bleedInches);
  const pageW = trimW + bleedPts * 2;
  const pageH = trimH + bleedPts * 2;

  const pdfDoc = await PDFDocument.create();

  // embed fonts
  const embeddedFonts: { [name: string]: any } = {};
  if (opts.fonts) {
    for (const [name, buf] of Object.entries(opts.fonts)) {
      try {
        embeddedFonts[name] = await pdfDoc.embedFont(buf as Uint8Array);
      } catch (e) {
        console.warn('Failed to embed font', name, e);
      }
    }
  }

  // fallback to standard font
  const fallbackFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const defaultFont = (opts.defaultFontName && embeddedFonts[opts.defaultFontName]) ? embeddedFonts[opts.defaultFontName] : fallbackFont;

  const scale = getScale(effectiveTemplate as Template, trimW, trimH);

  for (const p of pages) {
    const page = pdfDoc.addPage([pageW, pageH]);

    // white background
    page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: rgb(1,1,1) });

    // iterate elements and render
    for (const el of p.elements) {
      await renderElement(page, el, { template: effectiveTemplate, scale, bleedPts, assets, dpi, embeddedFonts, defaultFont });
    }
  }

  const bytes = await pdfDoc.save();
  return bytes;
}

async function renderElement(page: any, el: any, ctx: any) {
  const { template, scale, bleedPts, assets, dpi, embeddedFonts, defaultFont } = ctx;
  // element bounds in editor px -> convert to PDF points with scale and offset for bleed
  const x = bleedPts + ((el.bounds && el.bounds.x) ? el.bounds.x * scale : 0);
  // pdf-lib coordinate origin is bottom-left; editor y=0 is top so we need to flip
  const editorHeight = (template && template.canvas && template.canvas.height) ? template.canvas.height : 0;
  const yTop = (el.bounds && el.bounds.y) ? el.bounds.y : 0;
  const h = (el.bounds && el.bounds.height) ? el.bounds.height * scale : 0;
  const w = (el.bounds && el.bounds.width) ? el.bounds.width * scale : 0;
  const y = page.getHeight() - bleedPts - ((yTop + (el.bounds?.height || 0)) * scale);

  if (!el.content) return;
  if (el.content.type === 'text') {
    const fontSizePx = (el.style && el.style.fontSize) ? el.style.fontSize : 14;
    const fontSize = fontSizePx * scale;
    const font = defaultFont;
    const lines = String(el.content.value || '').split('\n');
    let ty = y + h - fontSize; // start from top
    for (const ln of lines) {
      page.drawText(ln, { x: x + 2, y: ty, size: fontSize, font });
      ty -= fontSize + (fontSize * 0.2);
    }
    return;
  }

  if (el.content.type === 'image') {
    const asset = el.content.asset;
    if (!asset) return;
    // asset lookup by url or id
    const key = asset.url || asset.id;
    const assetBytes = assets[key];
    if (!assetBytes) return;

    let img;
    try {
      const bytes = assetBytes.bytes;
      const mime = assetBytes.mimeType || 'image/png';
      if (mime.includes('jpeg') || mime.includes('jpg')) img = await page.doc.embedJpg(bytes);
      else img = await page.doc.embedPng(bytes);
    } catch (e) {
      console.warn('Failed to embed image for element', el.id, e);
      return;
    }

    // ensure image DPI: compute required pixels
    const displayInchesW = (w / 72);
    const displayInchesH = (h / 72);
    const reqPxW = Math.ceil(displayInchesW * dpi);
    const reqPxH = Math.ceil(displayInchesH * dpi);
    if (assetBytes.width && assetBytes.height) {
      if (assetBytes.width < reqPxW || assetBytes.height < reqPxH) {
        console.warn(`Image ${key} is below required ${dpi} DPI for display size (${assetBytes.width}x${assetBytes.height} < ${reqPxW}x${reqPxH})`);
      }
    }

    page.drawImage(img, { x, y, width: w, height: h });
    return;
  }

  if (el.content.type === 'group') {
    for (const child of el.content.children || []) {
      await renderElement(page, child, ctx);
    }
    return;
  }
}

export default { exportPagesToPdf };
