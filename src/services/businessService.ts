import type {
  AccountStatus,
  AppNotification,
  BusinessSettings,
  Customer,
  CustomerWithStats,
  Delivery,
  Driver,
  DriverPayment,
  DriverTrip,
  DriverWithStats,
  InvoicePaymentStatus,
  InvoiceRecord,
  KhataEntry,
  Payment,
} from '@/types';
import {
  initialCustomers,
  initialDeliveries,
  initialDriverPayments,
  initialDrivers,
  initialDriverTrips,
  initialNotifications,
  initialPayments,
  initialSettings,
} from './mockData';

export interface PersistedAppState {
  customers: Customer[];
  deliveries: Delivery[];
  payments: Payment[];
  drivers: Driver[];
  driverTrips: DriverTrip[];
  driverPayments: DriverPayment[];
  settings: BusinessSettings;
  notifications: AppNotification[];
}

const STORAGE_KEY = 'pashu_aahar_erp_state_v1';

export function loadAppState(): PersistedAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
      if (
        Array.isArray(parsed.customers) &&
        Array.isArray(parsed.deliveries) &&
        Array.isArray(parsed.payments) &&
        parsed.settings
      ) {
        return {
          customers: parsed.customers,
          deliveries: parsed.deliveries,
          payments: parsed.payments,
          drivers: Array.isArray(parsed.drivers) ? parsed.drivers : initialDrivers,
          driverTrips: Array.isArray(parsed.driverTrips)
            ? parsed.driverTrips
            : initialDriverTrips,
          driverPayments: Array.isArray(parsed.driverPayments)
            ? parsed.driverPayments
            : initialDriverPayments,
          settings: { ...initialSettings, ...parsed.settings },
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : initialNotifications,
        };
      }
    }
  } catch {
    // fallback to seed data
  }

  return {
    customers: initialCustomers,
    deliveries: initialDeliveries,
    payments: initialPayments,
    drivers: initialDrivers,
    driverTrips: initialDriverTrips,
    driverPayments: initialDriverPayments,
    settings: initialSettings,
    notifications: initialNotifications,
  };
}

export function saveAppState(state: PersistedAppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function resetAppState(): PersistedAppState {
  const seed: PersistedAppState = {
    customers: initialCustomers,
    deliveries: initialDeliveries,
    payments: initialPayments,
    drivers: initialDrivers,
    driverTrips: initialDriverTrips,
    driverPayments: initialDriverPayments,
    settings: initialSettings,
    notifications: initialNotifications,
  };
  saveAppState(seed);
  return seed;
}

export function computeCustomerStats(
  customer: Customer,
  deliveries: Delivery[],
  payments: Payment[]
): CustomerWithStats {
  const custDeliveries = deliveries.filter((d) => d.customerId === customer.id);
  const custPayments = payments.filter((p) => p.customerId === customer.id);

  const totalDeliveries = custDeliveries.length;
  const totalQuantityKg = custDeliveries.reduce((sum, d) => sum + d.quantityKg, 0);
  const totalAmount = custDeliveries.reduce((sum, d) => sum + d.totalAmount, 0);
  const totalPaid = custPayments.reduce((sum, p) => sum + p.amount, 0);
  const remainingBalance = totalAmount - totalPaid;

  let status: AccountStatus = 'settled';
  if (remainingBalance > 12000) {
    status = 'overdue';
  } else if (remainingBalance > 0) {
    status = 'due';
  }

  const allDates = [
    customer.createdAt,
    ...custDeliveries.map((d) => d.deliveryDate),
    ...custPayments.map((p) => p.paymentDate),
  ].sort();

  return {
    ...customer,
    totalDeliveries,
    totalQuantityKg,
    totalAmount,
    totalPaid,
    remainingBalance,
    status,
    lastActivityDate: allDates[allDates.length - 1] ?? customer.createdAt,
  };
}

export function buildCustomerKhata(
  customerId: string,
  deliveries: Delivery[],
  payments: Payment[]
): KhataEntry[] {
  const custDeliveries = deliveries.filter((d) => d.customerId === customerId);
  const custPayments = payments.filter((p) => p.customerId === customerId);

  type RawItem = {
    id: string;
    date: string;
    sortKey: string;
    type: 'delivery' | 'payment';
    particulars: string;
    particularsHi: string;
    deliveryPlace: string;
    jamaAmount: number;
    paymentAmount: number;
    billNumber?: string;
    paymentMode?: Payment['mode'];
    referenceNumber?: string;
    quantityKg?: number;
    ratePerKg?: number;
  };

  const modeLabelEn: Record<Payment['mode'], string> = {
    cash: 'Cash Payment',
    upi: 'UPI Payment',
    bank_transfer: 'Bank Transfer',
    other: 'Other Payment',
  };

  const modeLabelHi: Record<Payment['mode'], string> = {
    cash: 'नकद भुगतान',
    upi: 'UPI भुगतान',
    bank_transfer: 'बैंक ट्रांसफर',
    other: 'अन्य भुगतान',
  };

  const combined: RawItem[] = [
    ...custDeliveries.map((d) => ({
      id: `del-${d.id}`,
      date: d.deliveryDate,
      sortKey: `${d.deliveryDate}-0-${d.createdAt}`,
      type: 'delivery' as const,
      particulars: `${d.quantityKg} KG ${d.product} (@ ₹${d.actualRatePerKg}/KG)`,
      particularsHi: `${d.quantityKg} किग्रा ${d.product} (@ ₹${d.actualRatePerKg}/किग्रा)`,
      deliveryPlace: d.deliveryPlace,
      jamaAmount: d.totalAmount,
      paymentAmount: 0,
      billNumber: d.billNumber,
      quantityKg: d.quantityKg,
      ratePerKg: d.actualRatePerKg,
    })),
    ...custPayments.map((p) => ({
      id: `pay-${p.id}`,
      date: p.paymentDate,
      sortKey: `${p.paymentDate}-1-${p.createdAt}`,
      type: 'payment' as const,
      particulars: `${modeLabelEn[p.mode]}${p.referenceNumber ? ` (${p.referenceNumber})` : ''}`,
      particularsHi: `${modeLabelHi[p.mode]}${p.referenceNumber ? ` (${p.referenceNumber})` : ''}`,
      deliveryPlace: '-',
      jamaAmount: 0,
      paymentAmount: p.amount,
      paymentMode: p.mode,
      referenceNumber: p.referenceNumber,
    })),
  ];

  combined.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  let running = 0;
  return combined.map((item) => {
    running += item.jamaAmount - item.paymentAmount;
    return {
      id: item.id,
      date: item.date,
      type: item.type,
      particulars: item.particulars,
      particularsHi: item.particularsHi,
      deliveryPlace: item.deliveryPlace,
      jamaAmount: item.jamaAmount,
      paymentAmount: item.paymentAmount,
      runningBalance: running,
      billNumber: item.billNumber,
      paymentMode: item.paymentMode,
      referenceNumber: item.referenceNumber,
      quantityKg: item.quantityKg,
      ratePerKg: item.ratePerKg,
    };
  });
}

export function buildInvoices(
  customers: Customer[],
  deliveries: Delivery[],
  payments: Payment[],
  settings: BusinessSettings
): InvoiceRecord[] {
  const customerMap = new Map(customers.map((c) => [c.id, c]));

  // Sort deliveries chronologically per customer to determine previous balance & payment allocation
  const deliveriesByCustomer = new Map<string, Delivery[]>();
  deliveries.forEach((d) => {
    const arr = deliveriesByCustomer.get(d.customerId) ?? [];
    arr.push(d);
    deliveriesByCustomer.set(d.customerId, arr);
  });

  const paymentsByCustomer = new Map<string, number>();
  payments.forEach((p) => {
    paymentsByCustomer.set(p.customerId, (paymentsByCustomer.get(p.customerId) ?? 0) + p.amount);
  });

  const records: InvoiceRecord[] = [];

  deliveriesByCustomer.forEach((custDeliveries, customerId) => {
    const customer = customerMap.get(customerId);
    if (!customer) return;

    const sorted = [...custDeliveries].sort((a, b) =>
      `${a.deliveryDate}-${a.createdAt}`.localeCompare(`${b.deliveryDate}-${b.createdAt}`)
    );

    let cumulativeBilledBefore = 0;
    let remainingPoolPaid = paymentsByCustomer.get(customerId) ?? 0;
    const totalCustomerPaid = remainingPoolPaid;

    sorted.forEach((d) => {
      const subtotal = d.totalAmount;
      const gstAmount = settings.gstEnabled
        ? Math.round((subtotal * settings.gstRatePercent) / 100)
        : 0;
      const totalWithTax = subtotal + gstAmount;

      const coveredForThisInvoice = Math.min(totalWithTax, Math.max(0, remainingPoolPaid));
      remainingPoolPaid -= coveredForThisInvoice;

      let paymentStatus: InvoicePaymentStatus = 'unpaid';
      if (coveredForThisInvoice >= totalWithTax) {
        paymentStatus = 'paid';
      } else if (coveredForThisInvoice > 0) {
        paymentStatus = 'partial';
      }

      const previousBalance = cumulativeBilledBefore;
      cumulativeBilledBefore += totalWithTax;
      const remainingBalance = Math.max(0, cumulativeBilledBefore - totalCustomerPaid);

      records.push({
        id: d.id,
        invoiceNumber: d.billNumber,
        deliveryId: d.id,
        customerId: customer.id,
        customerName: customer.name,
        customerMobile: customer.mobile,
        customerAddress: customer.address,
        customerVillageCity: customer.villageCity,
        invoiceDate: d.deliveryDate,
        deliveryPlace: d.deliveryPlace,
        product: d.product,
        quantityKg: d.quantityKg,
        ratePerKg: d.actualRatePerKg,
        subtotal,
        gstEnabled: settings.gstEnabled,
        gstRatePercent: settings.gstRatePercent,
        gstAmount,
        totalAmount: totalWithTax,
        previousBalance,
        paymentReceived: totalCustomerPaid,
        remainingBalance,
        paymentStatus,
      });
    });
  });

  return records.sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate));
}

export function generateNextCustomerCode(customers: Customer[]): string {
  const maxNum = customers.reduce((max, c) => {
    const match = c.code.match(/(\d+)$/);
    const n = match ? Number(match[1]) : 1000;
    return Math.max(max, n);
  }, 1000);
  return `PA-${maxNum + 1}`;
}

export function generateNextBillNumber(deliveries: Delivery[]): string {
  const year = new Date().getFullYear();
  const maxNum = deliveries.reduce((max, d) => {
    const match = d.billNumber.match(/(\d+)$/);
    const n = match ? Number(match[1]) : 100;
    return Math.max(max, n);
  }, 100);
  return `INV-${year}-${String(maxNum + 1).padStart(4, '0')}`;
}

export function computeDriverStats(
  driver: Driver,
  trips: DriverTrip[],
  payments: DriverPayment[]
): DriverWithStats {
  const drvTrips = trips.filter((t) => t.driverId === driver.id);
  const drvPayments = payments.filter((p) => p.driverId === driver.id);

  const totalTrips = drvTrips.length;
  const totalLoadKg = drvTrips.reduce((sum, t) => sum + t.loadWeightKg, 0);
  const totalDistanceKm = drvTrips.reduce((sum, t) => sum + (t.distanceKm ?? 0), 0);
  const totalTripEarned = drvTrips.reduce((sum, t) => sum + t.totalPayable, 0);
  const totalPaid = drvPayments.reduce((sum, p) => sum + p.amount, 0);
  const remainingPayable = totalTripEarned - totalPaid;

  const sortedDates = drvTrips.map((t) => t.tripDate).sort();

  return {
    ...driver,
    totalTrips,
    totalLoadKg,
    totalDistanceKm,
    totalTripEarned,
    totalPaid,
    remainingPayable,
    lastTripDate: sortedDates[sortedDates.length - 1] ?? driver.joinedDate,
  };
}

export function generateNextDriverCode(drivers: Driver[]): string {
  const maxNum = drivers.reduce((max, d) => {
    const match = d.code.match(/(\d+)$/);
    const n = match ? Number(match[1]) : 100;
    return Math.max(max, n);
  }, 100);
  return `DRV-${maxNum + 1}`;
}

export function generateNextTripNumber(trips: DriverTrip[]): string {
  const year = new Date().getFullYear();
  const maxNum = trips.reduce((max, t) => {
    const match = t.tripNumber.match(/(\d+)$/);
    const n = match ? Number(match[1]) : 0;
    return Math.max(max, n);
  }, 0);
  return `TRP-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}
