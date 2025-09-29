import { useState, useEffect } from 'react';
import { apiService } from '../services/api';

interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
  timestamp: string;
}

interface UseExchangeRatesResult {
  rates: ExchangeRate[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const useExchangeRates = (from?: string, to?: string): UseExchangeRatesResult => {
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRates = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await apiService.getExchangeRates(from, to);
      
      if (result.success && result.data) {
        setRates(result.data.rates || []);
      } else {
        setError(result.error || 'Failed to fetch exchange rates');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, [from, to]);

  return {
    rates,
    loading,
    error,
    refetch: fetchRates,
  };
};