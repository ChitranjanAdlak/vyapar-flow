import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { IndianRupee } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, getTodayISO } from '@/utils/format';
import type { PaymentMode } from '@/types';

interface PaymentFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultCustomerId?: string;
}

export const PaymentFormModal: React.FC<PaymentFormModalProps> = ({
  open,
  onClose,
  defaultCustomerId = '',
}) => {
  const { t } = useLanguage();
  const { customersWithStats, addPayment } = useData();
  const { showToast } = useToast();

  const schema = useMemo(
    () =>
      z.object({
        customerId: z.string().min(1, t.validation.required),
        paymentDate: z.string().min(1, t.validation.required),
        amount: z.coerce.number().positive(t.validation.positiveNumber),
        mode: z.enum(['cash', 'upi', 'bank_transfer', 'other']),
        referenceNumber: z.string().optional(),
        notes: z.string().optional(),
      }),
    [t]
  );

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customerId: defaultCustomerId,
      paymentDate: getTodayISO(),
      amount: 0,
      mode: 'cash',
      referenceNumber: '',
      notes: '',
    },
  });

  const selectedCustomerId = watch('customerId');
  const enteredAmount = Number(watch('amount')) || 0;

  const selectedCustomer = useMemo(
    () => customersWithStats.find((c) => c.id === selectedCustomerId),
    [customersWithStats, selectedCustomerId]
  );

  useEffect(() => {
    if (open) {
      const cust = customersWithStats.find((c) => c.id === defaultCustomerId);
      reset({
        customerId: defaultCustomerId,
        paymentDate: getTodayISO(),
        amount: cust && cust.remainingBalance > 0 ? cust.remainingBalance : 1000,
        mode: 'cash',
        referenceNumber: '',
        notes: '',
      });
    }
  }, [open, defaultCustomerId, customersWithStats, reset]);

  const currentOutstanding = selectedCustomer?.remainingBalance ?? 0;
  const remainingAfter = currentOutstanding - enteredAmount;

  const onSubmit = async (values: FormValues) => {
    try {
      await addPayment({
        customerId: values.customerId,
        paymentDate: values.paymentDate,
        amount: values.amount,
        mode: values.mode as PaymentMode,
        referenceNumber: values.referenceNumber,
        notes: values.notes,
      });
      showToast(t.payments.savedSuccess);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.payments.newPaymentTitle}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.common.selectCustomer} *
            </label>
            <select
              {...register('customerId')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            >
              <option value="">{t.common.chooseCustomer}</option>
              {customersWithStats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({formatCurrency(c.remainingBalance)})
                </option>
              ))}
            </select>
            {errors.customerId && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.customerId.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.payments.paymentDate} *
            </label>
            <input
              type="date"
              {...register('paymentDate')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.paymentDate && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.paymentDate.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.payments.amountReceived} *
            </label>
            <input
              type="number"
              min="1"
              step="1"
              {...register('amount')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.amount && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.amount.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.payments.paymentMode} *
            </label>
            <select
              {...register('mode')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            >
              <option value="cash">{t.paymentModes.cash}</option>
              <option value="upi">{t.paymentModes.upi}</option>
              <option value="bank_transfer">{t.paymentModes.bank_transfer}</option>
              <option value="other">{t.paymentModes.other}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.payments.referenceNumber}{' '}
            <span className="text-slate-400 font-normal">({t.common.optional})</span>
          </label>
          <input
            type="text"
            {...register('referenceNumber')}
            placeholder={t.payments.referencePlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.common.notes}{' '}
            <span className="text-slate-400 font-normal">({t.common.optional})</span>
          </label>
          <input
            type="text"
            {...register('notes')}
            placeholder={t.payments.notesPlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          />
        </div>

        {/* Financial Impact Box */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <IndianRupee className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            {t.payments.impactTitle}
          </p>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600 dark:text-slate-300">
              {t.payments.currentOutstanding}
            </span>
            <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatCurrency(currentOutstanding)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600 dark:text-slate-300">{t.payments.paymentAmount}</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              − {formatCurrency(enteredAmount)}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.payments.remainingAfterPayment}
            </span>
            <span
              className={`text-lg font-bold tabular-nums ${
                remainingAfter > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatCurrency(remainingAfter)}
            </span>
          </div>
          {selectedCustomer && remainingAfter < 0 && (
            <p className="text-xs text-sky-600 dark:text-sky-400 pt-1">
              {t.payments.advanceCreditNote}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors disabled:opacity-50"
          >
            {t.common.save}
          </button>
        </div>
      </form>
    </Modal>
  );
};
