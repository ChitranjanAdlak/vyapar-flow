import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, FileText, MessageCircle, Printer, Search } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { InvoiceStatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { SkeletonTable } from '@/components/common/SkeletonLoader';
import { InvoicePreviewModal } from '@/components/dialogs/InvoicePreviewModal';
import { buildWhatsAppUrl, exportToCsv } from '@/utils/export';
import { formatCurrency, formatDate, formatNumber } from '@/utils/format';
import type { InvoicePaymentStatus, InvoiceRecord } from '@/types';

export const InvoicesPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { isLoading, invoices, settings } = useData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoicePaymentStatus>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.deliveryPlace.toLowerCase().includes(q) ||
        inv.customerMobile.includes(q)
      );
    });
  }, [invoices, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const businessTitle = language === 'hi' ? settings.businessNameHi : settings.businessName;

  const buildShareLink = (inv: InvoiceRecord) => {
    const msg = [
      `*${businessTitle}*`,
      `${t.invoices.invoiceNumber}: *${inv.invoiceNumber}*`,
      `${t.invoices.invoiceDate}: ${formatDate(inv.invoiceDate, language)}`,
      `${t.customers.customerName}: ${inv.customerName}`,
      `${t.invoices.quantity}: ${inv.quantityKg} ${t.common.kg} @ ₹${inv.ratePerKg}/${t.common.kg}`,
      `${t.invoices.totalAmount}: ${formatCurrency(inv.totalAmount)}`,
      `*${t.invoices.netRemainingBalance}: ${formatCurrency(inv.remainingBalance)}*`,
    ].join('\n');
    return buildWhatsAppUrl(inv.customerMobile, msg);
  };

  const handleExport = () => {
    exportToCsv(
      'pashu-aahar-invoices.csv',
      [
        t.invoices.invoiceNumber,
        t.invoices.invoiceDate,
        t.customers.customerName,
        t.customers.mobileNumber,
        t.deliveries.deliveryPlace,
        t.invoices.quantity,
        t.invoices.rate,
        t.invoices.totalAmount,
        t.invoices.paymentStatus,
      ],
      filtered.map((inv) => [
        inv.invoiceNumber,
        inv.invoiceDate,
        inv.customerName,
        inv.customerMobile,
        inv.deliveryPlace,
        inv.quantityKg,
        inv.ratePerKg,
        inv.totalAmount,
        t.status[inv.paymentStatus],
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.invoices.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.invoices.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          {t.common.exportCsv}
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-card">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-2">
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
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | InvoicePaymentStatus);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="all">
              {t.invoices.paymentStatus}: {t.common.all}
            </option>
            <option value="paid">{t.status.paid}</option>
            <option value="partial">{t.status.partial}</option>
            <option value="unpaid">{t.status.unpaid}</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t.invoices.emptyTitle}
          description={t.invoices.emptyDesc}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5">{t.invoices.invoiceNumber}</th>
                  <th className="px-4 py-3.5">{t.invoices.customerDetails}</th>
                  <th className="px-4 py-3.5">{t.invoices.invoiceDate}</th>
                  <th className="px-4 py-3.5 text-right">{t.invoices.quantity}</th>
                  <th className="px-4 py-3.5 text-right">{t.invoices.rate}</th>
                  <th className="px-4 py-3.5 text-right">{t.invoices.totalAmount}</th>
                  <th className="px-4 py-3.5">{t.invoices.paymentStatus}</th>
                  <th className="px-4 py-3.5 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginated.map((inv) => (
                  <tr
                    key={inv.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono font-semibold text-xs text-slate-900 dark:text-white">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/customers/${inv.customerId}`}
                        className="font-semibold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400"
                      >
                        {inv.customerName}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {inv.deliveryPlace} • {inv.customerMobile}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
                      {formatDate(inv.invoiceDate, language)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                      {formatNumber(inv.quantityKg)} {t.common.kg}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      ₹{inv.ratePerKg} {t.common.perKg}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(inv.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <InvoiceStatusBadge status={inv.paymentStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(inv)}
                          title={t.common.view}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(inv)}
                          title={t.common.print}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <a
                          href={buildShareLink(inv)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t.common.shareWhatsapp}
                          className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {paginated.map((inv) => (
              <div key={inv.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                    {inv.invoiceNumber}
                  </span>
                  <InvoiceStatusBadge status={inv.paymentStatus} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {inv.customerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(inv.invoiceDate, language)} • {inv.quantityKg} {t.common.kg}
                    </p>
                  </div>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(inv.totalAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedInvoice(inv)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-2 text-xs font-semibold"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    {t.common.downloadPdf}
                  </button>
                  <a
                    href={buildShareLink(inv)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3.5 py-2 text-xs font-semibold"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            ))}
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

      <InvoicePreviewModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
};
