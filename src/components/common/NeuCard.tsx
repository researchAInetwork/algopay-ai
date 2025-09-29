import React, { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface NeuCardProps {
  children: ReactNode;
  className?: string;
  inset?: boolean;
  hover?: boolean;
  onClick?: () => void;
}

export const NeuCard: React.FC<NeuCardProps> = ({ 
  children, 
  className = '', 
  inset = false,
  hover = false,
  onClick 
}) => {
  return (
    <div
      className={cn(
        'bg-neutral-50 dark:bg-neutral-800 rounded-2xl transition-all duration-300',
        inset 
          ? 'shadow-neu-inset dark:shadow-neu-dark-inset' 
          : 'shadow-neu dark:shadow-neu-dark',
        hover && 'hover:shadow-neu-lg dark:hover:shadow-neu-dark cursor-pointer transform hover:-translate-y-1',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
};