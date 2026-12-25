import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Info, Truck } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, getTodayISO } from '@/utils/format';

interface DeliveryFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultCustomerId?: string;
}

export const DeliveryFormModal: React.FC<DeliveryFormModalProps> = ({
  open,
  onClose,
  defaultCustomerId = '',
}) => {
  const { t } = useLanguage();
  const { customersWithStats, settings, addDelivery } = useData();
  const { showToast } = useToast();

  const schema = useMemo(
    () =>
      z.object({
        customerId: z.string().min(1, t.validation.required),
        deliveryDate: z.string().min(1, t.validation.required),
        deliveryPlace: z.string().trim().min(2, t.validation.required),
        product: z.string().trim().min(2, t.validation.required),
        quantityKg: z.coerce.number().positive(t.validation.positiveNumber),
        marketRatePerKg: z.coerce.number().positive(t.validation.positiveNumber),
        actualRatePerKg: z.coerce.number().positive(t.validation.positiveNumber),
        remarks: z.string().optional(),
      }),
    [t]
  );

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customerId: defaultCustomerId,
      deliveryDate: getTodayISO(),
      deliveryPlace: '',
      product: settings.defaultProductName,
      quantityKg: 200,
      marketRatePerKg: settings.defaultMarketRatePerKg,
      actualRatePerKg: settings.defaultMarketRatePerKg,
      remarks: '',
    },
  });

  const selectedCustomerId = watch('customerId');
  const quantityKg = Number(watch('quantityKg')) || 0;
  const actualRatePerKg = Number(watch('actualRatePerKg')) || 0;
  const computedTotal = Math.round(quantityKg * actualRatePerKg);

  const selectedCustomer = useMemo(
    () => customersWithStats.find((c) => c.id === selectedCustomerId),
    [customersWithStats, selectedCustomerId]
  );

  useEffect(() => {
    if (open) {
      const cust = customersWithStats.find((c) => c.id === defaultCustomerId);
      reset({
        customerId: defaultCustomerId,
        deliveryDate: getTodayISO(),
        deliveryPlace: cust?.villageCity ?? '',
        product: settings.defaultProductName,
        quantityKg: 200,
        marketRatePerKg: settings.defaultMarketRatePerKg,
        actualRatePerKg: settings.defaultMarketRatePerKg,
        remarks: '',
      });
    }
  }, [open, defaultCustomerId, settings, customersWithStats, reset]);

  useEffect(() => {
    if (selectedCustomer && !defaultCustomerId) {
      setValue('deliveryPlace', selectedCustomer.villageCity);
    }
  }, [selectedCustomer, defaultCustomerId, setValue]);

  const onSubmit = async (values: FormValues) => {
    try {
      await addDelivery({
        customerId: values.customerId,
        deliveryDate: values.deliveryDate,
        deliveryPlace: values.deliveryPlace,
        product: values.product,
        quantityKg: values.quantityKg,
        marketRatePerKg: values.marketRatePerKg,
        actualRatePerKg: values.actualRatePerKg,
        remarks: values.remarks,
      });
      showToast(t.deliveries.savedSuccess);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.deliveries.newDeliveryTitle}
      subtitle={t.deliveries.formulaHint}
      maxWidthClass="max-w-2xl"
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
                  {c.name} ({c.villageCity})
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
              {t.deliveries.deliveryDate} *
            </label>
            <input
              type="date"
              {...register('deliveryDate')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.deliveryDate && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.deliveryDate.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.deliveries.deliveryPlace} *
            </label>
            <input
              type="text"
              {...register('deliveryPlace')}
              placeholder={t.deliveries.placePlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.deliveryPlace && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.deliveryPlace.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.deliveries.product} *
            </label>
            <input
              type="text"
              {...register('product')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.product && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.product.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.deliveries.quantityKg} *
            </label>
            <input
              type="number"
              step="1"
              min="1"
              {...register('quantityKg')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.quantityKg && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.quantityKg.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.deliveries.marketRate}
            </label>
            <input
              type="number"
              step="0.5"
              readOnly
              {...register('marketRatePerKg')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-sm tabular-nums text-slate-500 dark:text-slate-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.deliveries.actualRate} *
            </label>
            <input
              type="number"
              step="0.5"
              min="1"
              {...register('actualRatePerKg')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.actualRatePerKg && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.actualRatePerKg.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-900/60 px-3.5 py-2.5 text-xs text-sky-800 dark:text-sky-300">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{t.deliveries.rateHint}</span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.common.remarks}{' '}
            <span className="text-slate-400 font-normal">({t.common.optional})</span>
          </label>
          <input
            type="text"
            {...register('remarks')}
            placeholder={t.deliveries.remarksPlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          />
        </div>

        {/* Bill Summary Preview */}
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4" />
              {t.deliveries.summaryTitle}
            </span>
            <span className="tabular-nums">
              {quantityKg} {t.common.kg} × ₹{actualRatePerKg}
            </span>
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.deliveries.totalAmount}
            </span>
            <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatCurrency(computedTotal)}
            </span>
          </div>

          {selectedCustomer && (
            <div className="pt-2 mt-2 border-t border-emerald-200/70 dark:border-emerald-800/50 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400">
                  {t.deliveries.currentCustomerBalance}:
                </span>{' '}
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatCurrency(selectedCustomer.remainingBalance)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 dark:text-slate-400">
                  {t.deliveries.newBalanceAfterDelivery}:
                </span>{' '}
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(selectedCustomer.remainingBalance + computedTotal)}
                </span>
              </div>
            </div>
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
