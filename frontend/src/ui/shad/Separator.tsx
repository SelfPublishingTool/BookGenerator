import React from 'react';

const Separator: React.FC<{ vertical?: boolean }> = ({ vertical = false }) => (
  <div className={vertical ? 'w-px h-full bg-gray-200' : 'h-px w-full bg-gray-200'} />
);

export default Separator;
