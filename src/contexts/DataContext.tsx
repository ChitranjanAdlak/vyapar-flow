import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  BusinessSettings,
  Customer,
  CustomerWithStats,
  Delivery,
  Driver,
  DriverPayment,
  DriverTrip,
  DriverWithStats,
  InvoiceRecord,
  Payment,
} from '@/types';
import {
  buildCustomerKhata,
  buildInvoices,
  computeCustomerStats,
  computeDriverStats,
} from '@/services/businessService';
import { initialSettings } from '@/services/mockData';
import { apiRequest } from '@/services/apiClient';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

interface BootstrapPayload {
  customers: Customer[];
  deliveries: Delivery[];
  payments: Payment[];
  drivers: Driver[];
  driverTrips: DriverTrip[];
  driverPayments: DriverPayment[];
  settings: BusinessSettings | null;
  notifications: AppNotification[];
}

interface DataContextValue {
  isLoading: boolean;
  customers: Customer[];
  customersWithStats: CustomerWithStats[];
  deliveries: Delivery[];
  payments: Payment[];
  drivers: Driver[];
  driversWithStats: DriverWithStats[];
  driverTrips: DriverTrip[];
  driverPayments: DriverPayment[];
  invoices: InvoiceRecord[];
  settings: BusinessSettings;
  notifications: AppNotification[];
  unreadNotificationCount: number;
  getCustomerById: (id: string) => CustomerWithStats | undefined;
  getCustomerKhata: (customerId: string) => ReturnType<typeof buildCustomerKhata>;
  addCustomer: (data: Omit<Customer, 'id' | 'code' | 'createdAt'>) => Promise<Customer>;
  updateCustomer: (id: string, data: Omit<Customer, 'id' | 'code' | 'createdAt'>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  addDelivery: (
    data: Omit<Delivery, 'id' | 'billNumber' | 'createdAt' | 'totalAmount'>
  ) => Promise<Delivery>;
  addPayment: (data: Omit<Payment, 'id' | 'createdAt'>) => Promise<Payment>;
  addDriver: (data: Omit<Driver, 'id' | 'code' | 'joinedDate'>) => Promise<Driver>;
  updateDriver: (id: string, data: Omit<Driver, 'id' | 'code' | 'joinedDate'>) => Promise<void>;
  deleteDriver: (id: string) => Promise<void>;
  addDriverTrip: (
    data: Omit<DriverTrip, 'id' | 'tripNumber' | 'totalPayable' | 'createdAt'>
  ) => Promise<DriverTrip>;
  addDriverPayment: (data: Omit<DriverPayment, 'id' | 'createdAt'>) => Promise<DriverPayment>;
  updateSettings: (next: BusinessSettings) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driverTrips, setDriverTrips] = useState<DriverTrip[]>([]);
  const [driverPayments, setDriverPayments] = useState<DriverPayment[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(initialSettings);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const applyPayload = useCallback((data: BootstrapPayload) => {
    setCustomers(data.customers ?? []);
    setDeliveries(data.deliveries ?? []);
    setPayments(data.payments ?? []);
    setDrivers(data.drivers ?? []);
    setDriverTrips(data.driverTrips ?? []);
    setDriverPayments(data.driverPayments ?? []);
    if (data.settings) setSettings(data.settings);
    setNotifications(data.notifications ?? []);
  }, []);

  useEffect(() => {
    if (!user) {
      setCustomers([]);
      setDeliveries([]);
      setPayments([]);
      setDrivers([]);
      setDriverTrips([]);
      setDriverPayments([]);
      setNotifications([]);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    apiRequest<BootstrapPayload>('/api/bootstrap')
      .then((payload) => {
        if (!cancelled) applyPayload(payload);
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : 'Failed to load workspace data', {
            variant: 'error',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, applyPayload, showToast]);

  const customersWithStats = useMemo(
    () => customers.map((customer) => computeCustomerStats(customer, deliveries, payments)),
    [customers, deliveries, payments]
  );

  const invoices = useMemo(
    () => buildInvoices(customers, deliveries, payments, settings),
    [customers, deliveries, payments, settings]
  );

  const driversWithStats = useMemo(
    () => drivers.map((driver) => computeDriverStats(driver, driverTrips, driverPayments)),
    [drivers, driverTrips, driverPayments]
  );

  const getCustomerById = useCallback(
    (id: string) => customersWithStats.find((c) => c.id === id),
    [customersWithStats]
  );

  const getCustomerKhata = useCallback(
    (customerId: string) => buildCustomerKhata(customerId, deliveries, payments),
    [deliveries, payments]
  );

  const addCustomer = useCallback(
    async (data: Omit<Customer, 'id' | 'code' | 'createdAt'>): Promise<Customer> => {
      const res = await apiRequest<{ customer: Customer; notification?: AppNotification }>(
        '/api/customers',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      );
      setCustomers((prev) => [res.customer, ...prev]);
      if (res.notification) setNotifications((prev) => [res.notification!, ...prev]);
      return res.customer;
    },
    []
  );

  const updateCustomer = useCallback(
    async (id: string, data: Omit<Customer, 'id' | 'code' | 'createdAt'>): Promise<void> => {
      const res = await apiRequest<{ customer: Customer }>(`/api/customers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      setCustomers((prev) => prev.map((c) => (c.id === id ? res.customer : c)));
    },
    []
  );

  const deleteCustomer = useCallback(async (id: string): Promise<void> => {
    await apiRequest<void>(`/api/customers/${id}`, { method: 'DELETE' });
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    setDeliveries((prev) => prev.filter((d) => d.customerId !== id));
    setPayments((prev) => prev.filter((p) => p.customerId !== id));
  }, []);

  const addDelivery = useCallback(
    async (
      data: Omit<Delivery, 'id' | 'billNumber' | 'createdAt' | 'totalAmount'>
    ): Promise<Delivery> => {
      const res = await apiRequest<{ delivery: Delivery; notification?: AppNotification }>(
        '/api/deliveries',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      );
      setDeliveries((prev) => [res.delivery, ...prev]);
      if (res.notification) setNotifications((prev) => [res.notification!, ...prev]);
      return res.delivery;
    },
    []
  );

  const addPayment = useCallback(
    async (data: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment> => {
      const res = await apiRequest<{ payment: Payment; notification?: AppNotification }>(
        '/api/payments',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      );
      setPayments((prev) => [res.payment, ...prev]);
      if (res.notification) setNotifications((prev) => [res.notification!, ...prev]);
      return res.payment;
    },
    []
  );

  const addDriver = useCallback(
    async (data: Omit<Driver, 'id' | 'code' | 'joinedDate'>): Promise<Driver> => {
      const res = await apiRequest<{ driver: Driver }>('/api/drivers', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setDrivers((prev) => [res.driver, ...prev]);
      return res.driver;
    },
    []
  );

  const updateDriver = useCallback(
    async (id: string, data: Omit<Driver, 'id' | 'code' | 'joinedDate'>): Promise<void> => {
      const res = await apiRequest<{ driver: Driver }>(`/api/drivers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      setDrivers((prev) => prev.map((d) => (d.id === id ? res.driver : d)));
    },
    []
  );

  const deleteDriver = useCallback(async (id: string): Promise<void> => {
    await apiRequest<void>(`/api/drivers/${id}`, { method: 'DELETE' });
    setDrivers((prev) => prev.filter((d) => d.id !== id));
    setDriverTrips((prev) => prev.filter((t) => t.driverId !== id));
    setDriverPayments((prev) => prev.filter((p) => p.driverId !== id));
  }, []);

  const addDriverTrip = useCallback(
    async (
      data: Omit<DriverTrip, 'id' | 'tripNumber' | 'totalPayable' | 'createdAt'>
    ): Promise<DriverTrip> => {
      const res = await apiRequest<{ trip: DriverTrip; notification?: AppNotification }>(
        '/api/drivers/trips',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      );
      setDriverTrips((prev) => [res.trip, ...prev]);
      if (res.notification) setNotifications((prev) => [res.notification!, ...prev]);
      return res.trip;
    },
    []
  );

  const addDriverPayment = useCallback(
    async (data: Omit<DriverPayment, 'id' | 'createdAt'>): Promise<DriverPayment> => {
      const res = await apiRequest<{ payment: DriverPayment; notification?: AppNotification }>(
        '/api/drivers/payments',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      );
      setDriverPayments((prev) => [res.payment, ...prev]);
      if (res.notification) setNotifications((prev) => [res.notification!, ...prev]);
      return res.payment;
    },
    []
  );

  const updateSettings = useCallback(async (next: BusinessSettings): Promise<void> => {
    const res = await apiRequest<{ settings: BusinessSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(next),
    });
    setSettings(res.settings);
  }, []);

  const markAllNotificationsRead = useCallback(async (): Promise<void> => {
    await apiRequest<{ ok: boolean }>('/api/notifications/mark-read', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const resetDemoData = useCallback(async (): Promise<void> => {
    const payload = await apiRequest<BootstrapPayload>('/api/reset-demo', { method: 'POST' });
    applyPayload(payload);
  }, [applyPayload]);

  const refreshData = useCallback(async (): Promise<void> => {
    if (!user) return;
    const payload = await apiRequest<BootstrapPayload>('/api/bootstrap');
    applyPayload(payload);
  }, [user, applyPayload]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <DataContext.Provider
      value={{
        isLoading,
        customers,
        customersWithStats,
        deliveries,
        payments,
        drivers,
        driversWithStats,
        driverTrips,
        driverPayments,
        invoices,
        settings,
        notifications,
        unreadNotificationCount,
        getCustomerById,
        getCustomerKhata,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addDelivery,
        addPayment,
        addDriver,
        updateDriver,
        deleteDriver,
        addDriverTrip,
        addDriverPayment,
        updateSettings,
        markAllNotificationsRead,
        resetDemoData,
        refreshData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
