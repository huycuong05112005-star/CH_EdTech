import React from 'react';

export type IconButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'active';
export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  title: string;
  badge?: number | string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  variant = 'ghost',
  size = 'md',
  title,
  badge,
  disabled,
  className = '',
  ...props
}) => {
  const sizeClasses = {
    sm: 'w-7 h-7 text-xs rounded-md',
    md: 'w-8 h-8 text-sm rounded-md',
    lg: 'w-10 h-10 text-base rounded-lg',
  }[size];

  const variantClasses = {
    primary: 'bg-primary-600 hover:bg-primary-500 text-white shadow-sm',
    secondary:
      'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700',
    outline:
      'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
    ghost:
      'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
    active:
      'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-800 font-semibold shadow-xs',
  }[variant];

  return (
    <button
      title={title}
      aria-label={title}
      disabled={disabled}
      className={`relative inline-flex items-center justify-center transition-all select-none disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {icon}
      {badge !== undefined && (
        <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-4 h-4 bg-primary-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
          {badge}
        </span>
      )}
    </button>
  );
};

