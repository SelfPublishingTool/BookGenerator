import React from 'react';

const Tooltip: React.FC<React.PropsWithChildren<{ content: React.ReactNode }>> = ({ content, children }) => {
  return (
    <span className="relative inline-block">
      {children}
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 -top-8 bg-gray-900 text-white text-xs px-2 py-1 rounded-md whitespace-nowrap">
        {content}
      </span>
    </span>
  );
};

export default Tooltip;
