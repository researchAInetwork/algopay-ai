import React, { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { BottomNav } from './BottomNav';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../utils/cn';

interface LayoutProps {
  children: ReactNode;
  showBottomNav?: boolean;
}

export const Layout: React.FC<LayoutProps> = ({ children, showBottomNav = true }) => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 transition-colors duration-200">
      {isAuthenticated && <Navbar />}
      <main className={cn(
        'pb-safe',
        isAuthenticated && showBottomNav ? 'pb-20' : '',
        isAuthenticated ? 'pt-16' : ''
      )}>
        {children}
      </main>
      {isAuthenticated && showBottomNav && <BottomNav />}
    </div>
  );
};