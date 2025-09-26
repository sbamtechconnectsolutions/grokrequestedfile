// app/dashboard/user/wallet/page.tsx - Main Wallet Component
'use client'

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  ChevronLeft, 
  Wallet, 
  Plus, 
  Minus, 
  ArrowUpRight, 
  ArrowDownLeft,
  CreditCard, 
  Banknote, 
  Shield, 
  Eye, 
  EyeOff,
  History,
  Settings,
  TrendingUp,
  PieChart,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader,
  X,
  DollarSign,
  Building,
  Lock,
  Unlock,
  RefreshCw,
  Info
} from 'lucide-react';
import DashboardNavbar from '@/components/common/DashboardNavbar';
import { apiGet, apiPost, apiPut } from '@/lib/api';
import toast from 'react-hot-toast';

// Types
interface WalletData {
  _id: string;
  balance: number;
  currency: string;
  isLocked: boolean;
  limits: {
    daily: { amount: number; transactions: number };
    monthly: { amount: number; transactions: number };
    single: { amount: number };
  };
  bankAccounts: BankAccount[];
  savedCards: SavedCard[];
  stats: {
    totalFunded: number;
    totalSpent: number;
    totalWithdrawn: number;
    transactionCount: number;
  };
  status: string;
}

interface BankAccount {
  _id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  bankCode: string;
  isDefault: boolean;
  isVerified: boolean;
  addedAt: string;
}

interface SavedCard {
  _id: string;
  last4: string;
  brand: string;
  expiryMonth: string;
  expiryYear: string;
  isDefault: boolean;
  addedAt: string;
}

interface Transaction {
  _id: string;
  type: 'credit' | 'debit';
  category: string;
  amount: number;
  currency: string;
  balanceBefore: number;
  balanceAfter: number;
  status: string;
  description: string;
  reference: string;
  createdAt: string;
  completedAt?: string;
}

interface UserData {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  location: string;
  notificationCount: number;
  pet: {
    name: string;
    profileImageUrl: string;
  };
  chatNotifications: number;
  cartItems: number;
}

// Transaction History Component
const TransactionHistory = ({ wallet, onBack }: { wallet: WalletData | null; onBack: () => void }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: '',
    category: '',
    status: '',
    period: '30'
  });
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadTransactions();
  }, [filters, page]);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v))
      });

      const response = await apiGet(`/api/wallet/transactions?${params}`, true);
      
      if (response.success) {
        if (page === 1) {
          setTransactions(response.data.transactions);
        } else {
          setTransactions(prev => [...prev, ...response.data.transactions]);
        }
        setHasMore(response.data.pagination.page < response.data.pagination.pages);
      }
    } catch (error) {
      console.error('Load transactions error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <header className="flex items-center mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl font-bold text-gray-800 ml-4">Transaction History</h1>
      </header>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 mb-6 shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <select
            value={filters.type}
            onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="">All Types</option>
            <option value="credit">Money In</option>
            <option value="debit">Money Out</option>
          </select>

          <select
            value={filters.category}
            onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="">All Categories</option>
            <option value="funding">Funding</option>
            <option value="withdrawal">Withdrawal</option>
            <option value="service_payment">Service Payment</option>
            <option value="product_payment">Product Payment</option>
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>

          <select
            value={filters.period}
            onChange={(e) => setFilters(prev => ({ ...prev, period: e.target.value }))}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 3 months</option>
            <option value="365">Last year</option>
          </select>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-white rounded-2xl shadow-sm">
        {loading && page === 1 ? (
          <div className="flex items-center justify-center py-12">
            <Loader className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-12">
            <History className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No transactions found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {transactions.map((transaction) => (
              <div key={transaction._id} className="p-6 hover:bg-gray-50 transition">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`p-3 rounded-full ${
                      transaction.type === 'credit' ? 'bg-green-100' : 'bg-red-100'
                    }`}>
                      {transaction.type === 'credit' ? 
                        <ArrowDownLeft className="h-5 w-5 text-green-600" /> :
                        <ArrowUpRight className="h-5 w-5 text-red-600" />
                      }
                    </div>
                    
                    <div>
                      <p className="font-semibold text-gray-800">{transaction.description}</p>
                      <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                        <span>{new Date(transaction.createdAt).toLocaleString()}</span>
                        <span>•</span>
                        <span className="capitalize">{transaction.category.replace('_', ' ')}</span>
                        <span>•</span>
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          transaction.status === 'completed' ? 'bg-green-100 text-green-700' :
                          transaction.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {transaction.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className={`font-bold text-lg ${
                      transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(transaction.amount)}
                    </p>
                    <p className="text-sm text-gray-500">
                      Balance: {formatCurrency(transaction.balanceAfter)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Load More Button */}
        {hasMore && transactions.length > 0 && (
          <div className="p-6 border-t border-gray-100">
            <button
              onClick={() => setPage(prev => prev + 1)}
              disabled={loading}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-lg transition disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// Wallet Settings Component
const WalletSettings = ({ wallet, onBack, onUpdate }: { 
  wallet: WalletData | null; 
  onBack: () => void; 
  onUpdate: () => void; 
}) => {
  const [activeSection, setActiveSection] = useState('security');
  
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <header className="flex items-center mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl font-bold text-gray-800 ml-4">Wallet Settings</h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings Navigation */}
        <div className="bg-white rounded-2xl p-4 shadow-sm h-fit">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveSection('security')}
              className={`w-full text-left px-4 py-3 rounded-lg transition ${
                activeSection === 'security' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              <Shield className="h-5 w-5 inline mr-3" />
              Security
            </button>
            <button
              onClick={() => setActiveSection('banks')}
              className={`w-full text-left px-4 py-3 rounded-lg transition ${
                activeSection === 'banks' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              <Building className="h-5 w-5 inline mr-3" />
              Bank Accounts
            </button>
            <button
              onClick={() => setActiveSection('limits')}
              className={`w-full text-left px-4 py-3 rounded-lg transition ${
                activeSection === 'limits' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'
              }`}
            >
              <DollarSign className="h-5 w-5 inline mr-3" />
              Limits
            </button>
          </nav>
        </div>

        {/* Settings Content */}
        <div className="lg:col-span-3">
          {activeSection === 'security' && (
            <SecuritySettings wallet={wallet} onUpdate={onUpdate} />
          )}
          {activeSection === 'banks' && (
            <BankAccountSettings wallet={wallet} onUpdate={onUpdate} />
          )}
          {activeSection === 'limits' && (
            <LimitsSettings wallet={wallet} onUpdate={onUpdate} />
          )}
        </div>
      </div>
    </div>
  );
};

// Security Settings Component
const SecuritySettings = ({ wallet, onUpdate }: { wallet: WalletData | null; onUpdate: () => void }) => {
  const [showChangePin, setShowChangePin] = useState(false);
  const [pinData, setPinData] = useState({
    currentPin: '',
    newPin: '',
    confirmPin: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChangePIN = async () => {
    if (pinData.newPin !== pinData.confirmPin) {
      setError('New PIN confirmation does not match');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await apiPut('/api/wallet/change-pin', pinData, true);
      
      if (response.success) {
        toast.success('PIN changed successfully!');
        setShowChangePin(false);
        setPinData({ currentPin: '', newPin: '', confirmPin: '' });
        onUpdate();
      } else {
        setError(response.message || 'Failed to change PIN');
      }
    } catch (error) {
      setError('Failed to change PIN');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Change PIN */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-gray-800">Wallet PIN</h3>
            <p className="text-sm text-gray-600">Secure your wallet with a PIN</p>
          </div>
          <button
            onClick={() => setShowChangePin(!showChangePin)}
            className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-200 transition"
          >
            Change PIN
          </button>
        </div>

        {showChangePin && (
          <div className="border-t pt-4 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Current PIN</label>
              <input
                type="password"
                value={pinData.currentPin}
                onChange={(e) => setPinData(prev => ({ ...prev, currentPin: e.target.value }))}
                maxLength={6}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">New PIN</label>
              <input
                type="password"
                value={pinData.newPin}
                onChange={(e) => setPinData(prev => ({ ...prev, newPin: e.target.value }))}
                maxLength={6}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New PIN</label>
              <input
                type="password"
                value={pinData.confirmPin}
                onChange={(e) => setPinData(prev => ({ ...prev, confirmPin: e.target.value }))}
                maxLength={6}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => setShowChangePin(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg hover:bg-gray-200 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleChangePIN}
                disabled={loading || !pinData.currentPin || !pinData.newPin || !pinData.confirmPin}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
              >
                {loading ? 'Changing...' : 'Change PIN'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Wallet Lock Status */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-gray-800">Wallet Status</h3>
            <p className="text-sm text-gray-600">Current wallet security status</p>
          </div>
          <div className={`flex items-center space-x-2 px-3 py-2 rounded-full ${
            wallet?.isLocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
          }`}>
            {wallet?.isLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
            <span className="text-sm font-medium">
              {wallet?.isLocked ? 'Locked' : 'Active'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Bank Account Settings Component
const BankAccountSettings = ({ wallet, onUpdate }: { wallet: WalletData | null; onUpdate: () => void }) => {
  const [showAddBank, setShowAddBank] = useState(false);
  const [bankData, setBankData] = useState({
    bankName: '',
    accountNumber: '',
    accountName: '',
    bankCode: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAddBank = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await apiPost('/api/wallet/bank-accounts', bankData, true);
      
      if (response.success) {
        toast.success('Bank account added successfully!');
        setShowAddBank(false);
        setBankData({ bankName: '', accountNumber: '', accountName: '', bankCode: '' });
        onUpdate();
      } else {
        setError(response.message || 'Failed to add bank account');
      }
    } catch (error) {
      setError('Failed to add bank account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Bank Account */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-gray-800">Bank Accounts</h3>
            <p className="text-sm text-gray-600">Manage your withdrawal accounts</p>
          </div>
          <button
            onClick={() => setShowAddBank(!showAddBank)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Add Account
          </button>
        </div>

        {showAddBank && (
          <div className="border-t pt-4 space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
                <input
                  type="text"
                  value={bankData.bankName}
                  onChange={(e) => setBankData(prev => ({ ...prev, bankName: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bank Code</label>
                <input
                  type="text"
                  value={bankData.bankCode}
                  onChange={(e) => setBankData(prev => ({ ...prev, bankCode: e.target.value }))}
                  maxLength={3}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
                <input
                  type="text"
                  value={bankData.accountNumber}
                  onChange={(e) => setBankData(prev => ({ ...prev, accountNumber: e.target.value }))}
                  maxLength={10}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Account Name</label>
                <input
                  type="text"
                  value={bankData.accountName}
                  onChange={(e) => setBankData(prev => ({ ...prev, accountName: e.target.value }))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => setShowAddBank(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-lg hover:bg-gray-200 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAddBank}
                disabled={loading || !bankData.bankName || !bankData.accountNumber || !bankData.accountName || !bankData.bankCode}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
              >
                {loading ? 'Adding...' : 'Add Account'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Existing Bank Accounts */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h3 className="font-bold text-gray-800 mb-4">Saved Accounts</h3>
        
        {!wallet?.bankAccounts || wallet.bankAccounts.length === 0 ? (
          <div className="text-center py-8">
            <Building className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No bank accounts added yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {wallet.bankAccounts.map((account: BankAccount) => (
              <div key={account._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="bg-blue-100 p-3 rounded-full">
                    <Building className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{account.bankName}</p>
                    <p className="text-sm text-gray-600">{account.accountNumber}</p>
                    <p className="text-sm text-gray-500">{account.accountName}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {account.isDefault && (
                    <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">
                      Default
                    </span>
                  )}
                  {account.isVerified && (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Limits Settings Component
const LimitsSettings = ({ wallet, onUpdate }: { wallet: WalletData | null; onUpdate: () => void }) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h3 className="font-bold text-gray-800 mb-6">Transaction Limits</h3>
        
        <div className="space-y-6">
          {/* Daily Limits */}
          <div className="border border-gray-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 mb-3">Daily Limits</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Maximum Amount</p>
                <p className="text-xl font-bold text-gray-800">
                  {formatCurrency(wallet?.limits.daily.amount || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Maximum Transactions</p>
                <p className="text-xl font-bold text-gray-800">
                  {wallet?.limits.daily.transactions || 0}
                </p>
              </div>
            </div>
          </div>

          {/* Monthly Limits */}
          <div className="border border-gray-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 mb-3">Monthly Limits</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Maximum Amount</p>
                <p className="text-xl font-bold text-gray-800">
                  {formatCurrency(wallet?.limits.monthly.amount || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Maximum Transactions</p>
                <p className="text-xl font-bold text-gray-800">
                  {wallet?.limits.monthly.transactions || 0}
                </p>
              </div>
            </div>
          </div>

          {/* Single Transaction Limit */}
          <div className="border border-gray-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 mb-3">Single Transaction</h4>
            <div>
              <p className="text-sm text-gray-600">Maximum Amount</p>
              <p className="text-xl font-bold text-gray-800">
                {formatCurrency(wallet?.limits.single.amount || 0)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            <Info className="h-4 w-4 inline mr-2" />
            Contact support to request limit increases based on your account verification level.
          </p>
        </div>
      </div>
    </div>
  );
};

// Wallet Analytics Component (Simple version)
const WalletAnalytics = ({ wallet, onBack }: { wallet: WalletData | null; onBack: () => void }) => {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <header className="flex items-center mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl font-bold text-gray-800 ml-4">Wallet Analytics</h1>
      </header>

      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h3 className="font-bold text-gray-800 mb-4">Coming Soon</h3>
        <p className="text-gray-600">
          Detailed analytics and spending insights will be available here soon.
        </p>
      </div>
    </div>
  );
};

// Main Wallet Flow Component
export default function WalletFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState('main');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [showBalance, setShowBalance] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // User data for navbar
  const [userData, setUserData] = useState<UserData>({
    id: '', name: '', email: '', avatar: null, role: '',
    location: '', notificationCount: 0, pet: { name: '', profileImageUrl: '' },
    chatNotifications: 0, cartItems: 0,
  });

  // Load wallet data
  useEffect(() => {
    loadWalletData();
  }, []);

  // Check for payment success/failure from URL params
  useEffect(() => {
    const payment = searchParams.get('payment');
    const reference = searchParams.get('reference');
    
    if (payment === 'success' && reference) {
      handlePaymentVerification(reference);
    } else if (payment === 'failed') {
      toast.error('Payment was not completed');
    }
  }, [searchParams]);

  const loadWalletData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      // Load user dashboard and wallet data
      const [dashboardRes, walletRes] = await Promise.allSettled([
        apiGet('/api/user/dashboard', true),
        apiGet('/api/wallet', true)
      ]);

      // Handle dashboard data
      if (dashboardRes.status === 'fulfilled') {
        const data = dashboardRes.value;
        setUserData({
          id: data.user.id,
          name: data.user.name || 'User',
          email: data.user.email || '',
          avatar: data.user.avatar,
          role: data.user.role || 'user',
          location: data.user.location || 'Ikeja, Lagos',
          notificationCount: data.counts?.notifications || 0,
          pet: {
            name: data.pets?.[0]?.name || 'No pet yet',
            profileImageUrl: data.pets?.[0]?.image_url || 'https://placehold.co/40x40/A8D5BA/333333?text=P',
          },
          chatNotifications: data.counts?.chatNotifications || 0,
          cartItems: data.counts?.cartItems || 0,
        });
      }

      // Handle wallet data
      if (walletRes.status === 'fulfilled') {
        const data = walletRes.value;
        if (data.success) {
          setWalletData(data.data.wallet);
          setRecentTransactions(data.data.recentTransactions || []);
        } else {
          setError(data.message || 'Failed to load wallet');
        }
      } else {
        const error = walletRes.reason;
        if (error.message?.includes('Wallet not found')) {
          setView('setup');
        } else {
          setError('Failed to load wallet data');
        }
      }

    } catch (err) {
      console.error('Load wallet error:', err);
      setError('Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentVerification = async (reference: string) => {
    try {
      const response = await apiPost('/api/wallet/verify-payment', { reference }, true);
      if (response.success) {
        toast.success('Payment successful! Wallet updated.');
        loadWalletData();
        // Clear URL params
        window.history.replaceState({}, '', window.location.pathname);
      } else {
        toast.error(response.message || 'Payment verification failed');
      }
    } catch (error) {
      console.error('Payment verification error:', error);
      toast.error('Payment verification failed');
    }
  };

  const refreshWallet = async () => {
    setRefreshing(true);
    await loadWalletData();
    setRefreshing(false);
    toast.success('Wallet refreshed');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getTransactionIcon = (transaction: Transaction) => {
    if (transaction.type === 'credit') {
      return <ArrowDownLeft className="h-5 w-5 text-green-500" />;
    }
    return <ArrowUpRight className="h-5 w-5 text-red-500" />;
  };

  const getTransactionColor = (transaction: Transaction) => {
    if (transaction.type === 'credit') {
      return 'text-green-600';
    }
    return 'text-red-600';
  };

  const handleUserDataUpdate = (updatedUserData: UserData) => {
    setUserData(updatedUserData);
  };

  // Render views
  const renderView = () => {
    switch (view) {
      case 'setup':
        return <WalletSetup onSetupComplete={() => { setView('main'); loadWalletData(); }} />;
      case 'fund':
        return <FundWallet wallet={walletData} onBack={() => setView('main')} onSuccess={loadWalletData} />;
      case 'withdraw':
        return <WithdrawFunds wallet={walletData} onBack={() => setView('main')} onSuccess={loadWalletData} />;
      case 'transactions':
        return <TransactionHistory wallet={walletData} onBack={() => setView('main')} />;
      case 'settings':
        return <WalletSettings wallet={walletData} onBack={() => setView('main')} onUpdate={loadWalletData} />;
      case 'analytics':
        return <WalletAnalytics wallet={walletData} onBack={() => setView('main')} />;
      case 'main':
      default:
        return (
          <WalletMain
            wallet={walletData}
            recentTransactions={recentTransactions}
            showBalance={showBalance}
            setShowBalance={setShowBalance}
            refreshing={refreshing}
            onRefresh={refreshWallet}
            onFund={() => setView('fund')}
            onWithdraw={() => setView('withdraw')}
            onViewTransactions={() => setView('transactions')}
            onSettings={() => setView('settings')}
            onAnalytics={() => setView('analytics')}
            formatCurrency={formatCurrency}
            getTransactionIcon={getTransactionIcon}
            getTransactionColor={getTransactionColor}
          />
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <DashboardNavbar userData={userData} onUserDataUpdate={handleUserDataUpdate} />
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center space-y-4">
            <Loader className="h-8 w-8 animate-spin text-blue-500" />
            <p className="text-gray-600">Loading your wallet...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <DashboardNavbar userData={userData} onUserDataUpdate={handleUserDataUpdate} />
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={loadWalletData}
              className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNavbar userData={userData} onUserDataUpdate={handleUserDataUpdate} />
      {renderView()}
    </div>
  );
}

// Wallet Main Dashboard Component
const WalletMain = ({ 
  wallet, 
  recentTransactions, 
  showBalance, 
  setShowBalance, 
  refreshing, 
  onRefresh, 
  onFund, 
  onWithdraw, 
  onViewTransactions, 
  onSettings, 
  onAnalytics,
  formatCurrency,
  getTransactionIcon,
  getTransactionColor
}: {
  wallet: WalletData | null;
  recentTransactions: Transaction[];
  showBalance: boolean;
  setShowBalance: (show: boolean) => void;
  refreshing: boolean;
  onRefresh: () => void;
  onFund: () => void;
  onWithdraw: () => void;
  onViewTransactions: () => void;
  onSettings: () => void;
  onAnalytics: () => void;
  formatCurrency: (amount: number) => string;
  getTransactionIcon: (transaction: Transaction) => React.ReactNode;
  getTransactionColor: (transaction: Transaction) => string;
}) => {
  const router = useRouter();

  if (!wallet) {
    return null;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <button 
          onClick={() => router.push('/dashboard/user')}
          className="p-2 rounded-full hover:bg-gray-200 transition"
        >
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">My Wallet</h1>
        <div className="flex items-center space-x-2">
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="p-2 rounded-full hover:bg-gray-200 transition"
          >
            <RefreshCw className={`h-6 w-6 text-gray-700 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={onSettings}
            className="p-2 rounded-full hover:bg-gray-200 transition"
          >
            <Settings className="h-6 w-6 text-gray-700" />
          </button>
        </div>
      </header>

      {/* Wallet Status Alert */}
      {wallet.status !== 'active' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-yellow-600 mr-3" />
            <div>
              <p className="font-semibold text-yellow-800">Wallet Status: {wallet.status}</p>
              <p className="text-sm text-yellow-700">Some features may be limited.</p>
            </div>
          </div>
        </div>
      )}

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl p-6 sm:p-8 text-white mb-8 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <Wallet className="h-8 w-8" />
            <span className="text-lg font-semibold">Wallet Balance</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowBalance(!showBalance)}
              className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition"
            >
              {showBalance ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
            </button>
            {wallet.isLocked && <Lock className="h-5 w-5 text-yellow-300" />}
          </div>
        </div>
        
        <div className="mb-6">
          <p className="text-3xl sm:text-4xl font-bold">
            {showBalance ? formatCurrency(wallet.balance) : '••••••'}
          </p>
          <p className="text-blue-100 mt-1">Available Balance</p>
        </div>

        {/* Quick Actions */}
        <div className="flex space-x-4">
          <button
            onClick={onFund}
            disabled={wallet.isLocked || wallet.status !== 'active'}
            className="flex-1 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl py-3 px-4 flex items-center justify-center space-x-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="h-5 w-5" />
            <span className="font-semibold">Add Money</span>
          </button>
          <button
            onClick={onWithdraw}
            disabled={wallet.isLocked || wallet.status !== 'active' || wallet.balance <= 0}
            className="flex-1 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl py-3 px-4 flex items-center justify-center space-x-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Minus className="h-5 w-5" />
            <span className="font-semibold">Withdraw</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Funded</p>
              <p className="text-lg font-bold text-gray-900">
                {showBalance ? formatCurrency(wallet.stats.totalFunded) : '••••'}
              </p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <ArrowDownLeft className="h-5 w-5 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Spent</p>
              <p className="text-lg font-bold text-gray-900">
                {showBalance ? formatCurrency(wallet.stats.totalSpent) : '••••'}
              </p>
            </div>
            <div className="bg-red-100 p-3 rounded-full">
              <ArrowUpRight className="h-5 w-5 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Withdrawn</p>
              <p className="text-lg font-bold text-gray-900">
                {showBalance ? formatCurrency(wallet.stats.totalWithdrawn) : '••••'}
              </p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <Building className="h-5 w-5 text-blue-600" />
            </div>
          </div>
        </div>

        <button
          onClick={onAnalytics}
          className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Analytics</p>
              <p className="text-lg font-bold text-gray-900">{wallet.stats.transactionCount}</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-full">
              <PieChart className="h-5 w-5 text-purple-600" />
            </div>
          </div>
        </button>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-2xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-800">Recent Transactions</h3>
          <button
            onClick={onViewTransactions}
            className="text-blue-600 font-semibold hover:text-blue-700"
          >
            View All
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="text-center py-8">
            <History className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No transactions yet</p>
            <p className="text-sm text-gray-400">Your transaction history will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentTransactions.slice(0, 5).map((transaction) => (
              <div key={transaction._id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                <div className="flex items-center space-x-3">
                  {getTransactionIcon(transaction)}
                  <div>
                    <p className="font-semibold text-gray-800">{transaction.description}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(transaction.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${getTransactionColor(transaction)}`}>
                    {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(transaction.amount)}
                  </p>
                  <div className="flex items-center justify-end space-x-1">
                    {transaction.status === 'completed' ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : transaction.status === 'pending' ? (
                      <Clock className="h-4 w-4 text-yellow-500" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    )}
                    <span className="text-xs text-gray-500 capitalize">{transaction.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Daily Limits Info */}
      <div className="mt-6 bg-blue-50 rounded-2xl p-4">
        <div className="flex items-center space-x-3">
          <Info className="h-5 w-5 text-blue-600" />
          <div>
            <p className="text-sm font-semibold text-blue-800">Daily Transaction Limits</p>
            <p className="text-sm text-blue-600">
              Amount: {formatCurrency(wallet.limits.daily.amount)} • 
              Count: {wallet.limits.daily.transactions} transactions
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Wallet Setup Component
const WalletSetup = ({ onSetupComplete }: { onSetupComplete: () => void }) => {
  const [step, setStep] = useState(1);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSetup = async () => {
    if (pin !== confirmPin) {
      setError('PIN confirmation does not match');
      return;
    }

    if (!/^\d{4,6}$/.test(pin)) {
      setError('PIN must be 4-6 digits');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await apiPost('/api/wallet/setup', { pin, confirmPin }, true);
      
      if (response.success) {
        toast.success('Wallet created successfully!');
        onSetupComplete();
      } else {
        setError(response.message || 'Failed to create wallet');
      }
    } catch (error) {
      console.error('Wallet setup error:', error);
      setError('Failed to create wallet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="bg-blue-100 rounded-full p-4 w-20 h-20 mx-auto mb-4">
          <Wallet className="h-12 w-12 text-blue-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Set Up Your Wallet</h1>
        <p className="text-gray-600">Create a secure wallet to manage your payments</p>
      </div>

      {step === 1 && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4">Wallet Features</h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <Shield className="h-5 w-5 text-green-500" />
                <span className="text-gray-700">Secure PIN protection</span>
              </div>
              <div className="flex items-center space-x-3">
                <CreditCard className="h-5 w-5 text-blue-500" />
                <span className="text-gray-700">Multiple funding options</span>
              </div>
              <div className="flex items-center space-x-3">
                <Building className="h-5 w-5 text-purple-500" />
                <span className="text-gray-700">Bank account withdrawals</span>
              </div>
              <div className="flex items-center space-x-3">
                <TrendingUp className="h-5 w-5 text-orange-500" />
                <span className="text-gray-700">Spending analytics</span>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => setStep(2)}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition"
          >
            Continue
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4">Create Wallet PIN</h3>
            <p className="text-gray-600 mb-6">Choose a 4-6 digit PIN to secure your wallet</p>
            
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter PIN
                </label>
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  maxLength={6}
                  pattern="[0-9]*"
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-center text-2xl tracking-widest"
                  placeholder="••••••"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm PIN
                </label>
                <input
                  type="password"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  maxLength={6}
                  pattern="[0-9]*"
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-center text-2xl tracking-widest"
                  placeholder="••••••"
                />
              </div>
            </div>
          </div>

          <div className="flex space-x-4">
            <button
              onClick={() => setStep(1)}
              className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-200 transition"
            >
              Back
            </button>
            <button
              onClick={handleSetup}
              disabled={loading || !pin || !confirmPin}
              className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader className="h-5 w-5 animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                'Create Wallet'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Fund Wallet Component
const FundWallet = ({ 
  wallet, 
  onBack, 
  onSuccess 
}: { 
  wallet: WalletData | null; 
  onBack: () => void; 
  onSuccess: () => void; 
}) => {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bank_transfer'>('card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const quickAmounts = [1000, 2000, 5000, 10000, 20000, 50000];

  const handleFunding = async () => {
    const fundAmount = parseInt(amount);
    
    if (!fundAmount || fundAmount < 100) {
      setError('Minimum funding amount is ₦100');
      return;
    }

    if (fundAmount > 1000000) {
      setError('Maximum funding amount is ₦1,000,000');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await apiPost('/api/wallet/fund', {
        amount: fundAmount,
        paymentMethod
      }, true);

      if (response.success) {
        // Redirect to payment gateway
        window.location.href = response.data.paymentUrl;
      } else {
        setError(response.message || 'Failed to initialize payment');
      }
    } catch (error) {
      console.error('Fund wallet error:', error);
      setError('Failed to initialize payment');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-md mx-auto">
      <header className="flex items-center mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl font-bold text-gray-800 ml-4">Add Money</h1>
      </header>

      <div className="space-y-6">
        {/* Current Balance */}
        <div className="bg-blue-50 rounded-xl p-4">
          <p className="text-sm text-blue-600">Current Balance</p>
          <p className="text-2xl font-bold text-blue-800">{formatCurrency(wallet?.balance || 0)}</p>
        </div>

        {/* Amount Input */}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Amount to Add
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₦</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-lg"
              placeholder="0"
              min="100"
              max="1000000"
            />
          </div>

          {/* Quick Amount Buttons */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {quickAmounts.map((quickAmount) => (
              <button
                key={quickAmount}
                onClick={() => setAmount(quickAmount.toString())}
                className="py-2 px-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition"
              >
                {formatCurrency(quickAmount)}
              </button>
            ))}
          </div>
        </div>

        {/* Payment Method */}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4">Payment Method</h3>
          <div className="space-y-3">
            <button
              onClick={() => setPaymentMethod('card')}
              className={`w-full flex items-center space-x-3 p-4 border-2 rounded-xl transition ${
                paymentMethod === 'card'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <CreditCard className="h-6 w-6 text-gray-600" />
              <div className="text-left">
                <p className="font-semibold text-gray-800">Debit/Credit Card</p>
                <p className="text-sm text-gray-600">Visa, Mastercard, Verve</p>
              </div>
            </button>

            <button
              onClick={() => setPaymentMethod('bank_transfer')}
              className={`w-full flex items-center space-x-3 p-4 border-2 rounded-xl transition ${
                paymentMethod === 'bank_transfer'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Building className="h-6 w-6 text-gray-600" />
              <div className="text-left">
                <p className="font-semibold text-gray-800">Bank Transfer</p>
                <p className="text-sm text-gray-600">Direct bank transfer</p>
              </div>
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Funding Summary */}
        {amount && parseInt(amount) >= 100 && (
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-600">Amount</span>
              <span className="font-semibold">{formatCurrency(parseInt(amount))}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">New Balance</span>
              <span className="font-bold text-green-600">
                {formatCurrency((wallet?.balance || 0) + parseInt(amount))}
              </span>
            </div>
          </div>
        )}

        <button
          onClick={handleFunding}
          disabled={loading || !amount || parseInt(amount) < 100}
          className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {loading ? (
            <>
              <Loader className="h-5 w-5 animate-spin mr-2" />
              Processing...
            </>
          ) : (
            <>
              <Plus className="h-5 w-5 mr-2" />
              Add Money
            </>
          )}
        </button>
      </div>
    </div>
  );
};

// Withdraw Funds Component
const WithdrawFunds = ({ 
  wallet, 
  onBack, 
  onSuccess 
}: { 
  wallet: WalletData | null; 
  onBack: () => void; 
  onSuccess: () => void; 
}) => {
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState('');
  const [selectedBank, setSelectedBank] = useState<string>('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleWithdrawal = async () => {
    const withdrawAmount = parseInt(amount);
    
    if (!withdrawAmount || withdrawAmount < 100) {
      setError('Minimum withdrawal amount is ₦100');
      return;
    }

    if (!selectedBank) {
      setError('Please select a bank account');
      return;
    }

    if (!pin) {
      setError('PIN is required for withdrawals');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await apiPost('/api/wallet/withdraw', {
        amount: withdrawAmount,
        bankAccountId: selectedBank,
        pin
      }, true);

      if (response.success) {
        toast.success('Withdrawal initiated successfully!');
        onSuccess();
        onBack();
      } else {
        setError(response.message || 'Withdrawal failed');
      }
    } catch (error) {
      console.error('Withdrawal error:', error);
      setError('Withdrawal failed');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-md mx-auto">
      <header className="flex items-center mb-8">
        <button onClick={step === 1 ? onBack : () => setStep(1)} className="p-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl font-bold text-gray-800 ml-4">Withdraw Money</h1>
      </header>

      {step === 1 && (
        <div className="space-y-6">
          {/* Current Balance */}
          <div className="bg-blue-50 rounded-xl p-4">
            <p className="text-sm text-blue-600">Available Balance</p>
            <p className="text-2xl font-bold text-blue-800">{formatCurrency(wallet?.balance || 0)}</p>
          </div>

          {/* Amount Input */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount to Withdraw
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">₦</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-lg"
                placeholder="0"
                min="100"
                max={wallet?.balance || 0}
              />
            </div>
          </div>

          {/* Bank Account Selection */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4">Select Bank Account</h3>
            
            {!wallet?.bankAccounts || wallet.bankAccounts.length === 0 ? (
              <div className="text-center py-8">
                <Building className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">No bank accounts added</p>
                <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
                  Add Bank Account
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {wallet.bankAccounts.map((account: BankAccount) => (
                  <button
                    key={account._id}
                    onClick={() => setSelectedBank(account._id)}
                    className={`w-full flex items-center justify-between p-4 border-2 rounded-xl transition ${
                      selectedBank === account._id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-left">
                      <p className="font-semibold text-gray-800">{account.bankName}</p>
                      <p className="text-sm text-gray-600">{account.accountNumber}</p>
                      <p className="text-sm text-gray-500">{account.accountName}</p>
                    </div>
                    {account.isDefault && (
                      <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">
                        Default
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setStep(2)}
            disabled={!amount || parseInt(amount) < 100 || !selectedBank}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Continue
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          {/* Withdrawal Summary */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4">Withdrawal Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Amount</span>
                <span className="font-semibold">{formatCurrency(parseInt(amount))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">To</span>
                <div className="text-right">
                  <p className="font-semibold">
                    {wallet?.bankAccounts.find((acc: BankAccount) => acc._id === selectedBank)?.bankName}
                  </p>
                  <p className="text-sm text-gray-500">
                    {wallet?.bankAccounts.find((acc: BankAccount) => acc._id === selectedBank)?.accountNumber}
                  </p>
                </div>
              </div>
              <div className="flex justify-between pt-2 border-t">
                <span className="text-gray-600">New Balance</span>
                <span className="font-bold text-gray-800">
                  {formatCurrency((wallet?.balance || 0) - parseInt(amount))}
                </span>
              </div>
            </div>
          </div>

          {/* PIN Input */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter Wallet PIN
            </label>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              maxLength={6}
              pattern="[0-9]*"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-center text-2xl tracking-widest"
              placeholder="••••••"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          <button
            onClick={handleWithdrawal}
            disabled={loading || !pin}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? (
              <>
                <Loader className="h-5 w-5 animate-spin mr-2" />
                Processing...
              </>
            ) : (
              <>
                <Minus className="h-5 w-5 mr-2" />
                Withdraw Money
              </>
            )}
          </button>

          <div className="bg-yellow-50 rounded-lg p-3">
            <p className="text-yellow-800 text-sm">
              <strong>Note:</strong> Withdrawals typically take 1-2 business days to complete.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};