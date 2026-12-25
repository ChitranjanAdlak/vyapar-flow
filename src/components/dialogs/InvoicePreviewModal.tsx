import React from 'react';
import { Printer, Download, MessageCircle, X } from 'lucide-react';
import brandLogo from '@/assets/pashu-aahar-logo.jpg';
import type { InvoiceRecord } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { formatCurrency, formatDate } from '@/utils/format';
import { buildWhatsAppUrl, triggerPrint } from '@/utils/export';
import { InvoiceStatusBadge } from '@/components/common/StatusBadge';

interface InvoicePreviewModalProps {
  invoice: InvoiceRecord | null;
  onClose: () => void;
}

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({ invoice, onClose }) => {
  const { language, t } = useLanguage();
  const { settings } = useData();

  if (!invoice) return null;

  const businessTitle =
    language === 'hi' ? settings.businessNameHi : settings.businessName;

  const whatsappMessage = [
    `*${businessTitle}*`,
    `${t.invoices.invoiceNumber}: *${invoice.invoiceNumber}*`,
    `${t.invoices.invoiceDate}: ${formatDate(invoice.invoiceDate, language)}`,
    `${t.customers.customerName}: ${invoice.customerName}`,
    `${t.deliveries.product}: ${invoice.product}`,
    `${t.invoices.quantity}: ${invoice.quantityKg} ${t.common.kg} @ ₹${invoice.ratePerKg}/${t.common.kg}`,
    `${t.invoices.currentBill}: ${formatCurrency(invoice.totalAmount)}`,
    `${t.invoices.previousBalance}: ${formatCurrency(invoice.previousBalance)}`,
    `${t.invoices.paymentReceived}: ${formatCurrency(invoice.paymentReceived)}`,
    `*${t.invoices.netRemainingBalance}: ${formatCurrency(invoice.remainingBalance)}*`,
    settings.upiId ? `UPI ID: ${settings.upiId}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappUrl = buildWhatsAppUrl(invoice.customerMobile, whatsappMessage);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6">
      <div
        className="no-print fixed inset-0 bg-slate-900/60 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden print-surface">
        {/* Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              {t.invoices.previewTitle}
            </h3>
            <InvoiceStatusBadge status={invoice.paymentStatus} />
          </div>
          <div className="flex items-center gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.common.shareWhatsapp}</span>
            </a>
            <button
              type="button"
              onClick={triggerPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.common.print}</span>
            </button>
            <button
              type="button"
              onClick={triggerPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.common.downloadPdf}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800"
              aria-label="Close invoice"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="overflow-y-auto p-5 sm:p-8 bg-white text-slate-900">
          <div className="border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6">
            {/* Business Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="flex items-start gap-3.5">
                <img
                  src={brandLogo}
                  alt={businessTitle}
                  className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
                    {settings.tagline}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                    {businessTitle}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">{settings.address}</p>
                  <p className="text-xs text-slate-600">{settings.cityState}</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Mob: {settings.mobile} {settings.email ? `• ${settings.email}` : ''}
                  </p>
                  {invoice.gstEnabled && settings.gstin && (
                    <p className="text-xs font-semibold text-slate-700 mt-1">
                      GSTIN: {settings.gstin}
                    </p>
                  )}
                </div>
              </div>

              <div className="sm:text-right bg-slate-50 rounded-xl px-4 py-3 border border-slate-200/80">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {t.invoices.invoiceNumber}
                </p>
                <p className="text-lg font-bold text-slate-900 font-mono">
                  {invoice.invoiceNumber}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {t.invoices.invoiceDate}:{' '}
                  <span className="font-semibold text-slate-900">
                    {formatDate(invoice.invoiceDate, language)}
                  </span>
                </p>
              </div>
            </div>

            {/* Bill To */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 rounded-xl p-4 border border-slate-200/70">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {t.invoices.billTo}
                </p>
                <p className="text-sm font-bold text-slate-900 mt-1">{invoice.customerName}</p>
                <p className="text-xs text-slate-600 mt-0.5">{invoice.customerAddress}</p>
                <p className="text-xs text-slate-600">{invoice.customerVillageCity}</p>
                <p className="text-xs font-medium text-slate-700 mt-1 tabular-nums">
                  Mob: {invoice.customerMobile}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {t.deliveries.deliveryPlace}
                </p>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {invoice.deliveryPlace}
                </p>
              </div>
            </div>

            {/* Line Item Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold">{t.invoices.itemDescription}</th>
                    <th className="text-right px-4 py-3 font-semibold">{t.invoices.quantity}</th>
                    <th className="text-right px-4 py-3 font-semibold">{t.invoices.rate}</th>
                    <th className="text-right px-4 py-3 font-semibold">{t.invoices.totalAmount}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {invoice.product}
                      <div className="text-xs text-slate-500">
                        {t.deliveries.deliveryPlace}: {invoice.deliveryPlace}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {invoice.quantityKg} {t.common.kg}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      ₹{invoice.ratePerKg} {t.common.perKg}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                      {formatCurrency(invoice.subtotal)}
                    </td>
                  </tr>
                  {invoice.gstEnabled && (
                    <tr>
                      <td colSpan={3} className="px-4 py-2.5 text-right text-xs text-slate-600">
                        {t.invoices.gstLabel} ({invoice.gstRatePercent}%)
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                        {formatCurrency(invoice.gstAmount)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Balance & Bank Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-1.5 text-xs text-slate-700">
                <p className="font-bold text-slate-900 uppercase tracking-wider text-[11px] mb-2">
                  {t.invoices.bankDetails}
                </p>
                <p>
                  {t.settings.bankName}: <span className="font-medium">{settings.bankName}</span>
                </p>
                <p className="tabular-nums">
                  {t.settings.accountNumber}:{' '}
                  <span className="font-medium">{settings.accountNumber}</span>
                </p>
                <p className="font-mono">
                  IFSC: <span className="font-medium">{settings.ifscCode}</span>
                </p>
                {settings.upiId && (
                  <p>
                    UPI: <span className="font-semibold text-emerald-700">{settings.upiId}</span>
                  </p>
                )}
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{t.invoices.currentBill}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(invoice.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{t.invoices.previousBalance}</span>
                  <span className="font-medium text-slate-800 tabular-nums">
                    {formatCurrency(invoice.previousBalance)}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>{t.invoices.paymentReceived}</span>
                  <span className="font-semibold tabular-nums">
                    − {formatCurrency(invoice.paymentReceived)}
                  </span>
                </div>
                <div className="pt-2 border-t-2 border-slate-200 flex justify-between items-center">
                  <span className="font-bold text-slate-900">
                    {t.invoices.netRemainingBalance}
                  </span>
                  <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(invoice.remainingBalance)}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs text-slate-500">
              <div className="max-w-md">
                <p className="font-medium text-slate-700">{t.invoices.thankYouNote}</p>
                <p className="mt-1">{settings.invoiceFooterNote}</p>
              </div>
              <div className="sm:text-right pt-4 sm:pt-0">
                <div className="w-40 border-b border-slate-300 ml-auto mb-1.5" />
                <p className="font-semibold text-slate-700">{t.invoices.authorizedSignatory}</p>
                <p>{settings.ownerName}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
