import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, IndianRupee, Package, Plus, Search, Truck } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { SummaryCard } from '@/components/cards/SummaryCard';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { SkeletonTable } from '@/components/common/SkeletonLoader';
import { DeliveryFormModal } from '@/components/forms/DeliveryFormModal';
import { InvoicePreviewModal } from '@/components/dialogs/InvoicePreviewModal';
import { exportToCsv } from '@/utils/export';
import { formatCurrency, formatDate, formatNumber } from '@/utils/format';
import type { InvoiceRecord } from '@/types';

export const DeliveriesPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { isLoading, deliveries, customersWithStats, invoices } = useData();

  const [search, setSearch] = useState('');
  const [customerFilter, setCustomerFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);

  const custMap = useMemo(
    () => new Map(customersWithStats.map((c) => [c.id, c])),
    [customersWithStats]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...deliveries]
      .filter((d) => {
        if (customerFilter !== 'all' && d.customerId !== customerFilter) return false;
        if (dateFrom && d.deliveryDate < dateFrom) return false;
        if (dateTo && d.deliveryDate > dateTo) return false;
        if (!q) return true;
        const custName = custMap.get(d.customerId)?.name.toLowerCase() ?? '';
        return (
          custName.includes(q) ||
          d.deliveryPlace.toLowerCase().includes(q) ||
          d.billNumber.toLowerCase().includes(q) ||
          d.product.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate));
  }, [deliveries, customerFilter, dateFrom, dateTo, search, custMap]);

  const metrics = useMemo(() => {
    const totalKg = filtered.reduce((sum, d) => sum + d.quantityKg, 0);
    const totalAmount = filtered.reduce((sum, d) => sum + d.totalAmount, 0);
    const avgRate = totalKg > 0 ? totalAmount / totalKg : 0;
    return { count: filtered.length, totalKg, totalAmount, avgRate };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExport = () => {
    exportToCsv(
      'pashu-aahar-deliveries.csv',
      [
        t.deliveries.deliveryDate,
        t.deliveries.billNumber,
        t.customers.customerName,
        t.deliveries.deliveryPlace,
        t.deliveries.product,
        t.deliveries.quantityKg,
        t.deliveries.marketRate,
        t.deliveries.actualRate,
        t.deliveries.totalAmount,
      ],
      filtered.map((d) => [
        d.deliveryDate,
        d.billNumber,
        custMap.get(d.customerId)?.name ?? '',
        d.deliveryPlace,
        d.product,
        d.quantityKg,
        d.marketRatePerKg,
        d.actualRatePerKg,
        d.totalAmount,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.deliveries.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.deliveries.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            {t.common.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            {t.deliveries.addDelivery}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          title={t.deliveries.totalDispatched}
          value={`${formatNumber(metrics.totalKg)} ${t.common.kg}`}
          subtitle={`${metrics.count} ${t.customers.totalDeliveries}`}
          icon={Package}
          tone="amber"
        />
        <SummaryCard
          title={t.deliveries.totalBilled}
          value={formatCurrency(metrics.totalAmount)}
          icon={IndianRupee}
          tone="emerald"
        />
        <SummaryCard
          title={t.deliveries.avgRate}
          value={`₹${metrics.avgRate.toFixed(2)} ${t.common.perKg}`}
          icon={Truck}
          tone="blue"
        />
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-card">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.common.search}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <select
            value={customerFilter}
            onChange={(e) => {
              setCustomerFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="all">
              {t.nav.customers}: {t.common.all}
            </option>
            {customersWithStats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label={t.common.from}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label={t.common.to}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Truck}
          title={t.deliveries.emptyTitle}
          description={t.deliveries.emptyDesc}
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {t.deliveries.addDelivery}
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5">{t.deliveries.deliveryDate}</th>
                  <th className="px-4 py-3.5">{t.customers.customerName}</th>
                  <th className="px-4 py-3.5">{t.deliveries.deliveryPlace}</th>
                  <th className="px-4 py-3.5 text-right">{t.deliveries.quantityKg}</th>
                  <th className="px-4 py-3.5 text-right">{t.deliveries.actualRate}</th>
                  <th className="px-4 py-3.5 text-right">{t.deliveries.totalAmount}</th>
                  <th className="px-4 py-3.5">{t.deliveries.billNumber}</th>
                  <th className="px-4 py-3.5 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginated.map((d) => {
                  const cust = custMap.get(d.customerId);
                  const inv = invoices.find((item) => item.deliveryId === d.id) ?? null;
                  return (
                    <tr
                      key={d.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
                        {formatDate(d.deliveryDate, language)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/customers/${d.customerId}`}
                          className="font-semibold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400"
                        >
                          {cust?.name ?? 'Customer'}
                        </Link>
                        {d.remarks && (
                          <p className="text-xs text-slate-400 truncate max-w-[200px]">
                            {d.remarks}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                        {d.deliveryPlace}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                        {formatNumber(d.quantityKg)} {t.common.kg}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          ₹{d.actualRatePerKg}
                        </span>
                        {d.actualRatePerKg !== d.marketRatePerKg && (
                          <span className="block text-[11px] text-slate-400">
                            Mkt: ₹{d.marketRatePerKg}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(d.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {d.billNumber}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {inv && (
                          <button
                            type="button"
                            onClick={() => setPreviewInvoice(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {t.common.view}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {paginated.map((d) => {
              const cust = custMap.get(d.customerId);
              const inv = invoices.find((item) => item.deliveryId === d.id) ?? null;
              return (
                <div key={d.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{formatDate(d.deliveryDate, language)}</span>
                    <span className="font-mono">{d.billNumber}</span>
                  </div>
                  <Link
                    to={`/customers/${d.customerId}`}
                    className="block text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {cust?.name}
                  </Link>
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>
                      {d.deliveryPlace} • {d.quantityKg} {t.common.kg} @ ₹{d.actualRatePerKg}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(d.totalAmount)}
                    </span>
                  </div>
                  {inv && (
                    <button
                      type="button"
                      onClick={() => setPreviewInvoice(inv)}
                      className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-1 pt-1"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {t.invoices.previewTitle}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}

      <DeliveryFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
      <InvoicePreviewModal invoice={previewInvoice} onClose={() => setPreviewInvoice(null)} />
    </div>
  );
};
