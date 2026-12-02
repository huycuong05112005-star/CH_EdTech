import React from 'react';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  sizeVariant?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ sizeVariant = 'md', leftIcon, rightIcon, error, className = '', disabled, ...props }, ref) => {
    const sizeClasses = {
      sm: 'h-8 px-2.5 text-caption',
      md: 'h-9 px-3 text-label',
      lg: 'h-10 px-3.5 text-body',
    }[sizeVariant];

    return (
      <div className="w-full relative flex flex-col">
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-2.5 text-slate-400 dark:text-slate-500 pointer-events-none shrink-0">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            disabled={disabled}
            className={`w-full bg-white dark:bg-slate-900 border rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-50 disabled:bg-slate-50 dark:disabled:bg-slate-950 ${sizeClasses} ${
              leftIcon ? 'pl-8' : ''
            } ${rightIcon ? 'pr-8' : ''} ${
              error
                ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-slate-200 dark:border-slate-800 focus:border-primary-500'
            } ${className}`}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-2.5 text-slate-400 dark:text-slate-500 shrink-0">
              {rightIcon}
            </span>
          )}
        </div>
        {error && <span className="text-caption text-rose-500 mt-1 font-medium">{error}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';

