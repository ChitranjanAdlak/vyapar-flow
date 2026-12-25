import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  Download,
  Edit3,
  Eye,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useData } from '@/contexts/DataContext';
import { useToast } from '@/contexts/ToastContext';
import { AccountStatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { SkeletonTable } from '@/components/common/SkeletonLoader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CustomerFormModal } from '@/components/forms/CustomerFormModal';
import { exportToCsv } from '@/utils/export';
import { formatCurrency, formatNumber } from '@/utils/format';
import type { AccountStatus, Customer } from '@/types';

type SortField = 'name' | 'totalDeliveries' | 'totalAmount' | 'remainingBalance';

export const CustomersPage: React.FC = () => {
  const { t } = useLanguage();
  const { isLoading, customersWithStats, deleteCustomer } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [villageFilter, setVillageFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('remainingBalance');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 7;

  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const villages = useMemo(() => {
    const set = new Set(customersWithStats.map((c) => c.villageCity));
    return Array.from(set).sort();
  }, [customersWithStats]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customersWithStats
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (villageFilter !== 'all' && c.villageCity !== villageFilter) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.mobile.includes(q) ||
          c.villageCity.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const mult = sortDir === 'asc' ? 1 : -1;
        if (sortField === 'name') return a.name.localeCompare(b.name) * mult;
        return (a[sortField] - b[sortField]) * mult;
      });
  }, [customersWithStats, search, statusFilter, villageFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const handleExport = () => {
    exportToCsv(
      'pashu-aahar-customers.csv',
      [
        'Customer ID',
        t.customers.customerName,
        t.customers.mobileNumber,
        t.customers.villageCity,
        t.customers.address,
        t.customers.totalDeliveries,
        t.customers.totalAmount,
        t.customers.totalPaid,
        t.customers.remainingBalance,
        t.customers.accountStatus,
      ],
      filtered.map((c) => [
        c.code,
        c.name,
        c.mobile,
        c.villageCity,
        c.address,
        c.totalDeliveries,
        c.totalAmount,
        c.totalPaid,
        c.remainingBalance,
        t.status[c.status],
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.customers.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {t.customers.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            {t.common.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCustomer(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            {t.customers.addCustomer}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-card">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.customers.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | AccountStatus);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <option value="all">
              {t.customers.filterByStatus}: {t.common.all}
            </option>
            <option value="settled">{t.status.settled}</option>
            <option value="due">{t.status.due}</option>
            <option value="overdue">{t.status.overdue}</option>
          </select>

          <select
            value={villageFilter}
            onChange={(e) => {
              setVillageFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <option value="all">{t.customers.allVillages}</option>
            {villages.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table / Mobile Cards */}
      {isLoading ? (
        <SkeletonTable rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t.customers.emptyTitle}
          description={t.customers.emptyDesc}
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setVillageFilter('all');
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {t.common.reset}
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      {t.customers.customerName}
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">{t.customers.mobileNumber}</th>
                  <th className="px-4 py-3.5">{t.customers.address}</th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('totalDeliveries')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      {t.customers.totalDeliveries}
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('totalAmount')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      {t.customers.totalAmount}
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">{t.customers.totalPaid}</th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('remainingBalance')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      {t.customers.remainingBalance}
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">{t.customers.accountStatus}</th>
                  <th className="px-4 py-3.5 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginated.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/customers/${c.id}`}
                        className="font-semibold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors block"
                      >
                        {c.name}
                      </Link>
                      <span className="text-[11px] font-mono text-slate-400">{c.code}</span>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-slate-700 dark:text-slate-300">
                      {c.mobile}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-slate-800 dark:text-slate-200 font-medium">
                        {c.villageCity}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[190px]">
                        {c.address}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {c.totalDeliveries}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {formatNumber(c.totalQuantityKg)} {t.common.kg}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(c.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(c.totalPaid)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(c.remainingBalance)}
                    </td>
                    <td className="px-4 py-3.5">
                      <AccountStatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${c.id}`)}
                          title={t.common.viewAccount}
                          className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomer(c);
                            setFormOpen(true);
                          }}
                          title={t.customers.editCustomer}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          title={t.customers.deleteCustomer}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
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

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {paginated.map((c) => (
              <div key={c.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/customers/${c.id}`}
                      className="text-sm font-bold text-slate-900 dark:text-white hover:text-emerald-600"
                    >
                      {c.name}
                    </Link>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="h-3 w-3" /> {c.mobile}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {c.villageCity}
                      </span>
                    </div>
                  </div>
                  <AccountStatusBadge status={c.status} />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-xs">
                  <div>
                    <p className="text-slate-500">{t.customers.totalAmount}</p>
                    <p className="font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {formatCurrency(c.totalAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">{t.customers.totalPaid}</p>
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                      {formatCurrency(c.totalPaid)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">{t.customers.remainingBalance}</p>
                    <p className="font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                      {formatCurrency(c.remainingBalance)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/customers/${c.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white py-2 text-xs font-semibold"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {t.common.viewAccount}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(c);
                      setFormOpen(true);
                    }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    aria-label={t.customers.editCustomer}
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(c)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-rose-600"
                    aria-label={t.customers.deleteCustomer}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}

      <CustomerFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingCustomer={editingCustomer}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteCustomer(deleteTarget.id);
              showToast(t.customers.deletedSuccess);
            } catch (err) {
              showToast(err instanceof Error ? err.message : t.common.error, { variant: 'error' });
            }
          }
        }}
        title={t.customers.deleteConfirmTitle}
        description={t.customers.deleteConfirmDesc}
        confirmLabel={t.common.delete}
      />
    </div>
  );
};
