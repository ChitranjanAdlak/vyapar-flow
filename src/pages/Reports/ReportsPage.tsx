import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useTheme } from '@/contexts/ThemeContext';
import { AccountStatusBadge, PaymentModeBadge } from '@/components/common/StatusBadge';
import { exportToCsv, triggerPrint } from '@/utils/export';
import { formatCurrency, formatDate, formatMonthLabel, formatNumber } from '@/utils/format';

type ReportTab =
  | 'daily_sales'
  | 'monthly_sales'
  | 'customer_sales'
  | 'payment_collection'
  | 'outstanding'
  | 'delivery_reports';

export const ReportsPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { theme } = useTheme();
  const { deliveries, payments, customersWithStats } = useData();

  const [activeTab, setActiveTab] = useState<ReportTab>('monthly_sales');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';

  const custMap = useMemo(
    () => new Map(customersWithStats.map((c) => [c.id, c])),
    [customersWithStats]
  );

  const filteredDeliveries = useMemo(
    () =>
      deliveries.filter((d) => {
        if (dateFrom && d.deliveryDate < dateFrom) return false;
        if (dateTo && d.deliveryDate > dateTo) return false;
        return true;
      }),
    [deliveries, dateFrom, dateTo]
  );

  const filteredPayments = useMemo(
    () =>
      payments.filter((p) => {
        if (dateFrom && p.paymentDate < dateFrom) return false;
        if (dateTo && p.paymentDate > dateTo) return false;
        return true;
      }),
    [payments, dateFrom, dateTo]
  );

  const dailySalesData = useMemo(() => {
    const map = new Map<string, { date: string; bills: number; kg: number; amount: number }>();
    filteredDeliveries.forEach((d) => {
      const prev = map.get(d.deliveryDate) ?? { date: d.deliveryDate, bills: 0, kg: 0, amount: 0 };
      prev.bills += 1;
      prev.kg += d.quantityKg;
      prev.amount += d.totalAmount;
      map.set(d.deliveryDate, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredDeliveries]);

  const monthlySalesData = useMemo(() => {
    const map = new Map<string, { ym: string; bills: number; kg: number; amount: number }>();
    filteredDeliveries.forEach((d) => {
      const ym = d.deliveryDate.slice(0, 7);
      const prev = map.get(ym) ?? { ym, bills: 0, kg: 0, amount: 0 };
      prev.bills += 1;
      prev.kg += d.quantityKg;
      prev.amount += d.totalAmount;
      map.set(ym, prev);
    });
    return Array.from(map.values())
      .sort((a, b) => a.ym.localeCompare(b.ym))
      .map((item) => ({ ...item, label: formatMonthLabel(item.ym, language) }));
  }, [filteredDeliveries, language]);

  const customerWiseData = useMemo(
    () => [...customersWithStats].sort((a, b) => b.totalAmount - a.totalAmount),
    [customersWithStats]
  );

  const outstandingData = useMemo(
    () =>
      customersWithStats
        .filter((c) => c.remainingBalance > 0)
        .sort((a, b) => b.remainingBalance - a.remainingBalance),
    [customersWithStats]
  );

  const chartSeries = useMemo(() => {
    if (activeTab === 'daily_sales') {
      return [...dailySalesData]
        .reverse()
        .slice(-10)
        .map((d) => ({ label: formatDate(d.date, language), value: d.amount }));
    }
    if (activeTab === 'monthly_sales') {
      return monthlySalesData.map((m) => ({ label: m.label, value: m.amount }));
    }
    if (activeTab === 'customer_sales') {
      return customerWiseData.slice(0, 8).map((c) => ({
        label: c.name.split(' ')[0],
        value: c.totalAmount,
      }));
    }
    if (activeTab === 'outstanding') {
      return outstandingData.slice(0, 8).map((c) => ({
        label: c.name.split(' ')[0],
        value: c.remainingBalance,
      }));
    }
    if (activeTab === 'payment_collection') {
      const byMode = new Map<string, number>();
      filteredPayments.forEach((p) => {
        const label = t.paymentModes[p.mode];
        byMode.set(label, (byMode.get(label) ?? 0) + p.amount);
      });
      return Array.from(byMode.entries()).map(([label, value]) => ({ label, value }));
    }
    return monthlySalesData.map((m) => ({ label: m.label, value: m.kg }));
  }, [
    activeTab,
    dailySalesData,
    monthlySalesData,
    customerWiseData,
    outstandingData,
    filteredPayments,
    language,
    t,
  ]);

  const handleExportCsv = () => {
    if (activeTab === 'daily_sales') {
      exportToCsv(
        'report-daily-sales.csv',
        [t.common.date, t.customers.totalDeliveries, t.deliveries.quantityKg, t.deliveries.totalAmount],
        dailySalesData.map((r) => [r.date, r.bills, r.kg, r.amount])
      );
    } else if (activeTab === 'monthly_sales') {
      exportToCsv(
        'report-monthly-sales.csv',
        ['Month', t.customers.totalDeliveries, t.deliveries.quantityKg, t.deliveries.totalAmount],
        monthlySalesData.map((r) => [r.label, r.bills, r.kg, r.amount])
      );
    } else if (activeTab === 'customer_sales') {
      exportToCsv(
        'report-customer-wise-sales.csv',
        [t.customers.customerName, t.customers.villageCity, t.deliveries.quantityKg, t.customers.totalAmount, t.customers.totalPaid, t.customers.remainingBalance],
        customerWiseData.map((c) => [c.name, c.villageCity, c.totalQuantityKg, c.totalAmount, c.totalPaid, c.remainingBalance])
      );
    } else if (activeTab === 'payment_collection') {
      exportToCsv(
        'report-payment-collection.csv',
        [t.payments.paymentDate, t.customers.customerName, t.payments.paymentMode, t.payments.amountReceived, t.payments.referenceNumber],
        filteredPayments.map((p) => [p.paymentDate, custMap.get(p.customerId)?.name ?? '', t.paymentModes[p.mode], p.amount, p.referenceNumber ?? ''])
      );
    } else if (activeTab === 'outstanding') {
      exportToCsv(
        'report-outstanding-balance.csv',
        [t.customers.customerName, t.customers.mobileNumber, t.customers.villageCity, t.customers.totalAmount, t.customers.totalPaid, t.customers.remainingBalance],
        outstandingData.map((c) => [c.name, c.mobile, c.villageCity, c.totalAmount, c.totalPaid, c.remainingBalance])
      );
    } else {
      exportToCsv(
        'report-deliveries.csv',
        [t.deliveries.deliveryDate, t.deliveries.billNumber, t.customers.customerName, t.deliveries.deliveryPlace, t.deliveries.quantityKg, t.deliveries.actualRate, t.deliveries.totalAmount],
        filteredDeliveries.map((d) => [d.deliveryDate, d.billNumber, custMap.get(d.customerId)?.name ?? '', d.deliveryPlace, d.quantityKg, d.actualRatePerKg, d.totalAmount])
      );
    }
  };

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'daily_sales', label: t.reports.tabs.dailySales },
    { id: 'monthly_sales', label: t.reports.tabs.monthlySales },
    { id: 'customer_sales', label: t.reports.tabs.customerWise },
    { id: 'payment_collection', label: t.reports.tabs.paymentCollection },
    { id: 'outstanding', label: t.reports.tabs.outstanding },
    { id: 'delivery_reports', label: t.reports.tabs.deliveryReports },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.reports.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.reports.subtitle}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            {t.reports.exportReportExcel}
          </button>
          <button
            type="button"
            onClick={triggerPrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold hover:opacity-90"
          >
            <FileText className="h-4 w-4" />
            {t.reports.exportReportPdf}
          </button>
        </div>
      </div>

      {/* Report Tabs + Date Filters */}
      <div className="no-print rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-card space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">{t.common.from}:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">{t.common.to}:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              {t.common.reset}
            </button>
          )}
        </div>
      </div>

      {/* Chart */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card print-surface">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fill: axisColor, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) =>
                  activeTab === 'delivery_reports' ? `${v}` : `₹${Math.round(v / 1000)}k`
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: gridColor,
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
                formatter={(val: number) =>
                  activeTab === 'delivery_reports'
                    ? `${formatNumber(val)} ${t.common.kg}`
                    : formatCurrency(val)
                }
              />
              <Bar
                dataKey="value"
                fill={activeTab === 'outstanding' ? '#f59e0b' : '#10b981'}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Report Table */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden print-surface">
        {/* Desktop Tables */}
        <div className="hidden md:block overflow-x-auto">
          {activeTab === 'daily_sales' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">{t.common.date}</th>
                  <th className="px-4 py-3 text-right">{t.customers.totalDeliveries}</th>
                  <th className="px-4 py-3 text-right">{t.deliveries.quantityKg}</th>
                  <th className="px-4 py-3 text-right">{t.deliveries.totalAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dailySalesData.map((r) => (
                  <tr key={r.date}>
                    <td className="px-4 py-3 font-medium">{formatDate(r.date, language)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.bills}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(r.kg)} {t.common.kg}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {formatCurrency(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'monthly_sales' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">{t.reports.tabs.monthlySales}</th>
                  <th className="px-4 py-3 text-right">{t.customers.totalDeliveries}</th>
                  <th className="px-4 py-3 text-right">{t.deliveries.quantityKg}</th>
                  <th className="px-4 py-3 text-right">{t.deliveries.totalAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthlySalesData.map((r) => (
                  <tr key={r.ym}>
                    <td className="px-4 py-3 font-semibold">{r.label}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{r.bills}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(r.kg)} {t.common.kg}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {formatCurrency(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {(activeTab === 'customer_sales' || activeTab === 'outstanding') && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">{t.customers.customerName}</th>
                  <th className="px-4 py-3">{t.customers.villageCity}</th>
                  <th className="px-4 py-3 text-right">{t.deliveries.quantityKg}</th>
                  <th className="px-4 py-3 text-right">{t.customers.totalAmount}</th>
                  <th className="px-4 py-3 text-right">{t.customers.totalPaid}</th>
                  <th className="px-4 py-3 text-right">{t.customers.remainingBalance}</th>
                  <th className="px-4 py-3">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(activeTab === 'outstanding' ? outstandingData : customerWiseData).map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-semibold">
                      <Link to={`/customers/${c.id}`} className="hover:text-emerald-600">
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{c.villageCity}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(c.totalQuantityKg)} {t.common.kg}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(c.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-600">
                      {formatCurrency(c.totalPaid)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {formatCurrency(c.remainingBalance)}
                    </td>
                    <td className="px-4 py-3">
                      <AccountStatusBadge status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'payment_collection' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">{t.payments.paymentDate}</th>
                  <th className="px-4 py-3">{t.customers.customerName}</th>
                  <th className="px-4 py-3">{t.payments.paymentMode}</th>
                  <th className="px-4 py-3">{t.payments.referenceNumber}</th>
                  <th className="px-4 py-3 text-right">{t.payments.amountReceived}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 tabular-nums">
                      {formatDate(p.paymentDate, language)}
                    </td>
                    <td className="px-4 py-3 font-semibold">{custMap.get(p.customerId)?.name}</td>
                    <td className="px-4 py-3">
                      <PaymentModeBadge mode={p.mode} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{p.referenceNumber || '—'}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-600 tabular-nums">
                      {formatCurrency(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'delivery_reports' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">{t.deliveries.deliveryDate}</th>
                  <th className="px-4 py-3">{t.deliveries.billNumber}</th>
                  <th className="px-4 py-3">{t.customers.customerName}</th>
                  <th className="px-4 py-3">{t.deliveries.deliveryPlace}</th>
                  <th className="px-4 py-3 text-right">{t.deliveries.quantityKg}</th>
                  <th className="px-4 py-3 text-right">{t.deliveries.actualRate}</th>
                  <th className="px-4 py-3 text-right">{t.deliveries.totalAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDeliveries.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 tabular-nums">
                      {formatDate(d.deliveryDate, language)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{d.billNumber}</td>
                    <td className="px-4 py-3 font-semibold">{custMap.get(d.customerId)?.name}</td>
                    <td className="px-4 py-3">{d.deliveryPlace}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(d.quantityKg)} {t.common.kg}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">₹{d.actualRatePerKg}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {formatCurrency(d.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Mobile Report Cards */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {activeTab === 'daily_sales' &&
            dailySalesData.map((r) => (
              <div key={r.date} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {formatDate(r.date, language)}
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    {r.bills} {t.customers.totalDeliveries} • {formatNumber(r.kg)} {t.common.kg}
                  </p>
                </div>
                <span className="text-sm font-extrabold tabular-nums">
                  {formatCurrency(r.amount)}
                </span>
              </div>
            ))}

          {activeTab === 'monthly_sales' &&
            monthlySalesData.map((r) => (
              <div key={r.ym} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{r.label}</p>
                  <p className="text-slate-500 mt-0.5">
                    {r.bills} {t.customers.totalDeliveries} • {formatNumber(r.kg)} {t.common.kg}
                  </p>
                </div>
                <span className="text-sm font-extrabold tabular-nums">
                  {formatCurrency(r.amount)}
                </span>
              </div>
            ))}

          {(activeTab === 'customer_sales' || activeTab === 'outstanding') &&
            (activeTab === 'outstanding' ? outstandingData : customerWiseData).map((c) => (
              <div key={c.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/customers/${c.id}`}
                    className="text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {c.name}
                  </Link>
                  <AccountStatusBadge status={c.status} />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {c.villageCity} • {formatNumber(c.totalQuantityKg)} {t.common.kg}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {t.customers.remainingBalance}: {formatCurrency(c.remainingBalance)}
                  </span>
                </div>
              </div>
            ))}

          {activeTab === 'payment_collection' &&
            filteredPayments.map((p) => (
              <div key={p.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">{formatDate(p.paymentDate, language)}</span>
                  <PaymentModeBadge mode={p.mode} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {custMap.get(p.customerId)?.name}
                  </span>
                  <span className="text-sm font-bold text-emerald-600 tabular-nums">
                    {formatCurrency(p.amount)}
                  </span>
                </div>
              </div>
            ))}

          {activeTab === 'delivery_reports' &&
            filteredDeliveries.map((d) => (
              <div key={d.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{formatDate(d.deliveryDate, language)}</span>
                  <span className="font-mono">{d.billNumber}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {custMap.get(d.customerId)?.name}
                  </span>
                  <span className="text-sm font-bold tabular-nums">
                    {formatCurrency(d.totalAmount)}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {d.deliveryPlace} • {d.quantityKg} {t.common.kg} @ ₹{d.actualRatePerKg}
                </p>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
