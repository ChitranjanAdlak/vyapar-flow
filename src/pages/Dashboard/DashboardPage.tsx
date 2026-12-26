import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Truck,
  IndianRupee,
  Wallet,
  AlertCircle,
  Plus,
  ArrowUpRight,
  Calendar,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useTheme } from '@/contexts/ThemeContext';
import { SummaryCard } from '@/components/cards/SummaryCard';
import { SkeletonCards } from '@/components/common/SkeletonLoader';
import { PaymentModeBadge, InvoiceStatusBadge } from '@/components/common/StatusBadge';
import { CustomerFormModal } from '@/components/forms/CustomerFormModal';
import { DeliveryFormModal } from '@/components/forms/DeliveryFormModal';
import { PaymentFormModal } from '@/components/forms/PaymentFormModal';
import { formatCurrency, formatDate, formatMonthLabel, formatNumber } from '@/utils/format';

type DateRangePreset = 'all' | 'this_month' | 'last_30' | 'this_week';

export const DashboardPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { theme } = useTheme();
  const { isLoading, customersWithStats, deliveries, payments, invoices } = useData();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = useState<DateRangePreset>('all');
  const [activityTab, setActivityTab] = useState<'customers' | 'deliveries' | 'payments' | 'invoices'>(
    'deliveries'
  );
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [deliveryModalOpen, setDeliveryModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';

  const filterByDate = (dateStr: string) => {
    if (dateRange === 'all') return true;
    const target = new Date(dateStr + 'T00:00:00');
    const now = new Date();
    if (dateRange === 'this_month') {
      return target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth();
    }
    const days = dateRange === 'this_week' ? 7 : 30;
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - days);
    return target >= cutoff;
  };

  const filteredDeliveries = useMemo(
    () => deliveries.filter((d) => filterByDate(d.deliveryDate)),
    [deliveries, dateRange]
  );

  const filteredPayments = useMemo(
    () => payments.filter((p) => filterByDate(p.paymentDate)),
    [payments, dateRange]
  );

  const summary = useMemo(() => {
    const totalSales = filteredDeliveries.reduce((sum, d) => sum + d.totalAmount, 0);
    const totalKg = filteredDeliveries.reduce((sum, d) => sum + d.quantityKg, 0);
    const totalPaid = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalOutstanding = customersWithStats.reduce(
      (sum, c) => sum + Math.max(0, c.remainingBalance),
      0
    );

    return {
      totalCustomers: customersWithStats.length,
      totalDeliveries: filteredDeliveries.length,
      totalKg,
      totalSales,
      totalPaid,
      totalOutstanding,
    };
  }, [customersWithStats, filteredDeliveries, filteredPayments]);

  const monthlyChartData = useMemo(() => {
    const map = new Map<
      string,
      { ym: string; sales: number; quantityKg: number; cash: number; digital: number }
    >();

    deliveries.forEach((d) => {
      const ym = d.deliveryDate.slice(0, 7);
      const entry = map.get(ym) ?? { ym, sales: 0, quantityKg: 0, cash: 0, digital: 0 };
      entry.sales += d.totalAmount;
      entry.quantityKg += d.quantityKg;
      map.set(ym, entry);
    });

    payments.forEach((p) => {
      const ym = p.paymentDate.slice(0, 7);
      const entry = map.get(ym) ?? { ym, sales: 0, quantityKg: 0, cash: 0, digital: 0 };
      if (p.mode === 'cash') {
        entry.cash += p.amount;
      } else {
        entry.digital += p.amount;
      }
      map.set(ym, entry);
    });

    return Array.from(map.values())
      .sort((a, b) => a.ym.localeCompare(b.ym))
      .map((item) => ({
        ...item,
        label: formatMonthLabel(item.ym, language),
        totalCollection: item.cash + item.digital,
      }));
  }, [deliveries, payments, language]);

  const outstandingOverviewData = useMemo(() => {
    const topDebtors = [...customersWithStats]
      .filter((c) => c.remainingBalance > 0)
      .sort((a, b) => b.remainingBalance - a.remainingBalance)
      .slice(0, 5);

    const colors = ['#f59e0b', '#ef4444', '#0ea5e9', '#10b981', '#8b5cf6'];
    return topDebtors.map((c, idx) => ({
      id: c.id,
      name: c.name.split('(')[0].trim(),
      value: c.remainingBalance,
      color: colors[idx % colors.length],
    }));
  }, [customersWithStats]);

  const recentTransactions = useMemo(() => {
    const custMap = new Map(customersWithStats.map((c) => [c.id, c]));
    const items = [
      ...filteredDeliveries.map((d) => ({
        id: `del-${d.id}`,
        date: d.deliveryDate,
        customerId: d.customerId,
        customerName: custMap.get(d.customerId)?.name ?? 'Customer',
        type: 'delivery' as const,
        detail: `${d.quantityKg} ${t.common.kg} • ${d.deliveryPlace}`,
        amount: d.totalAmount,
      })),
      ...filteredPayments.map((p) => ({
        id: `pay-${p.id}`,
        date: p.paymentDate,
        customerId: p.customerId,
        customerName: custMap.get(p.customerId)?.name ?? 'Customer',
        type: 'payment' as const,
        detail: `${t.paymentModes[p.mode]}${p.referenceNumber ? ` • ${p.referenceNumber}` : ''}`,
        amount: p.amount,
      })),
    ];
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  }, [filteredDeliveries, filteredPayments, customersWithStats, t]);

  const custNameMap = useMemo(
    () => new Map(customersWithStats.map((c) => [c.id, c.name])),
    [customersWithStats]
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCards count={5} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.dashboard.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.dashboard.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Filter */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-sm">
            <Calendar className="h-3.5 w-3.5 text-slate-400 ml-2 mr-1 hidden sm:block" />
            {(
              [
                { id: 'all', label: t.common.allTime },
                { id: 'this_month', label: t.common.thisMonth },
                { id: 'last_30', label: t.common.last30Days },
                { id: 'this_week', label: t.common.thisWeek },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateRange(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  dateRange === opt.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDeliveryModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            {t.header.addDelivery}
          </button>
          <button
            type="button"
            onClick={() => setPaymentModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <IndianRupee className="h-4 w-4 text-sky-600" />
            {t.header.receivePayment}
          </button>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <SummaryCard
          title={t.dashboard.totalCustomers}
          value={formatNumber(summary.totalCustomers)}
          subtitle={t.dashboard.activeAccounts}
          icon={Users}
          tone="blue"
          trend={{ value: '+12%', positive: true }}
          onClick={() => navigate('/customers')}
        />
        <SummaryCard
          title={t.dashboard.totalDeliveries}
          value={formatNumber(summary.totalDeliveries)}
          subtitle={`${formatNumber(summary.totalKg)} ${t.common.kg} • ${t.dashboard.totalWeightDelivered}`}
          icon={Truck}
          tone="emerald"
          trend={{ value: '+8.4%', positive: true }}
          onClick={() => navigate('/deliveries')}
        />
        <SummaryCard
          title={t.dashboard.totalSalesAmount}
          value={formatCurrency(summary.totalSales)}
          subtitle={t.dashboard.billedRevenue}
          icon={IndianRupee}
          tone="slate"
          trend={{ value: '+14.2%', positive: true }}
          onClick={() => navigate('/reports')}
        />
        <SummaryCard
          title={t.dashboard.totalPaymentsReceived}
          value={formatCurrency(summary.totalPaid)}
          subtitle={t.dashboard.collectedFunds}
          icon={Wallet}
          tone="emerald"
          trend={{ value: '+10.6%', positive: true }}
          onClick={() => navigate('/payments')}
        />
        <SummaryCard
          title={t.dashboard.totalOutstandingAmount}
          value={formatCurrency(summary.totalOutstanding)}
          subtitle={t.dashboard.receivableBalance}
          icon={AlertCircle}
          tone="amber"
          onClick={() => navigate('/customers')}
        />
      </div>

      {/* Charts Row 1: Monthly Sales & Monthly Collection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Monthly Sales Chart */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {t.dashboard.monthlySalesChart}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.dashboard.monthlySalesSubtitle}
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number, name: string) => [
                    name === 'sales' ? formatCurrency(value) : `${formatNumber(value)} ${t.common.kg}`,
                    name === 'sales' ? t.dashboard.salesLabel : t.dashboard.quantityLabel,
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Payment Collection Chart */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {t.dashboard.monthlyCollectionChart}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.dashboard.monthlyCollectionSubtitle}
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="cash"
                  name={t.payments.cashCollected}
                  stackId="a"
                  fill="#0ea5e9"
                  radius={[0, 0, 4, 4]}
                />
                <Bar
                  dataKey="digital"
                  name={t.payments.digitalCollected}
                  stackId="a"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Outstanding Balance Overview + Recent Business Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Outstanding Amount Overview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {t.dashboard.outstandingOverview}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.dashboard.outstandingSubtitle}
            </p>
          </div>

          <div className="h-52 w-full">
            {outstandingOverviewData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                {t.common.noData}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={outstandingOverviewData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {outstandingOverviewData.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="space-y-2 mt-2 flex-1">
            {outstandingOverviewData.map((item) => (
              <Link
                key={item.id}
                to={`/customers/${item.id}`}
                className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                    {item.name}
                  </span>
                </div>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                  {formatCurrency(item.value)}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Business Transactions */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {t.dashboard.recentTransactions}
            </h3>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              {t.dashboard.viewAll}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {t.common.noData}
                </p>
                <button
                  type="button"
                  onClick={() => setCustomerModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.customers.addCustomer}
                </button>
              </div>
            ) : (
              recentTransactions.map((tx) => (
              <Link
                key={tx.id}
                to={`/customers/${tx.customerId}`}
                className="flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'delivery'
                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                        : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                    }`}
                  >
                    {tx.type === 'delivery' ? (
                      <Truck className="h-4 w-4" />
                    ) : (
                      <IndianRupee className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {tx.customerName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {formatDate(tx.date, language)} • {tx.detail}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`text-sm font-bold tabular-nums ${
                      tx.type === 'delivery'
                        ? 'text-slate-900 dark:text-white'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {tx.type === 'delivery' ? '+' : '−'} {formatCurrency(tx.amount)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {tx.type === 'delivery'
                      ? t.customerAccount.deliveryBadge
                      : t.customerAccount.paymentBadge}
                  </p>
                </div>
              </Link>
            ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Tabs */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {t.dashboard.recentActivity}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'deliveries', label: t.dashboard.latestDeliveries },
                { id: 'payments', label: t.dashboard.latestPayments },
                { id: 'customers', label: t.dashboard.newCustomers },
                { id: 'invoices', label: t.dashboard.recentInvoices },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivityTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  activityTab === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {activityTab === 'deliveries' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {deliveries.slice(0, 4).map((d) => (
                <Link
                  key={d.id}
                  to={`/customers/${d.customerId}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{formatDate(d.deliveryDate, language)}</span>
                    <span className="font-mono text-[11px]">{d.billNumber}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                    {custNameMap.get(d.customerId)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {d.quantityKg} {t.common.kg} • {d.deliveryPlace}
                  </p>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
                    {formatCurrency(d.totalAmount)}
                  </p>
                </Link>
              ))}
            </div>
          )}

          {activityTab === 'payments' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {payments.slice(0, 4).map((p) => (
                <Link
                  key={p.id}
                  to={`/customers/${p.customerId}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{formatDate(p.paymentDate, language)}</span>
                    <PaymentModeBadge mode={p.mode} />
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-2 truncate">
                    {custNameMap.get(p.customerId)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {p.referenceNumber || t.common.notes}
                  </p>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
                    {formatCurrency(p.amount)}
                  </p>
                </Link>
              ))}
            </div>
          )}

          {activityTab === 'customers' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[...customersWithStats]
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .slice(0, 4)
                .map((c) => (
                  <Link
                    key={c.id}
                    to={`/customers/${c.id}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono">{c.code}</span>
                      <span>{formatDate(c.createdAt, language)}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                      {c.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {c.villageCity} • {c.mobile}
                    </p>
                    <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-2 tabular-nums">
                      {t.customers.remainingBalance}: {formatCurrency(c.remainingBalance)}
                    </p>
                  </Link>
                ))}
            </div>
          )}

          {activityTab === 'invoices' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {invoices.slice(0, 4).map((inv) => (
                <Link
                  key={inv.id}
                  to="/invoices"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
                      <FileText className="h-3.5 w-3.5 text-sky-600" />
                      {inv.invoiceNumber}
                    </span>
                    <InvoiceStatusBadge status={inv.paymentStatus} />
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-2 truncate">
                    {inv.customerName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {formatDate(inv.invoiceDate, language)} • {inv.quantityKg} {t.common.kg}
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
                    {formatCurrency(inv.totalAmount)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <CustomerFormModal open={customerModalOpen} onClose={() => setCustomerModalOpen(false)} />
      <DeliveryFormModal open={deliveryModalOpen} onClose={() => setDeliveryModalOpen(false)} />
      <PaymentFormModal open={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} />
    </div>
  );
};
