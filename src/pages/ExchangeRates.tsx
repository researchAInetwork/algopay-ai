import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, DollarSign } from 'lucide-react';
import { NeuCard } from '../components/common/NeuCard';
import { NeuButton } from '../components/common/NeuButton';

interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
  change24h?: number;
  timestamp: string;
}

export const ExchangeRates: React.FC = () => {
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const mockRates: ExchangeRate[] = [
    { from: 'USD', to: 'NGN', rate: 1580.50, change24h: 0.25, timestamp: new Date().toISOString() },
    { from: 'USD', to: 'KES', rate: 129.75, change24h: -0.15, timestamp: new Date().toISOString() },
    { from: 'USD', to: 'GHS', rate: 15.85, change24h: 0.08, timestamp: new Date().toISOString() },
    { from: 'USD', to: 'ZAR', rate: 18.92, change24h: -0.32, timestamp: new Date().toISOString() },
    { from: 'USD', to: 'UGX', rate: 3785.20, change24h: 0.12, timestamp: new Date().toISOString() },
    { from: 'USD', to: 'TZS', rate: 2520.80, change24h: 0.05, timestamp: new Date().toISOString() },
    { from: 'EUR', to: 'NGN', rate: 1720.35, change24h: 0.18, timestamp: new Date().toISOString() },
    { from: 'GBP', to: 'NGN', rate: 1950.75, change24h: -0.22, timestamp: new Date().toISOString() },
  ];

  useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setRates(mockRates);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch rates:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'decimal',
      minimumFractionDigits: currency === 'UGX' || currency === 'TZS' ? 0 : 2,
      maximumFractionDigits: currency === 'UGX' || currency === 'TZS' ? 0 : 2,
    }).format(amount);
  };

  const getCurrencyFlag = (currency: string) => {
    const flags: { [key: string]: string } = {
      'USD': '🇺🇸',
      'EUR': '🇪🇺',
      'GBP': '🇬🇧',
      'NGN': '🇳🇬',
      'KES': '🇰🇪',
      'GHS': '🇬🇭',
      'ZAR': '🇿🇦',
      'UGX': '🇺🇬',
      'TZS': '🇹🇿',
    };
    return flags[currency] || '💱';
  };

  const getCurrencyName = (currency: string) => {
    const names: { [key: string]: string } = {
      'USD': 'US Dollar',
      'EUR': 'Euro',
      'GBP': 'British Pound',
      'NGN': 'Nigerian Naira',
      'KES': 'Kenyan Shilling',
      'GHS': 'Ghanaian Cedi',
      'ZAR': 'South African Rand',
      'UGX': 'Ugandan Shilling',
      'TZS': 'Tanzanian Shilling',
    };
    return names[currency] || currency;
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          Exchange Rates
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          Live currency exchange rates
        </p>
      </div>

      {/* Last Updated & Refresh */}
      <NeuCard className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <DollarSign className="w-5 h-5 text-primary-500" />
            <div>
              <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                Live Rates
              </p>
              {lastUpdated && (
                <p className="text-sm text-neutral-500">
                  Updated {lastUpdated.toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
          <NeuButton
            size="sm"
            variant="secondary"
            onClick={fetchRates}
            loading={loading}
          >
            <RefreshCw className="w-4 h-4" />
          </NeuButton>
        </div>
      </NeuCard>

      {/* Exchange Rates List */}
      <div className="space-y-3">
        {loading ? (
          // Loading skeleton
          Array.from({ length: 6 }).map((_, index) => (
            <NeuCard key={index} className="p-4">
              <div className="animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-neutral-200 dark:bg-neutral-700 rounded-full" />
                    <div>
                      <div className="h-4 bg-neutral-200 dark:bg-neutral-700 rounded w-20 mb-2" />
                      <div className="h-3 bg-neutral-200 dark:bg-neutral-700 rounded w-16" />
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="h-5 bg-neutral-200 dark:bg-neutral-700 rounded w-16 mb-1" />
                    <div className="h-3 bg-neutral-200 dark:bg-neutral-700 rounded w-12" />
                  </div>
                </div>
              </div>
            </NeuCard>
          ))
        ) : (
          rates.map((rate, index) => (
            <NeuCard key={index} className="p-4" hover>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center text-lg">
                    {getCurrencyFlag(rate.to)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {rate.from}/{rate.to}
                    </h3>
                    <p className="text-sm text-neutral-500">
                      {getCurrencyName(rate.to)}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <p className="font-bold text-lg text-neutral-900 dark:text-neutral-100">
                    {formatCurrency(rate.rate, rate.to)}
                  </p>
                  {rate.change24h !== undefined && (
                    <div className={`flex items-center justify-end space-x-1 text-sm ${
                      rate.change24h >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {rate.change24h >= 0 ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      <span>
                        {rate.change24h >= 0 ? '+' : ''}{rate.change24h.toFixed(2)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </NeuCard>
          ))
        )}
      </div>

      {/* Rate Calculator */}
      <NeuCard className="p-6">
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
          Quick Calculator
        </h3>
        
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                Amount
              </label>
              <input
                type="number"
                placeholder="100"
                className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-xl shadow-neu-inset dark:shadow-neu-dark-inset border-0 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                From
              </label>
              <select className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-xl shadow-neu-inset dark:shadow-neu-dark-inset border-0 focus:outline-none focus:ring-2 focus:ring-primary-500">
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
              To
            </label>
            <select className="w-full px-4 py-3 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-xl shadow-neu-inset dark:shadow-neu-dark-inset border-0 focus:outline-none focus:ring-2 focus:ring-primary-500">
              <option value="NGN">NGN - Nigerian Naira</option>
              <option value="KES">KES - Kenyan Shilling</option>
              <option value="GHS">GHS - Ghanaian Cedi</option>
              <option value="ZAR">ZAR - South African Rand</option>
              <option value="UGX">UGX - Ugandan Shilling</option>
              <option value="TZS">TZS - Tanzanian Shilling</option>
            </select>
          </div>
          
          <div className="bg-primary-50 dark:bg-primary-900/20 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-primary-700 dark:text-primary-300">Result:</span>
              <span className="text-xl font-bold text-primary-900 dark:text-primary-100">
                158,050.00 NGN
              </span>
            </div>
            <p className="text-sm text-primary-600 dark:text-primary-400 mt-1">
              Rate: 1 USD = 1,580.50 NGN
            </p>
          </div>
        </div>
      </NeuCard>

      {/* Disclaimer */}
      <NeuCard className="p-4 bg-yellow-50 dark:bg-yellow-900/20">
        <p className="text-sm text-yellow-700 dark:text-yellow-300">
          <strong>Disclaimer:</strong> Exchange rates are indicative and may vary at the time of transaction. 
          Actual rates may include additional fees and charges.
        </p>
      </NeuCard>
    </div>
  );
};