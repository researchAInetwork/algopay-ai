import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Send, Plus, ArrowUpRight, ArrowDownLeft, TrendingUp, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { NeuCard } from '../components/common/NeuCard';
import { NeuButton } from '../components/common/NeuButton';
import { Transaction } from '../types';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showBalance, setShowBalance] = useState(true);
  const [balance] = useState(2456.78);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    // Simulate loading recent transactions
    const mockTransactions: Transaction[] = [
      {
        id: '1',
        fromAddress: 'user-wallet',
        toAddress: 'recipient-1',
        amount: 150.00,
        currency: 'USD',
        fee: 2.50,
        status: 'completed',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        recipient: { name: 'Sarah Johnson', email: 'sarah@example.com' },
      },
      {
        id: '2',
        fromAddress: 'sender-wallet',
        toAddress: 'user-wallet',
        amount: 500.00,
        currency: 'USD',
        fee: 5.00,
        status: 'completed',
        timestamp: new Date(Date.now() - 172800000).toISOString(),
        recipient: { name: 'Michael Chen', phone: '+1-555-0123' },
      },
    ];
    setRecentTransactions(mockTransactions);
  }, []);

  const quickActions = [
    { icon: Send, label: 'Send Money', color: 'bg-primary-500', path: '/send', onClick: () => navigate('/send') },
    { icon: Plus, label: 'Add Funds', color: 'bg-green-500', path: '/add-funds', onClick: () => navigate('/add-funds') },
    { icon: TrendingUp, label: 'Analytics', color: 'bg-blue-500', path: '/analytics', onClick: () => navigate('/analytics') },
  ];

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
      {/* Welcome Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          Welcome back, {user?.firstName}!
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          Your financial dashboard
        </p>
      </div>

      {/* Balance Card */}
      <NeuCard className="p-6">
        <div className="text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-300">
              Total Balance
            </h2>
            <button
              onClick={() => setShowBalance(!showBalance)}
              className="p-1 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
            >
              {showBalance ? (
                <EyeOff className="w-4 h-4 text-neutral-500" />
              ) : (
                <Eye className="w-4 h-4 text-neutral-500" />
              )}
            </button>
          </div>
          
          <div className="mb-2">
            <span className="text-4xl font-bold text-neutral-900 dark:text-neutral-100">
              {showBalance ? `$${balance.toFixed(2)}` : '••••••'}
            </span>
          </div>
          
          <p className="text-neutral-500 text-sm">
            ≈ {showBalance ? `${(balance * 1000000).toFixed(0)} USDC` : '••••••'} on Algorand
          </p>
          
          <div className="flex items-center justify-center space-x-1 mt-2">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-green-500 text-sm font-medium">+2.3% this month</span>
          </div>
        </div>
      </NeuCard>

      {/* Quick Actions */}
      <div>
        <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
          Quick Actions
        </h3>
        <div className="grid grid-cols-3 gap-4">
          {quickActions.map((action, index) => (
            <NeuCard key={index} className="p-4 cursor-pointer" hover onClick={action.onClick}>
              <div className="text-center">
                <div className={`w-12 h-12 ${action.color} rounded-full flex items-center justify-center mx-auto mb-3`}>
                  <action.icon className="w-6 h-6 text-white" />
                </div>
                <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  {action.label}
                </span>
              </div>
            </NeuCard>
          ))}
        </div>
      </div>

      {/* Recent Transactions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Recent Activity
          </h3>
          <button 
            onClick={() => navigate('/history')}
            className="text-primary-500 hover:text-primary-600 text-sm font-medium"
          >
            View All
          </button>
        </div>
        
        <div className="space-y-3">
          {recentTransactions.map((transaction) => (
            <NeuCard key={transaction.id} className="p-4" hover>
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  transaction.toAddress === 'user-wallet' 
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-600' 
                    : 'bg-red-100 dark:bg-red-900/30 text-red-600'
                }`}>
                  {transaction.toAddress === 'user-wallet' ? (
                    <ArrowDownLeft className="w-5 h-5" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5" />
                  )}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {transaction.toAddress === 'user-wallet' ? 'Received from' : 'Sent to'} {transaction.recipient.name}
                    </h4>
                    <span className={`font-bold ${
                      transaction.toAddress === 'user-wallet' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.toAddress === 'user-wallet' ? '+' : '-'}${transaction.amount.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-500">
                    {new Date(transaction.timestamp).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </NeuCard>
          ))}
        </div>
      </div>

      {/* KYC Status */}
      {user?.kycStatus !== 'verified' && (
        <NeuCard 
          className="p-4 bg-yellow-50 dark:bg-yellow-900/20 cursor-pointer" 
          hover
          onClick={() => navigate('/kyc')}
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="font-semibold text-yellow-900 dark:text-yellow-100">
                Complete Verification
              </h4>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                Verify your identity to unlock all features
              </p>
            </div>
          </div>
        </NeuCard>
      )}
    </div>
  );
};