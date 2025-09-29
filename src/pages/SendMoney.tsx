import React, { useState } from 'react';
import { ArrowLeft, Search, Plus, DollarSign, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { NeuCard } from '../components/common/NeuCard';
import { NeuButton } from '../components/common/NeuButton';
import { NeuInput } from '../components/common/NeuInput';
import { Contact } from '../types';

export const SendMoney: React.FC = () => {
  const [step, setStep] = useState(1);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const mockContacts: Contact[] = [
    {
      id: '1',
      name: 'Sarah Johnson',
      email: 'sarah@example.com',
      address: 'ALGO123...ABC456',
      avatar: '👩‍💼',
    },
    {
      id: '2',
      name: 'Michael Chen',
      phone: '+1-555-0123',
      address: 'ALGO789...DEF012',
      avatar: '👨‍💻',
    },
    {
      id: '3',
      name: 'Emma Davis',
      email: 'emma@example.com',
      address: 'ALGO345...GHI678',
      avatar: '👩‍🎓',
    },
  ];

  const filteredContacts = mockContacts.filter(contact =>
    contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (contact.email && contact.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const exchangeRate = 1.0; // USD to USD (would be dynamic in real app)
  const estimatedFee = parseFloat(amount) * 0.01; // 1% fee

  const handleSendMoney = async () => {
    setLoading(true);
    // Simulate transaction
    await new Promise(resolve => setTimeout(resolve, 2000));
    setLoading(false);
    navigate('/transaction-success');
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center space-x-4 mb-6">
        <button
          onClick={() => step > 1 ? setStep(step - 1) : navigate('/dashboard')}
          className="p-2 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {step === 1 ? 'Send Money' : step === 2 ? 'Enter Amount' : 'Confirm Transfer'}
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400">
            {step === 1 ? 'Choose recipient' : step === 2 ? 'How much to send?' : 'Review details'}
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center mb-8">
        <div className="flex items-center space-x-4">
          {[1, 2, 3].map((stepNum) => (
            <div key={stepNum} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                step >= stepNum 
                  ? 'bg-primary-500 text-white' 
                  : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500'
              }`}>
                {stepNum}
              </div>
              {stepNum < 3 && (
                <div className={`w-8 h-1 mx-2 ${
                  step > stepNum ? 'bg-primary-500' : 'bg-neutral-200 dark:bg-neutral-700'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step 1: Select Recipient */}
      {step === 1 && (
        <div className="space-y-4">
          {/* Search */}
          <NeuInput
            placeholder="Search contacts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            icon={<Search className="w-5 h-5" />}
          />

          {/* Add New Contact */}
          <NeuCard 
            className="p-4 cursor-pointer" 
            hover
            onClick={() => {
              // For now, show an alert. In a real app, this would open a modal or navigate to add contact page
              alert('Add New Contact functionality - This would open a form to add a new contact');
            }}
          >
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-primary-500 rounded-full flex items-center justify-center">
                <Plus className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                  Add New Contact
                </h3>
                <p className="text-sm text-neutral-500">
                  Send to someone new
                </p>
              </div>
            </div>
          </NeuCard>

          {/* Contacts List */}
          <div className="space-y-3">
            {filteredContacts.map((contact) => (
              <NeuCard
                key={contact.id}
                className={`p-4 cursor-pointer transition-all hover:shadow-neu-lg ${
                  selectedContact?.id === contact.id 
                    ? 'ring-2 ring-primary-500 bg-primary-50 dark:bg-primary-900/20' 
                    : ''
                }`}
                onClick={() => setSelectedContact(contact)}
                hover
              >
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-neutral-200 dark:bg-neutral-700 rounded-full flex items-center justify-center text-2xl">
                    {contact.avatar}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {contact.name}
                    </h3>
                    <p className="text-sm text-neutral-500">
                      {contact.email || contact.phone}
                    </p>
                    <p className="text-xs text-neutral-400 font-mono">
                      {contact.address}
                    </p>
                  </div>
                </div>
              </NeuCard>
            ))}
          </div>

          <NeuButton
            className="w-full"
            disabled={!selectedContact}
            onClick={() => setStep(2)}
          >
            Continue
          </NeuButton>
        </div>
      )}

      {/* Step 2: Enter Amount */}
      {step === 2 && (
        <div className="space-y-6">
          {/* Selected Contact */}
          <NeuCard className="p-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-neutral-200 dark:bg-neutral-700 rounded-full flex items-center justify-center text-2xl">
                {selectedContact?.avatar}
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                  Sending to {selectedContact?.name}
                </h3>
                <p className="text-sm text-neutral-500">
                  {selectedContact?.email || selectedContact?.phone}
                </p>
              </div>
            </div>
          </NeuCard>

          {/* Amount Input */}
          <NeuCard className="p-6">
            <div className="text-center space-y-4">
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full text-4xl font-bold text-center bg-transparent border-0 focus:outline-none text-neutral-900 dark:text-neutral-100"
                />
                <div className="absolute left-1/2 transform -translate-x-1/2 -top-8">
                  <span className="text-2xl text-neutral-500">$</span>
                </div>
              </div>
              
              <div className="flex items-center justify-center space-x-2">
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="bg-neutral-100 dark:bg-neutral-800 rounded-lg px-3 py-1 text-sm border-0 focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
                <span className="text-neutral-500">≈</span>
                <span className="text-neutral-700 dark:text-neutral-300">
                  {amount ? (parseFloat(amount) * exchangeRate).toFixed(2) : '0.00'} USDC
                </span>
              </div>
            </div>
          </NeuCard>

          {/* Quick Amount Buttons */}
          <div className="grid grid-cols-3 gap-3">
            {[50, 100, 500].map((quickAmount) => (
              <NeuButton
                key={quickAmount}
                variant="secondary"
                onClick={() => setAmount(quickAmount.toString())}
              >
                ${quickAmount}
              </NeuButton>
            ))}
          </div>

          {/* Exchange Rate Info */}
          {amount && (
            <NeuCard className="p-4 bg-blue-50 dark:bg-blue-900/20">
              <div className="flex items-center justify-between text-sm">
                <span className="text-blue-700 dark:text-blue-300">Exchange Rate:</span>
                <span className="font-semibold text-blue-900 dark:text-blue-100">
                  1 USD = {exchangeRate} USDC
                </span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-blue-700 dark:text-blue-300">Estimated Fee:</span>
                <span className="font-semibold text-blue-900 dark:text-blue-100">
                  ${estimatedFee.toFixed(2)}
                </span>
              </div>
            </NeuCard>
          )}

          <NeuButton
            className="w-full"
            disabled={!amount || parseFloat(amount) <= 0}
            onClick={() => setStep(3)}
          >
            Continue
          </NeuButton>
        </div>
      )}

      {/* Step 3: Confirm Transfer */}
      {step === 3 && (
        <div className="space-y-6">
          {/* Transfer Summary */}
          <NeuCard className="p-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-primary-500 rounded-full flex items-center justify-center mx-auto">
                <DollarSign className="w-8 h-8 text-white" />
              </div>
              
              <div>
                <h3 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                  ${amount}
                </h3>
                <p className="text-neutral-500">
                  to {selectedContact?.name}
                </p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-600 dark:text-neutral-400">Amount:</span>
                  <span className="text-neutral-900 dark:text-neutral-100">${amount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600 dark:text-neutral-400">Fee:</span>
                  <span className="text-neutral-900 dark:text-neutral-100">${estimatedFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold text-base">
                  <span className="text-neutral-900 dark:text-neutral-100">Total:</span>
                  <span className="text-neutral-900 dark:text-neutral-100">
                    ${(parseFloat(amount) + estimatedFee).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </NeuCard>

          {/* Recipient Details */}
          <NeuCard className="p-4">
            <h4 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
              Recipient Details
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">Name:</span>
                <span className="text-neutral-900 dark:text-neutral-100">{selectedContact?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">Contact:</span>
                <span className="text-neutral-900 dark:text-neutral-100">
                  {selectedContact?.email || selectedContact?.phone}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">Wallet:</span>
                <span className="text-neutral-900 dark:text-neutral-100 font-mono text-xs">
                  {selectedContact?.address}
                </span>
              </div>
            </div>
          </NeuCard>

          {/* Speed Options */}
          <NeuCard className="p-4">
            <h4 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
              Transfer Speed
            </h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-200 dark:border-primary-700">
                <div className="flex items-center space-x-2">
                  <Zap className="w-5 h-5 text-primary-500" />
                  <div>
                    <span className="font-medium text-primary-700 dark:text-primary-300">Instant</span>
                    <p className="text-xs text-primary-600 dark:text-primary-400">~3-5 seconds</p>
                  </div>
                </div>
                <span className="text-primary-700 dark:text-primary-300 font-semibold">Selected</span>
              </div>
            </div>
          </NeuCard>

          <NeuButton
            className="w-full"
            loading={loading}
            onClick={handleSendMoney}
          >
            Send ${amount}
          </NeuButton>
        </div>
      )}
    </div>
  );
};