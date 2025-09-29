import React, { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../utils/cn';

interface NeuInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const NeuInput = forwardRef<HTMLInputElement, NeuInputProps>(
  ({ label, error, icon, className = '', ...props }, ref) => {
    return (
      <div className="space-y-2">
        {label && (
          <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-500">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              'w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100',
              'rounded-xl shadow-neu-inset dark:shadow-neu-dark-inset',
              'border-0 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-50',
              'placeholder-neutral-400 dark:placeholder-neutral-500',
              'transition-all duration-200',
              icon && 'pl-10',
              error && 'ring-2 ring-red-500 ring-opacity-50',
              className
            )}
            {...props}
          />
        </div>
        {error && (
          <p className="text-sm text-red-500">{error}</p>
        )}
      </div>
    );
  }
);

NeuInput.displayName = 'NeuInput';