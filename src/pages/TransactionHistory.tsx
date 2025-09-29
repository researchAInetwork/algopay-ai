import React, { useState } from 'react';
import { Search, Filter, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle, XCircle } from 'lucide-react';
import { NeuCard } from '../components/common/NeuCard';
import { NeuInput } from '../components/common/NeuInput';
import { Transaction } from '../types';

export const TransactionHistory: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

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
      txHash: 'TX123...ABC456',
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
      txHash: 'TX789...DEF012',
    },
    {
      id: '3',
      fromAddress: 'user-wallet',
      toAddress: 'recipient-3',
      amount: 75.50,
      currency: 'USD',
      fee: 1.25,
      status: 'pending',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      recipient: { name: 'Emma Davis', email: 'emma@example.com' },
    },
    {
      id: '4',
      fromAddress: 'user-wallet',
      toAddress: 'recipient-4',
      amount: 200.00,
      currency: 'USD',
      fee: 3.00,
      status: 'failed',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      recipient: { name: 'James Wilson', phone: '+1-555-0456' },
    },
  ];

  const filteredTransactions = mockTransactions.filter(transaction => {
    const matchesSearch = transaction.recipient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (transaction.recipient.email && transaction.recipient.email.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFilter = filterStatus === 'all' || transaction.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100 dark:bg-green-900/30';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
      case 'failed':
        return 'text-red-600 bg-red-100 dark:bg-red-900/30';
      default:
        return '';
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          Transaction History
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          View all your transfers and payments
        </p>
      </div>

      {/* Search and Filter */}
      <div className="space-y-4 mb-6">
        <NeuInput
          placeholder="Search transactions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          icon={<Search className="w-5 h-5" />}
        />

        <div className="flex items-center space-x-3">
          <Filter className="w-5 h-5 text-neutral-500" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="flex-1 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-xl px-4 py-3 shadow-neu-inset dark:shadow-neu-dark-inset border-0 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Transactions</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Transaction Summary */}
      <NeuCard className="p-4 mb-6">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-green-600">
              {filteredTransactions.filter(t => t.status === 'completed').length}
            </p>
            <p className="text-sm text-neutral-500">Completed</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-yellow-600">
              {filteredTransactions.filter(t => t.status === 'pending').length}
            </p>
            <p className="text-sm text-neutral-500">Pending</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-red-600">
              {filteredTransactions.filter(t => t.status === 'failed').length}
            </p>
            <p className="text-sm text-neutral-500">Failed</p>
          </div>
        </div>
      </NeuCard>

      {/* Transactions List */}
      <div className="space-y-4">
        {filteredTransactions.length === 0 ? (
          <NeuCard className="p-8 text-center">
            <div className="text-neutral-500">
              <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No transactions found</p>
              <p className="text-sm">Try adjusting your search or filter criteria</p>
            </div>
          </NeuCard>
        ) : (
          filteredTransactions.map((transaction) => (
            <NeuCard key={transaction.id} className="p-4" hover>
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      transaction.toAddress === 'user-wallet' 
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-600' 
                        : 'bg-blue-100 dark:bg-blue-900/30 text-blue-600'
                    }`}>
                      {transaction.toAddress === 'user-wallet' ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                        {transaction.toAddress === 'user-wallet' ? 'Received from' : 'Sent to'} {transaction.recipient.name}
                      </h3>
                      <p className="text-sm text-neutral-500">
                        {new Date(transaction.timestamp).toLocaleDateString()} at {new Date(transaction.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className={`font-bold text-lg ${
                      transaction.toAddress === 'user-wallet' ? 'text-green-600' : 'text-blue-600'
                    }`}>
                      {transaction.toAddress === 'user-wallet' ? '+' : '-'}${transaction.amount.toFixed(2)}
                    </p>
                    <p className="text-xs text-neutral-500">
                      Fee: ${transaction.fee.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Status and Details */}
                <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-700">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(transaction.status)}
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(transaction.status)}`}>
                      {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                    </span>
                  </div>

                  {transaction.txHash && (
                    <div className="text-right">
                      <p className="text-xs text-neutral-500 font-mono">
                        {transaction.txHash}
                      </p>
                    </div>
                  )}
                </div>

                {/* Contact Info */}
                <div className="bg-neutral-50 dark:bg-neutral-800 rounded-lg p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-neutral-600 dark:text-neutral-400">Contact:</span>
                    <span className="text-neutral-900 dark:text-neutral-100">
                      {transaction.recipient.email || transaction.recipient.phone}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-neutral-600 dark:text-neutral-400">ID:</span>
                    <span className="text-neutral-900 dark:text-neutral-100 font-mono">
                      #{transaction.id}
                    </span>
                  </div>
                </div>
              </div>
            </NeuCard>
          ))
        )}
      </div>
    </div>
  );
};