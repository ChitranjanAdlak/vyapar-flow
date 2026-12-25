import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2,
  CreditCard,
  Globe,
  Moon,
  RotateCcw,
  Save,
  Sliders,
  Sun,
  User,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

export const SettingsPage: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { settings, updateSettings, resetDemoData } = useData();
  const { showToast } = useToast();

  const [resetOpen, setResetOpen] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        businessName: z.string().trim().min(2, t.validation.required),
        businessNameHi: z.string().trim().min(2, t.validation.required),
        tagline: z.string().trim().min(2, t.validation.required),
        address: z.string().trim().min(3, t.validation.required),
        cityState: z.string().trim().min(2, t.validation.required),
        mobile: z.string().trim().regex(/^[6-9]\d{9}$/, t.validation.invalidMobile),
        email: z.string().trim().email(t.validation.invalidEmail),
        defaultMarketRatePerKg: z.coerce.number().positive(t.validation.positiveNumber),
        defaultProductName: z.string().trim().min(2, t.validation.required),
        gstEnabled: z.boolean(),
        gstin: z.string().optional(),
        gstRatePercent: z.coerce.number().min(0, t.validation.nonNegative),
        bankName: z.string().trim().min(2, t.validation.required),
        accountNumber: z.string().trim().min(4, t.validation.required),
        ifscCode: z.string().trim().min(4, t.validation.required),
        upiId: z.string().optional(),
        invoiceFooterNote: z.string().optional(),
        ownerName: z.string().trim().min(2, t.validation.required),
        ownerRole: z.string().trim().min(2, t.validation.required),
        ownerEmail: z.string().trim().email(t.validation.invalidEmail),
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
    defaultValues: settings,
  });

  const gstEnabled = watch('gstEnabled');

  useEffect(() => {
    reset(settings);
  }, [settings, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      await updateSettings({
        ...settings,
        ...values,
        gstin: values.gstin ?? '',
        upiId: values.upiId ?? '',
        invoiceFooterNote: values.invoiceFooterNote ?? '',
      });
      showToast(t.settings.savedSuccess);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.settings.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.settings.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/60 self-start sm:self-auto"
        >
          <RotateCcw className="h-4 w-4" />
          {t.settings.resetDataBtn}
        </button>
      </div>

      {/* Appearance & Language Quick Controls */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Globe className="h-4 w-4 text-emerald-600" />
          {t.settings.preferencesSection}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between">
            <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.settings.themeLabel}
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  theme === 'dark'
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between">
            <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.settings.languageLabel}
            </span>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  language === 'hi'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Business Profile */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Building2 className="h-4 w-4 text-emerald-600" />
            {t.settings.businessProfile}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.businessName}
              </label>
              <input
                type="text"
                {...register('businessName')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
              {errors.businessName && (
                <p className="text-xs text-rose-600 mt-1">{errors.businessName.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.businessNameHi}
              </label>
              <input
                type="text"
                {...register('businessNameHi')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
              {errors.businessNameHi && (
                <p className="text-xs text-rose-600 mt-1">{errors.businessNameHi.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.tagline}
              </label>
              <input
                type="text"
                {...register('tagline')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.mobile}
              </label>
              <input
                type="tel"
                {...register('mobile')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm tabular-nums"
              />
              {errors.mobile && (
                <p className="text-xs text-rose-600 mt-1">{errors.mobile.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.email}
              </label>
              <input
                type="email"
                {...register('email')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
              {errors.email && (
                <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.address}
              </label>
              <input
                type="text"
                {...register('address')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.cityState}
              </label>
              <input
                type="text"
                {...register('cityState')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Billing & Market Rate Defaults */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Sliders className="h-4 w-4 text-emerald-600" />
            {t.settings.billingDefaults}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.defaultMarketRate}
              </label>
              <input
                type="number"
                step="0.5"
                {...register('defaultMarketRatePerKg')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm font-bold tabular-nums"
              />
              {errors.defaultMarketRatePerKg && (
                <p className="text-xs text-rose-600 mt-1">
                  {errors.defaultMarketRatePerKg.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.defaultProduct}
              </label>
              <input
                type="text"
                {...register('defaultProductName')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                {...register('gstEnabled')}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {t.settings.enableGst}
              </span>
            </label>

            {gstEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.settings.gstin}
                  </label>
                  <input
                    type="text"
                    {...register('gstin')}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.settings.gstRate}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    {...register('gstRatePercent')}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bank & UPI */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <CreditCard className="h-4 w-4 text-emerald-600" />
            {t.settings.bankUpiSection}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.bankName}
              </label>
              <input
                type="text"
                {...register('bankName')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.accountNumber}
              </label>
              <input
                type="text"
                {...register('accountNumber')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.ifscCode}
              </label>
              <input
                type="text"
                {...register('ifscCode')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.upiId}
              </label>
              <input
                type="text"
                {...register('upiId')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.settings.invoiceFooter}
            </label>
            <textarea
              rows={2}
              {...register('invoiceFooterNote')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        {/* User Account Profile */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <User className="h-4 w-4 text-emerald-600" />
            {t.settings.userProfileSection}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.ownerName}
              </label>
              <input
                type="text"
                {...register('ownerName')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.ownerRole}
              </label>
              <input
                type="text"
                {...register('ownerRole')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.settings.ownerEmail}
              </label>
              <input
                type="email"
                {...register('ownerEmail')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {t.settings.saveSettings}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData();
          showToast(t.settings.resetSuccess);
        }}
        title={t.settings.resetDataTitle}
        description={t.settings.resetDataDesc}
        confirmLabel={t.common.confirm}
        danger
      />
    </div>
  );
};
