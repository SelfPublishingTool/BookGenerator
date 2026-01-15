import React from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import Button from './Button';

type Props = {
  label: React.ReactNode;
  children: React.ReactNode;
};

const DropdownMenu: React.FC<Props> = ({ label, children }) => {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <Button variant="secondary" size="md">{label}</Button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content sideOffset={6} align="start" className="min-w-[160px] bg-white border border-gray-200 rounded-md shadow-lg p-1">
          {React.Children.map(children, (c, i) => (
            <Dropdown.Item key={i} className="px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer">{c}</Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
};

export default DropdownMenu;
