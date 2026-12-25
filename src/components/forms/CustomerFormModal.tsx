import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '@/components/common/Modal';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import type { Customer } from '@/types';

interface CustomerFormModalProps {
  open: boolean;
  onClose: () => void;
  editingCustomer?: Customer | null;
}

export const CustomerFormModal: React.FC<CustomerFormModalProps> = ({
  open,
  onClose,
  editingCustomer,
}) => {
  const { t } = useLanguage();
  const { addCustomer, updateCustomer } = useData();
  const { showToast } = useToast();

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, t.validation.required),
        mobile: z
          .string()
          .trim()
          .regex(/^[6-9]\d{9}$/, t.validation.invalidMobile),
        villageCity: z.string().trim().min(2, t.validation.required),
        address: z.string().trim().min(3, t.validation.required),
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
      villageCity: '',
      address: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (open) {
      if (editingCustomer) {
        reset({
          name: editingCustomer.name,
          mobile: editingCustomer.mobile,
          villageCity: editingCustomer.villageCity,
          address: editingCustomer.address,
          notes: editingCustomer.notes ?? '',
        });
      } else {
        reset({ name: '', mobile: '', villageCity: '', address: '', notes: '' });
      }
    }
  }, [open, editingCustomer, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, values);
      } else {
        await addCustomer(values);
      }
      showToast(t.customers.savedSuccess);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCustomer ? t.customers.editCustomer : t.customers.addCustomer}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.customers.form.nameLabel} *
          </label>
          <input
            type="text"
            {...register('name')}
            placeholder={t.customers.form.namePlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          />
          {errors.name && (
            <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.name.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.customers.form.mobileLabel} *
            </label>
            <input
              type="tel"
              maxLength={10}
              {...register('mobile')}
              placeholder={t.customers.form.mobilePlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.mobile && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.mobile.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.customers.form.villageLabel} *
            </label>
            <input
              type="text"
              {...register('villageCity')}
              placeholder={t.customers.form.villagePlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
            {errors.villageCity && (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">
                {errors.villageCity.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.customers.form.addressLabel} *
          </label>
          <input
            type="text"
            {...register('address')}
            placeholder={t.customers.form.addressPlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          />
          {errors.address && (
            <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{errors.address.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.customers.form.notesLabel}{' '}
            <span className="text-slate-400 font-normal">({t.common.optional})</span>
          </label>
          <textarea
            rows={2}
            {...register('notes')}
            placeholder={t.customers.form.notesPlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
          />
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
