export type ThemeMode = 'light' | 'dark';
export type Language = 'en' | 'hi';

export type PaymentMode = 'cash' | 'upi' | 'bank_transfer' | 'other';
export type AccountStatus = 'settled' | 'due' | 'overdue';
export type InvoicePaymentStatus = 'paid' | 'partial' | 'unpaid';
export type DriverStatus = 'active' | 'inactive';
export type DriverPaymentType = 'trip_settlement' | 'advance' | 'bhatta' | 'salary';

export interface Customer {
  id: string;
  code: string; // e.g., CUST-1001
  name: string;
  mobile: string;
  address: string;
  villageCity: string;
  createdAt: string; // ISO date string YYYY-MM-DD
  notes?: string;
}

export interface Delivery {
  id: string;
  customerId: string;
  deliveryDate: string; // YYYY-MM-DD
  deliveryPlace: string;
  product: string;
  quantityKg: number;
  marketRatePerKg: number;
  actualRatePerKg: number;
  totalAmount: number;
  billNumber: string;
  remarks?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  customerId: string;
  paymentDate: string; // YYYY-MM-DD
  amount: number;
  mode: PaymentMode;
  referenceNumber?: string;
  notes?: string;
  createdAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  deliveryId: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  customerAddress: string;
  customerVillageCity: string;
  invoiceDate: string;
  deliveryPlace: string;
  product: string;
  quantityKg: number;
  ratePerKg: number;
  subtotal: number;
  gstEnabled: boolean;
  gstRatePercent: number;
  gstAmount: number;
  totalAmount: number;
  previousBalance: number;
  paymentReceived: number;
  remainingBalance: number;
  paymentStatus: InvoicePaymentStatus;
}

export interface KhataEntry {
  id: string;
  date: string;
  type: 'delivery' | 'payment';
  particulars: string;
  particularsHi: string;
  deliveryPlace: string;
  jamaAmount: number; // Debit / Billed (+)
  paymentAmount: number; // Credit / Paid (-)
  runningBalance: number;
  billNumber?: string;
  paymentMode?: PaymentMode;
  referenceNumber?: string;
  quantityKg?: number;
  ratePerKg?: number;
}

export interface CustomerWithStats extends Customer {
  totalDeliveries: number;
  totalQuantityKg: number;
  totalAmount: number;
  totalPaid: number;
  remainingBalance: number;
  status: AccountStatus;
  lastActivityDate: string;
}

export interface BusinessSettings {
  businessName: string;
  businessNameHi: string;
  tagline: string;
  address: string;
  cityState: string;
  mobile: string;
  email: string;
  defaultMarketRatePerKg: number;
  defaultProductName: string;
  gstEnabled: boolean;
  gstin: string;
  gstRatePercent: number;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  invoiceFooterNote: string;
  ownerName: string;
  ownerRole: string;
  ownerEmail: string;
}

export interface AppNotification {
  id: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  timeAgoEn: string;
  timeAgoHi: string;
  type: 'delivery' | 'payment' | 'alert' | 'invoice';
  read: boolean;
  link?: string;
}

export interface Driver {
  id: string;
  code: string; // e.g., DRV-101
  name: string;
  mobile: string;
  vehicleNumber: string;
  vehicleType: string;
  licenseNumber: string;
  address: string;
  defaultTripFare: number;
  status: DriverStatus;
  joinedDate: string;
  notes?: string;
}

export interface DriverTrip {
  id: string;
  tripNumber: string;
  driverId: string;
  tripDate: string; // YYYY-MM-DD
  fromPlace: string;
  toPlace: string;
  customerId?: string;
  loadWeightKg: number;
  distanceKm?: number;
  tripFare: number;
  routeExpense: number;
  totalPayable: number;
  remarks?: string;
  createdAt: string;
}

export interface DriverPayment {
  id: string;
  driverId: string;
  paymentDate: string; // YYYY-MM-DD
  amount: number;
  mode: PaymentMode;
  paymentType: DriverPaymentType;
  referenceNumber?: string;
  notes?: string;
  createdAt: string;
}

export interface DriverWithStats extends Driver {
  totalTrips: number;
  totalLoadKg: number;
  totalDistanceKm: number;
  totalTripEarned: number;
  totalPaid: number;
  remainingPayable: number;
  lastTripDate: string;
}

