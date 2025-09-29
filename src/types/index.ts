export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  kycStatus: 'pending' | 'verified' | 'rejected';
  avatar?: string;
}

export interface Wallet {
  id: string;
  userId: string;
  address: string;
  balance: number;
  currency: string;
}

export interface Transaction {
  id: string;
  fromAddress: string;
  toAddress: string;
  amount: number;
  currency: string;
  exchangeRate?: number;
  fee: number;
  status: 'pending' | 'completed' | 'failed';
  timestamp: string;
  recipient: {
    name: string;
    email?: string;
    phone?: string;
  };
  txHash?: string;
}

export interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address: string;
  avatar?: string;
}

export interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
  timestamp: string;
}