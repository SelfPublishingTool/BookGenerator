import { Page, Template, PageElement } from './models';

export type RenderOptions = {
  zoom?: number; // 1 = 100%
  showGuides?: boolean;
};

function escapeHtml(s: string) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderTextElement(id: string, bounds: any, value: string, style: any) {
  const lines = (value || '').split('\n');
  const fontSize = style?.fontSize || 14;
  const fill = style?.color || '#111827';
  const x = bounds.x + 4;
  let y = bounds.y + fontSize + 4;
  const tspans = lines.map((ln) => {
    const t = `<tspan x="${x}" y="${y}" dy="0">${escapeHtml(ln)}</tspan>`;
    y += fontSize + 2;
    return t;
  }).join('');

  return `<g data-element-id="${id}" class="page-element page-element-text">
    <rect x="${bounds.x}" y="${bounds.y}" width="${bounds.width}" height="${bounds.height}" fill="transparent" stroke="none" />
    <text font-family="sans-serif" font-size="${fontSize}" fill="${fill}">${tspans}</text>
  </g>`;
}

function renderImageElement(id: string, bounds: any, assetUrl?: string) {
  if (assetUrl) {
    return `<g data-element-id="${id}" class="page-element page-element-image">
      <image x="${bounds.x}" y="${bounds.y}" width="${bounds.width}" height="${bounds.height}" href="${escapeHtml(assetUrl)}" preserveAspectRatio="xMidYMid slice" />
    </g>`;
  }
  // placeholder
  return `<g data-element-id="${id}" class="page-element page-element-image">
    <rect x="${bounds.x}" y="${bounds.y}" width="${bounds.width}" height="${bounds.height}" fill="#e5e7eb" stroke="#9ca3af" />
    <text pointer-events="none" x="${bounds.x + 8}" y="${bounds.y + 18}" font-size="12" fill="#374151">Image</text>
  </g>`;
}

function renderGroup(id: string, bounds: any, children: PageElement[]) {
  const inner = children.map((c: any) => renderElement(c)).join('\n');
  return `<g data-element-id="${id}" class="page-element page-element-group">
    <rect x="${bounds.x}" y="${bounds.y}" width="${bounds.width}" height="${bounds.height}" fill="transparent" stroke="none" />
    ${inner}
  </g>`;
}

function renderElement(el: any) {
  if (!el) return '';
  if (el.metadata && el.metadata.visible === false) return '';
  const id = el.id;
  const bounds = el.bounds || { x: 0, y: 0, width: 120, height: 80 };
  const content = el.content;
  if (!content) return '';

  if (content.type === 'text') return renderTextElement(id, bounds, content.value || '', el.style || {});
  if (content.type === 'image') return renderImageElement(id, bounds, (content.asset && content.asset.url) || '');
  if (content.type === 'group') return renderGroup(id, bounds, content.children || []);

  return '';
}

export function renderSvg(page: Page, template: Template, opts?: RenderOptions) {
  const zoom = opts?.zoom ?? 1;
  const showGuides = opts?.showGuides ?? true;
  const canvas = template && (template as any).canvas ? (template as any).canvas : { width: 612, height: 792, margins: { left: 72, right: 72, top: 72, bottom: 72 } };
  const w = canvas.width;
  const h = canvas.height;

  const bg = (template && (template as any).style && (template as any).style.colors && (template as any).style.colors.background) || '#ffffff';

  const guides = showGuides
    ? `
    <rect x="0" y="0" width="${w}" height="${h}" fill="${bg}" stroke="#111" stroke-width="0" />
    <!-- margins -->
    <g class="guides">
      <rect x="${canvas.margins.left}" y="${canvas.margins.top}" width="${w - canvas.margins.left - canvas.margins.right}" height="${h - canvas.margins.top - canvas.margins.bottom}" fill="none" stroke="#ef4444" stroke-dasharray="4 4" stroke-width="1" />
    </g>
  `
    : '';

  const elementsSvg = (page.elements || []).map((el) => renderElement(el)).join('\n');

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * zoom)}" height="${Math.round(h * zoom)}" viewBox="0 0 ${w} ${h}" style="background:${bg};">
    <style>
      .page-element { cursor: pointer; }
      .page-element.selected > rect { stroke: #2563eb; stroke-width: 2; fill-opacity:0; }
      .page-element-text text { font-family: Inter, sans-serif; }
    </style>
    <g class="page-root" data-page-id="${page.id}">
      ${guides}
      ${elementsSvg}
    </g>
  </svg>
  `;

  return svg;
}

export function renderToHtml(page: Page, template: Template, opts?: RenderOptions) {
  const svg = renderSvg(page, template, opts);
  const html = `<!doctype html>
  <html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Rendered Page</title>
    <style>
      body { font-family: Arial, Helvetica, sans-serif; margin: 12px; }
      .toolbar { margin-bottom: 8px }
      .svg-wrap { border: 1px solid #e5e7eb; display: inline-block; }
      .page-element.selected > rect { stroke: #2563eb; stroke-width: 2; fill-opacity:0; }
    </style>
  </head>
  <body>
    <div class="toolbar">
      <button id="zoomIn">Zoom In</button>
      <button id="zoomOut">Zoom Out</button>
      <span id="zoomLevel">${opts?.zoom ?? 1}</span>
    </div>
    <div class="svg-wrap">${svg}</div>

    <script>
      (function(){
        let zoom = ${opts?.zoom ?? 1};
        const svg = document.querySelector('svg');
        const zoomLevel = document.getElementById('zoomLevel');
        document.getElementById('zoomIn').addEventListener('click', ()=>{ zoom = Math.min(4, zoom + 0.25); svg.setAttribute('width', Math.round(${template.canvas.width}*zoom)); svg.setAttribute('height', Math.round(${template.canvas.height}*zoom)); zoomLevel.textContent = zoom; });
        document.getElementById('zoomOut').addEventListener('click', ()=>{ zoom = Math.max(0.25, zoom - 0.25); svg.setAttribute('width', Math.round(${template.canvas.width}*zoom)); svg.setAttribute('height', Math.round(${template.canvas.height}*zoom)); zoomLevel.textContent = zoom; });

        // selection
        document.querySelectorAll('[data-element-id]').forEach(el=>{
          el.addEventListener('click', (ev)=>{
            ev.stopPropagation();
            document.querySelectorAll('.page-element.selected').forEach(s=>s.classList.remove('selected'));
            el.classList.add('selected');
          });
        });

        // click blank to clear selection
        svg.addEventListener('click', ()=>{ document.querySelectorAll('.page-element.selected').forEach(s=>s.classList.remove('selected')); });
      })();
    </script>
  </body>
  </html>`;

  return html;
}

export default { renderSvg, renderToHtml };
