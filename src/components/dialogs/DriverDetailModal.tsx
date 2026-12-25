import React, { useMemo } from 'react';
import {
  BadgeCheck,
  Car,
  IndianRupee,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { PaymentModeBadge } from '@/components/common/StatusBadge';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { buildWhatsAppUrl } from '@/utils/export';
import { formatCurrency, formatDate, formatNumber } from '@/utils/format';
import type { DriverWithStats } from '@/types';

interface DriverDetailModalProps {
  driver: DriverWithStats | null;
  onClose: () => void;
  onAddTrip: (driverId: string) => void;
  onPayDriver: (driverId: string) => void;
}

export const DriverDetailModal: React.FC<DriverDetailModalProps> = ({
  driver,
  onClose,
  onAddTrip,
  onPayDriver,
}) => {
  const { language, t } = useLanguage();
  const { driverTrips, driverPayments, settings } = useData();

  const ledger = useMemo(() => {
    if (!driver) return [];
    const trips = driverTrips
      .filter((tr) => tr.driverId === driver.id)
      .map((tr) => ({
        id: `t-${tr.id}`,
        date: tr.tripDate,
        sortKey: `${tr.tripDate}-0-${tr.createdAt}`,
        kind: 'trip' as const,
        title: `${tr.fromPlace} → ${tr.toPlace}`,
        subtitle: `${tr.tripNumber} • ${formatNumber(tr.loadWeightKg)} ${t.common.kg}`,
        credit: tr.totalPayable,
        debit: 0,
      }));
    const pays = driverPayments
      .filter((p) => p.driverId === driver.id)
      .map((p) => ({
        id: `p-${p.id}`,
        date: p.paymentDate,
        sortKey: `${p.paymentDate}-1-${p.createdAt}`,
        kind: 'payment' as const,
        title: `${t.drivers.paymentTypes[p.paymentType]} (${t.paymentModes[p.mode]})`,
        subtitle: p.referenceNumber || p.notes || '',
        credit: 0,
        debit: p.amount,
        mode: p.mode,
      }));

    const combined = [...trips, ...pays].sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    let balance = 0;
    return combined.map((row) => {
      balance += row.credit - row.debit;
      return { ...row, balance };
    });
  }, [driver, driverTrips, driverPayments, t]);

  if (!driver) return null;

  const businessTitle = language === 'hi' ? settings.businessNameHi : settings.businessName;
  const whatsappText = [
    `*${businessTitle}*`,
    `${t.drivers.driverName}: *${driver.name}* (${driver.code})`,
    `${t.drivers.vehicleNumber}: ${driver.vehicleNumber}`,
    `${t.drivers.totalTrips}: ${driver.totalTrips}`,
    `${t.drivers.totalTripPayable}: ${formatCurrency(driver.totalTripEarned)}`,
    `${t.drivers.totalDriverPaid}: ${formatCurrency(driver.totalPaid)}`,
    `*${t.drivers.remainingPayable}: ${formatCurrency(driver.remainingPayable)}*`,
  ].join('\n');

  return (
    <Modal
      open={Boolean(driver)}
      onClose={onClose}
      title={`${driver.name} (${driver.code})`}
      subtitle={`${driver.vehicleType} • ${driver.vehicleNumber}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Driver Info Banner */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Phone className="h-4 w-4 text-emerald-600 shrink-0" />
              {driver.mobile}
            </span>
            <span className="inline-flex items-center gap-2 font-mono">
              <Car className="h-4 w-4 text-emerald-600 shrink-0" />
              {driver.vehicleNumber} ({driver.vehicleType})
            </span>
            <span className="inline-flex items-center gap-2 font-mono">
              <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              DL: {driver.licenseNumber}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
              {driver.address}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddTrip(driver.id);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.drivers.addTrip}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onPayDriver(driver.id);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              {t.drivers.payDriver}
            </button>
            <a
              href={buildWhatsAppUrl(driver.mobile, whatsappText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          </div>
        </div>

        {/* 4 Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="text-[11px] text-slate-500">{t.drivers.totalTrips}</p>
            <p className="text-lg font-bold tabular-nums mt-0.5">{driver.totalTrips}</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="text-[11px] text-slate-500">{t.drivers.totalTripPayable}</p>
            <p className="text-lg font-bold tabular-nums mt-0.5">
              {formatCurrency(driver.totalTripEarned)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <p className="text-[11px] text-slate-500">{t.drivers.totalDriverPaid}</p>
            <p className="text-lg font-bold text-emerald-600 tabular-nums mt-0.5">
              {formatCurrency(driver.totalPaid)}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 p-3">
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              {t.drivers.remainingPayable}
            </p>
            <p className="text-lg font-extrabold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
              {formatCurrency(driver.remainingPayable)}
            </p>
          </div>
        </div>

        {/* Chronological Driver Ledger */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <Navigation className="h-3.5 w-3.5 text-emerald-600" />
            {t.drivers.ledgerTitle}
          </div>
          {ledger.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">{t.drivers.emptyTrips}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
              {ledger.map((row) => (
                <div
                  key={row.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-500 tabular-nums">
                        {formatDate(row.date, language)}
                      </span>
                      {'mode' in row && row.mode && <PaymentModeBadge mode={row.mode} />}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                      {row.title}
                    </p>
                    {row.subtitle && <p className="text-xs text-slate-500">{row.subtitle}</p>}
                  </div>
                  <div className="flex items-center gap-4 tabular-nums sm:text-right">
                    {row.credit > 0 ? (
                      <span className="font-bold text-amber-600">+ {formatCurrency(row.credit)}</span>
                    ) : (
                      <span className="font-bold text-emerald-600">
                        − {formatCurrency(row.debit)}
                      </span>
                    )}
                    <span className="font-bold text-slate-900 dark:text-white">
                      Bal: {formatCurrency(row.balance)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
