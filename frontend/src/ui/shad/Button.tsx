import React from 'react';

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
};

const VARIANT = {
  primary: 'bg-sky-600 text-white border-transparent hover:bg-sky-700',
  secondary: 'bg-white text-gray-900 border border-gray-200 hover:bg-gray-50',
  ghost: 'bg-transparent text-gray-900 border-transparent hover:bg-gray-50',
  danger: 'bg-red-600 text-white border-transparent hover:bg-red-700',
} as const;

const SIZE = {
  sm: 'px-2 py-1 text-sm',
  md: 'px-3 py-1.5 text-sm',
} as const;

const Button: React.FC<Props> = ({ variant = 'secondary', size = 'md', className = '', disabled, children, ...rest }) => {
  const cls = `inline-flex items-center justify-center rounded-md shadow-sm ${VARIANT[variant]} ${SIZE[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : 'focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-sky-500'} ${className}`;
  return (
    <button className={cls} disabled={disabled} {...rest}>
      {children}
    </button>
  );
};

export default Button;
