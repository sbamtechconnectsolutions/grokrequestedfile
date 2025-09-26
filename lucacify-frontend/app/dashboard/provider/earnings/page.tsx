'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  DollarSign, TrendingUp, TrendingDown, Clock, CreditCard, 
  Download, Filter, Calendar, MoreVertical, Eye, EyeOff,
  Wallet, Building2, AlertCircle, CheckCircle, RefreshCw,
  ArrowUpRight, ArrowDownRight, PiggyBank, Banknote,
  Receipt, Users, BarChart3, Shield
} from 'lucide-react';

// Define interfaces for type safety
interface Transaction {
  id: string;
  type: string;
  category: string;
  amount: number;
  description: string;
  status: string;
  createdAt: string;
  commission?: number;
  netAmount?: number;
  customer?: string;
  bookingNumber?: string;
  bankName?: string;
  accountNumber?: string;
}

interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  isDefault: boolean;
  isVerified: boolean;
}

interface MonthlyBreakdown {
  month: string;
  earnings: number;
  bookings: number;
}

interface EarningsData {
  summary: {
    availableBalance: number;
    pendingPayments: number;
    totalEarnings: number;
    monthlyEarnings: number;
    weeklyEarnings: number;
    commission: number;
    currency: string;
  };
  trends: {
    monthlyGrowth: number;
    weeklyGrowth: number;
    earningsGrowth: string;
    bookingGrowth: string;
  };
  recentTransactions: Transaction[];
  bankAccounts: BankAccount[];
  monthlyBreakdown: MonthlyBreakdown[];
}

export default function ProviderEarningsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [timeFilter, setTimeFilter] = useState('30');
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  
  const [earningsData, setEarningsData] = useState<EarningsData>({
    summary: {
      availableBalance: 145250.00,
      pendingPayments: 32400.00,
      totalEarnings: 487650.00,
      monthlyEarnings: 89400.00,
      weeklyEarnings: 22350.00,
      commission: 0.12,
      currency: 'NGN'
    },
    trends: {
      monthlyGrowth: 23.5,
      weeklyGrowth: 12.8,
      earningsGrowth: 'up',
      bookingGrowth: 'up'
    },
    recentTransactions: [
      {
        id: '1',
        type: 'credit',
        category: 'service_payment',
        amount: 8500,
        commission: 1020,
        netAmount: 7480,
        description: 'Pet grooming for Luna',
        customer: 'Sarah Johnson',
        bookingNumber: 'LUC240125001',
        status: 'completed',
        createdAt: '2024-01-25T10:30:00Z'
      },
      {
        id: '2',
        type: 'debit',
        category: 'withdrawal',
        amount: 25000,
        description: 'Bank withdrawal',
        bankName: 'GTBank',
        accountNumber: '0123456789',
        status: 'completed',
        createdAt: '2024-01-24T14:22:00Z'
      },
      {
        id: '3',
        type: 'credit',
        category: 'service_payment',
        amount: 12000,
        commission: 1440,
        netAmount: 10560,
        description: 'Dog walking service',
        customer: 'Michael Brown',
        bookingNumber: 'LUC240123002',
        status: 'completed',
        createdAt: '2024-01-23T16:45:00Z'
      }
    ],
    bankAccounts: [
      {
        id: '1',
        bankName: 'GTBank',
        accountNumber: '0123456789',
        accountName: 'John Doe',
        isDefault: true,
        isVerified: true
      },
      {
        id: '2',
        bankName: 'Access Bank',
        accountNumber: '9876543210',
        accountName: 'John Doe',
        isDefault: false,
        isVerified: true
      }
    ],
    monthlyBreakdown: [
      { month: 'Jan', earnings: 89400, bookings: 24 },
      { month: 'Dec', earnings: 72300, bookings: 19 },
      { month: 'Nov', earnings: 65800, bookings: 17 },
      { month: 'Oct', earnings: 58200, bookings: 16 },
      { month: 'Sep', earnings: 61900, bookings: 18 },
      { month: 'Aug', earnings: 55400, bookings: 15 }
    ]
  });

  const [withdrawalData, setWithdrawalData] = useState({
    amount: '',
    bankAccountId: '',
    pin: '',
    isProcessing: false
  });

  // Format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN'
    }).format(amount || 0);
  };

  // Fetch earnings data
  const fetchEarningsData = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.error('Fetch earnings error:', error);
      toast.error('Failed to load earnings data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Handle withdrawal
  const handleWithdrawal = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!withdrawalData.amount || !withdrawalData.bankAccountId || !withdrawalData.pin) {
      toast.error('Please fill in all required fields');
      return;
    }

    const amount = parseFloat(withdrawalData.amount);
    if (amount <= 0 || amount > earningsData.summary.availableBalance) {
      toast.error('Invalid withdrawal amount');
      return;
    }

    setWithdrawalData(prev => ({ ...prev, isProcessing: true }));

    try {
      const token = localStorage.getItem('lucacify-token');
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`Withdrawal of ${formatCurrency(amount)} initiated successfully!`);
      setIsWithdrawModalOpen(false);
      setWithdrawalData({ amount: '', bankAccountId: '', pin: '', isProcessing: false });
      
      setEarningsData(prev => ({
        ...prev,
        summary: {
          ...prev.summary,
          availableBalance: prev.summary.availableBalance - amount
        },
        recentTransactions: [
          {
            id: Date.now().toString(),
            type: 'debit',
            category: 'withdrawal',
            amount: amount,
            description: 'Bank withdrawal',
            status: 'processing',
            createdAt: new Date().toISOString()
          },
          ...prev.recentTransactions
        ]
      }));
      
    } catch (error) {
      console.error('Withdrawal error:', error);
      toast.error('Withdrawal failed. Please try again.');
    } finally {
      setWithdrawalData(prev => ({ ...prev, isProcessing: false }));
    }
  };

  useEffect(() => {
    fetchEarningsData();
  }, [timeFilter]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white p-6 rounded-xl h-32"></div>
              ))}
            </div>
            <div className="bg-white rounded-xl h-96"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Earnings Dashboard</h1>
            <p className="text-gray-600">Track your income and manage withdrawals</p>
          </div>
          
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 3 months</option>
              <option value="365">Last year</option>
            </select>
            
            <button
              onClick={() => fetchEarningsData(true)}
              disabled={refreshing}
              className="p-2 text-gray-500 hover:text-blue-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Available Balance */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-green-100 p-3 rounded-full">
                <Wallet className="h-6 w-6 text-green-600" />
              </div>
              <button
                onClick={() => setShowBalance(!showBalance)}
                className="text-gray-400 hover:text-gray-600"
              >
                {showBalance ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Available Balance</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {showBalance ? formatCurrency(earningsData.summary.availableBalance) : '****'}
              </p>
              <div className="flex items-center mt-2">
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                <span className="text-green-600 text-sm font-medium">
                  +{earningsData.trends.weeklyGrowth}% this week
                </span>
              </div>
            </div>
          </div>

          {/* Pending Payments */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-yellow-100 p-3 rounded-full">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Pending Payments</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {showBalance ? formatCurrency(earningsData.summary.pendingPayments) : '****'}
              </p>
              <p className="text-gray-500 text-sm mt-2">From 3 completed bookings</p>
            </div>
          </div>

          {/* Monthly Earnings */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-blue-100 p-3 rounded-full">
                <BarChart3 className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {showBalance ? formatCurrency(earningsData.summary.monthlyEarnings) : '****'}
              </p>
              <div className="flex items-center mt-2">
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                <span className="text-green-600 text-sm font-medium">
                  +{earningsData.trends.monthlyGrowth}% vs last month
                </span>
              </div>
            </div>
          </div>

          {/* Total Earnings */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-purple-100 p-3 rounded-full">
                <PiggyBank className="h-6 w-6 text-purple-600" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Earnings</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {showBalance ? formatCurrency(earningsData.summary.totalEarnings) : '****'}
              </p>
              <p className="text-gray-500 text-sm mt-2">All-time earnings</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              onClick={() => setIsWithdrawModalOpen(true)}
              className="flex items-center justify-center space-x-3 p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
            >
              <Download className="h-5 w-5 text-green-600" />
              <span className="font-medium text-green-700">Withdraw Funds</span>
            </button>
            
            <button
              onClick={() => router.push('/dashboard/provider/analytics')}
              className="flex items-center justify-center space-x-3 p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <BarChart3 className="h-5 w-5 text-blue-600" />
              <span className="font-medium text-blue-700">View Analytics</span>
            </button>
            
            <button
              onClick={() => setActiveTab('history')}
              className="flex items-center justify-center space-x-3 p-4 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
            >
              <Receipt className="h-5 w-5 text-purple-600" />
              <span className="font-medium text-purple-700">View History</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Transactions */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Transactions</h3>
                  <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    View All
                  </button>
                </div>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  {earningsData.recentTransactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className={`p-2 rounded-full ${
                          transaction.type === 'credit' ? 'bg-green-100' : 'bg-red-100'
                        }`}>
                          {transaction.type === 'credit' ? (
                            <ArrowDownRight className={`h-4 w-4 ${
                              transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                            }`} />
                          ) : (
                            <ArrowUpRight className="h-4 w-4 text-red-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{transaction.description}</p>
                          {transaction.customer && (
                            <p className="text-sm text-gray-500">Customer: {transaction.customer}</p>
                          )}
                          {transaction.bookingNumber && (
                            <p className="text-xs text-gray-400">#{transaction.bookingNumber}</p>
                          )}
                          <p className="text-xs text-gray-400">
                            {new Date(transaction.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <p className={`font-semibold ${
                          transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {transaction.type === 'credit' ? '+' : '-'}{formatCurrency(transaction.amount)}
                        </p>
                        {transaction.commission && (
                          <p className="text-xs text-gray-500">
                            Fee: -{formatCurrency(transaction.commission)}
                          </p>
                        )}
                        {transaction.netAmount && (
                          <p className="text-xs text-green-600 font-medium">
                            Net: {formatCurrency(transaction.netAmount)}
                          </p>
                        )}
                        <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                          transaction.status === 'completed' ? 'bg-green-100 text-green-800' :
                          transaction.status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Commission Info */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center space-x-3 mb-4">
                <Shield className="h-5 w-5 text-blue-600" />
                <h4 className="font-semibold text-gray-900">Platform Commission</h4>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Current Rate</span>
                  <span className="font-medium">{(earningsData.summary.commission * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">This Month</span>
                  <span className="font-medium text-red-600">
                    -{formatCurrency(earningsData.summary.monthlyEarnings * earningsData.summary.commission)}
                  </span>
                </div>
              </div>
            </div>

            {/* Bank Accounts */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-gray-900">Bank Accounts</h4>
                <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                  Add New
                </button>
              </div>
              <div className="space-y-3">
                {earningsData.bankAccounts.map((account) => (
                  <div key={account.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Building2 className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="font-medium text-sm">{account.bankName}</p>
                        <p className="text-xs text-gray-500">***{account.accountNumber.slice(-4)}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {account.isDefault && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">Default</span>
                      )}
                      {account.isVerified && (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Monthly Breakdown */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h4 className="font-semibold text-gray-900 mb-4">Monthly Trends</h4>
              <div className="space-y-4">
                {earningsData.monthlyBreakdown.slice(0, 3).map((month, index) => (
                  <div key={month.month} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{month.month} 2024</p>
                      <p className="text-xs text-gray-500">{month.bookings} bookings</p>
                    </div>
                    <p className="font-medium">{formatCurrency(month.earnings)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Withdrawal Modal */}
        {isWithdrawModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Withdraw Funds</h3>
                  <button
                    onClick={() => setIsWithdrawModalOpen(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              
              <form onSubmit={handleWithdrawal} className="p-6">
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Withdrawal Amount
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                        {earningsData.summary.currency}
                      </span>
                      <input
                        type="number"
                        value={withdrawalData.amount}
                        onChange={(e) => setWithdrawalData(prev => ({ ...prev, amount: e.target.value }))}
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter amount"
                        min="1000"
                        max={earningsData.summary.availableBalance}
                        step="100"
                        required
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Available: {formatCurrency(earningsData.summary.availableBalance)}
                    </p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bank Account
                    </label>
                    <select
                      value={withdrawalData.bankAccountId}
                      onChange={(e) => setWithdrawalData(prev => ({ ...prev, bankAccountId: e.target.value }))}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select bank account</option>
                      {earningsData.bankAccounts.map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.bankName} - ***{account.accountNumber.slice(-4)}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Wallet PIN
                    </label>
                    <input
                      type="password"
                      value={withdrawalData.pin}
                      onChange={(e) => setWithdrawalData(prev => ({ ...prev, pin: e.target.value }))}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter your 4-6 digit PIN"
                      maxLength={6}
                      required
                    />
                  </div>
                </div>
                
                <div className="flex space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsWithdrawModalOpen(false)}
                    className="flex-1 px-4 py-3 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={withdrawalData.isProcessing}
                    className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {withdrawalData.isProcessing ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        <span>Withdraw</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}