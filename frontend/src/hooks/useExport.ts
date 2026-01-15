import pdfExporter from '../../../export/src/pdfExporter';
import { useEditorState } from '../state/EditorState';

export default function useExport() {
  const { pages, template } = useEditorState();

  const collectImageUrls = (pagesList: any[]) => {
    const urls = new Set<string>();
    const walk = (nodes: any[]) => {
      for (const n of nodes || []) {
        if (n.content && n.content.type === 'image') {
          const asset = n.content.asset || {};
          if (asset.url) urls.add(asset.url);
          else if (asset.id && typeof asset.id === 'string') urls.add(asset.id);
        }
        if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
          walk(n.content.children);
        }
      }
    };
    for (const p of pagesList) walk(p.elements || []);
    return Array.from(urls);
  };

  const fetchAssetBytes = async (url: string) => {
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Failed to fetch ${url}: ${resp.status}`);
      const buf = await resp.arrayBuffer();
      const ct = resp.headers.get('content-type') || undefined;
      return { bytes: new Uint8Array(buf), mimeType: ct };
    } catch (e) {
      console.warn('fetchAssetBytes error', e);
      return null;
    }
  };

  return async function downloadPdf() {
    if (!template) {
      alert('Template missing');
      return;
    }

    try {
      const ordered = pages.slice().sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
      const urls = collectImageUrls(ordered as any[]);
      const assets: any = {};
      for (const u of urls) {
        const fetched = await fetchAssetBytes(u);
        if (fetched) assets[u] = { bytes: fetched.bytes, mimeType: fetched.mimeType };
      }

      const opts = { kdpSpecId: '6x9', dpi: 300, bleedInches: 0.125 } as any;

      const bytes = await pdfExporter.exportPagesToPdf(ordered as any, template as any, assets, opts);

      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'book-interior.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export failed', e);
      alert('Export failed: ' + String((e as any).message || e));
    }
  };
}
