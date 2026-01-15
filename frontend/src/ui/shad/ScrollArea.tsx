import React from 'react';

const ScrollArea: React.FC<React.PropsWithChildren<{ className?: string }>> = ({ children, className = '' }) => {
  return (
    <div className={`w-full h-full overflow-auto ${className}`}>
      {children}
    </div>
  );
};

export default ScrollArea;
