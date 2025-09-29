const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<{ success: boolean; data?: T; error?: string }> {
    try {
      const token = localStorage.getItem('authToken');
      
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
          ...options.headers,
        },
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Request failed');
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Deposit (Collection) APIs
  async initiateDeposit(depositData: {
    amount: number;
    currency: string;
    paymentMethod: string;
    customer: {
      name: string;
      email: string;
      phone: string;
    };
  }) {
    return this.request('/deposit', {
      method: 'POST',
      body: JSON.stringify(depositData),
    });
  }

  async getDepositStatus(depositId: string) {
    return this.request(`/deposit/${depositId}`);
  }

  // Payout (Disbursement) APIs
  async initiatePayout(payoutData: {
    amount: number;
    currency: string;
    paymentMethod: string;
    recipient: {
      name: string;
      accountNumber: string;
      bankCode?: string;
      phone?: string;
    };
  }) {
    return this.request('/payout', {
      method: 'POST',
      body: JSON.stringify(payoutData),
    });
  }

  async getPayoutStatus(payoutId: string) {
    return this.request(`/payout/${payoutId}`);
  }

  // Exchange Rates API
  async getExchangeRates(from?: string, to?: string) {
    const params = new URLSearchParams();
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/rates${query}`);
  }

  // Wallet APIs
  async getWalletBalance() {
    return this.request('/wallet/balance');
  }

  // Transaction APIs
  async getTransactions(limit = 50, offset = 0) {
    return this.request(`/transactions?limit=${limit}&offset=${offset}`);
  }

  // Authentication APIs (mock for now)
  async login(email: string, password: string) {
    // Mock implementation - replace with actual API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: {
            token: 'mock-jwt-token',
            user: {
              id: '1',
              email,
              firstName: 'John',
              lastName: 'Doe',
              phone: '+1234567890',
              kycStatus: 'verified',
            },
          },
        });
      }, 1000);
    });
  }

  async register(userData: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }) {
    // Mock implementation - replace with actual API call
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: {
            token: 'mock-jwt-token',
            user: {
              id: Math.random().toString(36).substr(2, 9),
              email: userData.email,
              firstName: userData.firstName,
              lastName: userData.lastName,
              phone: userData.phone,
              kycStatus: 'pending',
            },
          },
        });
      }, 1000);
    });
  }
}

export const apiService = new ApiService();