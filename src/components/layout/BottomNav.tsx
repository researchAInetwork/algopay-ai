import React from 'react';
import { Home, Send, History, User, TrendingUp, Bot } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { NeuCard } from '../common/NeuCard';

const navItems = [
  { icon: Home, label: 'Home', path: '/dashboard' },
  { icon: Send, label: 'Send', path: '/send' },
  { icon: Bot, label: 'AI', path: '/ai-assistant' },
  { icon: TrendingUp, label: 'Rates', path: '/rates' },
  { icon: User, label: 'Profile', path: '/profile' },
];

export const BottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-700">
      <div className="max-w-lg mx-auto px-4 py-2">
        <NeuCard className="px-2 py-3">
          <div className="flex items-center justify-around">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`flex flex-col items-center space-y-1 p-2 rounded-lg transition-all duration-200 ${
                    isActive 
                      ? 'text-primary-500 transform scale-110' 
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-primary-500'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>
        </NeuCard>
      </div>
    </div>
  );
};