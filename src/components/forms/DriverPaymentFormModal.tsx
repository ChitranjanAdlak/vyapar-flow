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
import type { DriverPaymentType, PaymentMode } from '@/types';

interface DriverPaymentFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultDriverId?: string;
}

export const DriverPaymentFormModal: React.FC<DriverPaymentFormModalProps> = ({
  open,
  onClose,
  defaultDriverId = '',
}) => {
  const { t } = useLanguage();
  const { driversWithStats, addDriverPayment } = useData();
  const { showToast } = useToast();

  const schema = useMemo(
    () =>
      z.object({
        driverId: z.string().min(1, t.validation.required),
        paymentDate: z.string().min(1, t.validation.required),
        amount: z.coerce.number().positive(t.validation.positiveNumber),
        mode: z.enum(['cash', 'upi', 'bank_transfer', 'other']),
        paymentType: z.enum(['trip_settlement', 'advance', 'bhatta', 'salary']),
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
      driverId: defaultDriverId,
      paymentDate: getTodayISO(),
      amount: 1000,
      mode: 'cash',
      paymentType: 'trip_settlement',
      referenceNumber: '',
      notes: '',
    },
  });

  const selectedDriverId = watch('driverId');
  const enteredAmount = Number(watch('amount')) || 0;

  const selectedDriver = useMemo(
    () => driversWithStats.find((d) => d.id === selectedDriverId),
    [driversWithStats, selectedDriverId]
  );

  useEffect(() => {
    if (open) {
      const drv = driversWithStats.find((d) => d.id === defaultDriverId);
      reset({
        driverId: defaultDriverId,
        paymentDate: getTodayISO(),
        amount: drv && drv.remainingPayable > 0 ? drv.remainingPayable : 1000,
        mode: 'cash',
        paymentType: 'trip_settlement',
        referenceNumber: '',
        notes: '',
      });
    }
  }, [open, defaultDriverId, driversWithStats, reset]);

  const currentDue = selectedDriver?.remainingPayable ?? 0;
  const remainingAfter = currentDue - enteredAmount;

  const onSubmit = async (values: FormValues) => {
    try {
      await addDriverPayment({
        driverId: values.driverId,
        paymentDate: values.paymentDate,
        amount: values.amount,
        mode: values.mode as PaymentMode,
        paymentType: values.paymentType as DriverPaymentType,
        referenceNumber: values.referenceNumber,
        notes: values.notes,
      });
      showToast(t.drivers.savedPaymentSuccess);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={t.drivers.payDriver} maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.driverName} *
            </label>
            <select
              {...register('driverId')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            >
              <option value="">{t.drivers.driverName}...</option>
              {driversWithStats.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({formatCurrency(d.remainingPayable)})
                </option>
              ))}
            </select>
            {errors.driverId && (
              <p className="text-xs text-rose-600 mt-1">{errors.driverId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.payments.paymentDate} *
            </label>
            <input
              type="date"
              {...register('paymentDate')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.payments.amountReceived} *
            </label>
            <input
              type="number"
              min="1"
              {...register('amount')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-bold tabular-nums"
            />
            {errors.amount && (
              <p className="text-xs text-rose-600 mt-1">{errors.amount.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.paymentType}
            </label>
            <select
              {...register('paymentType')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
            >
              <option value="trip_settlement">{t.drivers.paymentTypes.trip_settlement}</option>
              <option value="advance">{t.drivers.paymentTypes.advance}</option>
              <option value="bhatta">{t.drivers.paymentTypes.bhatta}</option>
              <option value="salary">{t.drivers.paymentTypes.salary}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.payments.paymentMode}
            </label>
            <select
              {...register('mode')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm"
            >
              <option value="cash">{t.paymentModes.cash}</option>
              <option value="upi">{t.paymentModes.upi}</option>
              <option value="bank_transfer">{t.paymentModes.bank_transfer}</option>
              <option value="other">{t.paymentModes.other}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.payments.referenceNumber}
            </label>
            <input
              type="text"
              {...register('referenceNumber')}
              placeholder={t.payments.referencePlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.common.notes}
            </label>
            <input
              type="text"
              {...register('notes')}
              placeholder={t.payments.notesPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
            {t.payments.impactTitle}
          </p>
          <div className="flex justify-between">
            <span className="text-slate-600 dark:text-slate-300">{t.drivers.currentDriverDue}</span>
            <span className="font-semibold tabular-nums">{formatCurrency(currentDue)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600 dark:text-slate-300">{t.payments.paymentAmount}</span>
            <span className="font-semibold text-emerald-600 tabular-nums">
              − {formatCurrency(enteredAmount)}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold">
            <span>{t.drivers.remainingAfterPayment}</span>
            <span
              className={`tabular-nums ${
                remainingAfter > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
            >
              {formatCurrency(remainingAfter)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50"
          >
            {t.common.save}
          </button>
        </div>
      </form>
    </Modal>
  );
};
