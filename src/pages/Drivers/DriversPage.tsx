import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Car,
  Download,
  Edit3,
  Eye,
  IndianRupee,
  MapPin,
  Navigation,
  Phone,
  Plus,
  Search,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import { SummaryCard } from '@/components/cards/SummaryCard';
import { PaymentModeBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DriverFormModal } from '@/components/forms/DriverFormModal';
import { DriverTripFormModal } from '@/components/forms/DriverTripFormModal';
import { DriverPaymentFormModal } from '@/components/forms/DriverPaymentFormModal';
import { DriverDetailModal } from '@/components/dialogs/DriverDetailModal';
import { exportToCsv } from '@/utils/export';
import { formatCurrency, formatDate, formatNumber } from '@/utils/format';
import type { Driver, DriverWithStats } from '@/types';

type DriverTab = 'drivers' | 'trips' | 'payments';

export const DriversPage: React.FC = () => {
  const { language, t } = useLanguage();
  const {
    driversWithStats,
    driverTrips,
    driverPayments,
    customersWithStats,
    deleteDriver,
  } = useData();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<DriverTab>('drivers');
  const [search, setSearch] = useState('');
  const [driverFilter, setDriverFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [tripDefaultDriverId, setTripDefaultDriverId] = useState('');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentDefaultDriverId, setPaymentDefaultDriverId] = useState('');
  const [detailDriver, setDetailDriver] = useState<DriverWithStats | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Driver | null>(null);

  const driverMap = useMemo(
    () => new Map(driversWithStats.map((d) => [d.id, d])),
    [driversWithStats]
  );
  const customerMap = useMemo(
    () => new Map(customersWithStats.map((c) => [c.id, c])),
    [customersWithStats]
  );

  const summary = useMemo(() => {
    const activeDrivers = driversWithStats.filter((d) => d.status === 'active').length;
    const totalTrips = driverTrips.length;
    const totalPayable = driverTrips.reduce((s, tr) => s + tr.totalPayable, 0);
    const totalPaid = driverPayments.reduce((s, p) => s + p.amount, 0);
    const remainingDue = totalPayable - totalPaid;
    return { activeDrivers, totalTrips, totalPayable, totalPaid, remainingDue };
  }, [driversWithStats, driverTrips, driverPayments]);

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return driversWithStats.filter((d) => {
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.mobile.includes(q) ||
        d.vehicleNumber.toLowerCase().includes(q) ||
        d.licenseNumber.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q)
      );
    });
  }, [driversWithStats, search]);

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...driverTrips]
      .filter((tr) => {
        if (driverFilter !== 'all' && tr.driverId !== driverFilter) return false;
        if (!q) return true;
        const drv = driverMap.get(tr.driverId);
        return (
          tr.tripNumber.toLowerCase().includes(q) ||
          tr.fromPlace.toLowerCase().includes(q) ||
          tr.toPlace.toLowerCase().includes(q) ||
          (drv?.name.toLowerCase().includes(q) ?? false) ||
          (drv?.vehicleNumber.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.tripDate.localeCompare(a.tripDate));
  }, [driverTrips, driverFilter, search, driverMap]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...driverPayments]
      .filter((p) => {
        if (driverFilter !== 'all' && p.driverId !== driverFilter) return false;
        if (!q) return true;
        const drv = driverMap.get(p.driverId);
        return (
          (drv?.name.toLowerCase().includes(q) ?? false) ||
          (p.referenceNumber?.toLowerCase().includes(q) ?? false) ||
          (p.notes?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [driverPayments, driverFilter, search, driverMap]);

  const activeListLength =
    activeTab === 'drivers'
      ? filteredDrivers.length
      : activeTab === 'trips'
        ? filteredTrips.length
        : filteredPayments.length;

  const totalPages = Math.max(1, Math.ceil(activeListLength / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedDrivers = filteredDrivers.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pagedTrips = filteredTrips.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pagedPayments = filteredPayments.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExport = () => {
    if (activeTab === 'drivers') {
      exportToCsv(
        'drivers-directory.csv',
        [
          t.drivers.driverCode,
          t.drivers.driverName,
          t.drivers.mobile,
          t.drivers.vehicleNumber,
          t.drivers.vehicleType,
          t.drivers.licenseNumber,
          t.drivers.totalTrips,
          t.drivers.totalTripPayable,
          t.drivers.totalDriverPaid,
          t.drivers.remainingPayable,
        ],
        filteredDrivers.map((d) => [
          d.code,
          d.name,
          d.mobile,
          d.vehicleNumber,
          d.vehicleType,
          d.licenseNumber,
          d.totalTrips,
          d.totalTripEarned,
          d.totalPaid,
          d.remainingPayable,
        ])
      );
    } else if (activeTab === 'trips') {
      exportToCsv(
        'driver-trips.csv',
        [
          t.drivers.tripNumber,
          t.drivers.tripDate,
          t.drivers.driverName,
          t.drivers.vehicleNumber,
          t.drivers.fromPlace,
          t.drivers.toPlace,
          t.drivers.loadWeightKg,
          t.drivers.tripFare,
          t.drivers.routeExpense,
          t.drivers.totalPayable,
        ],
        filteredTrips.map((tr) => {
          const drv = driverMap.get(tr.driverId);
          return [
            tr.tripNumber,
            tr.tripDate,
            drv?.name ?? '',
            drv?.vehicleNumber ?? '',
            tr.fromPlace,
            tr.toPlace,
            tr.loadWeightKg,
            tr.tripFare,
            tr.routeExpense,
            tr.totalPayable,
          ];
        })
      );
    } else {
      exportToCsv(
        'driver-payments.csv',
        [
          t.payments.paymentDate,
          t.drivers.driverName,
          t.drivers.paymentType,
          t.payments.paymentMode,
          t.payments.amountReceived,
          t.payments.referenceNumber,
          t.common.notes,
        ],
        filteredPayments.map((p) => [
          p.paymentDate,
          driverMap.get(p.driverId)?.name ?? '',
          t.drivers.paymentTypes[p.paymentType],
          t.paymentModes[p.mode],
          p.amount,
          p.referenceNumber ?? '',
          p.notes ?? '',
        ])
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.drivers.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.drivers.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">{t.common.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingDriver(null);
              setDriverModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="h-4 w-4 text-emerald-600" />
            {t.drivers.addDriver}
          </button>
          <button
            type="button"
            onClick={() => {
              setTripDefaultDriverId('');
              setTripModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm"
          >
            <Navigation className="h-4 w-4" />
            {t.drivers.addTrip}
          </button>
          <button
            type="button"
            onClick={() => {
              setPaymentDefaultDriverId('');
              setPaymentModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold shadow-sm"
          >
            <IndianRupee className="h-4 w-4" />
            {t.drivers.payDriver}
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title={t.drivers.totalDrivers}
          value={formatNumber(summary.activeDrivers)}
          subtitle={`${driversWithStats.length} ${t.drivers.tabs.drivers}`}
          icon={Car}
          tone="blue"
        />
        <SummaryCard
          title={t.drivers.totalTrips}
          value={formatNumber(summary.totalTrips)}
          subtitle={formatCurrency(summary.totalPayable)}
          icon={Truck}
          tone="amber"
        />
        <SummaryCard
          title={t.drivers.totalDriverPaid}
          value={formatCurrency(summary.totalPaid)}
          icon={Wallet}
          tone="emerald"
        />
        <SummaryCard
          title={t.drivers.remainingPayable}
          value={formatCurrency(summary.remainingDue)}
          icon={IndianRupee}
          tone="rose"
        />
      </div>

      {/* Tabs + Search / Driver Filter */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-card space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'drivers', label: `${t.drivers.tabs.drivers} (${driversWithStats.length})` },
              { id: 'trips', label: `${t.drivers.tabs.trips} (${driverTrips.length})` },
              { id: 'payments', label: `${t.drivers.tabs.payments} (${driverPayments.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className={`relative ${activeTab === 'drivers' ? 'sm:col-span-3' : 'sm:col-span-2'}`}>
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.drivers.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          {activeTab !== 'drivers' && (
            <select
              value={driverFilter}
              onChange={(e) => {
                setDriverFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="all">
                {t.drivers.tabs.drivers}: {t.common.all}
              </option>
              {driversWithStats.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.vehicleNumber})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Tab 1: Drivers Directory */}
      {activeTab === 'drivers' &&
        (filteredDrivers.length === 0 ? (
          <EmptyState icon={Car} title={t.drivers.emptyDrivers} />
        ) : (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5">{t.drivers.driverName}</th>
                    <th className="px-4 py-3.5">{t.drivers.vehicleNumber}</th>
                    <th className="px-4 py-3.5">{t.drivers.licenseNumber}</th>
                    <th className="px-4 py-3.5 text-right">{t.drivers.totalTrips}</th>
                    <th className="px-4 py-3.5 text-right">{t.drivers.totalTripPayable}</th>
                    <th className="px-4 py-3.5 text-right">{t.drivers.totalDriverPaid}</th>
                    <th className="px-4 py-3.5 text-right">{t.drivers.remainingPayable}</th>
                    <th className="px-4 py-3.5">{t.common.status}</th>
                    <th className="px-4 py-3.5 text-right">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pagedDrivers.map((d) => (
                    <tr
                      key={d.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => setDetailDriver(d)}
                          className="text-left font-semibold text-slate-900 dark:text-white hover:text-emerald-600"
                        >
                          {d.name}
                        </button>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {d.code} • {d.mobile}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-mono font-semibold text-xs text-slate-800 dark:text-slate-200">
                          {d.vehicleNumber}
                        </p>
                        <p className="text-xs text-slate-500">{d.vehicleType}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {d.licenseNumber}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                        {d.totalTrips}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                        {formatCurrency(d.totalTripEarned)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatCurrency(d.totalPaid)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-amber-600 dark:text-amber-400">
                        {formatCurrency(d.remainingPayable)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            d.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                          }`}
                        >
                          {d.status === 'active' ? t.drivers.statusActive : t.drivers.statusInactive}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailDriver(d)}
                            title={t.drivers.viewLedger}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTripDefaultDriverId(d.id);
                              setTripModalOpen(true);
                            }}
                            title={t.drivers.addTrip}
                            className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/50"
                          >
                            <Navigation className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentDefaultDriverId(d.id);
                              setPaymentModalOpen(true);
                            }}
                            title={t.drivers.payDriver}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50"
                          >
                            <IndianRupee className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDriver(d);
                              setDriverModalOpen(true);
                            }}
                            title={t.drivers.editDriver}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(d)}
                            title={t.drivers.deleteDriver}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Driver Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {pagedDrivers.map((d) => (
                <div key={d.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => setDetailDriver(d)}
                        className="text-sm font-bold text-slate-900 dark:text-white text-left"
                      >
                        {d.name}
                      </button>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Phone className="h-3 w-3" /> {d.mobile}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Car className="h-3 w-3" /> {d.vehicleNumber}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 inline-flex items-center gap-1">
                        <BadgeCheck className="h-3 w-3" /> {d.licenseNumber} •{' '}
                        <MapPin className="h-3 w-3" /> {d.address}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                        d.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {d.status === 'active' ? t.drivers.statusActive : t.drivers.statusInactive}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-xs">
                    <div>
                      <p className="text-slate-500">{t.drivers.totalTrips}</p>
                      <p className="font-bold tabular-nums mt-0.5">{d.totalTrips}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">{t.drivers.totalDriverPaid}</p>
                      <p className="font-semibold text-emerald-600 tabular-nums mt-0.5">
                        {formatCurrency(d.totalPaid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">{t.drivers.remainingPayable}</p>
                      <p className="font-bold text-amber-600 tabular-nums mt-0.5">
                        {formatCurrency(d.remainingPayable)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailDriver(d)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-2 text-xs font-semibold"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {t.drivers.viewLedger}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTripDefaultDriverId(d.id);
                        setTripModalOpen(true);
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                    >
                      + {t.drivers.tabs.trips.split(' ')[1] || 'Trip'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentDefaultDriverId(d.id);
                        setPaymentModalOpen(true);
                      }}
                      className="px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
                    >
                      ₹ Pay
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredDrivers.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        ))}

      {/* Tab 2: Driver Trips */}
      {activeTab === 'trips' &&
        (filteredTrips.length === 0 ? (
          <EmptyState
            icon={Navigation}
            title={t.drivers.emptyTrips}
            action={
              <button
                type="button"
                onClick={() => setTripModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white"
              >
                {t.drivers.addTrip}
              </button>
            }
          />
        ) : (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5">{t.drivers.tripDate}</th>
                    <th className="px-4 py-3.5">{t.drivers.driverName}</th>
                    <th className="px-4 py-3.5">
                      {t.drivers.fromPlace} → {t.drivers.toPlace}
                    </th>
                    <th className="px-4 py-3.5 text-right">{t.drivers.loadWeightKg}</th>
                    <th className="px-4 py-3.5 text-right">{t.drivers.tripFare}</th>
                    <th className="px-4 py-3.5 text-right">{t.drivers.routeExpense}</th>
                    <th className="px-4 py-3.5 text-right">{t.drivers.totalPayable}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pagedTrips.map((tr) => {
                    const drv = driverMap.get(tr.driverId);
                    const cust = tr.customerId ? customerMap.get(tr.customerId) : undefined;
                    return (
                      <tr key={tr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="font-medium tabular-nums">
                            {formatDate(tr.tripDate, language)}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400">{tr.tripNumber}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {drv?.name ?? 'Driver'}
                          </p>
                          <p className="text-xs font-mono text-slate-500">{drv?.vehicleNumber}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium">
                            {tr.fromPlace} → {tr.toPlace}
                          </p>
                          <p className="text-xs text-slate-500 truncate max-w-[230px]">
                            {cust ? `${cust.name} • ` : ''}
                            {tr.remarks || (tr.distanceKm ? `${tr.distanceKm} KM` : '')}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums">
                          {formatNumber(tr.loadWeightKg)} {t.common.kg}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums">
                          {formatCurrency(tr.tripFare)}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-slate-500">
                          {formatCurrency(tr.routeExpense)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatCurrency(tr.totalPayable)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Trips Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {pagedTrips.map((tr) => {
                const drv = driverMap.get(tr.driverId);
                return (
                  <div key={tr.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{formatDate(tr.tripDate, language)}</span>
                      <span className="font-mono">{tr.tripNumber}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {tr.fromPlace} → {tr.toPlace}
                        </p>
                        <p className="text-xs text-slate-500">
                          {drv?.name} ({drv?.vehicleNumber}) • {tr.loadWeightKg} {t.common.kg}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums shrink-0">
                        {formatCurrency(tr.totalPayable)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex gap-3 tabular-nums">
                      <span>
                        {t.drivers.tripFare}: {formatCurrency(tr.tripFare)}
                      </span>
                      <span>
                        {t.drivers.routeExpense}: {formatCurrency(tr.routeExpense)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredTrips.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        ))}

      {/* Tab 3: Driver Payments */}
      {activeTab === 'payments' &&
        (filteredPayments.length === 0 ? (
          <EmptyState
            icon={IndianRupee}
            title={t.drivers.emptyPayments}
            action={
              <button
                type="button"
                onClick={() => setPaymentModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-sky-600 text-white"
              >
                {t.drivers.payDriver}
              </button>
            }
          />
        ) : (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5">{t.payments.paymentDate}</th>
                    <th className="px-4 py-3.5">{t.drivers.driverName}</th>
                    <th className="px-4 py-3.5">{t.drivers.paymentType}</th>
                    <th className="px-4 py-3.5">{t.payments.paymentMode}</th>
                    <th className="px-4 py-3.5">{t.payments.referenceNumber}</th>
                    <th className="px-4 py-3.5">{t.common.notes}</th>
                    <th className="px-4 py-3.5 text-right">{t.payments.amountReceived}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pagedPayments.map((p) => {
                    const drv = driverMap.get(p.driverId);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
                          {formatDate(p.paymentDate, language)}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {drv?.name ?? 'Driver'}
                          </p>
                          <p className="text-xs font-mono text-slate-500">{drv?.vehicleNumber}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex px-2.5 py-0.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {t.drivers.paymentTypes[p.paymentType]}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <PaymentModeBadge mode={p.mode} />
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                          {p.referenceNumber || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 max-w-[200px] truncate">
                          {p.notes || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(p.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Driver Payments Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {pagedPayments.map((p) => {
                const drv = driverMap.get(p.driverId);
                return (
                  <div key={p.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">{formatDate(p.paymentDate, language)}</span>
                      <PaymentModeBadge mode={p.mode} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {drv?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {t.drivers.paymentTypes[p.paymentType]}
                          {p.referenceNumber ? ` • ${p.referenceNumber}` : ''}
                        </p>
                      </div>
                      <span className="text-base font-extrabold text-emerald-600 tabular-nums shrink-0">
                        {formatCurrency(p.amount)}
                      </span>
                    </div>
                    {p.notes && <p className="text-xs text-slate-500">{p.notes}</p>}
                  </div>
                );
              })}
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredPayments.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        ))}

      <DriverFormModal
        open={driverModalOpen}
        onClose={() => setDriverModalOpen(false)}
        editingDriver={editingDriver}
      />
      <DriverTripFormModal
        open={tripModalOpen}
        onClose={() => setTripModalOpen(false)}
        defaultDriverId={tripDefaultDriverId}
      />
      <DriverPaymentFormModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        defaultDriverId={paymentDefaultDriverId}
      />
      <DriverDetailModal
        driver={detailDriver}
        onClose={() => setDetailDriver(null)}
        onAddTrip={(id) => {
          setTripDefaultDriverId(id);
          setTripModalOpen(true);
        }}
        onPayDriver={(id) => {
          setPaymentDefaultDriverId(id);
          setPaymentModalOpen(true);
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteDriver(deleteTarget.id);
              showToast(t.drivers.deletedDriverSuccess);
            } catch (err) {
              showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
            }
          }
        }}
        title={t.drivers.deleteConfirmTitle}
        description={t.drivers.deleteConfirmDesc}
        confirmLabel={t.common.delete}
      />
    </div>
  );
};
