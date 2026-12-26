import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Car,
  ChevronRight,
  FileText,
  Globe,
  LogOut,
  Menu,
  Moon,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sun,
  Truck,
  UserPlus,
  Users,
  IndianRupee,
  X,
} from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency } from '@/utils/format';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  onQuickAddCustomer: () => void;
  onQuickAddDelivery: () => void;
  onQuickReceivePayment: () => void;
  onQuickAddDriverTrip: () => void;
  onQuickPayDriver: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileMenu,
  onQuickAddCustomer,
  onQuickAddDelivery,
  onQuickReceivePayment,
  onQuickAddDriverTrip,
  onQuickPayDriver,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { user, logout } = useAuth();
  const {
    customersWithStats,
    driversWithStats,
    invoices,
    settings,
    notifications,
    unreadNotificationCount,
    markAllNotificationsRead,
    resetDemoData,
  } = useData();
  const { showToast } = useToast();

  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const quickAddRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
      if (quickAddRef.current && !quickAddRef.current.contains(target)) setQuickAddOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const pageMeta = useMemo(() => {
    const path = location.pathname;
    if (path === '/') {
      return {
        title: t.nav.dashboard,
        crumbs: [{ label: t.nav.dashboard, to: '/' }],
      };
    }
    if (path.startsWith('/customers/')) {
      const id = path.replace('/customers/', '');
      const cust = customersWithStats.find((c) => c.id === id);
      return {
        title: cust ? cust.name : t.customerAccount.title,
        crumbs: [
          { label: t.nav.dashboard, to: '/' },
          { label: t.nav.customers, to: '/customers' },
          { label: cust ? cust.code : t.customerAccount.title, to: path },
        ],
      };
    }
    const routeMap: Record<string, string> = {
      '/customers': t.nav.customers,
      '/deliveries': t.nav.deliveries,
      '/drivers': t.nav.drivers,
      '/payments': t.nav.payments,
      '/invoices': t.nav.invoices,
      '/reports': t.nav.reports,
      '/settings': t.nav.settings,
    };
    const label = routeMap[path] ?? t.nav.dashboard;
    return {
      title: label,
      crumbs: [
        { label: t.nav.dashboard, to: '/' },
        { label, to: path },
      ],
    };
  }, [location.pathname, customersWithStats, t]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { customers: [], drivers: [], invoices: [] };

    const matchingCustomers = customersWithStats
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.mobile.includes(q) ||
          c.villageCity.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchingDrivers = driversWithStats
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.mobile.includes(q) ||
          d.vehicleNumber.toLowerCase().includes(q) ||
          d.code.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const matchingInvoices = invoices
      .filter(
        (inv) =>
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.customerName.toLowerCase().includes(q) ||
          inv.deliveryPlace.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { customers: matchingCustomers, drivers: matchingDrivers, invoices: matchingInvoices };
  }, [searchQuery, customersWithStats, driversWithStats, invoices]);

  const hasSearchResults =
    searchResults.customers.length > 0 ||
    searchResults.drivers.length > 0 ||
    searchResults.invoices.length > 0;

  return (
    <>
      <header className="no-print sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Mobile menu + Title & Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t.nav.menu}
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              {pageMeta.title}
            </h1>
            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              {pageMeta.crumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.to}>
                  {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />}
                  {idx === pageMeta.crumbs.length - 1 ? (
                    <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      to={crumb.to}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>
        </div>

        {/* Center/Right: Global Search + Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
            aria-label={t.common.search}
          >
            {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          {/* Global Search */}
          <div ref={searchRef} className="relative hidden md:block w-64 lg:w-80">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder={t.header.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35 focus:border-emerald-500 transition-all"
            />

            {searchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 left-0 mt-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden z-50">
                {!hasSearchResults ? (
                  <p className="px-4 py-5 text-xs text-center text-slate-500 dark:text-slate-400">
                    {t.header.searchNoResults}
                  </p>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {searchResults.customers.length > 0 && (
                      <div className="p-2">
                        <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {t.header.searchCustomers}
                        </p>
                        {searchResults.customers.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              navigate(`/customers/${c.id}`);
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Users className="h-4 w-4 text-emerald-600 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {c.name}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {c.villageCity} • {c.mobile}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                              {formatCurrency(c.remainingBalance)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.drivers.length > 0 && (
                      <div className="p-2">
                        <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {t.header.searchDrivers}
                        </p>
                        {searchResults.drivers.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              navigate('/drivers');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Car className="h-4 w-4 text-amber-600 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {d.name}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                  {d.vehicleNumber} • {d.mobile}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                              {formatCurrency(d.remainingPayable)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.invoices.length > 0 && (
                      <div className="p-2">
                        <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {t.header.searchInvoices}
                        </p>
                        {searchResults.invoices.map((inv) => (
                          <button
                            key={inv.id}
                            type="button"
                            onClick={() => {
                              navigate('/invoices');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="h-4 w-4 text-sky-600 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-mono">
                                  {inv.invoiceNumber}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {inv.customerName}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                              {formatCurrency(inv.totalAmount)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Entry Menu */}
          <div ref={quickAddRef} className="relative">
            <button
              type="button"
              onClick={() => setQuickAddOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">{t.header.quickAdd}</span>
            </button>

            {quickAddOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-1.5 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onQuickAddDelivery();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                >
                  <Truck className="h-4 w-4 text-emerald-600" />
                  {t.header.addDelivery}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onQuickReceivePayment();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                >
                  <IndianRupee className="h-4 w-4 text-sky-600" />
                  {t.header.receivePayment}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onQuickAddCustomer();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                >
                  <UserPlus className="h-4 w-4 text-amber-600" />
                  {t.header.addCustomer}
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onQuickAddDriverTrip();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                >
                  <Navigation className="h-4 w-4 text-emerald-600" />
                  {t.header.addDriverTrip}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddOpen(false);
                    onQuickPayDriver();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                >
                  <Car className="h-4 w-4 text-indigo-600" />
                  {t.header.payDriver}
                </button>
              </div>
            )}
          </div>

          {/* Language Switcher */}
          <div
            className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5"
            role="group"
            aria-label={t.header.language}
          >
            <Globe className="h-3.5 w-3.5 text-slate-400 ml-2 mr-1 hidden sm:block" />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                language === 'en'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors ${
                language === 'hi'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              हिंदी
            </button>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? t.header.themeLight : t.header.themeDark}
            aria-label={theme === 'dark' ? t.header.themeLight : t.header.themeDark}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={t.header.notifications}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-rose-600 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadNotificationCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    {t.header.notifications}
                  </p>
                  {unreadNotificationCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      {t.header.markAllRead}
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-xs text-center text-slate-500">
                      {t.header.noNotifications}
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (n.link) navigate(n.link);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors ${
                          !n.read ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {language === 'hi' ? n.titleHi : n.titleEn}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {language === 'hi' ? n.timeAgoHi : n.timeAgoEn}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {language === 'hi' ? n.descriptionHi : n.descriptionEn}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-1.5 pr-2.5 py-1 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <div className="h-7 w-7 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                {(user?.name || settings.ownerName)
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                  {user?.name || settings.ownerName}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                  {user?.businessName || settings.ownerRole}
                </p>
              </div>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-1.5 z-50">
                <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {user?.name || settings.ownerName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {user?.email || settings.ownerEmail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 mt-1 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Settings className="h-4 w-4 text-slate-500" />
                  {t.header.profileSettings}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setResetConfirmOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                  {t.header.exportBackup}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  {t.header.signOut} {user ? `(${user.name.split(' ')[0]})` : ''}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="no-print md:hidden sticky top-16 z-30 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 shadow-md">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder={t.header.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {searchQuery.trim().length > 0 && (
            <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {!hasSearchResults ? (
                <p className="px-4 py-4 text-xs text-center text-slate-500">
                  {t.header.searchNoResults}
                </p>
              ) : (
                <>
                  {searchResults.customers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        navigate(`/customers/${c.id}`);
                        setMobileSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {c.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {c.villageCity} • {c.mobile}
                        </p>
                      </div>
                      <span className="text-xs font-bold tabular-nums shrink-0">
                        {formatCurrency(c.remainingBalance)}
                      </span>
                    </button>
                  ))}
                  {searchResults.drivers.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        navigate('/drivers');
                        setMobileSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {d.name} ({d.vehicleNumber})
                        </p>
                        <p className="text-[11px] text-slate-500">{d.mobile}</p>
                      </div>
                      <span className="text-xs font-bold tabular-nums shrink-0">
                        {formatCurrency(d.remainingPayable)}
                      </span>
                    </button>
                  ))}
                  {searchResults.invoices.map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => {
                        navigate('/invoices');
                        setMobileSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-mono font-semibold text-slate-900 dark:text-white">
                          {inv.invoiceNumber}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{inv.customerName}</p>
                      </div>
                      <span className="text-xs font-semibold tabular-nums shrink-0">
                        {formatCurrency(inv.totalAmount)}
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          showToast(t.settings.resetSuccess);
        }}
        title={t.settings.resetDataTitle}
        description={t.settings.resetDataDesc}
        confirmLabel={t.common.confirm}
        danger
      />
    </>
  );
};
