import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/common/Modal';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import type { Driver } from '@/types';

interface DriverFormModalProps {
  open: boolean;
  onClose: () => void;
  editingDriver?: Driver | null;
}

export const DriverFormModal: React.FC<DriverFormModalProps> = ({
  open,
  onClose,
  editingDriver,
}) => {
  const { t } = useLanguage();
  const { addDriver, updateDriver } = useData();
  const { showToast } = useToast();

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, t.validation.required),
        mobile: z
          .string()
          .trim()
          .regex(/^[6-9]\d{9}$/, t.validation.invalidMobile),
        vehicleNumber: z.string().trim().min(4, t.validation.required),
        vehicleType: z.string().trim().min(2, t.validation.required),
        licenseNumber: z.string().trim().min(4, t.validation.required),
        address: z.string().trim().min(3, t.validation.required),
        defaultTripFare: z.coerce.number().min(0, t.validation.nonNegative),
        status: z.enum(['active', 'inactive']),
        notes: z.string().optional(),
      }),
    [t]
  );

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      mobile: '',
      vehicleNumber: '',
      vehicleType: '',
      licenseNumber: '',
      address: '',
      defaultTripFare: 1200,
      status: 'active',
      notes: '',
    },
  });

  useEffect(() => {
    if (open) {
      if (editingDriver) {
        reset({
          name: editingDriver.name,
          mobile: editingDriver.mobile,
          vehicleNumber: editingDriver.vehicleNumber,
          vehicleType: editingDriver.vehicleType,
          licenseNumber: editingDriver.licenseNumber,
          address: editingDriver.address,
          defaultTripFare: editingDriver.defaultTripFare,
          status: editingDriver.status,
          notes: editingDriver.notes ?? '',
        });
      } else {
        reset({
          name: '',
          mobile: '',
          vehicleNumber: '',
          vehicleType: '',
          licenseNumber: '',
          address: '',
          defaultTripFare: 1200,
          status: 'active',
          notes: '',
        });
      }
    }
  }, [open, editingDriver, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      if (editingDriver) {
        await updateDriver(editingDriver.id, values);
      } else {
        await addDriver(values);
      }
      showToast(t.drivers.savedDriverSuccess);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingDriver ? t.drivers.editDriver : t.drivers.addDriver}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.driverName} *
            </label>
            <input
              type="text"
              {...register('name')}
              placeholder={t.drivers.form.namePlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.mobile} *
            </label>
            <input
              type="tel"
              maxLength={10}
              {...register('mobile')}
              placeholder="9826541201"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            {errors.mobile && (
              <p className="text-xs text-rose-600 mt-1">{errors.mobile.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.vehicleNumber} *
            </label>
            <input
              type="text"
              {...register('vehicleNumber')}
              placeholder={t.drivers.form.vehicleNumberPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            {errors.vehicleNumber && (
              <p className="text-xs text-rose-600 mt-1">{errors.vehicleNumber.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.vehicleType} *
            </label>
            <input
              type="text"
              {...register('vehicleType')}
              placeholder={t.drivers.form.vehicleTypePlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            {errors.vehicleType && (
              <p className="text-xs text-rose-600 mt-1">{errors.vehicleType.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.licenseNumber} *
            </label>
            <input
              type="text"
              {...register('licenseNumber')}
              placeholder={t.drivers.form.licensePlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono uppercase text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            {errors.licenseNumber && (
              <p className="text-xs text-rose-600 mt-1">{errors.licenseNumber.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.defaultTripFare}
            </label>
            <input
              type="number"
              min="0"
              step="50"
              {...register('defaultTripFare')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.common.status}
            </label>
            <select
              {...register('status')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="active">{t.drivers.statusActive}</option>
              <option value="inactive">{t.drivers.statusInactive}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.drivers.address} *
            </label>
            <input
              type="text"
              {...register('address')}
              placeholder={t.drivers.form.addressPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            {errors.address && (
              <p className="text-xs text-rose-600 mt-1">{errors.address.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.common.notes}{' '}
            <span className="text-slate-400 font-normal">({t.common.optional})</span>
          </label>
          <textarea
            rows={2}
            {...register('notes')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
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
