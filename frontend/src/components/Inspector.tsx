import React from 'react';
import { useEditorState } from '../state/EditorState';
import { Button } from '../ui';

function findElementPath(elements: any[], id: string, path: (number | string)[] = []) {
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    if (el.id === id) return { el, parentArray: elements, index: i, path: [...path, i] };
    if (el.content && el.content.type === 'group' && Array.isArray(el.content.children)) {
      const res = findElementPath(el.content.children, id, [...path, i, 'children']);
      if (res) return res;
    }
  }
  return null;
}

export const Inspector: React.FC = () => {
  const { page, commandManager, selectedElementId, setSelectedElementId } = useEditorState();

  if (!selectedElementId) {
    return <div style={{ padding: 12 }}>No element selected</div>;
  }

  const found = findElementPath(page.elements, selectedElementId);
  if (!found) return <div style={{ padding: 12 }}>Selected element not found</div>;

  const { el, parentArray, index } = found as any;

  const toggleVisibility = () => {
    if (!commandManager) return;
    // find current visibility
    function findById(nodes: any[], id: string): any | null {
      for (const n of nodes) {
        if (n.id === id) return n;
        if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
          const found = findById(n.content.children, id);
          if (found) return found;
        }
      }
      return null;
    }

    const target = findById(page.elements, selectedElementId as string);
    if (!target) return;
    const initVisible = !(target.metadata && target.metadata.visible === false);
    const finalVisible = !initVisible;

    const cmd = {
      execute: (p: any) => {
        const next = JSON.parse(JSON.stringify(p));
        const t = findById(next.elements, selectedElementId as string);
        if (t) {
          t.metadata = t.metadata || {};
          t.metadata.visible = finalVisible === false ? false : true;
        }
        return next;
      },
      undo: (p: any) => {
        const next = JSON.parse(JSON.stringify(p));
        const t = findById(next.elements, selectedElementId as string);
        if (t) {
          t.metadata = t.metadata || {};
          t.metadata.visible = initVisible === false ? false : true;
        }
        return next;
      },
    };

    commandManager.execute(cmd);
  };

  const moveChild = (childIndex: number, direction: 'up' | 'down') => {
    if (!commandManager) return;

    // locate parent group id and compute target indices based on current page
    function findParentGroupId(nodes: any[], childId: string): string | null {
      for (const node of nodes) {
        if (node.content && node.content.type === 'group' && Array.isArray(node.content.children)) {
          for (let i = 0; i < node.content.children.length; i++) {
            if (node.content.children[i].id === childId) return node.id;
          }
          const nested = findParentGroupId(node.content.children, childId);
          if (nested) return nested;
        }
      }
      return null;
    }

    const parentId = findParentGroupId(page.elements, el.id);
    if (!parentId) return;

    const cmd = {
      execute: (p: any) => {
        const next = JSON.parse(JSON.stringify(p));
        const parent = (function find(nodes: any[], id: string): any | null {
          for (const n of nodes) {
            if (n.id === id) return n;
            if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
              const found = find(n.content.children, id);
              if (found) return found;
            }
          }
          return null;
        })(next.elements, parentId);
        if (!parent) return next;
        const children = parent.content.children;
        const from = children.findIndex((c: any) => c.id === el.id);
        if (from === -1) return next;
        const to = direction === 'up' ? Math.max(0, from - 1) : Math.min(children.length - 1, from + 1);
        if (from === to) return next;
        const [item] = children.splice(from, 1);
        children.splice(to, 0, item);
        return next;
      },
      undo: (p: any) => {
        const next = JSON.parse(JSON.stringify(p));
        const parent = (function find(nodes: any[], id: string): any | null {
          for (const n of nodes) {
            if (n.id === id) return n;
            if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
              const found = find(n.content.children, id);
              if (found) return found;
            }
          }
          return null;
        })(next.elements, parentId);
        if (!parent) return next;
        const children = parent.content.children;
        // locate current index of element and move in opposite direction
        const cur = children.findIndex((c: any) => c.id === el.id);
        if (cur === -1) return next;
        const to = direction === 'up' ? Math.min(children.length - 1, cur + 1) : Math.max(0, cur - 1);
        if (cur === to) return next;
        const [item] = children.splice(cur, 1);
        children.splice(to, 0, item);
        return next;
      },
    };

    commandManager.execute(cmd);
  };

  const renderGroupChildren = (groupEl: any) => {
    const children = groupEl.content.children || [];
    return (
      <div>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Children</div>
        {children.map((c: any, i: number) => (
          <div key={c.id} style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13 }}>{c.id}</div>
              <div style={{ fontSize: 12, color: '#444' }}>{c.content?.type} — {JSON.stringify(c.bounds)}</div>
            </div>
            <div>
                <Button size="sm" onClick={() => moveChild(i, 'up')} disabled={i === 0}>↑</Button>
                <Button size="sm" onClick={() => moveChild(i, 'down')} disabled={i === children.length - 1} style={{ marginLeft: 6 }}>↓</Button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Replace Image handler (only shown for image elements)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const onReplaceImageClick = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const onFileChange = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const input = ev.currentTarget;
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    const url = URL.createObjectURL(file);
    if (!commandManager) { input.value = ''; return; }

    const prevAsset = el.content && el.content.asset ? JSON.parse(JSON.stringify(el.content.asset)) : null;

    const cmd = {
      execute: (p: any) => {
        const next = JSON.parse(JSON.stringify(p));
        function find(nodes: any[]): any | null {
          for (const n of nodes) {
            if (n.id === el.id) return n;
            if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
              const found = find(n.content.children);
              if (found) return found;
            }
          }
          return null;
        }
        const t = find(next.elements);
        if (t && t.content && t.content.type === 'image') {
          t.content.asset = { url };
        }
        return next;
      },
      undo: (p: any) => {
        const next = JSON.parse(JSON.stringify(p));
        function find(nodes: any[]): any | null {
          for (const n of nodes) {
            if (n.id === el.id) return n;
            if (n.content && n.content.type === 'group' && Array.isArray(n.content.children)) {
              const found = find(n.content.children);
              if (found) return found;
            }
          }
          return null;
        }
        const t = find(next.elements);
        if (t && t.content && t.content.type === 'image') {
          if (prevAsset) t.content.asset = prevAsset; else delete t.content.asset;
        }
        return next;
      }
    };

    commandManager.execute(cmd);
    setSelectedElementId(el.id);
    input.value = '';
  };

  return (
    <div style={{ padding: 12, width: 320, borderLeft: '1px solid #eee' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontWeight: 700 }}>Inspector</div>
        <div>
            <Button size="sm" onClick={() => setSelectedElementId(null)}>Clear</Button>
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <div><strong>id:</strong> {el.id}</div>
        <div><strong>sectionKey:</strong> {el.sectionKey}</div>
        <div><strong>type:</strong> {el.content?.type}</div>
        <div><strong>position:</strong> {JSON.stringify(el.bounds)}</div>
      </div>

      <div style={{ marginTop: 12 }}>
        <label>
          <input type="checkbox" checked={!(el.metadata && el.metadata.visible === false)} onChange={toggleVisibility} /> Visible
        </label>
      </div>

      {el.content && el.content.type === 'image' ? (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Image</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button onClick={onReplaceImageClick}>Replace Image</Button>
          </div>
          <input ref={(r) => (fileInputRef.current = r)} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFileChange} />
        </div>
      ) : null}

      {el.content && el.content.type === 'group' ? (
        <div style={{ marginTop: 12 }}>{renderGroupChildren(el)}</div>
      ) : null}
    </div>
  );
};

export default Inspector;
