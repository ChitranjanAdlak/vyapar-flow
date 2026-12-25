import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, Download, IndianRupee, Plus, Search, Smartphone, Wallet } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { SummaryCard } from '@/components/cards/SummaryCard';
import { PaymentModeBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { SkeletonTable } from '@/components/common/SkeletonLoader';
import { PaymentFormModal } from '@/components/forms/PaymentFormModal';
import { exportToCsv } from '@/utils/export';
import { formatCurrency, formatDate } from '@/utils/format';
import type { PaymentMode } from '@/types';

export const PaymentsPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { isLoading, payments, customersWithStats } = useData();

  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | PaymentMode>('all');
  const [customerFilter, setCustomerFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);

  const custMap = useMemo(
    () => new Map(customersWithStats.map((c) => [c.id, c])),
    [customersWithStats]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...payments]
      .filter((p) => {
        if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
        if (customerFilter !== 'all' && p.customerId !== customerFilter) return false;
        if (!q) return true;
        const custName = custMap.get(p.customerId)?.name.toLowerCase() ?? '';
        return (
          custName.includes(q) ||
          (p.referenceNumber?.toLowerCase().includes(q) ?? false) ||
          (p.notes?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [payments, modeFilter, customerFilter, search, custMap]);

  const metrics = useMemo(() => {
    const total = filtered.reduce((sum, p) => sum + p.amount, 0);
    const cash = filtered
      .filter((p) => p.mode === 'cash')
      .reduce((sum, p) => sum + p.amount, 0);
    const digital = filtered
      .filter((p) => p.mode === 'upi' || p.mode === 'bank_transfer')
      .reduce((sum, p) => sum + p.amount, 0);
    return { total, cash, digital };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExport = () => {
    exportToCsv(
      'pashu-aahar-payments.csv',
      [
        t.payments.paymentDate,
        t.customers.customerName,
        t.payments.amountReceived,
        t.payments.paymentMode,
        t.payments.referenceNumber,
        t.common.notes,
      ],
      filtered.map((p) => [
        p.paymentDate,
        custMap.get(p.customerId)?.name ?? '',
        p.amount,
        t.paymentModes[p.mode],
        p.referenceNumber ?? '',
        p.notes ?? '',
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.payments.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.payments.subtitle}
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
            {t.payments.receivePayment}
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard
          title={t.payments.totalCollected}
          value={formatCurrency(metrics.total)}
          icon={Wallet}
          tone="emerald"
        />
        <SummaryCard
          title={t.payments.cashCollected}
          value={formatCurrency(metrics.cash)}
          icon={Banknote}
          tone="blue"
        />
        <SummaryCard
          title={t.payments.digitalCollected}
          value={formatCurrency(metrics.digital)}
          icon={Smartphone}
          tone="slate"
        />
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-card">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

          <select
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as 'all' | PaymentMode);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="all">
              {t.payments.paymentMode}: {t.common.all}
            </option>
            <option value="cash">{t.paymentModes.cash}</option>
            <option value="upi">{t.paymentModes.upi}</option>
            <option value="bank_transfer">{t.paymentModes.bank_transfer}</option>
            <option value="other">{t.paymentModes.other}</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={IndianRupee}
          title={t.payments.emptyTitle}
          description={t.payments.emptyDesc}
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {t.payments.receivePayment}
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5">{t.payments.paymentDate}</th>
                  <th className="px-4 py-3.5">{t.customers.customerName}</th>
                  <th className="px-4 py-3.5">{t.payments.paymentMode}</th>
                  <th className="px-4 py-3.5">{t.payments.referenceNumber}</th>
                  <th className="px-4 py-3.5">{t.common.notes}</th>
                  <th className="px-4 py-3.5 text-right">{t.payments.amountReceived}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginated.map((p) => {
                  const cust = custMap.get(p.customerId);
                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
                        {formatDate(p.paymentDate, language)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/customers/${p.customerId}`}
                          className="font-semibold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400"
                        >
                          {cust?.name ?? 'Customer'}
                        </Link>
                        <p className="text-xs text-slate-400">{cust?.villageCity}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <PaymentModeBadge mode={p.mode} />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {p.referenceNumber || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 max-w-[220px] truncate">
                        {p.notes || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        + {formatCurrency(p.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {paginated.map((p) => {
              const cust = custMap.get(p.customerId);
              return (
                <div key={p.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">{formatDate(p.paymentDate, language)}</span>
                    <PaymentModeBadge mode={p.mode} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/customers/${p.customerId}`}
                      className="text-sm font-bold text-slate-900 dark:text-white truncate"
                    >
                      {cust?.name}
                    </Link>
                    <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                      + {formatCurrency(p.amount)}
                    </span>
                  </div>
                  {(p.referenceNumber || p.notes) && (
                    <p className="text-xs text-slate-500">
                      {p.referenceNumber ? `${p.referenceNumber} • ` : ''}
                      {p.notes}
                    </p>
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

      <PaymentFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
