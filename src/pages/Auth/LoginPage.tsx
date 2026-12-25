import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Globe, Lock, Mail, Moon, ShieldCheck, Sun } from 'lucide-react';
import brandLogo from '@/assets/pashu-aahar-logo.jpg';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const schema = useMemo(
    () =>
      z.object({
        email: z.string().trim().email(t.validation.invalidEmail),
        password: z.string().min(4, t.validation.required),
      }),
    [t]
  );

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const fillDemo = () => {
    setValue('email', 'vikram@shreepashuaahar.in', { shouldValidate: true });
    setValue('password', 'Admin@123', { shouldValidate: true });
    setServerError('');
  };

  const onSubmit = async (values: FormValues) => {
    setServerError('');
    try {
      await login(values.email, values.password);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : t.auth.invalidCredentials);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-slate-50 dark:bg-slate-950 px-4 py-8">
      {/* Top Right Controls */}
      <div className="fixed top-4 right-4 flex items-center gap-2">
        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 shadow-sm">
          <Globe className="h-3.5 w-3.5 text-slate-400 ml-2 mr-1" />
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-2 py-1 rounded-lg text-xs font-semibold ${
              language === 'en'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLanguage('hi')}
            className={`px-2 py-1 rounded-lg text-xs font-semibold ${
              language === 'hi'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            हिंदी
          </button>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 shadow-sm"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="w-full max-w-md mx-auto space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <img
            src={brandLogo}
            alt={t.app.brandName}
            className="h-16 w-16 mx-auto rounded-2xl object-cover shadow-lg border border-slate-200 dark:border-slate-700"
          />
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t.app.brandName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.auth.welcomeSubtitle}</p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-xl space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t.auth.welcomeTitle}
            </h2>
          </div>

          {serverError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.auth.emailLabel}
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  {...register('email')}
                  placeholder="vikram@shreepashuaahar.in"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              {errors.email && (
                <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.auth.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              {isSubmitting ? t.auth.signingIn : t.auth.signInBtn}
            </button>
          </form>

          {/* Demo Helper */}
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                {t.auth.demoTitle}
              </span>
              <button
                type="button"
                onClick={fillDemo}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors"
              >
                {t.auth.fillDemoBtn}
              </button>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 font-mono">
              <div>Email: vikram@shreepashuaahar.in</div>
              <div>Pass: Admin@123</div>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 inline-flex items-center justify-center gap-1.5 w-full">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          {t.auth.secureNote}
        </p>
      </div>
    </div>
  );
};
