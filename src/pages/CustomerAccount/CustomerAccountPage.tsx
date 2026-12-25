import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Download,
  Edit3,
  FileText,
  IndianRupee,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  Search,
  Truck,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { AccountStatusBadge, PaymentModeBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { CustomerFormModal } from '@/components/forms/CustomerFormModal';
import { DeliveryFormModal } from '@/components/forms/DeliveryFormModal';
import { PaymentFormModal } from '@/components/forms/PaymentFormModal';
import { InvoicePreviewModal } from '@/components/dialogs/InvoicePreviewModal';
import { buildWhatsAppUrl, exportToCsv, triggerPrint } from '@/utils/export';
import { formatCurrency, formatDate, formatNumber, formatShortDate } from '@/utils/format';
import type { InvoiceRecord } from '@/types';

export const CustomerAccountPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { language, t } = useLanguage();
  const {
    getCustomerById,
    getCustomerKhata,
    deliveries,
    payments,
    invoices,
    settings,
  } = useData();

  const customer = id ? getCustomerById(id) : undefined;

  const [activeTab, setActiveTab] = useState<'khata' | 'deliveries' | 'payments'>('khata');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);

  const khataEntries = useMemo(
    () => (customer ? getCustomerKhata(customer.id) : []),
    [customer, getCustomerKhata]
  );

  const filteredKhata = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return khataEntries.filter((entry) => {
      if (dateFrom && entry.date < dateFrom) return false;
      if (dateTo && entry.date > dateTo) return false;
      if (!q) return true;
      return (
        entry.particulars.toLowerCase().includes(q) ||
        entry.particularsHi.toLowerCase().includes(q) ||
        entry.deliveryPlace.toLowerCase().includes(q) ||
        (entry.billNumber?.toLowerCase().includes(q) ?? false) ||
        (entry.referenceNumber?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [khataEntries, ledgerSearch, dateFrom, dateTo]);

  const customerDeliveries = useMemo(
    () =>
      customer
        ? deliveries
            .filter((d) => d.customerId === customer.id)
            .sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate))
        : [],
    [customer, deliveries]
  );

  const customerPayments = useMemo(
    () =>
      customer
        ? payments
            .filter((p) => p.customerId === customer.id)
            .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
        : [],
    [customer, payments]
  );

  const ledgerTotals = useMemo(() => {
    return filteredKhata.reduce(
      (acc, row) => {
        acc.jama += row.jamaAmount;
        acc.payment += row.paymentAmount;
        return acc;
      },
      { jama: 0, payment: 0 }
    );
  }, [filteredKhata]);

  if (!customer) {
    return (
      <div className="space-y-4">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.customerAccount.backToCustomers}
        </Link>
        <EmptyState title={t.common.noData} description={t.customers.emptyDesc} />
      </div>
    );
  }

  const businessName = language === 'hi' ? settings.businessNameHi : settings.businessName;

  const whatsappStatement = [
    `*${businessName}*`,
    `${t.customerAccount.whatsappStatementIntro} *${customer.name}*,`,
    `${t.customerAccount.customerId}: ${customer.code}`,
    `${t.customerAccount.totalMaalDelivered}: ${formatNumber(customer.totalQuantityKg)} ${t.common.kg}`,
    `${t.customerAccount.totalBillAmount}: ${formatCurrency(customer.totalAmount)}`,
    `${t.customerAccount.totalPaymentReceived}: ${formatCurrency(customer.totalPaid)}`,
    `*${t.customerAccount.remainingBalance}: ${formatCurrency(customer.remainingBalance)}*`,
    settings.upiId ? `UPI: ${settings.upiId}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const handleExportKhataCsv = () => {
    exportToCsv(
      `khata-${customer.code}.csv`,
      [
        t.customerAccount.columns.date,
        t.customerAccount.columns.particulars,
        t.customerAccount.columns.deliveryPlace,
        t.customerAccount.columns.jama,
        t.customerAccount.columns.payment,
        t.customerAccount.columns.balance,
      ],
      filteredKhata.map((row) => [
        row.date,
        language === 'hi' ? row.particularsHi : row.particulars,
        row.deliveryPlace,
        row.jamaAmount || '',
        row.paymentAmount || '',
        row.runningBalance,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Back breadcrumb */}
      <div className="no-print flex items-center justify-between">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.customerAccount.backToCustomers}
        </Link>
      </div>

      {/* Print-Only Firm Header */}
      <div className="print-only border-b border-slate-300 pb-4 mb-4">
        <h1 className="text-xl font-bold text-slate-900">{businessName}</h1>
        <p className="text-xs text-slate-600">
          {settings.address}, {settings.cityState} • Mob: {settings.mobile}
        </p>
        <p className="text-sm font-bold text-slate-900 mt-2">
          {t.customerAccount.khataTitle} — {customer.name} ({customer.code})
        </p>
      </div>

      {/* A. Customer Profile Section */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-card print-surface">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl bg-emerald-600 text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-sm">
              {customer.name
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  {customer.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {customer.code}
                </span>
                <AccountStatusBadge status={customer.status} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  {customer.mobile}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  {customer.address}, {customer.villageCity}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                  {t.customerAccount.createdOn}: {formatDate(customer.createdAt, language)}
                </span>
              </div>
            </div>
          </div>

          {/* Profile Action Buttons */}
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDeliveryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors"
            >
              <Truck className="h-3.5 w-3.5" />
              {t.header.addDelivery}
            </button>
            <button
              type="button"
              onClick={() => setPaymentOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              {t.header.receivePayment}
            </button>
            <a
              href={buildWhatsAppUrl(customer.mobile, whatsappStatement)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 px-3 py-2 text-xs font-semibold transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {t.common.shareWhatsapp}
            </a>
            <button
              type="button"
              onClick={triggerPrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 px-3 py-2 text-xs font-semibold transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              {t.customerAccount.downloadStatement}
            </button>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 px-3 py-2 text-xs font-semibold transition-colors"
            >
              <Edit3 className="h-3.5 w-3.5" />
              {t.common.edit}
            </button>
          </div>
        </div>
      </div>

      {/* B. Four Prominent Account Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card print-surface">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.customerAccount.totalMaalDelivered}
            </p>
            <Package className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
            {formatNumber(customer.totalQuantityKg)} {t.common.kg}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {customer.totalDeliveries} {t.customers.totalDeliveries} •{' '}
            {t.customerAccount.deliveredQtyLabel}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card print-surface">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.customerAccount.totalBillAmount}
            </p>
            <IndianRupee className="h-4 w-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2 tabular-nums">
            {formatCurrency(customer.totalAmount)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t.customerAccount.totalJama}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card print-surface">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.customerAccount.totalPaymentReceived}
            </p>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
            {formatCurrency(customer.totalPaid)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {customerPayments.length} {t.nav.payments}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-card print-surface ${
            customer.remainingBalance > 0
              ? 'border-amber-200 dark:border-amber-900/70 bg-amber-50/50 dark:bg-amber-950/20'
              : 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/20'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.customerAccount.remainingBalance}
            </p>
            <BookOpen
              className={`h-4 w-4 ${
                customer.remainingBalance > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
            />
          </div>
          <p
            className={`text-2xl font-extrabold mt-2 tabular-nums ${
              customer.remainingBalance > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {formatCurrency(customer.remainingBalance)}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {t.customerAccount.closingBalance}
          </p>
        </div>
      </div>

      {/* Tabs + Ledger / Deliveries / Payments */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden print-surface">
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'khata', label: t.customerAccount.tabs.khata, icon: BookOpen },
                {
                  id: 'deliveries',
                  label: `${t.customerAccount.tabs.deliveries} (${customerDeliveries.length})`,
                  icon: Truck,
                },
                {
                  id: 'payments',
                  label: `${t.customerAccount.tabs.payments} (${customerPayments.length})`,
                  icon: IndianRupee,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    activeTab === tab.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'khata' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportKhataCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                {t.common.exportCsv}
              </button>
              <button
                type="button"
                onClick={triggerPrint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <Printer className="h-3.5 w-3.5" />
                {t.customerAccount.printLedger}
              </button>
              <button
                type="button"
                onClick={triggerPrint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                <FileText className="h-3.5 w-3.5" />
                {t.common.exportPdf}
              </button>
            </div>
          )}
        </div>

        {/* C. Traditional Khata Ledger */}
        {activeTab === 'khata' && (
          <div>
            {/* Khata Header & Filters */}
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-amber-50/35 dark:bg-amber-950/10">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  {t.customerAccount.khataTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.customerAccount.khataSubtitle}
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ledgerSearch}
                    onChange={(e) => setLedgerSearch(e.target.value)}
                    placeholder={t.customerAccount.searchTransactions}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  aria-label={t.common.from}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  aria-label={t.common.to}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
                {(ledgerSearch || dateFrom || dateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setLedgerSearch('');
                      setDateFrom('');
                      setDateTo('');
                    }}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    {t.common.reset}
                  </button>
                )}
              </div>
            </div>

            {filteredKhata.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={BookOpen}
                  title={t.customerAccount.noLedgerEntries}
                  description={t.common.tryAdjustingFilters}
                />
              </div>
            ) : (
              <>
                {/* Desktop Bahi-Khata Ledger Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-3 text-left">{t.customerAccount.columns.date}</th>
                        <th className="px-4 py-3 text-left">
                          {t.customerAccount.columns.particulars}
                        </th>
                        <th className="px-4 py-3 text-left">
                          {t.customerAccount.columns.deliveryPlace}
                        </th>
                        <th className="px-4 py-3 text-right text-amber-700 dark:text-amber-400">
                          {t.customerAccount.columns.jama}
                        </th>
                        <th className="px-4 py-3 text-right text-emerald-700 dark:text-emerald-400">
                          {t.customerAccount.columns.payment}
                        </th>
                        <th className="px-4 py-3 text-right">{t.customerAccount.columns.balance}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                      {filteredKhata.map((row) => (
                        <tr
                          key={row.id}
                          className={
                            row.type === 'delivery'
                              ? 'bg-amber-50/20 dark:bg-amber-950/10 hover:bg-amber-50/50 dark:hover:bg-amber-950/20'
                              : 'bg-emerald-50/20 dark:bg-emerald-950/10 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20'
                          }
                        >
                          <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                            {formatShortDate(row.date, language)}
                            <span className="block text-[11px] text-slate-400">
                              {row.date.slice(0, 4)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-bold uppercase ${
                                  row.type === 'delivery'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                                }`}
                              >
                                {row.type === 'delivery'
                                  ? t.customerAccount.deliveryBadge
                                  : t.customerAccount.paymentBadge}
                              </span>
                              <span className="font-medium text-slate-900 dark:text-slate-100">
                                {language === 'hi' ? row.particularsHi : row.particulars}
                              </span>
                            </div>
                            {row.billNumber && (
                              <span className="text-[11px] font-mono text-slate-400 ml-12">
                                {row.billNumber}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {row.deliveryPlace}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                            {row.jamaAmount > 0 ? formatCurrency(row.jamaAmount) : '—'}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {row.paymentAmount > 0 ? formatCurrency(row.paymentAmount) : '—'}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900 dark:text-white border-l border-slate-200/60 dark:border-slate-800">
                            {formatCurrency(row.runningBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-100 dark:bg-slate-800/90 border-t-2 border-slate-300 dark:border-slate-700 font-bold text-sm">
                      <tr>
                        <td colSpan={3} className="px-4 py-3 text-slate-700 dark:text-slate-200">
                          {t.customerAccount.closingBalance}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-amber-700 dark:text-amber-400">
                          {formatCurrency(ledgerTotals.jama)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(ledgerTotals.payment)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(
                            filteredKhata[filteredKhata.length - 1]?.runningBalance ?? 0
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Mobile Khata Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredKhata.map((row) => (
                    <div key={row.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-500">
                          {formatDate(row.date, language)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            row.type === 'delivery'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                          }`}
                        >
                          {row.type === 'delivery'
                            ? t.customerAccount.deliveryBadge
                            : t.customerAccount.paymentBadge}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {language === 'hi' ? row.particularsHi : row.particulars}
                      </p>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-slate-500">
                          {row.deliveryPlace !== '-' ? row.deliveryPlace : ''}
                        </span>
                        <div className="flex items-center gap-4 tabular-nums">
                          {row.jamaAmount > 0 ? (
                            <span className="font-bold text-amber-600">
                              + {formatCurrency(row.jamaAmount)}
                            </span>
                          ) : (
                            <span className="font-bold text-emerald-600">
                              − {formatCurrency(row.paymentAmount)}
                            </span>
                          )}
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            Bal: {formatCurrency(row.runningBalance)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* D. Delivery History Tab */}
        {activeTab === 'deliveries' && (
          <div>
            {customerDeliveries.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={Truck} title={t.deliveries.emptyTitle} />
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">{t.deliveries.deliveryDate}</th>
                        <th className="px-4 py-3">{t.deliveries.deliveryPlace}</th>
                        <th className="px-4 py-3 text-right">{t.deliveries.quantityKg}</th>
                        <th className="px-4 py-3 text-right">{t.deliveries.actualRate}</th>
                        <th className="px-4 py-3 text-right">{t.deliveries.totalAmount}</th>
                        <th className="px-4 py-3">{t.deliveries.billNumber}</th>
                        <th className="px-4 py-3 text-right">{t.common.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {customerDeliveries.map((d) => {
                        const inv = invoices.find((item) => item.deliveryId === d.id) ?? null;
                        return (
                          <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="px-4 py-3 tabular-nums">
                              {formatDate(d.deliveryDate, language)}
                            </td>
                            <td className="px-4 py-3 font-medium">{d.deliveryPlace}</td>
                            <td className="px-4 py-3 text-right font-semibold tabular-nums">
                              {d.quantityKg} {t.common.kg}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              ₹{d.actualRatePerKg} {t.common.perKg}
                            </td>
                            <td className="px-4 py-3 text-right font-bold tabular-nums">
                              {formatCurrency(d.totalAmount)}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs">{d.billNumber}</td>
                            <td className="px-4 py-3 text-right">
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

                {/* Mobile Delivery Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {customerDeliveries.map((d) => {
                    const inv = invoices.find((item) => item.deliveryId === d.id) ?? null;
                    return (
                      <div key={d.id} className="p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>{formatDate(d.deliveryDate, language)}</span>
                          <span className="font-mono">{d.billNumber}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {d.deliveryPlace} • {d.quantityKg} {t.common.kg} @ ₹{d.actualRatePerKg}
                          </span>
                          <span className="text-sm font-bold tabular-nums">
                            {formatCurrency(d.totalAmount)}
                          </span>
                        </div>
                        {inv && (
                          <button
                            type="button"
                            onClick={() => setPreviewInvoice(inv)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {t.invoices.previewTitle}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* E. Payment History Tab */}
        {activeTab === 'payments' && (
          <div>
            {customerPayments.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={IndianRupee} title={t.payments.emptyTitle} />
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">{t.payments.paymentDate}</th>
                        <th className="px-4 py-3 text-right">{t.payments.amountReceived}</th>
                        <th className="px-4 py-3">{t.payments.paymentMode}</th>
                        <th className="px-4 py-3">{t.payments.referenceNumber}</th>
                        <th className="px-4 py-3">{t.common.notes}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {customerPayments.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3 tabular-nums">
                            {formatDate(p.paymentDate, language)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatCurrency(p.amount)}
                          </td>
                          <td className="px-4 py-3">
                            <PaymentModeBadge mode={p.mode} />
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                            {p.referenceNumber || '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                            {p.notes || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Payment Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {customerPayments.map((p) => (
                    <div key={p.id} className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">{formatDate(p.paymentDate, language)}</span>
                        <PaymentModeBadge mode={p.mode} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                          {p.referenceNumber || '—'}
                        </span>
                        <span className="text-sm font-bold text-emerald-600 tabular-nums">
                          + {formatCurrency(p.amount)}
                        </span>
                      </div>
                      {p.notes && <p className="text-xs text-slate-500">{p.notes}</p>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <CustomerFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingCustomer={customer}
      />
      <DeliveryFormModal
        open={deliveryOpen}
        onClose={() => setDeliveryOpen(false)}
        defaultCustomerId={customer.id}
      />
      <PaymentFormModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        defaultCustomerId={customer.id}
      />
      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
      />
    </div>
  );
};
