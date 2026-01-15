import React from 'react';
import { Button } from './Button';

type MenuProps = {
  label: React.ReactNode;
  children: React.ReactNode;
};

export const DropdownMenu: React.FC<MenuProps> = ({ label, children }) => {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const onDown = (ev: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(ev.target as Node)) setOpen(false);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const items = React.Children.toArray(children as any);

  return (
    <div className="relative" ref={ref}>
      <Button
        variant="secondary"
        size="md"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((s) => !s)}
      >
        {label}
      </Button>

      {open ? (
        <div
          className="absolute left-0 mt-2 bg-white border border-gray-200 rounded-md shadow-lg z-50 min-w-[160px]"
          role="menu"
          aria-label="dropdown"
        >
          {items.map((child, i) => {
            if (React.isValidElement(child)) {
              const orig = child as React.ReactElement<any>;
              const handleClick = (e: any) => {
                orig.props.onClick && orig.props.onClick(e);
                setOpen(false);
              };
              const handleKey = (e: React.KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  orig.props.onClick && orig.props.onClick(e as any);
                  setOpen(false);
                }
                orig.props.onKeyDown && orig.props.onKeyDown(e as any);
              };
              return (
                <div key={i} role="menuitem" tabIndex={0} className="px-3 py-2 hover:bg-gray-100 cursor-pointer" onClick={handleClick} onKeyDown={handleKey}>
                  {React.cloneElement(orig, { 'aria-hidden': true })}
                </div>
              );
            }
            return (
              <div key={i} role="menuitem" tabIndex={0} className="px-3 py-2 hover:bg-gray-100 cursor-pointer" onClick={() => setOpen(false)}>
                {child as React.ReactNode}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

export default DropdownMenu;
