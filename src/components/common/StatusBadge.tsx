import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { AccountStatus, InvoicePaymentStatus, PaymentMode } from '@/types';

export const AccountStatusBadge: React.FC<{ status: AccountStatus }> = ({ status }) => {
  const { t } = useLanguage();
  const styles: Record<AccountStatus, string> = {
    settled:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    due: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    overdue:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
  };

  const dots: Record<AccountStatus, string> = {
    settled: 'bg-emerald-500',
    due: 'bg-amber-500',
    overdue: 'bg-rose-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {t.status[status]}
    </span>
  );
};

export const InvoiceStatusBadge: React.FC<{ status: InvoicePaymentStatus }> = ({ status }) => {
  const { t } = useLanguage();
  const styles: Record<InvoicePaymentStatus, string> = {
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    partial:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    unpaid:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[status]}`}
    >
      {t.status[status]}
    </span>
  );
};

export const PaymentModeBadge: React.FC<{ mode: PaymentMode }> = ({ mode }) => {
  const { t } = useLanguage();
  const styles: Record<PaymentMode, string> = {
    cash: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
    upi: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
    bank_transfer:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
    other:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium border ${styles[mode]}`}
    >
      {t.paymentModes[mode]}
    </span>
  );
};
