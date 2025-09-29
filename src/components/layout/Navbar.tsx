import React from 'react';
import { Bell, Settings } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { NeuCard } from '../common/NeuCard';

export const Navbar: React.FC = () => {
  const { user } = useAuth();
  const { toggleTheme } = useTheme();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-neutral-50 dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-700">
      <div className="max-w-lg mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-lg">A</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
                AlgoPay
              </h1>
              <p className="text-xs text-neutral-500">
                {user ? `Welcome, ${user.firstName}` : 'Cross-Border Remittance'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <NeuCard className="p-2" hover>
              <Bell className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
            </NeuCard>
            <NeuCard className="p-2" hover onClick={toggleTheme}>
              <Settings className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
            </NeuCard>
          </div>
        </div>
      </div>
    </nav>
  );
};