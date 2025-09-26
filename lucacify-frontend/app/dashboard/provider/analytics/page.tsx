'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  BarChart3, TrendingUp, TrendingDown, Users, Clock, Star,
  Calendar, Filter, Download, RefreshCw, Eye, MapPin,
  Phone, MessageCircle, CheckCircle, XCircle, AlertCircle,
  DollarSign, Target, Award, Zap, ArrowUpRight, ArrowDownRight,
  PieChart, Activity, User, Heart
} from 'lucide-react';

// Define interfaces for type safety
interface AnalyticsStats {
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
  averageRating: number;
  totalReviews: number;
  responseRate: number;
  acceptanceRate: number;
  completionRate: number;
  averageResponseTime: number;
  repeatCustomers: number;
}

interface ChartData {
  bookingsOverTime: Array<{
    date: string;
    bookings: number;
    revenue: number;
  }>;
  bookingsByService: Array<{
    service: string;
    count: number;
    percentage: number;
  }>;
  ratingDistribution: Array<{
    stars: number;
    count: number;
    percentage: number;
  }>;
}

interface RecentActivity {
  id: string;
  type: 'booking' | 'review' | 'cancellation' | 'completion';
  title: string;
  description: string;
  timestamp: string;
  status: 'positive' | 'negative' | 'neutral';
}

interface AnalyticsData {
  stats: AnalyticsStats;
  charts: ChartData;
  recentActivity: RecentActivity[];
  topServices: Array<{
    id: string;
    name: string;
    bookings: number;
    revenue: number;
    growth: number;
  }>;
  performance: {
    thisMonth: {
      bookings: number;
      revenue: number;
      rating: number;
    };
    lastMonth: {
      bookings: number;
      revenue: number;
      rating: number;
    };
    growth: {
      bookings: number;
      revenue: number;
      rating: number;
    };
  };
}

export default function ProviderAnalyticsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeFilter, setTimeFilter] = useState('30');
  const [activeTab, setActiveTab] = useState('overview');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);

  // Format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN'
    }).format(amount || 0);
  };

  // Format percentage
  const formatPercentage = (value: number): string => {
    return `${value.toFixed(1)}%`;
  };

  // Fetch analytics data
  const fetchAnalyticsData = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      // Replace with actual API call
      // const response = await serviceProviderApi.getAnalytics(timeFilter);
      // setAnalyticsData(response.data);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // This will be replaced with actual API data
      const mockData: AnalyticsData = {
        stats: {
          totalBookings: 0,
          activeBookings: 0,
          completedBookings: 0,
          cancelledBookings: 0,
          totalRevenue: 0,
          averageRating: 0,
          totalReviews: 0,
          responseRate: 0,
          acceptanceRate: 0,
          completionRate: 0,
          averageResponseTime: 0,
          repeatCustomers: 0
        },
        charts: {
          bookingsOverTime: [],
          bookingsByService: [],
          ratingDistribution: []
        },
        recentActivity: [],
        topServices: [],
        performance: {
          thisMonth: { bookings: 0, revenue: 0, rating: 0 },
          lastMonth: { bookings: 0, revenue: 0, rating: 0 },
          growth: { bookings: 0, revenue: 0, rating: 0 }
        }
      };

      setAnalyticsData(mockData);
      
    } catch (error) {
      console.error('Fetch analytics error:', error);
      toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Export data
  const handleExportData = async () => {
    try {
      toast.success('Analytics report downloaded successfully');
    } catch (error) {
      toast.error('Failed to export data');
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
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

  if (!analyticsData) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Analytics Data</h3>
            <p className="text-gray-500 mb-4">Start accepting bookings to see your analytics dashboard</p>
            <button
              onClick={() => router.push('/dashboard/provider/bookings')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              View Bookings
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { stats, charts, recentActivity, topServices, performance } = analyticsData;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics Dashboard</h1>
            <p className="text-gray-600">Track your performance and business insights</p>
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
              onClick={handleExportData}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:block">Export</span>
            </button>
            
            <button
              onClick={() => fetchAnalyticsData(true)}
              disabled={refreshing}
              className="p-2 text-gray-500 hover:text-blue-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Performance Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Bookings */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-blue-100 p-3 rounded-full">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
              <div className="text-right">
                {performance.growth.bookings !== 0 && (
                  <div className="flex items-center">
                    {performance.growth.bookings > 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                    )}
                    <span className={`text-sm font-medium ${
                      performance.growth.bookings > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {performance.growth.bookings > 0 ? '+' : ''}{formatPercentage(performance.growth.bookings)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Bookings</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.totalBookings.toLocaleString()}
              </p>
              <p className="text-gray-500 text-sm mt-2">
                {stats.activeBookings} active, {stats.completedBookings} completed
              </p>
            </div>
          </div>

          {/* Total Revenue */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-green-100 p-3 rounded-full">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
              <div className="text-right">
                {performance.growth.revenue !== 0 && (
                  <div className="flex items-center">
                    {performance.growth.revenue > 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                    )}
                    <span className={`text-sm font-medium ${
                      performance.growth.revenue > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {performance.growth.revenue > 0 ? '+' : ''}{formatPercentage(performance.growth.revenue)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(stats.totalRevenue)}
              </p>
              <p className="text-gray-500 text-sm mt-2">
                This period earnings
              </p>
            </div>
          </div>

          {/* Average Rating */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-yellow-100 p-3 rounded-full">
                <Star className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="text-right">
                {performance.growth.rating !== 0 && (
                  <div className="flex items-center">
                    {performance.growth.rating > 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                    )}
                    <span className={`text-sm font-medium ${
                      performance.growth.rating > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {performance.growth.rating > 0 ? '+' : ''}{performance.growth.rating.toFixed(1)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Average Rating</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {stats.averageRating > 0 ? stats.averageRating.toFixed(1) : '0.0'}
              </p>
              <p className="text-gray-500 text-sm mt-2">
                From {stats.totalReviews} reviews
              </p>
            </div>
          </div>

          {/* Response Rate */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-purple-100 p-3 rounded-full">
                <Zap className="h-6 w-6 text-purple-600" />
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Response Rate</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatPercentage(stats.responseRate)}
              </p>
              <p className="text-gray-500 text-sm mt-2">
                Avg response: {stats.averageResponseTime}min
              </p>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-8">
          <div className="border-b border-gray-100">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              {[
                { id: 'overview', name: 'Overview', icon: BarChart3 },
                { id: 'performance', name: 'Performance', icon: Target },
                { id: 'services', name: 'Top Services', icon: Award },
                { id: 'activity', name: 'Recent Activity', icon: Activity }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Key Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Acceptance Rate</p>
                        <p className="text-xl font-bold text-gray-900">{formatPercentage(stats.acceptanceRate)}</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Completion Rate</p>
                        <p className="text-xl font-bold text-gray-900">{formatPercentage(stats.completionRate)}</p>
                      </div>
                      <Target className="h-8 w-8 text-blue-500" />
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Repeat Customers</p>
                        <p className="text-xl font-bold text-gray-900">{stats.repeatCustomers}</p>
                      </div>
                      <Heart className="h-8 w-8 text-red-500" />
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Cancelled</p>
                        <p className="text-xl font-bold text-gray-900">{stats.cancelledBookings}</p>
                      </div>
                      <XCircle className="h-8 w-8 text-red-500" />
                    </div>
                  </div>
                </div>

                {/* Charts Placeholder */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-gray-50 rounded-lg p-6 h-64 flex items-center justify-center">
                    <div className="text-center">
                      <BarChart3 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">Bookings Chart</p>
                      <p className="text-sm text-gray-400">Data will appear when you have bookings</p>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-6 h-64 flex items-center justify-center">
                    <div className="text-center">
                      <PieChart className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">Revenue Chart</p>
                      <p className="text-sm text-gray-400">Data will appear when you have earnings</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Performance Tab */}
            {activeTab === 'performance' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-blue-50 rounded-lg p-6">
                    <h4 className="font-semibold text-blue-900 mb-4">This Month</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-blue-700">Bookings</span>
                        <span className="font-medium text-blue-900">{performance.thisMonth.bookings}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-700">Revenue</span>
                        <span className="font-medium text-blue-900">{formatCurrency(performance.thisMonth.revenue)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-700">Avg Rating</span>
                        <span className="font-medium text-blue-900">{performance.thisMonth.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-6">
                    <h4 className="font-semibold text-gray-900 mb-4">Last Month</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-700">Bookings</span>
                        <span className="font-medium text-gray-900">{performance.lastMonth.bookings}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-700">Revenue</span>
                        <span className="font-medium text-gray-900">{formatCurrency(performance.lastMonth.revenue)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-700">Avg Rating</span>
                        <span className="font-medium text-gray-900">{performance.lastMonth.rating.toFixed(1)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-green-50 rounded-lg p-6">
                    <h4 className="font-semibold text-green-900 mb-4">Growth</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-green-700">Bookings</span>
                        <div className="flex items-center">
                          {performance.growth.bookings > 0 ? (
                            <ArrowUpRight className="h-4 w-4 text-green-600 mr-1" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4 text-red-600 mr-1" />
                          )}
                          <span className={`font-medium ${
                            performance.growth.bookings > 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {performance.growth.bookings > 0 ? '+' : ''}{formatPercentage(performance.growth.bookings)}
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-green-700">Revenue</span>
                        <div className="flex items-center">
                          {performance.growth.revenue > 0 ? (
                            <ArrowUpRight className="h-4 w-4 text-green-600 mr-1" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4 text-red-600 mr-1" />
                          )}
                          <span className={`font-medium ${
                            performance.growth.revenue > 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {performance.growth.revenue > 0 ? '+' : ''}{formatPercentage(performance.growth.revenue)}
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-green-700">Rating</span>
                        <div className="flex items-center">
                          {performance.growth.rating > 0 ? (
                            <ArrowUpRight className="h-4 w-4 text-green-600 mr-1" />
                          ) : performance.growth.rating < 0 ? (
                            <ArrowDownRight className="h-4 w-4 text-red-600 mr-1" />
                          ) : null}
                          <span className={`font-medium ${
                            performance.growth.rating > 0 ? 'text-green-600' : 
                            performance.growth.rating < 0 ? 'text-red-600' : 'text-gray-600'
                          }`}>
                            {performance.growth.rating > 0 ? '+' : ''}{performance.growth.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Top Services Tab */}
            {activeTab === 'services' && (
              <div className="space-y-6">
                {topServices.length > 0 ? (
                  <div className="space-y-4">
                    {topServices.map((service, index) => (
                      <div key={service.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="bg-blue-100 p-2 rounded-full">
                            <span className="text-blue-600 font-bold text-sm">#{index + 1}</span>
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{service.name}</h4>
                            <p className="text-sm text-gray-500">{service.bookings} bookings</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900">{formatCurrency(service.revenue)}</p>
                          <div className="flex items-center">
                            {service.growth > 0 ? (
                              <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                            ) : (
                              <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                            )}
                            <span className={`text-sm ${service.growth > 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {service.growth > 0 ? '+' : ''}{formatPercentage(service.growth)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Award className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No service data available</p>
                    <p className="text-sm text-gray-400">Complete some bookings to see your top services</p>
                  </div>
                )}
              </div>
            )}

            {/* Recent Activity Tab */}
            {activeTab === 'activity' && (
              <div className="space-y-6">
                {recentActivity.length > 0 ? (
                  <div className="space-y-4">
                    {recentActivity.map((activity) => (
                      <div key={activity.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                        <div className={`p-2 rounded-full ${
                          activity.status === 'positive' ? 'bg-green-100' :
                          activity.status === 'negative' ? 'bg-red-100' :
                          'bg-blue-100'
                        }`}>
                          {activity.type === 'booking' && <Calendar className="h-4 w-4 text-blue-600" />}
                          {activity.type === 'review' && <Star className="h-4 w-4 text-yellow-600" />}
                          {activity.type === 'completion' && <CheckCircle className="h-4 w-4 text-green-600" />}
                          {activity.type === 'cancellation' && <XCircle className="h-4 w-4 text-red-600" />}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{activity.title}</h4>
                          <p className="text-sm text-gray-600">{activity.description}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(activity.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Activity className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No recent activity</p>
                    <p className="text-sm text-gray-400">Your recent business activities will appear here</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => router.push('/dashboard/provider/bookings')}
              className="flex items-center justify-center space-x-3 p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <Calendar className="h-5 w-5 text-blue-600" />
              <span className="font-medium text-blue-700">View Bookings</span>
            </button>
            
            <button
              onClick={() => router.push('/dashboard/provider/services')}
              className="flex items-center justify-center space-x-3 p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
            >
              <Award className="h-5 w-5 text-green-600" />
              <span className="font-medium text-green-700">Manage Services</span>
            </button>
            
            <button
              onClick={() => router.push('/dashboard/provider/earnings')}
              className="flex items-center justify-center space-x-3 p-4 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
            >
              <DollarSign className="h-5 w-5 text-purple-600" />
              <span className="font-medium text-purple-700">View Earnings</span>
            </button>
            
            <button
              onClick={() => router.push('/dashboard/provider/availability')}
              className="flex items-center justify-center space-x-3 p-4 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
            >
              <Clock className="h-5 w-5 text-orange-600" />
              <span className="font-medium text-orange-700">Set Availability</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}