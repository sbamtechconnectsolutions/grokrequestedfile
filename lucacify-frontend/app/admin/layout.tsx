'use client';
import { ReactNode, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  ShoppingCart, 
  Settings, 
  LogOut,
  Menu,
  Bell,
  Search,
  Shield,
  Activity,
  DollarSign,
  BarChart3,
  FileText,
  AlertTriangle,
  Clock,
  Database,
  Lock,
  Eye,
  ChevronDown,
  X,
  Moon,
  Sun,
  Maximize2,
  Minimize2
} from 'lucide-react';

interface AdminLayoutProps {
  children: ReactNode;
}

interface WorkstationItem {
  id: string;
  icon: React.ElementType;
  label: string;
  href: string;
  color: string;
  alerts?: number;
  requiresAttention?: boolean;
  subItems?: {
    label: string;
    href: string;
  }[];
}

interface SystemHealth {
  database: 'healthy' | 'warning' | 'error';
  api: 'healthy' | 'warning' | 'error';
  socket: 'healthy' | 'warning' | 'error';
  storage: 'healthy' | 'warning' | 'error';
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(14);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    database: 'healthy',
    api: 'healthy',
    socket: 'healthy',
    storage: 'healthy'
  });
  const [expandedWorkstation, setExpandedWorkstation] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'b':
            e.preventDefault();
            setSidebarCollapsed(!sidebarCollapsed);
            break;
          case 'd':
            e.preventDefault();
            setDarkMode(!darkMode);
            break;
          case 'k':
            e.preventDefault();
            // Focus search
            document.getElementById('admin-search')?.focus();
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sidebarCollapsed, darkMode]);

  const workstations: WorkstationItem[] = [
    {
      id: 'dashboard',
      icon: LayoutDashboard,
      label: 'Dashboard',
      href: '/admin',
      color: 'text-blue-500',
    },
    {
      id: 'operations',
      icon: Activity,
      label: 'Operations Center',
      href: '/admin/workstations/operations',
      color: 'text-blue-500',
      alerts: 5,
      requiresAttention: true,
      subItems: [
        { label: 'Active Bookings', href: '/admin/workstations/operations/bookings' },
        { label: 'Provider Management', href: '/admin/workstations/operations/providers' },
        { label: 'Incident Response', href: '/admin/workstations/operations/incidents' },
        { label: 'Service Monitoring', href: '/admin/workstations/operations/monitoring' }
      ]
    },
    {
      id: 'financial',
      icon: DollarSign,
      label: 'Financial Hub',
      href: '/admin/workstations/financial',
      color: 'text-green-500',
      alerts: 2,
      subItems: [
        { label: 'Transactions', href: '/admin/workstations/financial/transactions' },
        { label: 'Provider Payouts', href: '/admin/workstations/financial/payouts' },
        { label: 'Revenue Analytics', href: '/admin/workstations/financial/analytics' },
        { label: 'Reconciliation', href: '/admin/workstations/financial/reconciliation' }
      ]
    },
    {
      id: 'commerce',
      icon: Package,
      label: 'Commerce Station',
      href: '/admin/workstations/commerce',
      color: 'text-purple-500',
      alerts: 7,
      subItems: [
        { label: 'Product Management', href: '/admin/workstations/commerce/products' },
        { label: 'Inventory', href: '/admin/workstations/commerce/inventory' },
        { label: 'Orders', href: '/admin/workstations/commerce/orders' },
        { label: 'Categories', href: '/admin/workstations/commerce/categories' }
      ]
    },
    {
      id: 'users',
      icon: Users,
      label: 'User Management',
      href: '/admin/workstations/users',
      color: 'text-orange-500',
      requiresAttention: true,
      subItems: [
        { label: 'All Users', href: '/admin/workstations/users/all' },
        { label: 'Verification Queue', href: '/admin/workstations/users/verification' },
        { label: 'Service Providers', href: '/admin/workstations/users/providers' },
        { label: 'Suspended Accounts', href: '/admin/workstations/users/suspended' }
      ]
    },
    {
      id: 'content',
      icon: FileText,
      label: 'Content & Marketing',
      href: '/admin/workstations/content',
      color: 'text-pink-500',
      subItems: [
        { label: 'Blog Posts', href: '/admin/workstations/content/blog' },
        { label: 'Campaigns', href: '/admin/workstations/content/campaigns' },
        { label: 'Advertisements', href: '/admin/workstations/content/ads' },
        { label: 'Media Library', href: '/admin/workstations/content/media' }
      ]
    },
    {
      id: 'analytics',
      icon: BarChart3,
      label: 'Analytics Dashboard',
      href: '/admin/workstations/analytics',
      color: 'text-indigo-500',
      subItems: [
        { label: 'User Analytics', href: '/admin/workstations/analytics/users' },
        { label: 'Revenue Metrics', href: '/admin/workstations/analytics/revenue' },
        { label: 'Performance', href: '/admin/workstations/analytics/performance' },
        { label: 'Reports', href: '/admin/workstations/analytics/reports' }
      ]
    },
    {
      id: 'settings',
      icon: Settings,
      label: 'System Settings',
      href: '/admin/settings',
      color: 'text-gray-500',
      subItems: [
        { label: 'General', href: '/admin/settings/general' },
        { label: 'Security', href: '/admin/settings/security' },
        { label: 'Permissions', href: '/admin/settings/permissions' },
        { label: 'Integrations', href: '/admin/settings/integrations' }
      ]
    }
  ];

  const getHealthColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-500';
      case 'warning': return 'bg-yellow-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const isActiveRoute = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  return (
    <div className={`min-h-screen ${darkMode ? 'dark bg-gray-900' : 'bg-gray-50'} transition-colors duration-300`}>
      {/* Sidebar */}
      <motion.div 
        className={`fixed inset-y-0 left-0 z-50 ${
          sidebarCollapsed ? 'w-16' : 'w-80'
        } bg-white dark:bg-gray-800 shadow-xl border-r border-gray-200 dark:border-gray-700 transition-all duration-300`}
        animate={{ width: sidebarCollapsed ? 64 : 320 }}
      >
        {/* Logo & Collapse Toggle */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200 dark:border-gray-700">
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center"
              >
                <Shield className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <h1 className="text-lg font-bold text-gray-900 dark:text-white">Lucacify Admin</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Super Administrator</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <Menu className="h-5 w-5 text-gray-600 dark:text-gray-300" />
          </button>
        </div>

        {/* System Health - Only show when expanded */}
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="px-4 py-3 bg-gray-50 dark:bg-gray-750 border-b border-gray-200 dark:border-gray-700"
            >
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">System Health</div>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(systemHealth).map(([key, status]) => (
                  <div key={key} className="flex items-center">
                    <div className={`h-2 w-2 rounded-full ${getHealthColor(status)} mr-2`} />
                    <span className="text-xs text-gray-600 dark:text-gray-300 capitalize">{key}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <nav className="mt-4 px-2 space-y-1 max-h-[calc(100vh-200px)] overflow-y-auto">
          {workstations.map((item) => (
            <div key={item.id}>
              <div
                className={`group flex items-center px-3 py-2 text-sm font-medium rounded-lg cursor-pointer transition-all duration-200 ${
                  isActiveRoute(item.href)
                    ? 'bg-blue-50 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
                onClick={() => {
                  if (item.subItems && !sidebarCollapsed) {
                    setExpandedWorkstation(expandedWorkstation === item.id ? null : item.id);
                  } else {
                    window.location.href = item.href;
                  }
                }}
              >
                {item.requiresAttention && (
                  <span className="absolute left-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                )}
                
                <item.icon className={`${sidebarCollapsed ? 'h-6 w-6' : 'h-5 w-5'} ${item.color} mr-3 flex-shrink-0`} />
                
                <AnimatePresence>
                  {!sidebarCollapsed && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex-1 flex items-center justify-between"
                    >
                      <span className="truncate">{item.label}</span>
                      <div className="flex items-center space-x-1">
                        {item.alerts && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                            {item.alerts}
                          </span>
                        )}
                        {item.subItems && (
                          <ChevronDown 
                            className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
                              expandedWorkstation === item.id ? 'rotate-180' : ''
                            }`} 
                          />
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                
                {/* Tooltip for collapsed sidebar */}
                {sidebarCollapsed && (
                  <div className="absolute left-16 bg-gray-900 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                    {item.label}
                  </div>
                )}
              </div>

              {/* Sub-navigation */}
              <AnimatePresence>
                {!sidebarCollapsed && item.subItems && expandedWorkstation === item.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="ml-8 mt-1 space-y-1"
                  >
                    {item.subItems.map((subItem) => (
                      <Link
                        key={subItem.href}
                        href={subItem.href}
                        className={`block px-3 py-2 text-xs rounded-md transition-colors ${
                          pathname === subItem.href
                            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                        }`}
                      >
                        {subItem.label}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </nav>

        {/* User Actions - Bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs text-gray-500 dark:text-gray-400 mb-3"
              >
                {currentTime.toLocaleString()}
              </motion.div>
            )}
          </AnimatePresence>
          
          <button className={`flex items-center w-full p-2 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
            sidebarCollapsed ? 'justify-center' : ''
          }`}>
            <LogOut className="h-5 w-5 mr-3 flex-shrink-0" />
            <AnimatePresence>
              {!sidebarCollapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  Logout
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </motion.div>

      {/* Main content */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'pl-16' : 'pl-80'}`}>
        {/* Top bar */}
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
          <div className="flex items-center justify-between h-16 px-6">
            {/* Search */}
            <div className="flex-1 max-w-lg">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="admin-search"
                  type="text"
                  placeholder="Search... (Ctrl+K)"
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
                />
              </div>
            </div>

            {/* Right side controls */}
            <div className="flex items-center space-x-4">
              {/* System Status */}
              <div className="hidden lg:flex items-center space-x-2 px-3 py-1 bg-green-50 dark:bg-green-900/30 rounded-full">
                <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs font-medium text-green-700 dark:text-green-300">All Systems Operational</span>
              </div>

              {/* Dark mode toggle */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {darkMode ? (
                  <Sun className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                ) : (
                  <Moon className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                )}
              </button>

              {/* Fullscreen toggle */}
              <button
                onClick={() => {
                  if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen();
                    setIsFullscreen(true);
                  } else {
                    document.exitFullscreen();
                    setIsFullscreen(false);
                  }
                }}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                ) : (
                  <Maximize2 className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                )}
              </button>

              {/* Notifications */}
              <button className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <Bell className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                {notifications > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {notifications > 99 ? '99+' : notifications}
                  </span>
                )}
              </button>

              {/* Profile */}
              <div className="flex items-center space-x-3">
                <div className="h-8 w-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">SA</span>
                </div>
                <div className="hidden lg:block">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Super Admin</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">admin@lucacify.com</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">
          {children}
        </main>
      </div>

      {/* Quick Actions Overlay */}
      <div className="fixed bottom-6 right-6 z-50">
        <div className="bg-white dark:bg-gray-800 rounded-full shadow-lg p-2 border border-gray-200 dark:border-gray-700">
          <button className="p-3 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <AlertTriangle className="h-5 w-5 text-red-500" />
          </button>
        </div>
      </div>
    </div>
  );
}