import React from 'react';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
};

const VARIANT_CLASSES: Record<string, string> = {
  primary: 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700',
  secondary: 'bg-white border-gray-200 text-gray-900 hover:bg-gray-50',
  ghost: 'bg-transparent border-transparent text-gray-900 hover:bg-gray-50',
  danger: 'bg-red-500 border-red-500 text-white hover:bg-red-600',
};

const SIZE_CLASSES: Record<string, string> = {
  sm: 'px-2 py-1 text-sm',
  md: 'px-3 py-1.5 text-sm',
};

export const Button: React.FC<ButtonProps> = ({ variant = 'secondary', size = 'md', children, className = '', disabled, ...rest }) => {
  const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.secondary;
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const disabledCls = disabled ? 'opacity-50 cursor-not-allowed' : 'focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500';
  const cls = `inline-flex items-center justify-center rounded-md border ${variantCls} ${sizeCls} ${disabledCls} ${className}`.trim();

  return (
    <button className={cls} disabled={disabled} {...rest}>
      {children}
    </button>
  );
};

export default Button;
