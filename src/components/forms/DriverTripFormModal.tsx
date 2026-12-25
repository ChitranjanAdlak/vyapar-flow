import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigation } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, getTodayISO } from '@/utils/format';

interface DriverTripFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultDriverId?: string;
}

export const DriverTripFormModal: React.FC<DriverTripFormModalProps> = ({
  open,
  onClose,
  defaultDriverId = '',
}) => {
  const { t } = useLanguage();
  const { driversWithStats, customersWithStats, addDriverTrip } = useData();
  const { showToast } = useToast();

  const schema = useMemo(
    () =>
      z.object({
        driverId: z.string().min(1, t.validation.required),
        tripDate: z.string().min(1, t.validation.required),
        fromPlace: z.string().trim().min(2, t.validation.required),
        toPlace: z.string().trim().min(2, t.validation.required),
        customerId: z.string().optional(),
        loadWeightKg: z.coerce.number().min(0, t.validation.nonNegative),
        distanceKm: z.coerce.number().min(0, t.validation.nonNegative).optional(),
        tripFare: z.coerce.number().positive(t.validation.positiveNumber),
        routeExpense: z.coerce.number().min(0, t.validation.nonNegative),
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
      driverId: defaultDriverId,
      tripDate: getTodayISO(),
      fromPlace: 'Betul Mandi',
      toPlace: '',
      customerId: '',
      loadWeightKg: 500,
      distanceKm: 30,
      tripFare: 1200,
      routeExpense: 200,
      remarks: '',
    },
  });

  const selectedDriverId = watch('driverId');
  const tripFare = Number(watch('tripFare')) || 0;
  const routeExpense = Number(watch('routeExpense')) || 0;
  const totalPayable = Math.round(tripFare + routeExpense);

  const selectedDriver = useMemo(
    () => driversWithStats.find((d) => d.id === selectedDriverId),
    [driversWithStats, selectedDriverId]
  );

  useEffect(() => {
    if (open) {
      const drv = driversWithStats.find((d) => d.id === defaultDriverId);
      reset({
        driverId: defaultDriverId,
        tripDate: getTodayISO(),
        fromPlace: 'Betul Mandi',
        toPlace: '',
        customerId: '',
        loadWeightKg: 500,
        distanceKm: 30,
        tripFare: drv?.defaultTripFare ?? 1200,
        routeExpense: 200,
        remarks: '',
      });
    }
  }, [open, defaultDriverId, driversWithStats, reset]);

  useEffect(() => {
    if (selectedDriver && !defaultDriverId) {
      setValue('tripFare', selectedDriver.defaultTripFare);
    }
  }, [selectedDriver, defaultDriverId, setValue]);

  const onSubmit = async (values: FormValues) => {
    try {
      await addDriverTrip({
        driverId: values.driverId,
        tripDate: values.tripDate,
        fromPlace: values.fromPlace,
        toPlace: values.toPlace,
        customerId: values.customerId || undefined,
        loadWeightKg: values.loadWeightKg,
        distanceKm: values.distanceKm || undefined,
        tripFare: values.tripFare,
        routeExpense: values.routeExpense,
        remarks: values.remarks,
      });
      showToast(t.drivers.savedTripSuccess);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={t.drivers.addTrip} maxWidthClass="max-w-2xl">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.driverName} *
            </label>
            <select
              {...register('driverId')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="">{t.drivers.driverName}...</option>
              {driversWithStats.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.vehicleNumber})
                </option>
              ))}
            </select>
            {errors.driverId && (
              <p className="text-xs text-rose-600 mt-1">{errors.driverId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.tripDate} *
            </label>
            <input
              type="date"
              {...register('tripDate')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            />
            {errors.tripDate && (
              <p className="text-xs text-rose-600 mt-1">{errors.tripDate.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.fromPlace} *
            </label>
            <input
              type="text"
              {...register('fromPlace')}
              placeholder={t.drivers.form.fromPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
            {errors.fromPlace && (
              <p className="text-xs text-rose-600 mt-1">{errors.fromPlace.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.toPlace} *
            </label>
            <input
              type="text"
              {...register('toPlace')}
              placeholder={t.drivers.form.toPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            />
            {errors.toPlace && (
              <p className="text-xs text-rose-600 mt-1">{errors.toPlace.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.linkedCustomer}
            </label>
            <select
              {...register('customerId')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
            >
              <option value="">— {t.common.optional} —</option>
              {customersWithStats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.villageCity})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.loadWeightKg}
            </label>
            <input
              type="number"
              min="0"
              {...register('loadWeightKg')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.distanceKm}
            </label>
            <input
              type="number"
              min="0"
              {...register('distanceKm')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.tripFare} *
            </label>
            <input
              type="number"
              min="1"
              {...register('tripFare')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-bold tabular-nums"
            />
            {errors.tripFare && (
              <p className="text-xs text-rose-600 mt-1">{errors.tripFare.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.routeExpense}
            </label>
            <input
              type="number"
              min="0"
              {...register('routeExpense')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.common.remarks}
          </label>
          <input
            type="text"
            {...register('remarks')}
            placeholder={t.drivers.form.remarksPlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
          />
        </div>

        {/* Summary Box */}
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5" />
              {t.drivers.tripSummary}
            </span>
            {selectedDriver && <span>{selectedDriver.vehicleNumber}</span>}
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.drivers.totalPayable}
            </span>
            <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatCurrency(totalPayable)}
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
